// Folds the built site into one page plus its fonts, for sharing as a private preview.
// Usage: npm run build && node scripts/preview.mjs preview
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const out = process.argv[2] ?? 'preview';
const read = (f) => readFileSync(join('dist', f), 'utf8');
const files = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('pagefind'));

/** '/people/king-oliver/' becomes the view named 'people-king-oliver'. */
const viewOf = (path) => path.replace(/^\/|\/$/g, '').replace(/\/?index\.html$|\.html$/, '').replaceAll('/', '-') || 'home';
const styles = new Set();
const sheets = new Set();
const views = [];
const scripts = [];
const index = [];
const pictures = new Set();
let frame;

// The site has each picture in several sizes. One in the middle is enough here.
const sizes = Map.groupBy(readdirSync('dist/_astro').filter((f) => /\.(webp|jpe?g|png|avif)$/.test(f)), (f) => f.split('.')[0]);
for (const list of sizes.values()) list.sort((a, b) => statSync(join('dist/_astro', a)).size - statSync(join('dist/_astro', b)).size);

// Pictures are copied beside the page as they are met.
const withPictures = (html) =>
  html.replace(/\/_astro\/([\w-]+)\.[\w.-]*?(webp|jpe?g|png|avif)\b/g, (_, name, type) => {
    pictures.add(`${name}.${type}`);
    return `art/${name}.${type}`;
  });

const relink = (html) =>
  withPictures(html).replace(/href="([/#][^"]*)"/g, (_, link) => {
    const [, path, query = '', anchor = ''] = link.match(/^([^?#]*)(\?[^#]*)?(?:#(.*))?$/);
    const view = path ? `href="#${viewOf(path)}"` : 'href="#"';
    return view + (path ? '' : ' data-here') + (query && ` data-query="${query}"`) + (anchor && ` data-anchor="${anchor}"`);
  });

const plain = (html) =>
  html.replace(/<(script|sup|svg)[\s\S]*?<\/\1>/g, '').replace(/<\/(p|h\d|li|span|b)>/g, '$& ').replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();

for (const file of files) {
  const html = read(file);
  // A page that only forwards to another has nothing to show here.
  if (html.includes('http-equiv="refresh"')) continue;
  for (const [, css] of html.matchAll(/<style>([\s\S]*?)<\/style>/g)) styles.add(css);
  for (const [, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) sheets.add(href);
  const name = viewOf('/' + file);
  const [whole, attributes, inner] = html.match(/<main([^>]*)>([\s\S]*)<\/main>/);
  const code = inner.match(/<script(?: type="module")?>([\s\S]*?)<\/script>/)?.[1] ?? html.replace(whole, '').match(/<script(?: type="module")?>([\s\S]*?)<\/script>/)?.[1];
  const main = relink(inner.replace(/<script(?: type="module")?>[\s\S]*?<\/script>/g, ''));
  const title = html.match(/<title>([\s\S]*?)<\/title>/)[1];
  views.push([name, { title: title.replaceAll('&amp;', '&'), bar: html.match(/<header class="top (\w+)"/)[1], html: main }]);
  // Each page's script gets its own idea of the address, because the preview has only one.
  if (code) scripts.push(`${JSON.stringify(name)}(location, history) {${code.replace(/import\([^)]*\)/g, 'Promise.resolve(finder)')}\n}`);
  const kind = attributes.match(/data-pagefind-meta="kind:([^"]+)"/)?.[1];
  if (kind) index.push({ url: name, kind, title: plain(inner.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]), text: plain(inner.replace(/<section[^>]*data-pagefind-ignore[\s\S]*?<\/section>/, '')) });
  if (name === 'home') frame = html;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'fonts'), { recursive: true });
mkdirSync(join(out, 'art'), { recursive: true });
for (const f of pictures) {
  const list = sizes.get(f.split('.')[0]);
  copyFileSync(join('dist/_astro', list[Math.floor(list.length / 2)]), join(out, 'art', f));
}
const css = [...sheets].map(read).join('\n').replace(/url\(\/_astro\/([^)]+)\)/g, (_, f) => {
  copyFileSync(join('dist/_astro', f), join(out, 'fonts', f));
  return `url(fonts/${f})`;
});

