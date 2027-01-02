/**
 * The order in which stories take the cover, one an hour. Every short story has one turn in a round.
 * Long reads have two turns in five, so each of them comes back several times.
 */
export function rotation<T>(stories: T[], isLong: (story: T) => boolean): T[] {
  const long = stories.filter(isLong);
  const short = stories.filter((s) => !isLong(s));
  if (!long.length || !short.length) return stories;
  let turn = 0;
  const nextLong = () => long[turn++ % long.length];
  const round = short.flatMap((s, i) => (i % 3 === 2 ? [s] : [s, nextLong()]));
  // If the length shared a factor with 24, someone who comes at the same hour every day would keep seeing the same few.
  while (long.length > 3 && (round.length % 2 === 0 || round.length % 3 === 0)) round.push(nextLong());
  return round;
}
