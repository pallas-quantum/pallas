import { CopyButton } from './CopyButton';
import { Pill } from './ui';

export function CodeBlock({ code, language, title, status }: { code: string; language: string; title?: string; status?: 'works-today' | 'planned' }) {
  const trimmed = code.replace(/^\n+|\s+$/g, '');
  return (
    <figure className="min-w-0 overflow-hidden rounded-none border border-rim bg-abyss">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-rim px-4 py-2.5">
        <span className="flex items-center gap-2 font-mono text-xs text-dusk">
          {title ?? language}
          {status === 'planned' && <Pill tone="caution">API planned</Pill>}
          {status === 'works-today' && <Pill tone="ok">Runs today</Pill>}
        </span>
        <CopyButton text={trimmed} />
      </figcaption>
      <pre className="overflow-x-auto p-4 font-mono text-[0.82rem] leading-relaxed text-starlight">
        <code>{trimmed}</code>
      </pre>
    </figure>
  );
}
