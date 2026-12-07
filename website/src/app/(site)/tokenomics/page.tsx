import type { Metadata } from 'next';
import { EmissionChart } from '@/components/EmissionChart';
import { KeyValueList, PageHeader, ProposedTag, Section, StatGrid, TableWrap, td, th } from '@/components/ui';
import { BLOCKS_PER_DAY, eraTable, HALVING_INTERVAL, totalScheduledIssuance } from '@/lib/emission';
import { formatAet, formatInt } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Tokenomics',
  description: 'PAL monetary policy: 1 PAL block reward, halving every 8,409,600 blocks, no premine. Proposed parameters.',
};

const lead = 'font-display text-[1.75rem] leading-[1.2] text-marble sm:text-[2.1rem]';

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

      <Section label="Parameters" id="parameters">
        <StatGrid
          items={[
            { label: 'Initial reward', value: '1 PAL', hint: 'per block' },
            { label: 'Block time', value: '15 s', hint: `${formatInt(BLOCKS_PER_DAY)} blocks a day` },
            { label: 'Halving interval', value: formatInt(HALVING_INTERVAL), hint: 'blocks, about 4 years' },
            { label: 'Premine', value: '0 PAL', hint: 'no ICO, team or treasury' },
            { label: 'Base fee burned', value: '100%', hint: 'today; 70% after the fee-split fork' },
            { label: 'Base fee to miner', value: '0%', hint: 'today; proposed 30% after the fork' },
          ]}
        />
      </Section>

      <Section label="Emission" id="emission">
        <p className={`${lead} mb-10 max-w-2xl`}>Scheduled issuance approaches 16.82 million PAL. Half is issued in the first four years.</p>
        <EmissionChart eras={12} />
      </Section>

      <Section label="Halving timeline" id="halving">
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
            {timeline.map((e) => (
              <tr key={e.era}>
                <td className={`${td} font-mono`}>{e.era}</td>
                <td className={`${td} font-mono`}>
                  {formatInt(e.firstBlock)} – {formatInt(e.lastBlock)}
                </td>
                <td className={`${td} text-right font-mono`}>{formatAet(e.rewardWei, 8)} PAL</td>
                <td className={`${td} text-right font-mono`}>{formatAet(e.cumulativeWei, 0)} PAL</td>
                <td className={`${td} text-right font-mono`}>year {e.endsAfterYears.toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
        <p className="mt-4 max-w-2xl text-sm text-dusk">
          The reward keeps halving until era 59, when it is 1 wei. From block 504,576,001 (about year 240) it is zero.
        </p>
      </Section>

      <Section label="Block reward" id="reward">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            The miner of block <em>h</em> receives{' '}
            <code className="font-mono text-sm text-starlight">10^18 &gt;&gt; ⌊(h − 1) / 8,409,600⌋</code> wei. The integer shift makes
            every node compute the same amount, and the reward reaches exactly zero after 60 eras. There are no uncle rewards.
          </p>
        </div>
      </Section>

      <Section label="Fees" id="fees">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            Fees follow EIP-1559: a base fee that adjusts with demand, plus an optional tip. Tips go to the miner. Of the base fee, a
            proposed 70% is burned and 30% goes to the miner.
          </p>
          <p className="text-dusk">
            The 30% share is implemented (patch 0008) but not active yet: the testnet and devnet launched without it and burn the
            whole base fee. It will switch on at a scheduled fork block, announced in advance; the mainnet value is set at the
            parameter freeze. It strengthens the long-term security budget, but lets a miner fill its own blocks for 70% of the base
            fee instead of 100%. Testnet data will settle it.
          </p>
        </div>
      </Section>

      <Section label="Supply" id="supply">
        <KeyValueList
          framed
          rows={[
            { label: 'Scheduled issuance', value: `${formatAet(total, 18)} PAL`, hint: 'Exact, from integer arithmetic.' },
            { label: 'Geometric limit', value: '16,819,200 PAL', hint: 'Rounding leaves the schedule 201,830,400 wei below it.' },
            { label: 'Circulating supply', value: 'Lower than issuance', hint: 'Burned base fees are removed permanently.' },
            { label: 'Allocation', value: '100% to miners' },
          ]}
        />
        <p className="mt-6 max-w-2xl text-sm text-dusk">
          The figure is called a hard cap only after the node is verified against this schedule on a running network and every other
          issuance path is ruled out.
        </p>
      </Section>
    </>
  );
}
