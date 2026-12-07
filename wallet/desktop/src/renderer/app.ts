// Window UI. It holds no keys: every action goes through window.pallas (preload.ts)
// to the main process, which signs and talks to the network.

type NetInfo = { key: string; name: string; chainId: string; symbol: string; explorer: string };
type Info = { network: string; chainId: string; block: string; baseFee: string; balance: string; nonce: string; transferGas: string; tip: string };
type Activity = { net: string; hash: string; label: string; status: 'pending' | 'success' | 'failed'; block?: string };
type Api = {
  status(): Promise<{ exists: boolean; unlocked: boolean; address: string | null; site: string; network: NetInfo }>;
  networks(): Promise<NetInfo[]>;
  setNetwork(key: string): Promise<NetInfo>;
  openExplorer(kind: 'tx' | 'address', id: string): Promise<void>;
  newSeed(): Promise<string>;
  create(seedHex: string, password: string): Promise<string>;
  unlock(password: string): Promise<string>;
  lock(): Promise<void>;
  revealSeed(password: string): Promise<string>;
  remove(): Promise<void>;
  chainInfo(): Promise<Info>;
  send(to: string, valueWei: string): Promise<string>;
  receipt(hash: string): Promise<{ status: 'success' | 'failed'; block: string } | null>;
  faucet(): Promise<{ hash: string; amount: string }>;
  copy(text: string): Promise<void>;
  openSite(path: string): Promise<void>;
  onLocked(fn: () => void): void;
  elyInfo(): Promise<ElyInfo>;
  elySend(asset: 'PAL' | 'HYPE', to: string, amountWei: string): Promise<string>;
  elyReceipt(hash: string): Promise<{ status: 'success' | 'failed'; block: string } | null>;
  elyExportKey(password: string): Promise<string>;
  openElysium(kind: 'tx' | 'address', id: string): Promise<void>;
};

const api = (window as unknown as { pallas: Api }).pallas;
const WEI = 10n ** 18n;

// ---------- helpers ----------

