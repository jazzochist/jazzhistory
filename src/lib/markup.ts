import { marked } from 'marked';

/** Straight quotes in the entry files become curly ones on the page. */
export function smarten(text: string): string {
  return text
    .replace(/(^|[\s([{|*_\u2014\u2013/])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/(^|[\s([{|*_\u2014\u2013/\u201c])'(?!\d0s)/g, '$1\u2018')
    .replace(/'/g, '\u2019');
}

/** Numbers sources in the order a page first uses them. */
export class References {
  private order: string[] = [];

  number(id: string): number {
    const at = this.order.indexOf(id);
    if (at >= 0) return at + 1;
    this.order.push(id);
    return this.order.length;
  }

  /** Superscript links to the numbered list at the foot of the page. */
  marks(ids: string[]): string {
    return ids
      .map((id) => {
        const n = this.number(id);
        return `<sup class="cite" data-pagefind-ignore><a href="#source-${n}" aria-label="Source ${n}">${n}</a></sup>`;
      })
      .join('');
  }

  get ids(): string[] {
    return [...this.order];
  }
}

const CITE = /\s*\[@([^\]]+)\]/g;
const LINK = /\[\[([a-z]+)\/([a-z0-9-]+)\|([^\]]+)\]\]/g;

export const citedIn = (body: string): string[] =>
  [...body.matchAll(CITE)].flatMap((m) => m[1].split(',').map((id) => id.trim()));

export const linkedIn = (body: string): { collection: string; id: string }[] =>
  [...body.matchAll(LINK)].map((m) => ({ collection: m[1], id: m[2] }));

/** Paragraphs that make a statement and give no source. Headings and lists are left out. */
export const uncitedParagraphs = (body: string): string[] =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('#') && !/\[@/.test(p));

/** One line of plain text to HTML, with `*titles*` in italics. */
export const italics = (line: string): string =>
  line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<em>$1</em>');

const PART = /^## (.+)$/gm;
const slug = (title: string) => title.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The parts of a long text, for a list of contents. */
export const partsOf = (body: string): { id: string; title: string }[] =>
  [...body.matchAll(PART)].map((m) => ({ id: slug(m[1]), title: smarten(m[1]) }));

/** Gives each part an address of its own. */
export const withAnchors = (html: string, parts: { id: string }[]): string => {
  let n = 0;
  return html.replace(/<h2>/g, () => `<h2 id="${parts[n++].id}">`);
};

/** Minutes to read a text, at 220 words a minute. */
export const minutesToRead = (body: string): number =>
  Math.max(1, Math.round(body.replace(CITE, '').replace(LINK, '$3').split(/\s+/).filter(Boolean).length / 220));

/** Entry text to HTML: `[@source-id]` becomes a numbered note, `[[people/king-oliver|Oliver]]` a link. */
export function renderBody(body: string, references: References): string {
  const text = smarten(body)
    .replace(LINK, (_, collection, id, label) => `[${label}](/${collection}/${id}/)`)
    .replace(CITE, (_, ids: string) => references.marks(ids.split(',').map((id) => id.trim())));
  // Neighbouring notes need a gap so that 1 and 2 do not read as 12.
  return (marked.parse(text, { async: false }) as string).replace(/<\/sup><sup class="cite"/g, '</sup><sup class="cite next"');
}
