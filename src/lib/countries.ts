import { knowledge, slug, type Move, type Person } from './content';
import { year } from './dates';

/** A box set: its cities have records of their own. */
export const BOX = 'United States';
const STATES = /(^|, |\b)(Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|D\.C\.|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|New York City|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming)$/;

const COLORS = ['blue', 'red', 'ink', 'sky', 'white'] as const;
export type SleeveColor = (typeof COLORS)[number];

export type Arrival = { year: number; stayed: boolean };

const STAYS = ['home', 'long stay'];
export const isStay = (m: Move) => STAYS.includes(m.kind);

const count = (list: Move[]) => new Set(list.map((m) => m.person.id)).size;

/** Who came from somewhere else, who stayed, and who left again. */
function arrivalsIn(into: Move[], out: Move[], own: (p: Person) => boolean) {
  const arrivals = into.filter((m) => !own(m.person));
  const stays = arrivals.filter(isStay);
  const leftAgain = stays.filter((m) => m.until || out.some((o) => o.person.id === m.person.id && o.left >= m.left));
  return {
    arrivals,
    dots: arrivals.map((m): Arrival => ({ year: year(m.left), stayed: isStay(m) })),
    arrived: count(arrivals),
    stayed: count(stays),
    left: count(leftAgain),
  };
}

async function build() {
  const { moves, places, countries, get } = await knowledge();
  const countryOf = (ref?: { collection: 'places'; id: string }) => ref && get(ref).data.country;

  /** Works from the birthplace as written: "Copenhagen", "Nice, France". "Paris, Kentucky" is not France. */
  const bornIn = (person: Person, country: string) => {
    const [town, ...rest] = (person.data.born.place ?? '').split(',').map((s) => s.trim());
    // "Savannah, Georgia" is the state. "Tbilisi, Georgia" is the country, because Tbilisi is a place in it here.
    if (rest.at(-1) === 'Georgia') return country === (places.some((p) => p.data.country === 'Georgia' && p.data.name === town) ? 'Georgia' : BOX);
    if (country === BOX && STATES.test(person.data.born.place ?? '')) return true;
    if (rest.length) return rest.at(-1) === country;
    return town === country || places.some((p) => p.data.country === country && p.data.name === town);
  };

  const names = new Set([...countries.map((c) => c.data.name), ...moves.flatMap((m) => [countryOf(m.from), countryOf(m.to)])]);
  names.delete(undefined);

  return ([...names] as string[]).sort().map((name, i) => {
    const entry = countries.find((c) => c.data.name === name);
    const home = places.filter((p) => p.data.country === name);
    const own = (p: Person) => bornIn(p, name) || !!entry?.data.people.some((o) => o.id === p.id);

    // Most of the journeys that do not say where they began are Americans at home.
    const into = moves.filter((m) => countryOf(m.to) === name && countryOf(m.from) !== name && (name !== BOX || m.from));
    const out = moves.filter((m) => countryOf(m.from) === name && countryOf(m.to) !== name);
    const within = moves.filter((m) => countryOf(m.from) === name && countryOf(m.to) === name);

    const { arrivals, ...counts } = arrivalsIn(into, out, own);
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
      ...counts,
      wentAbroad: count(out.filter((m) => own(m.person) && isStay(m))),
    };
  });
}

export type Country = Awaited<ReturnType<typeof build>>[number];

let once: ReturnType<typeof build> | undefined;
/** Every country that a musician has come from or gone to. */
export const countryRecords = () => (import.meta.env.PROD ? (once ??= build()) : build());

/** "12 arrived, 5 stayed, 3 left again" */
export function tally({ arrived, stayed, left }: Pick<Country, 'arrived' | 'stayed' | 'left'>): string {
  if (!arrived) return 'Nobody has arrived yet';
  return [`${arrived} arrived`, stayed && `${stayed} stayed`, left && `${left} left again`].filter(Boolean).join(', ');
}

async function buildCities() {
  const { moves, places } = await knowledge();
  return places.filter((p) => p.data.country === BOX && !p.data.in).map((place, i) => {
    const { name, record } = place.data;
    const inside = new Set([place.id, ...places.filter((p) => p.data.in?.id === place.id).map((p) => p.id)]);
    const into = moves.filter((m) => inside.has(m.to.id) && !(m.from && inside.has(m.from.id)));
    const out = moves.filter((m) => m.from && inside.has(m.from.id) && !inside.has(m.to.id));
    const own = (p: Person) => [name, `${name} City`].includes(p.data.born.place ?? '') || !!record?.people.some((o) => o.id === p.id);
    const { arrivals: _, ...counts } = arrivalsIn(into, out, own);
    return { id: place.id, name: name.split(',')[0], place, record, into, out, own, color: record?.color ?? (COLORS[i % COLORS.length] as SleeveColor), ...counts, wentAway: count(out.filter((m) => own(m.person) && isStay(m))) };
  });
}

export type City = Awaited<ReturnType<typeof buildCities>>[number];

let onceCities: ReturnType<typeof buildCities> | undefined;
/** The records inside the box set of the United States, one for each city. */
export const cityRecords = () => (import.meta.env.PROD ? (onceCities ??= buildCities()) : buildCities());

/** The written ones first, then the busiest. */
export const busiest = (a: City, b: City) => Number(!!b.record) - Number(!!a.record) || b.into.length + b.out.length - a.into.length - a.out.length || a.name.localeCompare(b.name);

/** Enough to fill a record. The other towns are listed as singles. */
export const big = (c: City) => !!c.record || c.into.length + c.out.length >= 8;
