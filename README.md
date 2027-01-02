# Jazz History

A jazz history knowledgebase. It runs from ragtime and New Orleans through swing and bebop to cool jazz, bossa nova and hard bop, and is still growing.

## Run it

```
npm install
npm run dev        # http://localhost:4321, updates as you edit (search needs a build)
npm run build      # checks everything and writes the site to dist/
npm run preview    # serves dist/, with search
npm test           # tests for citations, links and dates
npm run fold       # after a build: folds the site into preview/, one page that can be shared without a server
```

`npm run build` stops if an entry points at something that does not exist, if dates are out of order, or if a link in the finished site leads nowhere.

## Publishing

Every merge into `main` is built and published at https://jazzhistory.briantervo.com by `.github/workflows/publish.yml`. If a test or the build fails, nothing is published and the last good version stays up. The address is set in the repository's Pages settings, not in a file.

## Add an entry

Every entry is one text file in `src/content/`. The file name becomes the address: `people/king-oliver.md` is `/people/king-oliver/`. The easiest way to start is to copy a file of the same kind.

| Folder | One file is |
| --- | --- |
| `people` | a musician: dates, instrument, bands, who they knew, what to hear. Critics, discographers and archivists go here too, in the group `Keepers` |
| `moves` | one musician's journeys, in order |
| `places` | a city, district, venue or studio |
| `countries` | a country's record: a line for the sleeve, liner notes, its own musicians and record keepers, and its events by year |
| `recordings` | one record: date, place, label, players, what to listen for. `album: true` makes it an album, and its text tells how it was made |
| `bands` | a band and who was in it |
| `stories` | a longer piece. `long: true` makes it a long read, which stands first and lists its parts |
| `eras`, `ideas` | a period, or something to listen for, such as stop-time |
| `checks` | a question that sources answer differently, and what the evidence says |
| `sources` | one source, with a link and the date it was read |

The fields each kind needs are in `src/content.config.ts`.

### Writing

- `[@source-id]` after a sentence cites `sources/source-id.yaml`. Use `[@one, two]` for several. The page numbers them.
- `[[people/king-oliver|King Oliver]]` links to another entry.
- Dates go in quotes and only as exactly as they are known: `"1922"`, `"1922-07"` or `"1922-07-08"`.
- Leave out the date in `born` when nobody has published one. The page then says so.
- Leave out `died` for a living musician. Write `died: {}` when nobody seems to have published a date of death. Let `active` end with the last year they are known to have worked.
- `certainty` is `firm` (the default), `about` or `disputed`. A disputed date should have an entry in `checks`.

### The cover

The story on the front page changes every hour, and everyone sees the same one. New stories join by themselves. Long reads have about two hours in five. The order is made in `src/lib/rotation.ts`. The sleeve shows the story's own picture if it has one, and otherwise the instrument of the musician it is about.

### Pictures

A page shows its picture as soon as a file with the right name is in `src/assets/art/`. Without one it shows its drawn shapes.

| File | Where it shows |
| --- | --- |
| `home.jpg` | the sleeve on the front page for a story with no picture and no musicians, square |
| `eras/bebop.jpg` | that era's sleeve and page, square |
| `people/trumpet.jpg` | everyone whose first instrument is the trumpet or cornet, 5:4. The other names are in `src/lib/art.ts` |
| `places/chicago.jpg`, `stories/congo-square.jpg` | the top of that page, 5:4 |
| `countries/denmark.jpg` | the top of that country's page, 5:4. Its sleeve too, square. Without it both show the arrivals as dots |

Add `-2`, `-3` and so on for more than one, such as `people/trumpet-2.jpg`. They are shared out among the people who play it. Save files at about 2000 pixels wide.

These are illustrations and are labelled that way. Do not add an invented picture of a real person, or one that could be taken for a historical photograph.

### A journey

```yaml
person: louis-armstrong        # same as the file name
moves:
  - from: new-orleans          # both ends are entries in places/
    to: chicago
    left: "1922-07-08"
    until: "1924"              # only if it was temporary
    certainty: firm
    kind: home                 # home, long stay, tour, service or camp (taken there by force)
    what: Arrives at the Illinois Central station at about eleven at night.
    why: King Oliver sent for a second cornet.
    with: []
    check: armstrong-chicago   # only if the date was in question
    sources: [lahm-arrival]
```

A new city needs a file in `places/` with a `column` number, which sets its position from west to east on the Places chart. Filters for musician, city, country and year pick up new entries by themselves.

### A country

Every country that someone has traveled to or from already has a record, made from `moves`. It counts who arrived, who stayed and who left again. A file in `countries/` adds the liner notes and the events. Its name is the country's name in small letters, such as `united-kingdom.md`, and `name` must be the country as `places/` writes it.

```yaml
events:                        # in order of date
  - date: "1972"
    certainty: firm
    what: Nils Winther founds SteepleChase Records.
    people: []                 # links to entries in people/
    place: jazzhus-montmartre  # optional
    sources: [wp-steeplechase]
```

When cities in a country have a `record` of their own, as in the United States, the page becomes a box set with a sleeve for each city. A city's record goes in its file in `places/`:

```yaml
record:
  years: 1902 to today
  color: blue                  # red, blue, sky, ink or white
  people: [walter-dyett]       # its own musicians
  keepers: []                  # its record keepers
  events: []                   # written as for a country
```

A club, a street or a neighborhood is a place too, with `in: chicago`. It has no `column`.

Journeys do not go here. They are read from `moves`, and the page puts them between the events.

### Sources

Prefer, in this order: company files and discographies, archives and museums, scholarship, edited reference works, journalism, open encyclopedias. Course notes and private documents are for background only. They are not cited, quoted or stored here.