const header = relink(frame.match(/<header[\s\S]*?<\/header>/)[0]);
const footer = relink(frame.match(/<footer[\s\S]*?<\/footer>/)[0]);

// An artifact may be 32 MB at most. The pages are packed, and the browser unpacks them.
const packed = gzipSync(JSON.stringify({ views, index }), { level: 9 }).toString('base64');

writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jazz History</title>
<meta name="claude:search" content="Jazz History, a knowledgebase covering New Orleans to Chicago, 1897 to 1928. Browse musicians, recordings, places, stories and checked facts, follow musicians from city to city on a chart, and search every entry. Record-sleeve design in oxblood, kraft paper, shellac black and gold, with worn paper and period type.">
<style>${css}\n${[...styles].join('\n')}</style>
</head>
<body>
${header}
<main id="main" tabindex="-1" style="outline:0"><p class="wrap">Loading…</p></main>
${footer}
<script type="application/octet-stream" id="packed">${packed}</script>
<script type="module">
const main = document.querySelector('main');
const bar = document.querySelector('header.top');
const bytes = Uint8Array.from(atob(document.querySelector('#packed').textContent), (c) => c.charCodeAt(0));
const unpacked = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
const views = new Map(unpacked.views);
const entries = unpacked.index;
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const plain = (s) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ø/g, 'o');

// Stands in for the site's own search, which needs a web server.
const finder = {
  async search(q) {
    const words = plain(q).split(/\\s+/).filter(Boolean);
    const found = entries
      .map((e) => {
        const title = plain(e.title);
        const text = plain(e.text);
        if (!words.every((w) => text.includes(w) || title.includes(w))) return null;
        return { e, score: words.reduce((n, w) => n + (title.includes(w) ? 50 : 0) + (text.split(w).length - 1) / Math.sqrt(text.length / 400), 0) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
    return {
      results: found.map(({ e }) => ({
        async data() {
          const at = Math.max(0, plain(e.text).indexOf(words[0], e.title.length) - 60);
          const from = at ? e.text.indexOf(' ', at) + 1 : 0;
          const part = escape(e.text.slice(from, from + 190).replace(/\\s\\S*$/, ''));
          const mark = new RegExp(words.map((w) => w.replace(/[^\\p{L}\\p{N}]/gu, '\\\\$&')).join('|'), 'giu');
          return { url: '#' + e.url, meta: { title: e.title, kind: e.kind }, excerpt: part.replace(mark, '<mark>$&</mark>') };
        },
      })),
    };
  },
};

const scripts = {
${scripts.join(',\n')}
};

let next = { query: '', anchor: '' };
function show() {
  const asked = location.hash.slice(1) || 'home';
  const name = views.has(asked) ? asked : '404';
  const { query, anchor } = next;
  next = { query: '', anchor: '' };
  const view = views.get(name);
  const page = document.createElement('template');
  page.innerHTML = view.html;
  main.replaceChildren(page.content);
  document.title = view.title;
  bar.className = 'top ' + view.bar;
  for (const a of bar.querySelectorAll('nav a')) {
    const section = a.hash.slice(1);
    if (name === section || name.startsWith(section + '-')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  scripts[name]?.({ search: query, pathname: '' }, { replaceState() {} });
  const target = anchor && document.getElementById(anchor);
  if (target) target.scrollIntoView();
  else scrollTo(0, 0);
}
function go(view, query = '', anchor = '') {
  next = { query, anchor };
  if (location.hash === '#' + view) show();
  else location.hash = view;
}
document.addEventListener('click', (event) => {
  const a = event.target.closest?.('a[href^="#"]');
  if (!a || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  if ('here' in a.dataset) document.getElementById(a.dataset.anchor)?.scrollIntoView();
  else if (a.classList.contains('jump')) document.getElementById('picked').scrollIntoView();
  else go(a.hash.slice(1), a.dataset.query, a.dataset.anchor);
});
bar.querySelector('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const field = event.target.elements.q;
  go('search', '?q=' + encodeURIComponent(field.value));
  field.value = '';
});
addEventListener('hashchange', show);
show();
</script>
</body>
</html>
`);
console.log(`${views.length} pages folded into ${out}/index.html`);
