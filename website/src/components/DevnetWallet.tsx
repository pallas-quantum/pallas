'use client';

// A browser wallet for the public Pallas testnet (382910) and devnet (3829100). Keys are
// ML-DSA-65, derived from a 64-byte seed kept in this browser's storage, and
// transactions are signed here; the site's /api/<net> proxy only relays them.
// It refuses to sign when the node reports a chain other than the one selected.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Droplets, KeyRound, RefreshCw, Send } from 'lucide-react';
import * as pq from '@/lib/pqtx';
import { formatAet } from '@/lib/format';
import { SITE } from '@/lib/site';
import { NETWORKS } from '@/lib/networks';

type Net = 'testnet' | 'devnet';
const NETS: Record<Net, { label: string; chainId: bigint; symbol: string; explorer: string }> = {
  testnet: { label: 'Public testnet', chainId: BigInt(NETWORKS.testnet.chainId), symbol: NETWORKS.testnet.symbol, explorer: NETWORKS.testnet.explorerUrl },
  devnet: { label: 'Public devnet', chainId: BigInt(NETWORKS.devnet.chainId), symbol: NETWORKS.devnet.symbol, explorer: SITE.explorerUrl },
};
const SEED_KEY = 'pallas-devnet-seed';
const WEI = 10n ** 18n;
const TIP = 1_000_000_000n; // 1 gwei
const TRANSFER_GAS = 60_000n; // a plain type-0x50 transfer uses 45,044

type Account = { seedHex: string; key: pq.KeyPair; address: string };
type Chain = { chainId: bigint; block: bigint; balance: bigint; nonce: bigint; baseFee: bigint };
type Activity = { hash: string; label: string; status: 'pending' | 'success' | 'failed'; block?: bigint };

const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

function accountFromSeed(seedHex: string): Account {
  const key = pq.keyPairFromSeed(pq.deriveKeySeed(pq.fromHex(seedHex), 0));
  return { seedHex, key, address: '0x' + pq.toHex(pq.addressOf(key.publicKey)) };
}

function parsePal(text: string): bigint | null {
  const m = text.trim().match(/^(\d+)(?:\.(\d{0,18}))?$/);
  if (!m) return null;
  return BigInt(m[1] ?? '0') * WEI + BigInt((m[2] ?? '').padEnd(18, '0') || '0');
}

const short = (hex: string) => `${hex.slice(0, 10)}…${hex.slice(-8)}`;
const btn = 'inline-flex items-center gap-2 rounded-[3px] px-4 py-2 text-sm font-medium active:scale-[0.97] disabled:opacity-40';
const btnPrimary = `${btn} bg-marble text-void hover:bg-white`;
const btnGhost = `${btn} border border-rim-strong text-starlight hover:border-mist`;
const input = 'w-full rounded-[3px] border border-rim-strong bg-abyss px-3 py-2 font-mono text-sm text-starlight placeholder:text-dusk focus:border-mist focus:outline-none';
const panel = 'grid content-start gap-5 border border-rim bg-deep/70 p-5';

