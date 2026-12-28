import { knowledge, slug, type Move, type Person } from './content';
import { year } from './dates';

/** It will be a box set of its own, with a record for each city. Until then its cities are in Places. */
const LATER = 'United States';

const COLORS = ['blue', 'red', 'ink', 'sky', 'white'] as const;
export type SleeveColor = (typeof COLORS)[number];

export type Arrival = { year: number; stayed: boolean };

const STAYS = ['home', 'long stay'];
export const isStay = (m: Move) => STAYS.includes(m.kind);

async function build() {
  const { moves, places, countries, get } = await knowledge();
  const countryOf = (ref?: { collection: 'places'; id: string }) => ref && get(ref).data.country;

  /** Works from the birthplace as written: "Copenhagen", "Nice, France". "Paris, Kentucky" is not France. */
  const bornIn = (person: Person, country: string) => {
    const [town, ...rest] = (person.data.born.place ?? '').split(',').map((s) => s.trim());
    if (rest.length) return rest.at(-1) === country;
    return town === country || places.some((p) => p.data.country === country && p.data.name === town);
  };

  const names = new Set([...countries.map((c) => c.data.name), ...moves.flatMap((m) => [countryOf(m.from), countryOf(m.to)])]);
  names.delete(undefined);
  names.delete(LATER);

  return ([...names] as string[]).sort().map((name, i) => {
    const entry = countries.find((c) => c.data.name === name);
    const home = places.filter((p) => p.data.country === name);
    const own = (p: Person) => bornIn(p, name) || !!entry?.data.people.some((o) => o.id === p.id);

    const into = moves.filter((m) => countryOf(m.to) === name && countryOf(m.from) !== name);
    const out = moves.filter((m) => countryOf(m.from) === name && countryOf(m.to) !== name);
    const within = moves.filter((m) => countryOf(m.from) === name && countryOf(m.to) === name);

    const arrivals = into.filter((m) => !own(m.person));
    const count = (list: Move[]) => new Set(list.map((m) => m.person.id)).size;
    const stays = arrivals.filter(isStay);
    const leftAgain = stays.filter((m) => m.until || out.some((o) => o.person.id === m.person.id && o.left >= m.left));
    const last = moves.length ? into.concat(out).map((m) => year(m.left)) : [];

    return {
      id: slug(name),
      name,
      entry,
      places: home,
      continent: home[0].data.continent,
      color: entry?.data.color ?? (COLORS[i % COLORS.length] as SleeveColor),
      line: entry?.data.line,
      years: entry?.data.years ?? (last.length ? [...new Set([Math.min(...last), Math.max(...last)])].join(' to ') : ''),
      into,
      out,
      within,
      own,
      dots: arrivals.map((m): Arrival => ({ year: year(m.left), stayed: isStay(m) })),
      arrived: count(arrivals),
      stayed: count(stays),
      left: count(leftAgain),
      wentAbroad: count(out.filter((m) => own(m.person) && isStay(m))),
    };
  });
}

export type Country = Awaited<ReturnType<typeof build>>[number];

let once: ReturnType<typeof build> | undefined;
/** Every country outside the United States that a musician has come from or gone to. */
export const countryRecords = () => (import.meta.env.PROD ? (once ??= build()) : build());

/** "12 arrived, 5 stayed, 3 left again" */
export function tally({ arrived, stayed, left }: Country): string {
  if (!arrived) return 'Nobody has arrived yet';
  return [`${arrived} arrived`, stayed && `${stayed} stayed`, left && `${left} left again`].filter(Boolean).join(', ');
}