type Child = Node | string | null | false | undefined;
function h(tag: string, attrs: Record<string, unknown> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = String(v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

function formatPal(wei: bigint, maxDecimals = 6): string {
  const whole = wei / WEI;
  const frac = (wei % WEI).toString().padStart(18, '0').slice(0, maxDecimals).replace(/0+$/, '');
  return `${whole.toLocaleString('en-US')}${frac ? '.' + frac : ''}`;
}

function parsePal(text: string): bigint | null {
  const m = text.trim().match(/^(\d+)(?:\.(\d{0,18}))?$/);
  if (!m) return null;
  return BigInt(m[1] ?? '0') * WEI + BigInt((m[2] ?? '').padEnd(18, '0') || '0');
}

const short = (hex: string) => `${hex.slice(0, 10)}…${hex.slice(-8)}`;
const app = document.getElementById('app')!;
const netState = document.getElementById('net-state')!;
const netSwitch = document.getElementById('net-switch')!;

function mount(...nodes: Node[]) {
  app.replaceChildren(h('div', { class: 'wrap' }, ...nodes));
  (app.querySelector('input') as HTMLInputElement | null)?.focus();
}

function msgEl() {
  return h('p', { class: 'msg', role: 'status' });
}
function say(el: HTMLElement, ok: boolean, text: string) {
  el.className = `msg ${ok ? 'ok' : 'err'}`;
  el.textContent = text;
}

async function busy(btn: HTMLButtonElement, label: string, fn: () => Promise<void>) {
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = label;
  try {
    await fn();
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}

// ---------- state ----------

let net: NetInfo = { key: 'testnet', name: 'Public testnet', chainId: '382910', symbol: 'tPAL', explorer: 'https://testnet.pallas.re' };
let nets: NetInfo[] = [];
let info: Info | null = null;
let address: string | null = null;
let activity: Activity[] = [];
let pollTimer: number | null = null;
let onInfo: (() => void) | null = null;

async function refresh() {
  try {
    const asked = net.key;
    const next = await api.chainInfo();
    if (next.network !== net.key || asked !== net.key) return; // the network changed meanwhile
    info = next;
    const onNet = onRightChain();
    netState.textContent = onNet ? `Connected · block ${info.block}` : `Wrong chain (${info.chainId})`;
    netState.className = onNet ? 'ok' : 'err';
  } catch {
    info = null;
    netState.textContent = 'Not connected';
    netState.className = 'muted';
  }
  onInfo?.();
  for (const a of activity.filter((x) => x.status === 'pending' && x.net === net.key)) {
    try {
      const r = await api.receipt(a.hash);
      if (r) {
        a.status = r.status;
        a.block = r.block;
        onInfo?.();
      }
    } catch {}
  }
}

const onRightChain = () => info?.network === net.key && info?.chainId === net.chainId;

// Testnet / devnet switch in the title bar. Same account on both: the address
// comes from the key, not from the network.
function drawSwitch() {
  netSwitch.replaceChildren(
    ...nets.map((n) =>
      h('button', {
        class: n.key === net.key ? 'seg on' : 'seg',
        'aria-pressed': String(n.key === net.key),
        title: `${n.name} · chain ${n.chainId}`,
        onclick: () => switchNet(n.key),
      }, n.key === 'testnet' ? 'Testnet' : 'Devnet'),
    ),
    h('span', { class: 'muted' }, `chain ${net.chainId}`),
  );
}

async function switchNet(key: string) {
  if (key === net.key) return;
  net = await api.setNetwork(key);
  info = null;
  netState.textContent = 'Connecting…';
  netState.className = 'muted';
  drawSwitch();
  if (onInfo) home(); // redraw labels and balance for the new network
  refresh();
}

function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  refresh();
  pollTimer = window.setInterval(refresh, 5000);
}

// ---------- screens ----------

function welcome() {
  onInfo = null;
  const msg = msgEl();
  const seedInput = h('input', { placeholder: '128 hex characters', spellcheck: 'false', autocomplete: 'off' }) as HTMLInputElement;
  mount(
    h('div', { class: 'wrap narrow' },
      h('h1', {}, 'Pallas Wallet'),
      h('p', {}, 'A desktop wallet for the Pallas testnet and devnet. Keys are ML-DSA-65, derived from a 64-byte recovery seed, encrypted with your password and stored only on this computer.'),
      h('div', { class: 'panel' },
        h('h2', {}, 'New wallet'),
        h('p', { class: 'small' }, 'Generates a fresh recovery seed. You will see it once before choosing a password.'),
        h('div', {}, h('button', { class: 'btn primary', onclick: async () => backup(await api.newSeed()) }, 'Create wallet')),
        h('div', { class: 'field divider' },
          'Restore from a recovery seed',
          h('div', { class: 'row' }, seedInput,
            h('button', {
              class: 'btn ghost',
              onclick: () => {
                const hex = seedInput.value.trim().toLowerCase().replace(/^0x/, '');
                if (!/^[0-9a-f]{128}$/.test(hex)) return say(msg, false, 'A recovery seed is 128 hex characters (64 bytes).');
                setPassword(hex, 'Restore');
              },
            }, 'Restore')),
        ),
        msg,
      ),
    ),
  );
}

function backup(seedHex: string) {
  const confirm = h('input', { type: 'checkbox', id: 'saved' }) as HTMLInputElement;
  const next = h('button', { class: 'btn primary', disabled: true, onclick: () => setPassword(seedHex, 'Create') }, 'Continue') as HTMLButtonElement;
  confirm.addEventListener('change', () => (next.disabled = !confirm.checked));
  mount(
    h('div', { class: 'wrap narrow' },
      h('h1', {}, 'Write down your recovery seed'),
      h('p', {}, 'This seed is the wallet. Anyone who has it controls the account, and without it a forgotten password cannot be recovered.'),
      h('div', { class: 'panel' },
        h('div', { class: 'seed mono' }, seedHex),
        h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => api.copy(seedHex) }, 'Copy')),
        h('label', { class: 'check', for: 'saved' }, confirm, 'I have saved the recovery seed somewhere safe and offline.'),
        h('div', { class: 'row' }, next, h('button', { class: 'btn ghost', onclick: welcome }, 'Back')),
      ),
    ),
  );
}

