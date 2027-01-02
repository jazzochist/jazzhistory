import type { ImageMetadata } from 'astro';
import type { CollectionEntry } from 'astro:content';
import type { Person } from './content';

// Pictures live in src/assets/art. A page shows its own as soon as a file with the right name is there:
//   home.jpg, eras/bebop.jpg, stories/congo-square.jpg, places/chicago.jpg, people/trumpet.jpg
// Add -2, -3 and so on for more than one (people/trumpet-2.jpg), and entries that share a picture take turns.
const files = import.meta.glob<ImageMetadata>('/src/assets/art/**/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
const pictures = new Map<string, ImageMetadata[]>();
for (const path of Object.keys(files).sort()) {
  const name = path.replace('/src/assets/art/', '').replace(/(-\d+)?\.\w+$/, '');
  pictures.set(name, [...(pictures.get(name) ?? []), files[path]]);
}
export const hasPictures = pictures.size > 0;

const spread = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export function pictureFor(name: string, id = name): ImageMetadata | undefined {
  const all = pictures.get(name);
  return all?.[spread(id) % all.length];
}

const INSTRUMENTS: [string, RegExp][] = [
  ['trumpet', /trumpet|cornet|flugelhorn/],
  ['trombone', /trombon/],
  ['saxophone', /saxophon/],
  ['clarinet', /clarinet/],
  ['flute', /flut/],
  ['vibraphone', /vibraphon|vibes|marimba/],
  ['violin', /violin|fiddl/],
  ['guitar', /guitar|banjo/],
  ['bass', /\bbass(ist)?\b/],
  ['drums', /drum|percussion/],
  ['voice', /sing|voice|vocal/],
  ['piano', /pian|organ|keyboard/],
];
const BY_GROUP = { Brass: 'trumpet', Reeds: 'saxophone', Piano: 'piano', Rhythm: 'drums', Voice: 'voice', Leaders: 'score', Keepers: 'score' };

/** The instrument named first in what they do. Bass clarinet and the like go with the clarinet. */
export function instrumentOf({ data }: Person): string {
  const does = data.does.toLowerCase().replace(/bass (clarinet|saxophon|trombon)/g, '$1');
  const found = INSTRUMENTS.map(([name, word]) => ({ name, at: does.search(word) })).filter((f) => f.at >= 0);
  return found.sort((a, b) => a.at - b.at)[0]?.name ?? BY_GROUP[data.group];
}

/** For the cover: the story's own picture, or the instrument of the musician it is named after, or else of the first one in it. */
export function coverFor(story: CollectionEntry<'stories'>, get: (ref: { collection: 'people'; id: string }) => Person): ImageMetadata | undefined {
  const { people } = story.data;
  const who = people.find((p) => story.id.startsWith(`${p.id}-`)) ?? people[0];
  return pictureFor(`stories/${story.id}`) ?? (who && pictureFor(`people/${instrumentOf(get(who))}`, who.id)) ?? pictureFor('home');
}
