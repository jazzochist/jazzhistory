import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// A date is written only as exactly as it is known: 1922, 1922-07 or 1922-07-08.
const when = z.coerce
  .string()
  .regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, 'Write dates as YYYY, YYYY-MM or YYYY-MM-DD, in quotes');

const certainty = z.enum(['firm', 'about', 'disputed']).default('firm');
const sources = z.array(reference('sources')).min(1, 'Every entry needs at least one source');

const md = (name: string) => glob({ pattern: '**/*.md', base: `./src/content/${name}` });
const yaml = (name: string) => glob({ pattern: '**/*.yaml', base: `./src/content/${name}` });

const life = z.object({
  date: when,
  certainty,
  place: z.string().optional(),
  check: reference('checks').optional(),
});

const people = defineCollection({
  loader: md('people'),
  schema: z.object({
    name: z.string(),
    sort: z.string(),
    line: z.string(),
    does: z.string(),
    group: z.enum(['Brass', 'Reeds', 'Piano', 'Rhythm', 'Voice', 'Leaders', 'Keepers']),
    // The date is left out when nobody has published one. We say so on the page and do not guess.
    born: life.partial({ date: true }),
    // Left out while the musician is living. `died: {}` means that we have found no date of death.
    died: life.partial({ date: true }).optional(),
    active: z.tuple([z.number().int(), z.number().int()]),
    bands: z.array(reference('bands')).default([]),
    ties: z
      .array(z.object({ to: reference('people'), year: z.number().int(), how: z.string(), source: reference('sources') }))
      .default([]),
    listen: z.array(z.object({ to: reference('recordings'), why: z.string() })).default([]),
    checks: z.array(reference('checks')).default([]),
    sources,
  }),
});

// One file per musician, holding their journeys in order.
const moves = defineCollection({
  loader: yaml('moves'),
  schema: z.object({
    person: reference('people'),
    moves: z
      .array(
        z.object({
          from: reference('places').optional(),
          to: reference('places'),
          left: when,
          until: when.optional(),
          certainty,
          kind: z.enum(['home', 'long stay', 'tour', 'service', 'camp']),
          what: z.string(),
          why: z.string().optional(),
          with: z.array(z.string()).default([]),
          check: reference('checks').optional(),
          sources,
        }),
      )
      .min(1),
  }),
});

// What a record holds besides its journeys: its own musicians, its record keepers, and its events.
const events = z
  .array(
    z.object({
      date: when,
      until: when.optional(),
      certainty,
      what: z.string(),
      people: z.array(reference('people')).default([]),
      place: reference('places').optional(),
      check: reference('checks').optional(),
      sources,
    }),
  )
  .default([]);
const color = z.enum(['red', 'sky', 'ink', 'white', 'blue']);

const places = defineCollection({
  loader: md('places'),
  schema: z.object({
    name: z.string(),
    kind: z.enum(['city', 'country', 'district', 'venue', 'studio']),
    in: reference('places').optional(),
    country: z.string(),
    continent: z.enum(['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America']),
    line: z.string(),
    from: when.optional(),
    to: when.optional(),
    // Order in the Places view, west to east. Only cities that appear there need it.
    column: z.number().int().optional(),
    // A city with a record of its own in a country's box set.
    record: z
      .object({
        years: z.string(),
        color,
        people: z.array(reference('people')).default([]),
        keepers: z.array(reference('people')).default([]),
        events,
      })
      .optional(),
    sources,
  }),
});

// A country's record: its liner notes, its own musicians, and what happened there. The journeys
// to and from it are added when the site is built, so a country without a file still has a page.
const countries = defineCollection({
  loader: md('countries'),
  schema: z.object({
    name: z.string(), // exactly as the places in it give their country
    line: z.string(),
    years: z.string(),
    color,
    people: z.array(reference('people')).default([]), // its own musicians
    keepers: z.array(reference('people')).default([]), // its writers, collectors and discographers
    events,
    sources,
  }),
});

const recordings = defineCollection({
  loader: md('recordings'),
  schema: z.object({
    title: z.string(),
    // An album, with the story of how it was made. The others are single sides of a record.
    album: z.boolean().default(false),
    credit: z.string(),
    date: when,
    until: when.optional(), // the last day of recording, when it took more than one
    released: z.string().optional(),
    place: reference('places'),
    label: z.string(),
    composer: z.string().optional(),
    players: z.array(z.object({ name: z.string(), plays: z.string(), person: reference('people').optional() })).min(1),
    line: z.string(),
    hear: z.array(z.string()).default([]),
    sources,
  }),
});

const bands = defineCollection({
  loader: md('bands'),
  schema: z.object({
    name: z.string(),
    line: z.string(),
    from: when,
    to: when.optional(),
    members: z.array(z.object({ name: z.string(), plays: z.string(), person: reference('people').optional() })),
    sources,
  }),
});

const eras = defineCollection({
  loader: md('eras'),
  schema: z.object({
    name: z.string(),
    order: z.number().int(),
    line: z.string(),
    years: z.string(),
    motif: z.enum(['roots', 'ragtime', 'early', 'blues', 'chicago', 'newyork', 'kansas', 'swing', 'western', 'bebop', 'cool', 'hardbop', 'free', 'fusion', 'today']),
    people: z.array(reference('people')).default([]),
    recordings: z.array(reference('recordings')).default([]),
    sources,
  }),
});

const ideas = defineCollection({
  loader: md('ideas'),
  schema: z.object({
    name: z.string(),
    line: z.string(),
    hear: z.array(reference('recordings')).default([]),
    sources,
  }),
});

const stories = defineCollection({
  loader: md('stories'),
  schema: z.object({
    title: z.string(),
    order: z.number().int(),
    // A long read. It stands first on the Stories page and lists its parts.
    long: z.boolean().default(false),
    line: z.string(),
    years: z.string(),
    people: z.array(reference('people')).default([]),
    sources,
  }),
});

// A question that sources answered differently, and what the evidence says.
const checks = defineCollection({
  loader: md('checks'),
  schema: z.object({
    question: z.string(),
    order: z.number().int(),
    answer: z.string(),
    status: z.enum(['settled', 'likely', 'open']),
    claims: z.array(z.object({ says: z.string(), source: reference('sources').optional(), who: z.string().optional() })).min(2),
    about: z.array(reference('people')).default([]),
    checked: when,
    sources,
  }),
});

const sourcesCollection = defineCollection({
  loader: yaml('sources'),
  schema: z.object({
    title: z.string(),
    by: z.string().optional(),
    publisher: z.string(),
    year: z.coerce.string().optional(),
    url: z.url(),
    // How much weight it carries.
    kind: z.enum(['discography', 'museum or archive', 'scholarship', 'reference work', 'journalism', 'open encyclopedia']),
    read: when,
    note: z.string().optional(),
  }),
});

export const collections = {
  people, moves, places, countries, recordings, bands, eras, ideas, stories, checks, sources: sourcesCollection,
};
