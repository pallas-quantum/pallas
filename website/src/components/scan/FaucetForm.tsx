'use client';

import { useState } from 'react';

// Requests coins from the network's faucet for any Pallas address.
export function FaucetForm({ net, symbol }: { net: 'devnet' | 'testnet'; symbol: string }) {
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; hash?: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const a = address.trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return setMsg({ ok: false, text: 'Enter a 0x address of 40 hex characters.' });
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/${net}/faucet`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: a }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'The faucet did not answer.');
      setMsg({ ok: true, text: `5 ${symbol} sent. It arrives with the next block.`, hash: body.hash });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor="faucet-address" className="text-sm text-dusk">
        Your Pallas address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="faucet-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="0x…"
          spellCheck={false}
          autoComplete="off"
          className="h-11 w-full min-w-0 rounded-[4px] border border-rim-strong bg-abyss px-3 font-mono text-sm text-starlight placeholder:text-dusk focus:border-mist focus:outline-none"
        />
        <button type="submit" disabled={busy} className="h-11 shrink-0 rounded-[4px] bg-marble px-5 text-sm font-medium text-void hover:bg-white disabled:opacity-50">
          {busy ? 'Sending…' : `Send me 5 ${symbol}`}
        </button>
      </div>
      {msg && (
        <p className={`text-sm ${msg.ok ? 'text-ok' : 'text-fault'}`}>
          {msg.text}{' '}
          {msg.hash && (
            <a href={`/tx/${msg.hash}`} className="font-mono text-volt hover:text-marble">
              View transaction
            </a>
          )}
        </p>
      )}
    </form>
  );
}
