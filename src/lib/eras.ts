/** Sleeve color for each era's motif. */
export const ERA_COLORS = {
  roots: 'ink',
  ragtime: 'sky',
  early: 'white',
  blues: 'red',
  chicago: 'sky',
  newyork: 'ink',
  kansas: 'white',
} as const;

export type EraMotif = keyof typeof ERA_COLORS;
