import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rotation } from '../src/lib/rotation.ts';

const isLong = (s: string) => s.startsWith('long');
const make = (long: number, short: number) => [
  ...Array.from({ length: short }, (_, i) => `short-${i}`),
  ...Array.from({ length: long }, (_, i) => `long-${i}`),
];

test('every story gets the cover, and long reads get it more often', () => {
  const stories = make(5, 59);
  const round = rotation(stories, isLong);
  assert.deepEqual(new Set(round), new Set(stories));
  const turns = (id: string) => round.filter((s) => s === id).length;
  assert.equal(turns('short-7'), 1);
  for (let i = 0; i < 5; i++) assert.ok(turns(`long-${i}`) >= 7);
});

test('no story has the cover two hours running, and a daily visitor gets to all of them', () => {
  for (let long = 4; long < 12; long++) {
    for (let short = 40; short < 90; short++) {
      const stories = make(long, short);
      const round = rotation(stories, isLong);
      round.forEach((s, i) => assert.notEqual(s, round[(i + 1) % round.length], `${long} long, ${short} short`));
      const daily = new Set(round.map((_, day) => round[(day * 24) % round.length]));
      assert.equal(daily.size, stories.length);
    }
  }
});

test('it works with only one kind of story', () => {
  assert.deepEqual(rotation(['a', 'b'], isLong), ['a', 'b']);
  assert.deepEqual(rotation(['long-a'], isLong), ['long-a']);
});
