'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import * as pq from '@/lib/pqtx';

type LogEntry = { id: number; label: string; ok: boolean; detail: string };
type Keys = { primary: pq.KeyPair; other: pq.KeyPair; ms: number };

const CHAINS = [
  { id: 382910n, label: 'Testnet (382910)' },
  { id: 38291n, label: 'Mainnet (38291)' },
];

export function PqPlayground() {
  const [vectorOk, setVectorOk] = useState<boolean | null>(null);
  const [keys, setKeys] = useState<Keys | null>(null);
  const [chainId, setChainId] = useState<bigint>(382910n);
  const [signed, setSigned] = useState<{ tx: pq.SignedTx; ms: number } | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  useEffect(() => {
    // Heavy crypto runs after first paint so the page stays responsive.
    const id = setTimeout(() => {
      setVectorOk(pq.reproducesVector());
      newKey();
    }, 50);
    return () => clearTimeout(id);
  }, []);

  function newKey() {
    const master = crypto.getRandomValues(new Uint8Array(64));
    const t0 = performance.now();
    const primary = pq.keyPairFromSeed(pq.deriveKeySeed(master, 0));
    const ms = performance.now() - t0;
    const other = pq.keyPairFromSeed(pq.deriveKeySeed(master, 1));
    setKeys({ primary, other, ms });
    setSigned(null);
    setLog([]);
  }

  function sign() {
    if (!keys) return;
    const t0 = performance.now();
    const tx = pq.signTx(
      {
        chainId,
        nonce: 0n,
        maxPriorityFeePerGas: 1_000_000_000n,
        maxFeePerGas: 30_000_000_000n,
        gasLimit: 60_000n,
        to: pq.fromHex('00000000000000000000000000000000000a0e01'),
        value: 15n * 10n ** 17n,
        data: new Uint8Array(0),
      },
      keys.primary,
    );
    setSigned({ tx, ms: performance.now() - t0 });
    setLog([]);
  }

  function attempt(label: string, run: () => void) {
    let entry: LogEntry;
    try {
      run();
      entry = { id: Date.now(), label, ok: true, detail: 'Accepted' };
    } catch (err) {
      entry = { id: Date.now(), label, ok: false, detail: err instanceof pq.TxError ? `${err.code}: ${err.message}` : String(err) };
    }
    setLog((prev) => [entry, ...prev].slice(0, 8));
  }

  const tx = signed?.tx;
  const encoded = tx ? pq.encodeTx(tx) : null;
  const other = chainId === 38291n ? 382910n : 38291n;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="grid content-start gap-5 rounded-xl border border-rim bg-deep/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-medium text-starlight">
            <KeyRound size={18} className="text-aether" /> Key and transaction
          </h3>
          {vectorOk === null ? (
            <span className="font-mono text-xs text-dusk">self-check running…</span>
          ) : vectorOk ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ok">
              <CheckCircle2 size={14} /> matches pqtx-v1 vector
            </span>
          ) : (
            <span className="font-mono text-xs text-fault">vector mismatch: do not trust output</span>
          )}
        </div>
        <dl className="grid gap-2 text-sm">
          <div className="grid gap-0.5">
            <dt className="text-dusk">Address</dt>
            <dd className="break-all font-mono text-xs text-starlight">{keys ? '0x' + pq.toHex(pq.addressOf(keys.primary.publicKey)) : 'generating…'}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-dusk">Key sizes</dt>
            <dd className="font-mono text-xs text-mist">public 1,952 B · secret 4,032 B (never leaves this tab)</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-dusk">Key generation</dt>
            <dd className="font-mono text-xs text-mist">{keys ? `${keys.ms.toFixed(1)} ms` : '—'}</dd>
          </div>
        </dl>
        <label className="grid gap-1.5 text-sm text-dusk" htmlFor="pg-chain">
          Network
          <select
            id="pg-chain"
            value={chainId.toString()}
            onChange={(e) => {
              setChainId(BigInt(e.target.value));
              setSigned(null);
              setLog([]);
            }}
            className="rounded-lg border border-rim-strong bg-abyss px-3 py-2 font-mono text-sm text-starlight"
          >
            {CHAINS.map((c) => (
              <option key={c.label} value={c.id.toString()}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-dusk">Transfer of 1.5 tAET to 0x…0a0e01, nonce 0. Nothing is broadcast.</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={sign} disabled={!keys} className="rounded-lg bg-gradient-to-r from-aether-deep to-volt px-4 py-2 text-sm font-medium text-white hover:brightness-110 active:scale-[0.97] disabled:opacity-40">
            Sign transaction
          </button>
          <button onClick={newKey} className="rounded-lg border border-rim-strong px-4 py-2 text-sm text-starlight hover:border-aether active:scale-[0.97]">
            New key
          </button>
        </div>
      </div>

      <div className="grid min-w-0 content-start gap-4 rounded-xl border border-rim bg-deep/70 p-5">
        <h3 className="font-medium text-starlight">Signed transaction</h3>
        {tx && encoded ? (
          <>
            <dl className="grid gap-1 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
              <dt className="text-dusk">Tx hash</dt>
              <dd className="break-all font-mono text-xs text-starlight">0x{pq.toHex(pq.txHash(tx))}</dd>
              <dt className="text-dusk">Encoded size</dt>
              <dd className="font-mono text-xs text-starlight">{encoded.length.toLocaleString()} bytes (≈110 B for an ECDSA transfer)</dd>
              <dt className="text-dusk">Signing time</dt>
              <dd className="font-mono text-xs text-starlight">{signed.ms.toFixed(1)} ms</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              {[
                ['Verify', () => pq.verifyTx(tx, chainId)],
                ['Flip a signature bit', () => {
                  const sig = tx.signature.slice();
                  sig[1000] = (sig[1000] ?? 0) ^ 1;
                  pq.verifyTx({ ...tx, signature: sig }, chainId);
                }],
                ['Raise value after signing', () => pq.verifyTx({ ...tx, value: tx.value + 10n ** 21n }, chainId)],
                [`Replay on chain ${other}`, () => pq.verifyTx(tx, other)],
                ['Sign with another key', () => pq.verifyTx(pq.signTx({ ...tx, from: tx.from }, keys!.other), chainId)],
                ['Drop domain context', () => pq.verifyTx({ ...tx, signature: pq.signWithoutContext(tx, keys!.primary) }, chainId)],
              ].map(([label, run]) => (
                <button
                  key={label as string}
                  onClick={() => attempt(label as string, run as () => void)}
                  className="rounded-md border border-rim-strong px-3 py-1.5 text-xs text-starlight hover:border-aether active:scale-[0.97]"
                >
                  {label as string}
                </button>
              ))}
            </div>
            <ul className="grid gap-2" aria-live="polite">
              {log.map((entry) => (
                <li key={entry.id} className="flex items-start gap-2 rounded-lg bg-abyss px-3 py-2 text-xs">
                  {entry.ok ? <ShieldCheck size={15} className="mt-px shrink-0 text-ok" /> : <ShieldAlert size={15} className="mt-px shrink-0 text-fault" />}
                  <span className="min-w-0">
                    <span className="text-starlight">{entry.label}</span>
                    <span className={`block font-mono ${entry.ok ? 'text-ok' : 'text-fault'}`}>{entry.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-dusk">Sign a transaction, then try to break it.</p>
        )}
      </div>
    </div>
  );
}