function setPassword(seedHex: string, verb: string) {
  const msg = msgEl();
  const pw1 = h('input', { type: 'password', autocomplete: 'new-password' }) as HTMLInputElement;
  const pw2 = h('input', { type: 'password', autocomplete: 'new-password' }) as HTMLInputElement;
  const go = h('button', { class: 'btn primary', type: 'submit' }, `${verb} wallet`) as HTMLButtonElement;
  const form = h('form', { class: 'panel' },
    h('label', { class: 'field' }, 'Password (at least 8 characters)', pw1),
    h('label', { class: 'field' }, 'Repeat password', pw2),
    h('div', { class: 'row' }, go, h('button', { class: 'btn ghost', type: 'button', onclick: welcome }, 'Cancel')),
    msg,
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (pw1.value.length < 8) return say(msg, false, 'The password needs at least 8 characters.');
    if (pw1.value !== pw2.value) return say(msg, false, 'The passwords do not match.');
    busy(go, 'Encrypting…', async () => {
      try {
        address = await api.create(seedHex, pw1.value);
        activity = [];
        home();
      } catch (err) {
        say(msg, false, (err as Error).message);
      }
    });
  });
  mount(
    h('div', { class: 'wrap narrow' },
      h('h1', {}, 'Choose a password'),
      h('p', {}, 'It encrypts the seed on this computer (scrypt and AES-256-GCM). You need it to unlock the wallet and to show the seed again.'),
      form,
    ),
  );
}

function unlockScreen(addr: string | null) {
  onInfo = null;
  const msg = msgEl();
  const pw = h('input', { type: 'password', autocomplete: 'current-password' }) as HTMLInputElement;
  const go = h('button', { class: 'btn primary', type: 'submit' }, 'Unlock') as HTMLButtonElement;
  const form = h('form', { class: 'panel' },
    addr ? h('div', { class: 'field' }, 'Account', h('span', { class: 'mono small', style: 'color: var(--starlight)' }, addr)) : null,
    h('label', { class: 'field' }, 'Password', pw),
    h('div', { class: 'row between' }, go, h('button', { class: 'link', type: 'button', onclick: removeScreen }, 'Forgot the password?')),
    msg,
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(go, 'Unlocking…', async () => {
      try {
        address = await api.unlock(pw.value);
        home();
      } catch (err) {
        pw.value = '';
        say(msg, false, (err as Error).message);
      }
    });
  });
  mount(h('div', { class: 'wrap narrow' }, h('h1', {}, 'Unlock your wallet'), form));
}

