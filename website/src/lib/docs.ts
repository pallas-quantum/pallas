// Documentation loader. Pages are Markdown files in content/docs with a small
// front-matter block (title, status, summary). Rendered on the server at build time.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Marked } from 'marked';

export type DocStatus = 'specified' | 'implemented' | 'planned' | 'draft';

export type DocMeta = { slug: string; title: string; group: string; status: DocStatus; summary: string };
export type DocPage = DocMeta & { html: string; headings: { id: string; text: string; depth: number }[]; text: string };

export const DOC_GROUPS: { group: string; slugs: string[] }[] = [
  { group: 'Overview', slugs: ['introduction', 'architecture'] },
  { group: 'Protocol', slugs: ['consensus', 'proof-of-work', 'cryptography', 'ml-dsa-65', 'transactions', 'account-model', 'tokenomics'] },
  { group: 'Operate', slugs: ['node-setup', 'mining', 'wallet'] },
  { group: 'Build', slugs: ['rpc', 'sdk'] },
  { group: 'Networks', slugs: ['testnet', 'mainnet', 'bridge'] },
];

export const DOC_SLUGS = DOC_GROUPS.flatMap((g) => g.slugs);
const DOCS_DIR = path.join(process.cwd(), 'content', 'docs');
const STATUSES: DocStatus[] = ['specified', 'implemented', 'planned', 'draft'];

function groupOf(slug: string) {
  return DOC_GROUPS.find((g) => g.slugs.includes(slug))?.group ?? 'Other';
}

function parseFrontMatter(source: string, slug: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) throw new Error(`docs/${slug}.md is missing front matter`);
  const meta: Record<string, string> = {};
  for (const line of (match[1] ?? '').split(/\r?\n/)) {
    const sep = line.indexOf(':');
    if (sep > 0) meta[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }
  return { meta, body: source.slice(match[0].length) };
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

const decodeEntities = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const plainText = (markdown: string) =>
  markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`|[\]()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export async function loadDoc(slug: string): Promise<DocPage | null> {
  if (!DOC_SLUGS.includes(slug)) return null;
  const source = await readFile(path.join(DOCS_DIR, `${slug}.md`), 'utf8');
  const { meta, body } = parseFrontMatter(source, slug);
  const status = STATUSES.includes(meta.status as DocStatus) ? (meta.status as DocStatus) : 'draft';

  const headings: DocPage['headings'] = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const id = slugify(text);
        if (depth === 2 || depth === 3) headings.push({ id, text: decodeEntities(text.replace(/<[^>]+>/g, '')), depth });
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href);
        return `<a href="${href}"${external ? ' rel="noopener noreferrer"' : ''}>${text}</a>`;
      },
    },
  });
  const html = await marked.parse(body);

  return {
    slug,
    title: meta.title ?? slug,
    group: groupOf(slug),
    status,
    summary: meta.summary ?? '',
    html,
    headings,
    text: plainText(body),
  };
}

export async function loadAllDocs(): Promise<DocPage[]> {
  const pages = await Promise.all(DOC_SLUGS.map(loadDoc));
  return pages.filter((p): p is DocPage => p !== null);
}
