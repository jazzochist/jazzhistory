// Every link and #anchor inside the built site has to lead somewhere.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? 'dist';
const pages = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('pagefind'));
const html = new Map(pages.map((f) => [f, readFileSync(join(root, f), 'utf8')]));
const ids = new Map([...html].map(([f, text]) => [f, new Set([...text.matchAll(/\sid="?([^"\s>]+)/g)].map((m) => m[1]))]));

const broken = new Set();
let count = 0;
for (const [page, text] of html) {
  for (const [, quoted, bare] of text.matchAll(/\s(?:href|src)=(?:"([^"]*)"|([^\s>"]+))/g)) {
    const link = quoted ?? bare;
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    count++;
    const [path, anchor] = link.split('#');
    const clean = decodeURI(path.split('?')[0]);
    if (clean && !clean.startsWith('/')) { broken.add(`${page}: ${link} is not a full path`); continue; }
    let target = clean ? join(clean.slice(1)) : page;
    const file = join(root, target);
    if (clean && existsSync(file) && statSync(file).isDirectory()) target = join(target, 'index.html');
    if (!existsSync(join(root, target))) broken.add(`${page}: ${link}`);
    else if (anchor && !ids.get(target)?.has(anchor)) broken.add(`${page}: ${link} has no such anchor`);
  }
}
if (broken.size) {
  console.error(`${broken.size} broken link(s):\n${[...broken].join('\n')}`);
  process.exit(1);
}
console.log(`${count} links on ${pages.length} pages all lead somewhere.`);
