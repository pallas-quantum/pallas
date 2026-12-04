import type { Metadata } from 'next';
import { Calculator, Cpu, Pickaxe, Server } from 'lucide-react';
import { NetworkStatusPill } from '@/components/network';
import { Card, Container, KeyValueList, PageHeader, Pill, ProposedTag, SectionHeading, TableWrap, td, th } from '@/components/ui';
import { eraTable } from '@/lib/emission';
import { formatAet, formatHashrate, formatInt } from '@/lib/format';
import { getNetworkSnapshot } from '@/lib/network';
import { MINING_SOFTWARE } from '@/lib/releases';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Mining',
  description: 'Aetherion Proof of Work: Ethash mining, block rewards, halving schedule and ASERT difficulty.',
};

export default async function MiningPage() {
  const [mainnet, testnet] = await Promise.all([getNetworkSnapshot('mainnet'), getNetworkSnapshot('testnet')]);
  const eras = eraTable(6);

  return (
    <>
      <PageHeader
        eyebrow="Mining"
        title="Secure the chain with Proof of Work"
        intro="Aetherion blocks are produced by permissionless Ethash miners. Mining opens with the public testnet."
      />
      <Container className="grid gap-16 py-14">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card className="grid content-start gap-4">
            <div className="flex items-center gap-2">
              <Pickaxe size={20} className="text-aether" />
              <h2 className="text-lg font-medium text-starlight">How Proof of Work secures Aetherion</h2>
            </div>
            <p className="text-sm leading-relaxed text-mist">
              Miners compete to find an Ethash proof whose hash meets the current difficulty target. The first valid block extends the
              chain, and nodes follow the chain with the most accumulated work. Rewriting history requires redoing that work faster
              than the rest of the network, which is what makes confirmed blocks expensive to reverse.
            </p>
            <p className="text-sm leading-relaxed text-mist">
              Ethash is not ASIC-resistant, and a young chain with little hash rate can be attacked with rented hardware. Confirmation
              guidance will be published from real hash-rate data before mainnet.
            </p>
          </Card>
          <Card>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-dusk">Parameters</h2>
              <ProposedTag />
            </div>
            <KeyValueList
              rows={[
                { label: 'Algorithm', value: 'Ethash' },
                { label: 'Target block time', value: '15 s' },
                { label: 'Difficulty rule', value: 'ASERT, 1 h half-life' },
                { label: 'Initial block reward', value: '1 AET' },
                { label: 'Halving interval', value: '8,409,600 blocks (≈4 years)' },
                { label: 'Fees to miner', value: '100% of tips + 30% of base fee' },
                { label: 'Uncle rewards', value: 'None (open decision)' },
              ]}
            />
          </Card>
        </section>

        <section className="grid gap-6">
          <SectionHeading eyebrow="Network hash rate" title="Measured, once there is a network" />
          <div className="grid gap-5 md:grid-cols-2">
            {[mainnet, testnet].map((s) => (
              <Card key={s.network.key} className="flex items-center justify-between gap-4">
                <div className="grid gap-1">
                  <span className="text-sm text-dusk">{s.network.name}</span>
                  <span className="font-mono text-xl text-starlight">
                    {s.state === 'live' && s.estimatedHashrate ? formatHashrate(s.estimatedHashrate) : 'No data'}
                  </span>
                  {s.state === 'live' && <span className="text-xs text-dusk">Estimated from difficulty and block time</span>}
                </div>
                <NetworkStatusPill snapshot={s} />
              </Card>
            ))}
          </div>
        </section>

        <section className="grid gap-6">
          <SectionHeading
            eyebrow="Rewards"
            title="Halving schedule"
            intro="The reward halves every 8,409,600 blocks through an integer right shift, reaching zero after 60 eras."
          />
          <TableWrap>
            <thead>
              <tr>
                <th className={th}>Era</th>
                <th className={th}>Blocks</th>
                <th className={`${th} text-right`}>Reward per block</th>
                <th className={`${th} text-right`}>Cumulative issuance</th>
                <th className={`${th} text-right`}>Ends ≈</th>
              </tr>
            </thead>
            <tbody>
              {eras.map((e) => (
                <tr key={e.era}>
                  <td className={`${td} font-mono`}>{e.era}</td>
                  <td className={`${td} font-mono`}>
                    {formatInt(e.firstBlock)} – {formatInt(e.lastBlock)}
                  </td>
                  <td className={`${td} text-right font-mono`}>{formatAet(e.rewardWei, 6)} AET</td>
                  <td className={`${td} text-right font-mono`}>{formatAet(e.cumulativeWei, 0)} AET</td>
                  <td className={`${td} text-right font-mono`}>year {e.endsAfterYears.toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </section>

        <section className="grid gap-6">
          <SectionHeading eyebrow="Difficulty" title="ASERT keeps blocks at 15 seconds" />
          <Card className="grid gap-3 text-sm leading-relaxed text-mist">
            <p>
              Each block's difficulty is computed from how far its parent is ahead of or behind an absolute schedule of one block every
              15 seconds since genesis. Falling one hour behind halves the difficulty; running one hour ahead doubles it.
            </p>
            <p>
              In simulation, ASERT held a 15.01 s average and recovered from a tenfold hash-rate drop in 529 blocks. Ethereum's EIP-100
              rule averaged 12.68 s and took 1,607 blocks.
            </p>
          </Card>
        </section>

        <section className="grid gap-6">
          <SectionHeading eyebrow="Software" title="Mining software and pools" />
          <div className="grid gap-5 md:grid-cols-2">
            {MINING_SOFTWARE.map((sw) => (
              <Card key={sw.id} className="grid content-start gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {sw.id === 'node' ? <Server size={20} className="text-volt" /> : <Cpu size={20} className="text-volt" />}
                    <div>
                      <h3 className="font-medium text-starlight">{sw.name}</h3>
                      <p className="text-xs text-dusk">{sw.kind}</p>
                    </div>
                  </div>
                  <Pill>Not released</Pill>
                </div>
                <p className="text-sm text-mist">Planned for {sw.plannedPhase}.</p>
              </Card>
            ))}
          </div>
          <Card className="grid gap-3">
            <h3 className="font-medium text-starlight">Setup guide (planned)</h3>
            <ol className="grid list-decimal gap-1.5 pl-5 text-sm text-mist">
              <li>Run a synced Aetherion full node with the mining RPC enabled.</li>
              <li>Set your coinbase to an address from an Aetherion wallet you control.</li>
              <li>Point an Ethash miner at the node (solo) or at a pool's stratum endpoint.</li>
              <li>Watch hash rate, difficulty and found blocks in the node's logs and metrics.</li>
            </ol>
            <p className="text-sm text-dusk">No public pools exist yet. Pools will be listed here only after they are tested against the testnet.</p>
          </Card>
        </section>

        <Card className="flex gap-3 border-dashed">
          <Calculator size={20} className="mt-0.5 shrink-0 text-aether" />
          <div className="grid gap-1">
            <h2 className="font-medium text-starlight">Mining calculator</h2>
            <p className="text-sm text-mist">
              Available once the network has real difficulty and hash-rate data. A calculator built on guessed figures would mislead,
              so none is offered before launch.
            </p>
          </div>
        </Card>
      </Container>
    </>
  );
}
