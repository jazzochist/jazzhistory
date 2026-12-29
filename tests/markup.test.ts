import { test } from 'node:test';
import assert from 'node:assert/strict';
import { References, citedIn, italics, linkedIn, renderBody, smarten, uncitedParagraphs } from '../src/lib/markup.ts';
import { isAfter, lifespan, readable, withDoubt, year } from '../src/lib/dates.ts';
import { plain } from '../src/lib/plain.ts';

test('sources are numbered in the order they first appear, and reused', () => {
  const refs = new References();
  const html = renderBody('One. [@b, a]\n\nTwo. [@a] Three. [@c]', refs);
  assert.deepEqual(refs.ids, ['b', 'a', 'c']);
  assert.match(html, /One\.<sup class="cite"[^>]*><a href="#source-1"[^>]*>1<\/a><\/sup><sup class="cite next"[^>]*><a href="#source-2"/);
  assert.match(html, /Two\.<sup class="cite"[^>]*><a href="#source-2"/);
});

test('entry links become page links and keep quoted titles', () => {
  const html = renderBody('He wrote [[recordings/west-end-blues|"West End Blues"]].', new References());
  assert.match(html, /<a href="\/recordings\/west-end-blues\/">“West End Blues”<\/a>/);
});

test('citations and links can be listed for checking', () => {
  const body = 'A [[people/king-oliver|Oliver]] fact. [@x, y-2]';
  assert.deepEqual(citedIn(body), ['x', 'y-2']);
  assert.deepEqual(linkedIn(body), [{ collection: 'people', id: 'king-oliver' }]);
});

test('paragraphs without a source are found', () => {
  assert.deepEqual(uncitedParagraphs('## Heading\n\nCited. [@a]\n\nNot cited.'), ['Not cited.']);
});

test('quotes curl the right way', () => {
  assert.equal(smarten(`"Singin' the Blues" isn't new`), '“Singin’ the Blues” isn’t new');
});

test('dates are read only as exactly as they are written', () => {
  assert.equal(readable('1922-07-08'), '8 July 1922');
  assert.equal(readable('1922-07'), 'July 1922');
  assert.equal(withDoubt('1921', 'about'), 'about 1921');
  assert.equal(year('1922-07'), 1922);
});

test('a living musician has a birth year and no end', () => {
  assert.equal(lifespan('1926-11-01', '2024-11-09'), '1926 to 2024');
  assert.equal(lifespan('1937-05-04'), 'born 1937');
  assert.equal(lifespan(undefined, '1995-06-02'), 'died 1995');
  assert.equal(lifespan(), '');
});

test('a year and a month in that year are not out of order', () => {
  assert.equal(isAfter('1922', '1922-07'), false);
  assert.equal(isAfter('1923', '1922-07'), true);
});

test('a name can be typed without its special letters', () => {
  assert.equal(plain('İsmet Sıral'), 'ismet siral');
  assert.equal(plain('Zbigniew Namysłowski'), 'zbigniew namyslowski');
  assert.equal(plain('Sevinç Tevs'), 'sevinc tevs');
});

test('titles in one-line texts are set in italics', () => {
  assert.equal(italics('He made *Cumbia & Jazz* and *Travesía*.'), 'He made <em>Cumbia &amp; Jazz</em> and <em>Travesía</em>.');
});
