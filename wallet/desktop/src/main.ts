// Pallas Wallet, main process. It owns the keystore, the unlocked key and every
// network call; the window only renders and asks. Keys never reach the renderer
// except the recovery seed, and only after the password is entered again.
// It signs only for the network the user picked, and only after the node reports
// that network's chain ID.

import { app, BrowserWindow, clipboard, ipcMain, Menu, shell } from 'electron';
import { randomBytes } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as pq from '../../../website/src/lib/pqtx';
import { decryptSeed, encryptSeed, isKeystore, type Keystore } from './keystore';
import { ELYSIUM, PAL_TOKEN, ecAccountFromSeed, erc20BalanceOf, erc20Transfer, isValidAddress, signEip1559, type EcAccount } from './elysium';

const SITE = (process.env.PALLAS_SITE ?? 'https://pallas.re').replace(/\/$/, '');

type NetKey = 'testnet' | 'devnet';
type Net = { key: NetKey; name: string; chainId: bigint; symbol: string; rpc: string; faucet: string; explorer: string };
const NETS: Record<NetKey, Net> = {
  testnet: { key: 'testnet', name: 'Public testnet', chainId: 382910n, symbol: 'tPAL', rpc: `${SITE}/api/testnet/rpc`, faucet: `${SITE}/api/testnet/faucet`, explorer: 'https://testnet.pallas.re' },
  devnet: { key: 'devnet', name: 'Public devnet', chainId: 3829100n, symbol: 'PAL', rpc: `${SITE}/api/devnet/rpc`, faucet: `${SITE}/api/devnet/faucet`, explorer: 'https://devnet.pallas.re' },
};
const isNetKey = (k: unknown): k is NetKey => k === 'testnet' || k === 'devnet';
const TIP = 1_000_000_000n; // 1 gwei
const TRANSFER_GAS = 60_000n; // a plain type-0x50 transfer uses 45,044
const AUTO_LOCK_MS = 10 * 60 * 1000;
const MIN_PASSWORD = 8;

type Unlocked = { seed: Uint8Array; key: pq.KeyPair; address: string; ely: EcAccount };
let unlocked: Unlocked | null = null;
let lockTimer: NodeJS.Timeout | null = null;
let win: BrowserWindow | null = null;
let rpcId = 0;

// A separate profile for testing; packaged builds use the normal per-user folder.
if (process.env.PALLAS_USER_DATA && !app.isPackaged) app.setPath('userData', process.env.PALLAS_USER_DATA);

const keystorePath = () => join(app.getPath('userData'), 'keystore.json');
const settingsPath = () => join(app.getPath('userData'), 'settings.json');

// The chosen network is the only setting; it defaults to the testnet.
function readNet(): Net {
  try {
    const k = JSON.parse(readFileSync(settingsPath(), 'utf8'))?.network;
    if (isNetKey(k)) return NETS[k];
  } catch {}
  return NETS.testnet;
}
let net: Net = NETS.testnet;

function readKeystore(): Keystore | null {
  try {
    const ks = JSON.parse(readFileSync(keystorePath(), 'utf8'));
    return isKeystore(ks) ? ks : null;
  } catch {
    return null;
  }
}

function writeKeystore(ks: Keystore) {
  const tmp = keystorePath() + '.tmp';
  writeFileSync(tmp, JSON.stringify(ks, null, 2), { mode: 0o600 });
  renameSync(tmp, keystorePath());
}

function accountFromSeed(seed: Uint8Array): Unlocked {
  const key = pq.keyPairFromSeed(pq.deriveKeySeed(seed, 0));
  return { seed, key, address: '0x' + pq.toHex(pq.addressOf(key.publicKey)), ely: ecAccountFromSeed(seed) };
}

function lock() {
  if (unlocked) {
    unlocked.seed.fill(0);
    unlocked.key.secretKey.fill(0);
    unlocked.ely.secretKey.fill(0);
  }
  unlocked = null;
  if (lockTimer) clearTimeout(lockTimer);
  lockTimer = null;
  win?.webContents.send('wallet:locked');
}

function touch() {
  if (!unlocked) return;
  if (lockTimer) clearTimeout(lockTimer);
  lockTimer = setTimeout(lock, AUTO_LOCK_MS);
}

function requireUnlocked(): Unlocked {
  if (!unlocked) throw new Error('The wallet is locked.');
  touch();
  return unlocked;
}

function parseSeed(hex: unknown): Uint8Array {
  const clean = String(hex ?? '').trim().toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]{128}$/.test(clean)) throw new Error('A recovery seed is 128 hex characters (64 bytes).');
  return pq.fromHex(clean);
}

