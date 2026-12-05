import Link from 'next/link';
import { AlertTriangle, CircleDashed, Unplug } from 'lucide-react';
import type { NetworkKey } from '@/lib/config';
import { SITE } from '@/lib/site';
import { NETWORKS } from '@/lib/networks';

const explorerFor = (net: NetworkKey) => (net === 'testnet' ? NETWORKS.testnet.explorerUrl : SITE.explorerUrl);
import type { BlockSummary, NetworkSnapshot, TxSummary } from '@/lib/network';
import { formatAet, formatInt, shortHash, timeAgo } from '@/lib/format';
import { Pill, TableWrap, td, th } from './ui';

export function NetworkStatusPill({ snapshot }: { snapshot: NetworkSnapshot }) {
  switch (snapshot.state) {
    case 'live':
      return (
        <Pill tone="ok">
          <span className="h-1.5 w-1.5 rounded-full bg-ok motion-safe:animate-pulse-soft" /> Live
        </Pill>
      );
    case 'not-launched':
      return <Pill tone="neutral">{snapshot.network.key === 'mainnet' ? 'Coming soon' : 'In development'}</Pill>;
    case 'unreachable':
      return <Pill tone="fault">Unreachable</Pill>;
    case 'chain-mismatch':
      return <Pill tone="caution">Misconfigured</Pill>;
  }
}

// Explicit non-live state. Shown in place of statistics; never alongside invented numbers.
export function NetworkNotice({ snapshot }: { snapshot: Exclude<NetworkSnapshot, { state: 'live' }> }) {
  const { network } = snapshot;
  if (snapshot.state === 'not-launched') {
    const isMainnet = network.key === 'mainnet';
    if (network.key === 'devnet') {
      return (
        <div className="grid max-w-2xl gap-3">
          <div className="flex items-center gap-2 text-starlight">
            <CircleDashed size={18} className="text-aether" />
            <h3 className="font-medium">No devnet node is configured here</h3>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-mist">This site has no devnet RPC set, so there is nothing to read.</p>
        </div>
      );
    }
    return (
      <div className="grid max-w-2xl gap-3">
        <div className="flex items-center gap-2 text-starlight">
          <CircleDashed size={18} className="text-aether" />
          <h3 className="font-medium">{isMainnet ? 'Mainnet has not launched' : 'Testnet is in development'}</h3>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-mist">
          {isMainnet
            ? 'Mainnet launches only after the public testnet, independent security review and a parameter freeze. Until then there are no blocks, balances or statistics to show.'
            : 'The public testnet opens in Phase 3. Until then the protocol runs on the public devnet (chain 3829100), shown under the Devnet tab.'}
        </p>
        <p className="text-sm text-dusk">
          Planned chain ID <span className="font-mono text-mist">{network.chainId}</span> ·{' '}
          <Link href="/roadmap" className="text-volt hover:underline">
            See the roadmap
          </Link>
        </p>
      </div>
    );
  }
  if (snapshot.state === 'unreachable') {
    return (
      <div className="grid max-w-2xl gap-2">
        <div className="flex items-center gap-2 text-fault">
          <Unplug size={18} />
          <h3 className="font-medium">Cannot reach the {network.name.toLowerCase()} node</h3>
        </div>
        <p className="text-sm text-mist">{snapshot.error}. Statistics are hidden until the node responds. This page retries automatically.</p>
      </div>
    );
  }
  return (
    <div className="grid max-w-2xl gap-2">
      <div className="flex items-center gap-2 text-caution">
        <AlertTriangle size={18} />
        <h3 className="font-medium">Node reports the wrong chain</h3>
      </div>
      <p className="text-sm text-mist">
        The configured RPC endpoint reports chain ID <span className="font-mono">{snapshot.actualChainId ?? 'unknown'}</span>, but{' '}
        {network.name} is chain ID <span className="font-mono">{network.chainId}</span>. Data from it is not shown.
      </p>
    </div>
  );
}

export function NetworkTabs({ active, basePath }: { active: NetworkKey; basePath: string }) {
  const tabs: { key: NetworkKey; label: string }[] = [
    { key: 'devnet', label: 'Devnet' },
    { key: 'testnet', label: 'Testnet' },
    { key: 'mainnet', label: 'Mainnet' },
  ];
  return (
    <div role="tablist" aria-label="Network" className="inline-flex w-fit border border-rim/60 bg-void/60 p-0.5">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          role="tab"
          aria-selected={active === tab.key}
          href={`${basePath}?net=${tab.key}`}
          scroll={false}
          className="px-4 py-1.5 text-sm text-dusk transition-colors hover:text-starlight aria-selected:bg-shelf aria-selected:text-marble"
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export function BlocksTable({ blocks, net }: { blocks: BlockSummary[]; net: NetworkKey }) {
  return (
    <TableWrap>
      <thead>
        <tr>
          <th className={th}>Block</th>
          <th className={th}>Age</th>
          <th className={th}>Miner</th>
          <th className={`${th} text-right`}>Txs</th>
          <th className={`${th} text-right`}>Gas used</th>
        </tr>
      </thead>
      <tbody>
        {blocks.map((b) => (
          <tr key={b.hash}>
            <td className={td}>
              <Link href={`${explorerFor(net)}/block/${b.number}`} className="font-mono text-volt hover:underline">
                {formatInt(b.number)}
              </Link>
            </td>
            <td className={td}>{timeAgo(b.timestamp)}</td>
            <td className={td}>
              <Link href={`${explorerFor(net)}/address/${b.miner}`} className="font-mono text-mist hover:text-starlight">
                {shortHash(b.miner, 8, 6)}
              </Link>
            </td>
            <td className={`${td} text-right font-mono`}>{b.txCount}</td>
            <td className={`${td} text-right font-mono`}>
              {b.gasLimit > 0n ? `${((Number(b.gasUsed) / Number(b.gasLimit)) * 100).toFixed(1)}%` : '—'}
            </td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}

export function TxTable({ txs, net, symbol }: { txs: TxSummary[]; net: NetworkKey; symbol: string }) {
  if (txs.length === 0) {
    return <p className="rounded-none border border-rim px-4 py-6 text-sm text-dusk">No transactions in the most recent blocks.</p>;
  }
  return (
    <TableWrap>
      <thead>
        <tr>
          <th className={th}>Hash</th>
          <th className={th}>Block</th>
          <th className={th}>From</th>
          <th className={th}>To</th>
          <th className={`${th} text-right`}>Value</th>
        </tr>
      </thead>
      <tbody>
        {txs.map((t) => (
          <tr key={t.hash}>
            <td className={td}>
              <Link href={`${explorerFor(net)}/tx/${t.hash}`} className="font-mono text-volt hover:underline">
                {shortHash(t.hash)}
              </Link>
            </td>
            <td className={`${td} font-mono`}>{formatInt(t.blockNumber)}</td>
            <td className={`${td} font-mono`}>{shortHash(t.from, 8, 6)}</td>
            <td className={`${td} font-mono`}>{t.to ? shortHash(t.to, 8, 6) : 'Contract creation'}</td>
            <td className={`${td} text-right font-mono`}>
              {formatAet(t.value, 4)} {symbol}
            </td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
