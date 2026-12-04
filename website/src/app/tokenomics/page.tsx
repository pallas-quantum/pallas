import type { Metadata } from 'next';
import { Flame, Gem, Pickaxe, Scale } from 'lucide-react';
import { EmissionChart } from '@/components/EmissionChart';
import { Card, Container, KeyValueList, PageHeader, ProposedTag, SectionHeading, Stat } from '@/components/ui';
import { BLOCKS_PER_DAY, eraTable, HALVING_INTERVAL, totalScheduledIssuance } from '@/lib/emission';
import { formatAet, formatInt } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Tokenomics',
  description: 'PAL monetary policy: 1 PAL block reward, halving every 8,409,600 blocks, no premine. Proposed parameters.',
};

export default function TokenomicsPage() {
  const total = totalScheduledIssuance();
  const timeline = eraTable(8);

  return (
    <>
      <PageHeader
        eyebrow="Tokenomics"
        title="PAL monetary policy"
        intro="Every PAL will be issued to miners on a fixed schedule. There is no premine, sale or team allocation. All figures are proposed until the protocol parameters are frozen."
      >
        <div className="pt-2">
          <ProposedTag />
        </div>
      </PageHeader>

      <Container className="grid gap-16 py-14">
        <section className="grid grid-cols-2 gap-6 rounded-none border border-rim bg-deep/60 p-6 md:grid-cols-4">
          <Stat label="Initial reward" value="1 PAL" hint="per block" />
          <Stat label="Block time" value="15 s" hint={`${formatInt(BLOCKS_PER_DAY)} blocks/day`} />
          <Stat label="Halving" value={formatInt(HALVING_INTERVAL)} hint="blocks (≈4 years)" />
          <Stat label="Premine" value="0 PAL" hint="no ICO, team or treasury" />
        </section>

        <section className="grid gap-6">
          <SectionHeading
            eyebrow="Emission"
            title="Scheduled issuance approaches 16.82 million PAL"
            intro="Half of all PAL is issued in the first four years, three quarters in eight."
          />
          <Card>
            <EmissionChart eras={12} />
          </Card>
        </section>

        <section className="grid gap-6">
          <SectionHeading eyebrow="Halving timeline" title="Eight eras, 32 years" />
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {timeline.map((e) => (
              <li key={e.era} className="grid gap-1.5 rounded-none border border-rim bg-deep/60 p-4">
                <span className="font-mono text-xs text-aether">Era {e.era}</span>
                <span className="font-mono text-lg text-starlight">{formatAet(e.rewardWei, 8)} PAL</span>
                <span className="text-xs text-dusk">
                  blocks {formatInt(e.firstBlock)}–{formatInt(e.lastBlock)}
                </span>
                <span className="text-xs text-mist">ends ≈ year {e.endsAfterYears.toFixed(0)}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-dusk">The reward keeps halving until era 59, when it is 1 wei. From block 504,576,001 (about year 240) it is zero.</p>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="grid content-start gap-3">
            <Pickaxe size={20} className="text-aether" />
            <h2 className="text-lg font-medium text-starlight">Block reward</h2>
            <p className="text-sm leading-relaxed text-mist">
              The miner of block <em>h</em> receives <code className="font-mono text-ion">10^18 &gt;&gt; ⌊(h − 1) / 8,409,600⌋</code> wei.
              The integer shift makes every node compute the identical amount, and the reward reaches exactly zero after 60 eras. There
              are no uncle rewards.
            </p>
          </Card>
          <Card className="grid content-start gap-3">
            <Flame size={20} className="text-volt" />
            <h2 className="text-lg font-medium text-starlight">Fee mechanism</h2>
            <p className="text-sm leading-relaxed text-mist">
              Fees follow EIP-1559: a base fee that adjusts with demand, plus an optional tip. Tips go entirely to the miner. Of the
              base fee, a proposed <strong className="text-starlight">70% is burned</strong> and{' '}
              <strong className="text-starlight">30% goes to the miner</strong>.
            </p>
            <p className="text-sm leading-relaxed text-dusk">
              The 30% share is an open decision. It strengthens the long-term security budget, but lets a miner fill its own blocks for
              70% of the base fee instead of 100%. Testnet data will settle it.
            </p>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card>
            <div className="mb-2 flex items-center gap-2">
              <Gem size={18} className="text-aether" />
              <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-dusk">Supply information</h2>
            </div>
            <KeyValueList
              rows={[
                { label: 'Scheduled mining issuance', value: `${formatAet(total, 18)} PAL`, hint: 'Exact, from integer arithmetic.' },
                { label: 'Geometric limit', value: '16,819,200 PAL', hint: 'Rounding leaves the schedule 201,830,400 wei below it.' },
                { label: 'Circulating supply', value: 'Lower than issuance', hint: 'Burned base fees are removed permanently.' },
                { label: 'Allocation', value: '100% to miners' },
              ]}
            />
          </Card>
          <Card className="grid content-start gap-3">
            <Scale size={20} className="text-volt" />
            <h2 className="text-lg font-medium text-starlight">Why "scheduled", not "maximum"</h2>
            <p className="text-sm leading-relaxed text-mist">
              The figure is called a hard cap only after the node is verified against this schedule on a running network and every
              other issuance path is ruled out. Until then it is described as what it is: the issuance the proposed rules produce.
            </p>
          </Card>
        </section>
      </Container>
    </>
  );
}
