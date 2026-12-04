import type { Metadata } from 'next';
import { CheckCircle2, Circle, CircleDot, Clock } from 'lucide-react';
import { Container, MILESTONE_TONE, PageHeader, Pill } from '@/components/ui';
import { ROADMAP, STATUS_LABEL, type MilestoneStatus } from '@/lib/roadmap';

export const metadata: Metadata = {
  title: 'Roadmap',
  description: 'Aetherion development phases from protocol research to mainnet and ecosystem expansion.',
};

const ICON: Record<MilestoneStatus, typeof Circle> = {
  completed: CheckCircle2,
  'in-progress': CircleDot,
  planned: Circle,
  delayed: Clock,
};
const ICON_COLOR: Record<MilestoneStatus, string> = {
  completed: 'text-ok',
  'in-progress': 'text-volt',
  planned: 'text-dusk',
  delayed: 'text-caution',
};

export default function RoadmapPage() {
  return (
    <>
      <PageHeader
        eyebrow="Roadmap"
        title="Development roadmap"
        intro="Each phase ends with measurable exit criteria. Phases have no dates until the work behind them can be estimated honestly."
      >
        <ul className="flex flex-wrap gap-2 pt-2" aria-label="Legend">
          {(Object.keys(STATUS_LABEL) as MilestoneStatus[]).map((s) => (
            <li key={s}>
              <Pill tone={MILESTONE_TONE[s]}>{STATUS_LABEL[s]}</Pill>
            </li>
          ))}
        </ul>
      </PageHeader>

      <Container className="py-14">
        <ol className="relative grid gap-8 border-l border-rim pl-6 sm:pl-10">
          {ROADMAP.map((phase) => {
            const PhaseIcon = ICON[phase.status];
            return (
              <li key={phase.id} className="relative grid gap-4">
                <span className={`absolute -left-[2.05rem] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-void sm:-left-[3.05rem] ${ICON_COLOR[phase.status]}`}>
                  <PhaseIcon size={20} />
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm text-aether">{phase.id}</span>
                  <h2 className="font-display text-xl font-semibold tracking-wide text-starlight">{phase.title}</h2>
                  <Pill tone={MILESTONE_TONE[phase.status]}>{STATUS_LABEL[phase.status]}</Pill>
                </div>
                <p className="max-w-2xl text-sm text-mist">{phase.summary}</p>
                <ul className="grid gap-2 rounded-xl border border-rim bg-deep/60 p-4">
                  {phase.items.map((item) => {
                    const ItemIcon = ICON[item.status];
                    return (
                      <li key={item.label} className="flex items-start gap-2.5 text-sm">
                        <ItemIcon size={16} className={`mt-0.5 shrink-0 ${ICON_COLOR[item.status]}`} />
                        <span className={item.status === 'completed' ? 'text-starlight' : 'text-mist'}>{item.label}</span>
                        <span className="sr-only">({STATUS_LABEL[item.status]})</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-dusk">
                  <span className="uppercase tracking-[0.12em]">Exit criteria:</span> {phase.exitCriteria}
                </p>
              </li>
            );
          })}
        </ol>
      </Container>
    </>
  );
}
