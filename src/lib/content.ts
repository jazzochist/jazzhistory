import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';
import { citedIn, linkedIn, smarten } from './markup';
import { isAfter, year } from './dates';

export type Person = CollectionEntry<'people'>;
export type Place = CollectionEntry<'places'>;
export type Recording = CollectionEntry<'recordings'>;
export type Check = CollectionEntry<'checks'>;
export type Source = CollectionEntry<'sources'>;

export type Move = CollectionEntry<'moves'>['data']['moves'][number] & { person: Person };

const NAMES = ['people', 'moves', 'places', 'countries', 'recordings', 'bands', 'eras', 'ideas', 'stories', 'checks', 'sources'] as const;

/** Collections whose entries have a page of their own. */
const PAGES = ['people', 'places', 'countries', 'recordings', 'bands', 'eras', 'ideas', 'stories', 'checks'];

export const href = (collection: string, id: string) =>
  collection === 'sources' ? `/sources/#${id}` : `/${collection}/${id}/`;

/** 'United Kingdom' lives at /countries/united-kingdom/. */
export const slug = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

const isReference = (v: unknown): v is { collection: string; id: string } =>
  typeof v === 'object' && v !== null && 'collection' in v && 'id' in v;

function walk(value: unknown, visit: (v: unknown) => unknown): unknown {
  if (isReference(value)) return visit(value);
  if (Array.isArray(value)) return value.map((v) => walk(v, visit));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, visit)]));
  }
  return visit(value);
}

async function load() {
  const read = async <C extends CollectionKey>(name: C) => {
    const entries = await getCollection(name);
    return entries.map((e) => ({ ...e, data: walk(e.data, (v) => (typeof v === 'string' && !v.startsWith('http') ? smarten(v) : v)) }) as CollectionEntry<C>);
  };

  const people = (await read('people')).sort((a, b) => a.data.sort.localeCompare(b.data.sort));
  const journeys = await read('moves');
  const places = (await read('places')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const countries = (await read('countries')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const recordings = (await read('recordings')).sort((a, b) => a.data.date.localeCompare(b.data.date));
  const bands = (await read('bands')).sort((a, b) => a.data.from.localeCompare(b.data.from));
  const eras = (await read('eras')).sort((a, b) => a.data.order - b.data.order);
  const ideas = (await read('ideas')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const stories = (await read('stories')).sort((a, b) => a.data.order - b.data.order);
  const checks = (await read('checks')).sort((a, b) => a.data.order - b.data.order);
  const sources = (await read('sources')).sort((a, b) => a.data.publisher.localeCompare(b.data.publisher) || a.data.title.localeCompare(b.data.title));

  const all = { people, moves: journeys, places, countries, recordings, bands, eras, ideas, stories, checks, sources };
  const index = new Map<string, unknown>();
  for (const name of NAMES) for (const e of all[name]) index.set(`${name}/${e.id}`, e);

  const get = <C extends CollectionKey>(ref: { collection: C; id: string }) => {
    const found = index.get(`${ref.collection}/${ref.id}`);
    if (!found) throw new Error(`No entry ${ref.collection}/${ref.id}`);
    return found as CollectionEntry<C>;
  };

  const problems: string[] = [];
  for (const name of NAMES) {
    for (const entry of all[name]) {
      const where = `${name}/${entry.id}`;
      const need = (collection: string, id: string) => {
        if (!index.has(`${collection}/${id}`)) problems.push(`${where} points to ${collection}/${id}, which does not exist`);
      };
      walk(entry.data, (v) => (isReference(v) && need(v.collection, v.id), v));
      const body = entry.body ?? '';
      for (const id of citedIn(body)) need('sources', id);
      for (const link of linkedIn(body)) {
        need(link.collection, link.id);
        if (!PAGES.includes(link.collection)) problems.push(`${where} links to ${link.collection}, which has no pages`);
      }
    }
  }
  const THIS_YEAR = new Date().getFullYear();
  for (const p of people) {
    const { born, died, active } = p.data;
    if (died?.date && born.date && !isAfter(died.date, born.date)) problems.push(`people/${p.id} died before being born`);
    if (active[0] > active[1] || (born.date && active[0] < year(born.date)) || active[1] > (died?.date ? year(died.date) : THIS_YEAR)) {
      problems.push(`people/${p.id} has working years outside the dates of birth and death, or in the future`);
    }
  }
  for (const j of journeys) {
    const { person, moves } = j.data;
    if (person.id !== j.id) problems.push(`moves/${j.id} is about ${person.id}; the file should carry the same name`);
    moves.forEach((m, i) => {
      if (m.until && isAfter(m.left, m.until)) problems.push(`moves/${j.id} number ${i + 1} ends before it starts`);
      if (i && isAfter(moves[i - 1].left, m.left)) problems.push(`moves/${j.id} number ${i + 1} is out of order`);
    });
  }
  for (const c of countries) {
    if (!places.some((p) => p.data.country === c.data.name)) problems.push(`countries/${c.id} is called ${c.data.name}, but no place gives that as its country`);
    if (c.id !== slug(c.data.name)) problems.push(`countries/${c.id} should be named ${slug(c.data.name)}.md`);
  }
  for (const [where, events] of [...countries.map((c) => [`countries/${c.id}`, c.data.events] as const), ...places.map((p) => [`places/${p.id}`, p.data.record?.events ?? []] as const)]) {
    events.forEach((e, i) => {
      if (i && isAfter(events[i - 1].date, e.date)) problems.push(`${where} event ${i + 1} is out of order`);
    });
  }
  if (problems.length) throw new Error(`The entries have ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);

  const moves: Move[] = journeys
    .flatMap((j) => j.data.moves.map((m) => ({ ...m, person: get(j.data.person) })))
    .sort((a, b) => a.left.localeCompare(b.left) || a.person.data.sort.localeCompare(b.person.data.sort));

  const movesOf = (id: string) => moves.filter((m) => m.person.id === id);
  const checksAbout = (id: string) =>
    checks.filter((c) => c.data.about.some((p) => p.id === id) || people.find((p) => p.id === id)?.data.checks.some((k) => k.id === c.id));

  /** A tie is written once, on either musician's entry, and shown on both. */
  const tiesOf = (id: string) => {
    const mine = people.find((p) => p.id === id)!.data.ties.map((t) => ({ ...t, other: get(t.to), own: true }));
    const theirs = people.flatMap((p) => p.data.ties.filter((t) => t.to.id === id).map((t) => ({ ...t, other: p, own: false })));
    const seen = new Set(mine.map((t) => t.other.id));
    return [...mine, ...theirs.filter((t) => !seen.has(t.other.id))].sort((a, b) => a.year - b.year);
  };

  return { ...all, moves, get, movesOf, checksAbout, tiesOf };
}

let once: ReturnType<typeof load> | undefined;
/** Everything in the knowledgebase, checked. A broken reference stops the build here. */
export const knowledge = () => (import.meta.env.PROD ? (once ??= load()) : load());