function removeScreen() {
  onInfo = null;
  const typed = h('input', { placeholder: 'remove', autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
  const go = h('button', { class: 'btn ghost', disabled: true }, 'Remove wallet from this computer') as HTMLButtonElement;
  typed.addEventListener('input', () => (go.disabled = typed.value.trim() !== 'remove'));
  go.addEventListener('click', async () => {
    await api.remove();
    address = null;
    activity = [];
    welcome();
  });
  mount(
    h('div', { class: 'wrap narrow' },
      h('h1', {}, 'Remove this wallet'),
      h('p', {}, 'This deletes the encrypted keystore from this computer. The account itself is not affected; restore it any time with its recovery seed. Without the seed, the funds are gone for good.'),
      h('div', { class: 'panel' },
        h('label', { class: 'field' }, 'Type "remove" to confirm', typed),
        h('div', { class: 'row' }, go, h('button', { class: 'btn ghost', onclick: boot }, 'Cancel')),
      ),
    ),
  );
}

function home() {
  const msg = msgEl();
  const balanceEl = h('span', { class: 'balance' }, '—');
  const feeEl = h('span', {}, '—');
  const activityPanel = h('div', { class: 'panel' });
  const seedBox = h('div', { class: 'grid' });

  const sym = net.symbol;
  let faucetBusy = false;
  const faucetBtn = h('button', { class: 'btn ghost' }, `Get 5 ${sym} from the faucet`) as HTMLButtonElement;
  faucetBtn.addEventListener('click', () => {
    faucetBusy = true;
    const from = net.key;
    busy(faucetBtn, 'Requesting…', async () => {
      try {
        const r = await api.faucet();
        activity.unshift({ net: from, hash: r.hash, label: `Faucet: received ${r.amount} ${sym}`, status: 'pending' });
        say(msg, true, `5 ${sym} is on its way from the ${from} faucet. It arrives with the next block.`);
      } catch (err) {
        say(msg, false, (err as Error).message);
      }
    }).finally(() => {
      faucetBusy = false;
      draw();
    });
  });

  const seedBtn = h('button', { class: 'btn ghost' }, 'Show recovery seed') as HTMLButtonElement;
  seedBtn.addEventListener('click', () => {
    if (seedBox.childElementCount) return seedBox.replaceChildren();
    const pw = h('input', { type: 'password', placeholder: 'Password' }) as HTMLInputElement;
    const f = h('form', { class: 'row' }, pw, h('button', { class: 'btn ghost', type: 'submit' }, 'Show'));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const seed = await api.revealSeed(pw.value);
        seedBox.replaceChildren(
          h('div', { class: 'seed' }, h('p', { class: 'small muted' }, 'Recovery seed. Anyone with it controls this account.'), h('span', { class: 'mono' }, seed)),
        );
      } catch (err) {
        pw.value = '';
        say(msg, false, (err as Error).message);
      }
    });
    seedBox.replaceChildren(f);
    pw.focus();
  });

  const to = h('input', { placeholder: '0x…', spellcheck: 'false', autocomplete: 'off' }) as HTMLInputElement;
  const amount = h('input', { placeholder: '1.5', inputmode: 'decimal', autocomplete: 'off' }) as HTMLInputElement;
  const sendBtn = h('button', { class: 'btn primary', type: 'submit' }, 'Review') as HTMLButtonElement;
  const confirmBox = h('div', { class: 'grid' });
  const sendForm = h('form', { class: 'panel' },
    h('h2', {}, `Send ${sym}`),
    h('label', { class: 'field' }, 'Recipient', to),
    h('label', { class: 'field' }, `Amount (${sym})`, amount),
    h('p', { class: 'small muted' }, 'Signed on this computer with ML-DSA-65 as a type-0x50 transaction (about 5.3 KB). Network fee: up to ', feeEl, ` ${sym}.`),
    h('div', {}, sendBtn),
    confirmBox,
  );
  const clearConfirm = () => confirmBox.replaceChildren();
  to.addEventListener('input', clearConfirm);
  amount.addEventListener('input', clearConfirm);
  sendForm.addEventListener('submit', (e) => {
    e.preventDefault();
    msg.textContent = '';
    const recipient = to.value.trim();
    const value = parsePal(amount.value);
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) return say(msg, false, 'The recipient must be a 0x address of 40 hex characters.');
    if (value === null || value === 0n) return say(msg, false, `Enter an amount in ${sym}, for example 1.5.`);
    if (recipient.toLowerCase() === address?.toLowerCase()) return say(msg, false, 'That is your own address.');
    if (info) {
      const maxCost = value + BigInt(info.transferGas) * (BigInt(info.baseFee) * 2n + BigInt(info.tip));
      if (maxCost > BigInt(info.balance)) return say(msg, false, `Not enough ${sym} for the amount plus the network fee.`);
    }
    const go = h('button', { class: 'btn primary', type: 'button' }, 'Sign and send') as HTMLButtonElement;
    go.addEventListener('click', () =>
      busy(go, 'Signing…', async () => {
        try {
          const from = net.key;
          const hash = await api.send(recipient, value.toString());
          activity.unshift({ net: from, hash, label: `Sent ${formatPal(value)} ${sym} to ${short(recipient)}`, status: 'pending' });
          say(msg, true, `Submitted ${short(hash)}. It confirms in the next mined block.`);
          amount.value = '';
          clearConfirm();
          draw();
          refresh();
        } catch (err) {
          say(msg, false, (err as Error).message);
        }
      }),
    );
    confirmBox.replaceChildren(
      h('div', { class: 'seed grid', style: 'display:grid;gap:10px' },
        h('p', {}, `Send ${formatPal(value, 18)} ${sym} on the ${net.key} to`),
        h('span', { class: 'mono' }, recipient),
        h('div', { class: 'row' }, go, h('button', { class: 'btn ghost', type: 'button', onclick: clearConfirm }, 'Cancel')),
      ),
    );
  });

  function draw() {
    const onNet = onRightChain();
    balanceEl.textContent = info && onNet ? `${formatPal(BigInt(info.balance))} ${sym}` : `— ${sym}`;
    feeEl.textContent = info ? formatPal(BigInt(info.transferGas) * (BigInt(info.baseFee) * 2n + BigInt(info.tip)), 8) : '—';
    faucetBtn.disabled = !onNet || faucetBusy;
    sendBtn.disabled = !onNet;
    const mine = activity.filter((a) => a.net === net.key);
    if (mine.length === 0) {
      activityPanel.replaceChildren(h('h2', {}, 'Activity'), h('p', { class: 'small muted' }, 'Transfers and faucet payments from this session appear here.'));
    } else {
      activityPanel.replaceChildren(
        h('h2', {}, 'Activity'),
        h('ul', { class: 'activity' },
          ...mine.slice(0, 20).map((a) =>
            h('li', {},
              h('span', {}, a.label),
              h('span', { class: 'meta' },
                h('button', { class: 'link mono', title: 'Open in the explorer', onclick: () => api.openExplorer('tx', a.hash) }, short(a.hash)),
                h('span', { class: a.status === 'success' ? 'ok' : a.status === 'failed' ? 'err' : '' },
                  a.status === 'pending' ? 'pending' : a.status === 'success' ? `confirmed · block ${a.block}` : 'failed'),
              ),
            ),
          ),
        ),
      );
    }
  }

  onInfo = draw;
  mount(
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' },
        h('div', { class: 'row between' },
          h('h2', {}, `Your ${net.key} account`),
          h('span', { class: 'row' },
            h('button', { class: 'link', onclick: async () => { await api.lock(); } }, 'Lock'),
            h('button', { class: 'link', onclick: removeScreen }, 'Remove'),
          ),
        ),
        h('div', { class: 'field' }, 'Balance', balanceEl),
        h('div', { class: 'field' }, 'Address',
          h('span', { class: 'row' }, h('span', { class: 'mono', style: 'color: var(--starlight)' }, address ?? ''),
            h('button', { class: 'link', onclick: () => address && api.copy(address) }, 'Copy'),
            h('button', { class: 'link', onclick: () => address && api.openExplorer('address', address) }, 'Explorer'))),
        h('div', { class: 'row' }, faucetBtn, seedBtn),
        seedBox,
      ),
      sendForm,
    ),
    msg,
    activityPanel,
    elysiumPanel(msg),
  );
  draw();
  refresh();
}

