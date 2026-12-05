import type { Metadata } from 'next';
import { MILESTONE_TONE, PageHeader, Pill, Section } from '@/components/ui';
import { ROADMAP, STATUS_LABEL, type MilestoneStatus } from '@/lib/roadmap';

export const metadata: Metadata = {
  title: 'Roadmap',
  description: 'Pallas development phases from protocol research to mainnet and ecosystem expansion.',
};

export default function RoadmapPage() {
  return (
    <>
      <PageHeader
        eyebrow="Roadmap"
        title="Development roadmap"
        intro="Each phase ends with measurable exit criteria. Phases have no dates until the work behind them can be estimated honestly."
      >
        <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2" aria-label="Legend">
          {(Object.keys(STATUS_LABEL) as MilestoneStatus[]).map((s) => (
            <li key={s}>
              <Pill tone={MILESTONE_TONE[s]}>{STATUS_LABEL[s]}</Pill>
            </li>
          ))}
        </ul>
      </PageHeader>

      {ROADMAP.map((phase) => (
        <Section
          key={phase.id}
          label={`${phase.id} · ${phase.title}`}
          id={phase.id.toLowerCase()}
          aside={<Pill tone={MILESTONE_TONE[phase.status]}>{STATUS_LABEL[phase.status]}</Pill>}
        >
          <div className="grid gap-8">
            <p className={`font-display text-[1.75rem] leading-[1.2] sm:text-[2.1rem] ${phase.status === 'planned' ? 'text-mist' : 'text-marble'}`}>
              {phase.summary}
            </p>
            <ul className="border-y border-rim/45">
              {phase.items.map((item) => (
                <li key={item.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-rim/45 py-3.5 last:border-0">
                  <span className={item.status === 'completed' ? 'text-starlight' : 'text-mist'}>{item.label}</span>
                  <Pill tone={MILESTONE_TONE[item.status]}>{STATUS_LABEL[item.status]}</Pill>
                </li>
              ))}
            </ul>
            <p className="text-sm text-dusk">
              <span className="text-mist">Exit criteria.</span> {phase.exitCriteria}
            </p>
          </div>
        </Section>
      ))}
    </>
  );
}