function checkPassword(pw: unknown): string {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) throw new Error(`The password needs at least ${MIN_PASSWORD} characters.`);
  return pw;
}

async function rpc(method: string, params: unknown[] = [], endpoint: { rpc: string; name: string; key: string } = net): Promise<any> {
  let res: Response;
  try {
    res = await fetch(endpoint.rpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error(`The ${endpoint.name.toLowerCase()} is not reachable.`);
  }
  const body = await res.json().catch(() => null);
  if (!body) throw new Error(`The ${endpoint.key} RPC answered ${res.status}.`);
  if (body.error) throw new Error(body.error.message ?? 'RPC error');
  return body.result;
}

// IPC handlers return { ok, value } or { ok: false, error } so messages survive the bridge intact.
function handle(channel: string, fn: (...args: any[]) => unknown) {
  ipcMain.handle(channel, async (event, ...args) => {
    if (event.senderFrame?.url !== win?.webContents.getURL()) return { ok: false, error: 'Rejected.' };
    try {
      return { ok: true, value: await fn(...args) };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  });
}

handle('wallet:status', () => {
  const ks = readKeystore();
  return { exists: !!ks, unlocked: !!unlocked, address: unlocked?.address ?? ks?.address ?? null, site: SITE, network: publicNet(net) };
});

const publicNet = (n: Net) => ({ key: n.key, name: n.name, chainId: n.chainId.toString(), symbol: n.symbol, explorer: n.explorer });

handle('net:list', () => Object.values(NETS).map(publicNet));

handle('net:set', (key: unknown) => {
  if (!isNetKey(key)) throw new Error('Unknown network.');
  net = NETS[key];
  const tmp = settingsPath() + '.tmp';
  writeFileSync(tmp, JSON.stringify({ network: key }), { mode: 0o600 });
  renameSync(tmp, settingsPath());
  touch();
  return publicNet(net);
});

handle('wallet:newSeed', () => pq.toHex(randomBytes(64)));

handle('wallet:create', async (seedHex: unknown, password: unknown) => {
  if (readKeystore()) throw new Error('A wallet already exists. Remove it first.');
  const seed = parseSeed(seedHex);
  const pw = checkPassword(password);
  const account = accountFromSeed(seed);
  writeKeystore(await encryptSeed(seed, pw, account.address));
  unlocked = account;
  touch();
  return account.address;
});

handle('wallet:unlock', async (password: unknown) => {
  const ks = readKeystore();
  if (!ks) throw new Error('No wallet on this computer.');
  const seed = await decryptSeed(ks, String(password ?? ''));
  const account = accountFromSeed(seed);
  if (account.address !== ks.address) throw new Error('The keystore address does not match its seed.');
  unlocked = account;
  touch();
  return account.address;
});

handle('wallet:lock', () => lock());

handle('wallet:revealSeed', async (password: unknown) => {
  const ks = readKeystore();
  if (!ks) throw new Error('No wallet on this computer.');
  requireUnlocked();
  return pq.toHex(await decryptSeed(ks, String(password ?? '')));
});

handle('wallet:remove', () => {
  lock();
  rmSync(keystorePath(), { force: true });
});

handle('chain:info', async () => {
  const [chainId, block, latest] = await Promise.all([rpc('eth_chainId'), rpc('eth_blockNumber'), rpc('eth_getBlockByNumber', ['latest', false])]);
  let balance = '0';
  let nonce = '0';
  if (unlocked) {
    const [bal, n] = await Promise.all([rpc('eth_getBalance', [unlocked.address, 'latest']), rpc('eth_getTransactionCount', [unlocked.address, 'pending'])]);
    balance = BigInt(bal).toString();
    nonce = BigInt(n).toString();
  }
  return {
    network: net.key,
    chainId: BigInt(chainId).toString(),
    block: BigInt(block).toString(),
    baseFee: BigInt(latest?.baseFeePerGas ?? 0).toString(),
    balance,
    nonce,
    transferGas: TRANSFER_GAS.toString(),
    tip: TIP.toString(),
  };
});

handle('tx:send', async (to: unknown, valueWei: unknown) => {
  const account = requireUnlocked();
  const recipient = String(to ?? '').trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) throw new Error('The recipient must be a 0x address of 40 hex characters.');
  if (typeof valueWei !== 'string' || !/^\d{1,40}$/.test(valueWei)) throw new Error('Invalid amount.');
  const value = BigInt(valueWei);
  if (value === 0n) throw new Error('Enter an amount above zero.');

  const target = net;
  const chainId = BigInt(await rpc('eth_chainId'));
  if (chainId !== target.chainId) throw new Error(`The node reports chain ${chainId}, not the ${target.key} (${target.chainId}). Nothing was signed.`);
  const [nonce, latest, bal] = await Promise.all([
    rpc('eth_getTransactionCount', [account.address, 'pending']),
    rpc('eth_getBlockByNumber', ['latest', false]),
    rpc('eth_getBalance', [account.address, 'latest']),
  ]);
  const baseFee = BigInt(latest?.baseFeePerGas ?? 0);
  const maxFeePerGas = baseFee * 2n + TIP;
  if (value + TRANSFER_GAS * maxFeePerGas > BigInt(bal)) throw new Error(`Not enough ${target.symbol} for the amount plus the network fee.`);
  if (net !== target) throw new Error('The network changed while preparing the transfer. Nothing was signed.');

  const tx = pq.signTx(
    { chainId, nonce: BigInt(nonce), maxPriorityFeePerGas: TIP, maxFeePerGas, gasLimit: TRANSFER_GAS, to: pq.fromHex(recipient.slice(2).toLowerCase()), value, data: new Uint8Array(0) },
    account.key,
  );
  const hash: string = await rpc('eth_sendRawTransaction', ['0x' + pq.toHex(pq.encodeTx(tx))]);
  return hash;
});

handle('tx:receipt', async (hash: unknown) => {
  if (typeof hash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error('Invalid hash.');
  const r = await rpc('eth_getTransactionReceipt', [hash]);
  return r ? { status: r.status === '0x1' ? 'success' : 'failed', block: BigInt(r.blockNumber).toString() } : null;
});

handle('faucet:request', async () => {
  const account = requireUnlocked();
  let res: Response;
  try {
    res = await fetch(net.faucet, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address: account.address }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error('The faucet is not reachable.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'The faucet did not answer.');
  return { hash: String(body.hash), amount: String(body.amount) };
});

// ---------- Elysium ($PAL) ----------
// A separate ECDSA account on a live network where tokens have real value. Every send
// re-checks the chain ID, estimates gas on the node and refuses if HYPE cannot cover the fee.

const ELY_EP = { rpc: ELYSIUM.rpc, name: 'Elysium RPC', key: 'elysium' };
const ely = (method: string, params: unknown[] = []) => rpc(method, params, ELY_EP);
const word = (hex: string) => BigInt(hex === '0x' ? 0 : hex);

async function elyMaxFee(): Promise<bigint> {
  const latest = await ely('eth_getBlockByNumber', ['latest', false]);
  // Arbitrum Orbit chains ignore the priority fee; pay none and leave headroom on the base fee.
  return BigInt(latest?.baseFeePerGas ?? 0) * 2n;
}

handle('ely:info', async () => {
  const account = requireUnlocked();
  const a = account.ely.address;
  const [chainId, hype, pal, maxFee] = await Promise.all([
    ely('eth_chainId'),
    ely('eth_getBalance', [a, 'latest']),
    ely('eth_call', [{ to: PAL_TOKEN.address, data: erc20BalanceOf(a) }, 'latest']),
    elyMaxFee(),
  ]);
  return {
    address: a,
    chainId: BigInt(chainId).toString(),
    expectedChainId: ELYSIUM.chainId.toString(),
    hype: BigInt(hype).toString(),
    pal: word(pal).toString(),
    maxFeePerGas: maxFee.toString(),
    token: PAL_TOKEN.address,
  };
});

handle('ely:send', async (asset: unknown, to: unknown, amountWei: unknown) => {
  const account = requireUnlocked();
  if (asset !== 'PAL' && asset !== 'HYPE') throw new Error('Unknown asset.');
  const recipient = String(to ?? '').trim();
  if (!isValidAddress(recipient)) throw new Error('The recipient is not a valid 0x address (check the capital letters).');
  if (recipient.toLowerCase() === PAL_TOKEN.address) throw new Error('That is the token contract. Tokens sent there are lost.');
  if (recipient.toLowerCase() === account.ely.address.toLowerCase()) throw new Error('That is your own Elysium address.');
  if (typeof amountWei !== 'string' || !/^\d{1,40}$/.test(amountWei)) throw new Error('Invalid amount.');
  const amount = BigInt(amountWei);
  if (amount === 0n) throw new Error('Enter an amount above zero.');

  const chainId = BigInt(await ely('eth_chainId'));
  if (chainId !== ELYSIUM.chainId) throw new Error(`The Elysium RPC reports chain ${chainId}, not ${ELYSIUM.chainId}. Nothing was signed.`);
  const from = account.ely.address;
  const call = asset === 'PAL'
    ? { to: PAL_TOKEN.address, value: 0n, data: erc20Transfer(recipient, amount) }
    : { to: recipient, value: amount, data: new Uint8Array(0) };
  const [nonce, hype, pal, maxFeePerGas] = await Promise.all([
    ely('eth_getTransactionCount', [from, 'pending']),
    ely('eth_getBalance', [from, 'latest']),
    asset === 'PAL' ? ely('eth_call', [{ to: PAL_TOKEN.address, data: erc20BalanceOf(from) }, 'latest']) : Promise.resolve('0x0'),
    elyMaxFee(),
  ]);
  if (asset === 'PAL' && word(pal) < amount) throw new Error('Not enough PAL.');
  // eth_estimateGas also fails here if the token would reject the transfer.
  const estimate = BigInt(await ely('eth_estimateGas', [{ from, to: call.to, value: '0x' + call.value.toString(16), data: '0x' + pq.toHex(call.data) }]));
  const gasLimit = (estimate * 12n) / 10n;
  if (call.value + gasLimit * maxFeePerGas > BigInt(hype)) throw new Error(`Not enough HYPE for the network fee${asset === 'HYPE' ? ' plus the amount' : ''}.`);

  const { raw } = signEip1559(
    { chainId, nonce: BigInt(nonce), maxPriorityFeePerGas: 0n, maxFeePerGas, gasLimit, to: call.to, value: call.value, data: call.data },
    account.ely.secretKey,
  );
  const hash: string = await ely('eth_sendRawTransaction', [raw]);
  return hash;
});

handle('ely:receipt', async (hash: unknown) => {
  if (typeof hash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error('Invalid hash.');
  const r = await ely('eth_getTransactionReceipt', [hash]);
  return r ? { status: r.status === '0x1' ? 'success' : 'failed', block: BigInt(r.blockNumber).toString() } : null;
});

// The Elysium private key, for importing the account into MetaMask or Rabby. Needs the password.
handle('ely:exportKey', async (password: unknown) => {
  const ks = readKeystore();
  if (!ks) throw new Error('No wallet on this computer.');
  requireUnlocked();
  const seed = await decryptSeed(ks, String(password ?? ''));
  const acct = ecAccountFromSeed(seed);
  seed.fill(0);
  const hex = '0x' + pq.toHex(acct.secretKey);
  acct.secretKey.fill(0);
  return hex;
});

handle('open:elysium', (kind: unknown, id: unknown) => {
  const ok = (kind === 'tx' && typeof id === 'string' && /^0x[0-9a-fA-F]{64}$/.test(id)) || (kind === 'address' && typeof id === 'string' && /^0x[0-9a-fA-F]{40}$/.test(id));
  if (!ok) throw new Error('Nothing to open.');
  return shell.openExternal(`${ELYSIUM.explorer}/${kind}/${id}`);
});

handle('clipboard:write', (text: unknown) => {
  if (typeof text !== 'string' || text.length > 200) throw new Error('Nothing to copy.');
  clipboard.writeText(text);
});

handle('open:site', (path: unknown) => {
  const p = typeof path === 'string' && /^\/[a-z0-9/_-]*$/i.test(path) ? path : '/';
  return shell.openExternal(`${SITE}${p}`);
});

// Opens a transaction or an address on the current network's explorer.
handle('open:explorer', (kind: unknown, id: unknown) => {
  const ok = (kind === 'tx' && typeof id === 'string' && /^0x[0-9a-fA-F]{64}$/.test(id)) || (kind === 'address' && typeof id === 'string' && /^0x[0-9a-fA-F]{40}$/.test(id));
  if (!ok) throw new Error('Nothing to open.');
  return shell.openExternal(`${net.explorer}/${kind}/${id}`);
});

function createWindow() {
  win = new BrowserWindow({
    width: 1040,
    height: 760,
    minWidth: 420,
    minHeight: 560,
    backgroundColor: '#000000',
    title: 'Pallas Wallet',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.once('ready-to-show', () => win?.show());
  win.on('closed', () => (win = null));
  win.loadFile(join(__dirname, 'index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.on('web-contents-created', (_e, contents) => {
    contents.on('will-attach-webview', (e) => e.preventDefault());
  });
  app.whenReady().then(() => {
    net = readNet();
    // macOS needs an Edit menu for copy and paste; Windows and Linux work without one.
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]) : null);
    createWindow();
    app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
  });
  app.on('window-all-closed', () => {
    lock();
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('before-quit', () => lock());
}
