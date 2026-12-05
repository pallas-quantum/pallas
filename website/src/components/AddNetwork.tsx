'use client';

import { useState } from 'react';

type Props = { chainId: number; name: string; symbol: string; rpcUrl: string; explorerUrl: string };

// Asks an injected Ethereum wallet (MetaMask, OKX, Rabby…) to add the network.
// The wallet can then read balances; sending needs a Pallas wallet, because the
// chain accepts only ML-DSA-65 transactions.
export function AddNetworkButton({ chainId, name, symbol, rpcUrl, explorerUrl }: Props) {
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);

  async function add() {
    const eth = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
    if (!eth) {
      setState({ ok: false, text: 'No browser wallet found. Add the network by hand with the details above.' });
      return;
    }
    try {
      await eth.request({
        method: 'wallet_addEthereumChain',
        params: [{ chainId: '0x' + chainId.toString(16), chainName: name, nativeCurrency: { name: symbol, symbol, decimals: 18 }, rpcUrls: [rpcUrl], blockExplorerUrls: [explorerUrl] }],
      });
      setState({ ok: true, text: `${name} added. Your wallet can now show ${symbol} balances.` });
    } catch (err) {
      setState({ ok: false, text: (err as { message?: string })?.message ?? 'The wallet did not add the network.' });
    }
  }

  return (
    <div className="grid gap-2">
      <div>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-2 rounded-[3px] bg-marble px-4 py-2 text-sm font-medium text-void hover:bg-white active:scale-[0.97]"
        >
          Add to MetaMask
        </button>
      </div>
      {state && <p className={`text-sm ${state.ok ? 'text-ok' : 'text-fault'}`}>{state.text}</p>}
    </div>
  );
}