// ---------- Elysium ($PAL) ----------
// A second account on Kinetiq's Elysium L2 for $PAL. Unlike the Pallas account it signs
// with ECDSA and moves tokens that have real value, so the panel says so up front.

type ElyInfo = { address: string; chainId: string; expectedChainId: string; hype: string; pal: string; maxFeePerGas: string; token: string };
const ELY_TRANSFER_GAS = 120_000n; // rough upper bound for the fee hint; the main process estimates the real figure

function elysiumPanel(msg: HTMLElement): HTMLElement {
  let ely: ElyInfo | null = null;
  let failed = '';
  const palEl = h('span', { class: 'balance' }, '— PAL');
  const hypeEl = h('span', {}, '— HYPE');
  const addrEl = h('span', { class: 'mono', style: 'color: var(--starlight)' }, '…');
  const stateEl = h('span', { class: 'small muted' }, 'Connecting to Elysium…');
  const feeEl = h('span', {}, '—');
  const list = h('ul', { class: 'activity' });
  const keyBox = h('div', { class: 'grid' });

  const asset = h('select', {},
    h('option', { value: 'PAL' }, 'PAL'),
    h('option', { value: 'HYPE' }, 'HYPE (gas)'),
  ) as HTMLSelectElement;
  const to = h('input', { placeholder: '0x… (Elysium address)', spellcheck: 'false', autocomplete: 'off' }) as HTMLInputElement;
  const amount = h('input', { placeholder: '100', inputmode: 'decimal', autocomplete: 'off' }) as HTMLInputElement;
  const review = h('button', { class: 'btn primary', type: 'submit' }, 'Review') as HTMLButtonElement;
  const maxBtn = h('button', { class: 'link', type: 'button' }, 'Max') as HTMLButtonElement;
  const confirmBox = h('div', { class: 'grid' });
  const clearConfirm = () => confirmBox.replaceChildren();
  [asset, to, amount].forEach((el) => el.addEventListener('input', clearConfirm));
  maxBtn.addEventListener('click', () => {
    if (!ely) return;
    // Max is offered for PAL only; HYPE has to keep enough back for the fee.
    if (asset.value === 'PAL') amount.value = formatPal(BigInt(ely.pal), 18);
    clearConfirm();
  });

  const form = h('form', { class: 'stack' },
    h('label', { class: 'field asset' }, 'Asset', asset),
    h('label', { class: 'field' }, 'Recipient', to),
    h('label', { class: 'field' }, h('span', { class: 'row between' }, 'Amount', maxBtn), amount),
    h('p', { class: 'small muted' }, 'Signed on this computer with ECDSA as an EIP-1559 transaction. Network fee in HYPE: about ', feeEl, ' HYPE, estimated again before signing.'),
    h('div', {}, review),
    confirmBox,
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    msg.textContent = '';
    const sym = asset.value as 'PAL' | 'HYPE';
    const recipient = to.value.trim();
    const value = parsePal(amount.value);
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) return say(msg, false, 'The recipient must be a 0x address of 40 hex characters.');
    if (value === null || value === 0n) return say(msg, false, `Enter an amount in ${sym}.`);
    if (ely && recipient.toLowerCase() === ely.address.toLowerCase()) return say(msg, false, 'That is your own Elysium address.');
    if (ely && sym === 'PAL' && value > BigInt(ely.pal)) return say(msg, false, 'Not enough PAL.');
    if (ely && BigInt(ely.hype) === 0n) return say(msg, false, 'This account has no HYPE. Every Elysium transaction pays its fee in HYPE; send a little HYPE to this address first.');
    const go = h('button', { class: 'btn primary', type: 'button' }, 'Sign and send') as HTMLButtonElement;
    go.addEventListener('click', () =>
      busy(go, 'Signing…', async () => {
        try {
          const hash = await api.elySend(sym, recipient, value.toString());
          activity.unshift({ net: 'elysium', hash, label: `Sent ${formatPal(value)} ${sym} to ${short(recipient)}`, status: 'pending' });
          say(msg, true, `Submitted on Elysium: ${short(hash)}.`);
          amount.value = '';
          clearConfirm();
          drawList();
          poll();
        } catch (err) {
          say(msg, false, (err as Error).message);
        }
      }),
    );
    confirmBox.replaceChildren(
      h('div', { class: 'seed grid', style: 'display:grid;gap:10px' },
        h('p', {}, `Send ${formatPal(value, 18)} ${sym} on Elysium (chain 99901) to`),
        h('span', { class: 'mono' }, recipient),
        h('p', { class: 'small err' }, 'Real tokens. A transfer cannot be undone. Check the address character by character.'),
        h('div', { class: 'row' }, go, h('button', { class: 'btn ghost', type: 'button', onclick: clearConfirm }, 'Cancel')),
      ),
    );
  });

  const keyBtn = h('button', { class: 'btn ghost' }, 'Export key for MetaMask') as HTMLButtonElement;
  keyBtn.addEventListener('click', () => {
    if (keyBox.childElementCount) return keyBox.replaceChildren();
    const pw = h('input', { type: 'password', placeholder: 'Password' }) as HTMLInputElement;
    const f = h('form', { class: 'row' }, pw, h('button', { class: 'btn ghost', type: 'submit' }, 'Show'));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const key = await api.elyExportKey(pw.value);
        keyBox.replaceChildren(
          h('div', { class: 'seed' },
            h('p', { class: 'small muted' }, 'Elysium private key. Anyone with it can take this account\'s PAL and HYPE. Import it in MetaMask or Rabby under "Import account". The recovery seed restores it as well.'),
            h('span', { class: 'mono' }, key),
            h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => api.copy(key) }, 'Copy'), h('button', { class: 'link', onclick: () => keyBox.replaceChildren() }, 'Hide')),
          ),
        );
      } catch (err) {
        pw.value = '';
        say(msg, false, (err as Error).message);
      }
    });
    keyBox.replaceChildren(f);
    pw.focus();
  });

  function drawList() {
    const mine = activity.filter((a) => a.net === 'elysium');
    list.replaceChildren(
      ...mine.slice(0, 10).map((a) =>
        h('li', {},
          h('span', {}, a.label),
          h('span', { class: 'meta' },
            h('button', { class: 'link mono', title: 'Open in the Elysium explorer', onclick: () => api.openElysium('tx', a.hash) }, short(a.hash)),
            h('span', { class: a.status === 'success' ? 'ok' : a.status === 'failed' ? 'err' : '' },
              a.status === 'pending' ? 'pending' : a.status === 'success' ? `confirmed · block ${a.block}` : 'failed'),
          ),
        ),
      ),
    );
  }

  function draw() {
    const ok = !!ely && ely.chainId === ely.expectedChainId;
    if (ely) addrEl.textContent = ely.address;
    palEl.textContent = ok && ely ? `${formatPal(BigInt(ely.pal))} PAL` : '— PAL';
    hypeEl.textContent = ok && ely ? `${formatPal(BigInt(ely.hype), 8)} HYPE` : '— HYPE';
    feeEl.textContent = ely ? formatPal(ELY_TRANSFER_GAS * BigInt(ely.maxFeePerGas), 8) : '—';
    stateEl.textContent = failed ? failed : !ely ? 'Connecting to Elysium…' : ok ? 'Connected · Elysium mainnet, chain 99901' : `Wrong chain (${ely.chainId})`;
    stateEl.className = `small ${failed || (ely && !ok) ? 'err' : ely ? 'ok' : 'muted'}`;
    review.disabled = !ok;
  }

  const panel = h('div', { class: 'panel' },
    h('div', { class: 'row between' }, h('h2', {}, 'Elysium · $PAL'), stateEl),
    h('p', { class: 'small err' }, 'Live network with real value. This account uses an ECDSA key, which is not post-quantum, and this wallet has not been audited. Keep only small amounts here.'),
    h('div', { class: 'grid2' },
      h('div', { class: 'stack' },
        h('div', { class: 'field' }, 'PAL balance', palEl),
        h('div', { class: 'field' }, 'Gas balance', hypeEl),
        h('div', { class: 'field' }, 'Elysium address',
          h('span', { class: 'row' }, addrEl,
            h('button', { class: 'link', onclick: () => ely && api.copy(ely.address) }, 'Copy'),
            h('button', { class: 'link', onclick: () => ely && api.openElysium('address', ely.address) }, 'Explorer'))),
        h('p', { class: 'small muted' }, 'Different from your Pallas address. Receive PAL and HYPE on Elysium here. Token: ',
          h('span', { class: 'mono' }, short('0xac0f97f99169a5c3bf332d304f173bd3202dfb20'))),
        h('div', { class: 'row' }, keyBtn),
        keyBox,
      ),
      form,
    ),
    list,
  );

  let timer: number | null = null;
  async function poll() {
    if (!document.body.contains(panel)) { if (timer) clearInterval(timer); return; }
    try {
      ely = await api.elyInfo();
      failed = '';
    } catch (err) {
      failed = (err as Error).message;
    }
    draw();
    for (const a of activity.filter((x) => x.status === 'pending' && x.net === 'elysium')) {
      try {
        const r = await api.elyReceipt(a.hash);
        if (r) { a.status = r.status; a.block = r.block; drawList(); }
      } catch {}
    }
  }
  draw();
  drawList();
  setTimeout(poll, 0);
  timer = window.setInterval(poll, 10_000);
  return panel;
}

async function boot() {
  const s = await api.status();
  address = s.address;
  net = s.network;
  drawSwitch();
  if (!s.exists) welcome();
  else if (!s.unlocked) unlockScreen(s.address);
  else home();
}

api.onLocked(() => {
  activity = [];
  boot();
});
document.querySelectorAll<HTMLButtonElement>('[data-site]').forEach((b) => b.addEventListener('click', () => api.openSite(b.dataset.site ?? '/')));
api.networks().then((list) => {
  nets = list;
  drawSwitch();
});
startPolling();
boot();
