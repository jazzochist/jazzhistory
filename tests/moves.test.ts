import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const folder = new URL('../src/content/moves/', import.meta.url);

test('no journey is written down twice', () => {
  const twice: string[] = [];
  for (const file of readdirSync(folder)) {
    const journeys = readFileSync(new URL(file, folder), 'utf8')
      .split(/^(?=  - )/m)
      .slice(1)
      .map((journey) => ['from', 'to', 'left'].map((key) => journey.match(new RegExp(`\\b${key}: (.*)`))?.[1]).join(' > '));
    if (new Set(journeys).size !== journeys.length) twice.push(file);
  }
  assert.deepEqual(twice, []);
});
