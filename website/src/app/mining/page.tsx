import type { Metadata } from 'next';
import { NetworkStatusPill } from '@/components/network';
import { KeyValueList, PageHeader, Pill, ProposedTag, Section, TableWrap, td, th } from '@/components/ui';
import { eraTable } from '@/lib/emission';
import { formatAet, formatHashrate, formatInt } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { MINING_SOFTWARE } from '@/lib/releases';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Mining',
  description: 'Pallas Proof of Work: Ethash mining, block rewards, halving schedule and ASERT difficulty.',
};

const lead = 'font-display text-[1.75rem] leading-[1.2] text-marble sm:text-[2.1rem]';

export default async function MiningPage() {
  const [mainnet, testnet] = await Promise.all([getNetworkSnapshot('mainnet'), getNetworkSnapshot('testnet')]);
  const eras = eraTable(6);

  return (
    <>
      <PageHeader
        eyebrow="Mining"
        title="Secure the chain with Proof of Work"
        intro="Pallas blocks are produced by permissionless Ethash miners. Mining opens with the public testnet."
        image={{ name: 'hero-head', focus: 'object-[30%_45%]', variant: 'framed', caption: 'The ruins' }}
      />

      <Section label="How it works" id="how">
        <div className="grid max-w-2xl gap-5 text-mist">
          <p className={lead}>Nodes follow the chain with the most accumulated work, so rewriting history means out-mining everyone else.</p>
          <p>
            Miners compete to find an Ethash proof whose hash meets the current difficulty. The first valid block extends the chain and
            its miner collects the reward. Confirmed blocks are expensive to reverse because the attacker must redo that work faster
            than the rest of the network.
          </p>
          <p>
            Ethash is not ASIC-resistant, and a young chain with little hash rate can be attacked with rented hardware. Confirmation
            guidance will be published from real hash-rate data before mainnet.
          </p>
        </div>
      </Section>

      <Section label="Parameters" id="parameters" aside={<ProposedTag />}>
        <KeyValueList
          framed
          rows={[
            { label: 'Algorithm', value: 'Ethash' },
            { label: 'Target block time', value: '15 s' },
            { label: 'Difficulty rule', value: 'ASERT, 1 h half-life' },
            { label: 'Initial block reward', value: '1 PAL' },
            { label: 'Halving interval', value: '8,409,600 blocks (about 4 years)' },
            { label: 'Fees to the miner', value: 'All tips and 30% of the base fee' },
            { label: 'Uncle rewards', value: 'None (open decision)' },
          ]}
        />
      </Section>

      <Section label="Network hash rate" id="hashrate">
        <div className="border-y border-rim/45">
          {[mainnet, testnet].map((s) => (
            <div key={s.network.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-rim/45 py-5 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)_auto]">
              <span className="text-starlight">{s.network.name}</span>
              <span className="col-start-1 row-start-2 font-mono text-mist sm:col-start-auto sm:row-start-auto">
                {s.state === 'live' && s.estimatedHashrate ? `${formatHashrate(s.estimatedHashrate)} (estimated)` : 'No data'}
              </span>
              <NetworkStatusPill snapshot={s} />
            </div>
          ))}
        </div>
      </Section>

      <Section label="Halving schedule" id="halving">
        <p className="mb-8 max-w-2xl text-mist">
          The reward halves every 8,409,600 blocks through an integer right shift and reaches zero after 60 eras. The first six eras:
        </p>
        <TableWrap>
          <thead>
            <tr>
              <th className={th}>Era</th>
              <th className={th}>Blocks</th>
              <th className={`${th} text-right`}>Reward per block</th>
              <th className={`${th} text-right`}>Cumulative issuance</th>
              <th className={`${th} text-right`}>Ends about</th>
            </tr>
          </thead>
          <tbody>
            {eras.map((e) => (
              <tr key={e.era}>
                <td className={`${td} font-mono`}>{e.era}</td>
                <td className={`${td} font-mono`}>
                  {formatInt(e.firstBlock)} – {formatInt(e.lastBlock)}
                </td>
                <td className={`${td} text-right font-mono`}>{formatAet(e.rewardWei, 6)} PAL</td>
                <td className={`${td} text-right font-mono`}>{formatAet(e.cumulativeWei, 0)} PAL</td>
                <td className={`${td} text-right font-mono`}>year {e.endsAfterYears.toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Section>

      <Section label="Difficulty" id="difficulty">
        <div className="grid max-w-2xl gap-5 text-mist">
          <p className={lead}>ASERT holds blocks at 15 seconds against an absolute schedule.</p>
          <p>
            Each block’s difficulty depends on how far its parent is ahead of or behind one block every 15 seconds since genesis.
            Falling an hour behind halves the difficulty; running an hour ahead doubles it.
          </p>
          <p>
            In simulation, ASERT held a 15.01 s average and recovered from a tenfold hash-rate drop in 529 blocks. Ethereum’s EIP-100
            rule averaged 12.68 s and took 1,607 blocks.
          </p>
        </div>
      </Section>

      <Section label="Software and pools" id="software">
        <div className="border-y border-rim/45">
          {MINING_SOFTWARE.map((sw) => (
            <div key={sw.id} className="grid gap-x-6 gap-y-2 border-b border-rim/45 py-5 last:border-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="grid gap-0.5">
                <span className="text-starlight">{sw.name}</span>
                <span className="text-xs text-dusk">{sw.kind}</span>
              </div>
              <Pill>Not released</Pill>
              <span className="text-sm text-mist">Planned for {sw.plannedPhase}</span>
            </div>
          ))}
        </div>
        <ol className="mt-10 grid max-w-2xl gap-3 text-mist">
          {[
            'Run a synced Pallas full node with the mining RPC enabled.',
            'Set the coinbase to an address from a Pallas wallet you control.',
            'Point an Ethash miner at the node (solo) or at a pool’s stratum endpoint.',
            'Watch hash rate, difficulty and found blocks in the node’s logs and metrics.',
          ].map((step, i) => (
            <li key={step} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
              <span className="font-mono text-sm text-dusk">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-2xl text-sm text-dusk">The setup steps apply once the node is released. No public pools exist yet.</p>
      </Section>

      <Section label="Mining calculator" id="calculator">
        <p className="max-w-2xl text-mist">
          A profitability calculator will be added once the network has real difficulty and hash-rate data. One built on guessed
          figures would mislead.
        </p>
      </Section>
    </>
  );
}