export function DevnetWallet({ initialNet = 'testnet' }: { initialNet?: Net }) {
  const [net, setNet] = useState<Net>(initialNet);
  const cfg = NETS[net];
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [chain, setChain] = useState<Chain | null>(null);
  const [rpcError, setRpcError] = useState<string | null>(null);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [importText, setImportText] = useState('');
  const [showSeed, setShowSeed] = useState(false);
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const idRef = useRef(0);

  const rpc = useCallback(
    async (method: string, params: unknown[] = []) => {
      const res = await fetch(`/api/${net}/rpc`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: ++idRef.current, method, params }),
      });
      const body = await res.json();
      if (body.error) throw new Error(body.error.message);
      return body.result;
    },
    [net],
  );

  // Restore the saved seed after first paint (key derivation is heavy).
  useEffect(() => {
    const id = setTimeout(() => {
      const seed = store.get(SEED_KEY);
      if (seed && /^[0-9a-f]{128}$/.test(seed)) setAccount(accountFromSeed(seed));
      setReady(true);
    }, 30);
    return () => clearTimeout(id);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [chainId, block, latest] = await Promise.all([rpc('eth_chainId'), rpc('eth_blockNumber'), rpc('eth_getBlockByNumber', ['latest', false])]);
      let balance = 0n;
      let nonce = 0n;
      if (account) {
        const [bal, n] = await Promise.all([rpc('eth_getBalance', [account.address, 'latest']), rpc('eth_getTransactionCount', [account.address, 'pending'])]);
        balance = BigInt(bal);
        nonce = BigInt(n);
      }
      setChain({ chainId: BigInt(chainId), block: BigInt(block), balance, nonce, baseFee: BigInt(latest.baseFeePerGas ?? 0) });
      setRpcError(null);
    } catch {
      setChain(null);
      setRpcError(`The public ${net} is not reachable right now. The page retries every few seconds.`);
    }
  }, [rpc, account]);

  useEffect(() => {
    if (!ready) return;
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [ready, refresh]);

  // Watch pending transactions until they are mined.
  useEffect(() => {
    const pending = activity.filter((a) => a.status === 'pending');
    if (pending.length === 0) return;
    const id = setInterval(async () => {
      for (const a of pending) {
        try {
          const r = await rpc('eth_getTransactionReceipt', [a.hash]);
          if (r) {
            setActivity((list) => list.map((x) => (x.hash === a.hash ? { ...x, status: r.status === '0x1' ? 'success' : 'failed', block: BigInt(r.blockNumber) } : x)));
            refresh();
          }
        } catch {}
      }
    }, 3000);
    return () => clearInterval(id);
  }, [activity, rpc, refresh]);

  function switchNet(n: Net) {
    if (n === net) return;
    setNet(n);
    setChain(null);
    setActivity([]);
    setMessage(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('net', n);
      window.history.replaceState(null, '', url);
    } catch {}
  }

  function createWallet() {
    const seedHex = pq.toHex(crypto.getRandomValues(new Uint8Array(64)));
    store.set(SEED_KEY, seedHex);
    setAccount(accountFromSeed(seedHex));
    setShowSeed(true);
    setActivity([]);
    setMessage(null);
  }

  function importWallet() {
    const hex = importText.trim().toLowerCase().replace(/^0x/, '');
    if (!/^[0-9a-f]{128}$/.test(hex)) {
      setMessage({ ok: false, text: 'A recovery seed is 128 hex characters (64 bytes).' });
      return;
    }
    store.set(SEED_KEY, hex);
    setAccount(accountFromSeed(hex));
    setImportText('');
    setActivity([]);
    setMessage({ ok: true, text: 'Wallet restored.' });
  }

  function forgetWallet() {
    store.set(SEED_KEY, null);
    setAccount(null);
    setShowSeed(false);
    setActivity([]);
    setMessage(null);
  }

  // Sign a transfer locally and submit it. Refuses anything but the selected chain ID.
  async function transfer(key: pq.KeyPair, from: string, toHex: string, value: bigint, label: string) {
    const chainId = BigInt(await rpc('eth_chainId'));
    if (chainId !== cfg.chainId) throw new Error(`The node reports chain ${chainId}, not the ${net} (${cfg.chainId}). Nothing was signed.`);
    const [nonce, latest] = await Promise.all([rpc('eth_getTransactionCount', [from, 'pending']), rpc('eth_getBlockByNumber', ['latest', false])]);
    const baseFee = BigInt(latest.baseFeePerGas ?? 0);
    const tx = pq.signTx(
      { chainId, nonce: BigInt(nonce), maxPriorityFeePerGas: TIP, maxFeePerGas: baseFee * 2n + TIP, gasLimit: TRANSFER_GAS, to: pq.fromHex(toHex.slice(2)), value, data: new Uint8Array(0) },
      key,
    );
    const hash: string = await rpc('eth_sendRawTransaction', ['0x' + pq.toHex(pq.encodeTx(tx))]);
    setActivity((list) => [{ hash, label, status: 'pending' as const }, ...list].slice(0, 12));
    return hash;
  }

  async function onSend() {
    if (!account || !chain) return;
    setMessage(null);
    const recipient = to.trim();
    const value = parsePal(amount);
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) return setMessage({ ok: false, text: 'The recipient must be a 0x address of 40 hex characters.' });
    if (value === null || value === 0n) return setMessage({ ok: false, text: `Enter an amount in ${cfg.symbol}, for example 1.5.` });
    const maxCost = value + TRANSFER_GAS * (chain.baseFee * 2n + TIP);
    if (maxCost > chain.balance) return setMessage({ ok: false, text: `Not enough ${cfg.symbol} for the amount plus the network fee.` });
    setBusy('send');
    try {
      const hash = await transfer(account.key, account.address, recipient.toLowerCase(), value, `Sent ${formatAet(value)} ${cfg.symbol} to ${short(recipient)}`);
      setMessage({ ok: true, text: `Submitted ${short(hash)}. It confirms in the next mined block.` });
      setAmount('');
      refresh();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function onFaucet() {
    if (!account) return;
    setMessage(null);
    setBusy('faucet');
    try {
      const res = await fetch(`/api/${net}/faucet`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: account.address }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'The faucet did not answer.');
      setActivity((list) => [{ hash: body.hash as string, label: `Faucet: received ${body.amount} ${cfg.symbol}`, status: 'pending' as const }, ...list].slice(0, 12));
      setMessage({ ok: true, text: `5 ${cfg.symbol} is on its way from the ${net} faucet. It arrives with the next block.` });
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const onDevnet = chain?.chainId === cfg.chainId;

  return (
    <div className="grid gap-5">
      {/* Network status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-rim bg-deep/70 px-5 py-3 text-sm">
        <span className="flex flex-wrap items-center gap-3">
          <span role="tablist" aria-label="Network" className="inline-flex border border-rim/60 p-0.5">
            {(['testnet', 'devnet'] as Net[]).map((n) => (
              <button
                key={n}
                role="tab"
                aria-selected={net === n}
                onClick={() => switchNet(n)}
                className="px-3 py-1 text-xs capitalize text-dusk hover:text-starlight aria-selected:bg-shelf aria-selected:text-marble"
              >
                {n}
              </button>
            ))}
          </span>
          <span className="text-mist">
            {cfg.label} · chain {cfg.chainId.toString()}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {chain ? (
            <span className={onDevnet ? 'text-ok' : 'text-fault'}>{onDevnet ? `Connected · block ${chain.block}` : `Wrong chain (${chain.chainId})`}</span>
          ) : (
            <span className="text-dusk">{rpcError ? 'Not connected' : 'Connecting…'}</span>
          )}
          <button onClick={refresh} className="text-dusk hover:text-mist" aria-label="Refresh">
            <RefreshCw size={14} />
          </button>
        </span>
      </div>
      {rpcError && <p className="text-sm text-mist">{rpcError}</p>}

      {!ready ? null : !account ? (
        <div className={panel}>
          <h3 className="flex items-center gap-2 font-medium text-starlight">
            <KeyRound size={18} /> Create or restore a Pallas wallet
          </h3>
          <p className="max-w-2xl text-sm text-mist">
            A new wallet is a random 64-byte seed. The ML-DSA-65 key and address are derived from it in this browser, and the seed is saved in this browser only.
          </p>
          <div>
            <button onClick={createWallet} className={btnPrimary}>
              Create wallet
            </button>
          </div>
          <div className="grid gap-2 border-t border-rim/45 pt-5">
            <label className="text-sm text-dusk" htmlFor="dw-import">
              Restore from a recovery seed
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="dw-import" className={input} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="128 hex characters" spellCheck={false} />
              <button onClick={importWallet} className={btnGhost}>
                Restore
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Account */}
          <div className={panel}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-medium text-starlight">Your {net} account</h3>
              <button onClick={forgetWallet} className="text-xs text-dusk hover:text-mist">
                Remove from this browser
              </button>
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-dusk">Balance</span>
              <span className="font-display text-4xl text-marble">{chain ? formatAet(chain.balance) : '—'} {cfg.symbol}</span>
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-dusk">Address</span>
              <span className="break-all font-mono text-sm text-starlight">{account.address}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={onFaucet} disabled={!onDevnet || busy !== null} className={btnGhost}>
                <Droplets size={14} /> {busy === 'faucet' ? 'Signing…' : `Get 5 ${cfg.symbol} from the faucet`}
              </button>
              <button onClick={() => setShowSeed((s) => !s)} className={btnGhost}>
                {showSeed ? 'Hide recovery seed' : 'Show recovery seed'}
              </button>
            </div>
            {showSeed && (
              <div className="grid gap-1 border border-rim-strong p-3">
                <span className="text-xs text-dusk">Recovery seed. Anyone with it controls this account on every Pallas network.</span>
                <span className="break-all font-mono text-xs text-starlight">{account.seedHex}</span>
              </div>
            )}
          </div>

          {/* Send */}
          <div className={panel}>
            <h3 className="flex items-center gap-2 font-medium text-starlight">
              <Send size={16} /> Send {cfg.symbol}
            </h3>
            <label className="grid gap-1.5 text-sm text-dusk" htmlFor="dw-to">
              Recipient
              <input id="dw-to" className={input} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" spellCheck={false} />
            </label>
            <label className="grid gap-1.5 text-sm text-dusk" htmlFor="dw-amount">
              Amount ({cfg.symbol})
              <input id="dw-amount" className={input} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1.5" inputMode="decimal" />
            </label>
            <p className="text-xs text-dusk">
              Signed here with ML-DSA-65 as a type-0x50 transaction (about 5.3 KB). Network fee: up to {chain ? formatAet(TRANSFER_GAS * (chain.baseFee * 2n + TIP), 8) : '—'} {cfg.symbol}.
            </p>
            <div>
              <button onClick={onSend} disabled={!onDevnet || busy !== null} className={btnPrimary}>
                {busy === 'send' ? 'Signing…' : 'Sign and send'}
              </button>
            </div>
          </div>
        </div>
      )}

      {message && <p className={`text-sm ${message.ok ? 'text-ok' : 'text-fault'}`}>{message.text}</p>}

      {activity.length > 0 && (
        <div className={panel}>
          <h3 className="font-medium text-starlight">Activity</h3>
          <ul className="grid">
            {activity.map((a) => (
              <li key={a.hash} className="grid gap-1 border-t border-rim/45 py-3 text-sm first:border-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                <span className="text-starlight">{a.label}</span>
                <span className="flex items-center gap-3 font-mono text-xs">
                  <a href={`${cfg.explorer}/tx/${a.hash}`} className="text-dusk underline decoration-rim-strong underline-offset-2 hover:text-mist">{short(a.hash)}</a>
                  <span className={a.status === 'success' ? 'text-ok' : a.status === 'failed' ? 'text-fault' : 'text-mist'}>
                    {a.status === 'pending' ? 'pending' : a.status === 'success' ? `confirmed · block ${a.block}` : 'failed'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
