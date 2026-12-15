// The twelve-level curve and the daily scene. Difficulty rises on three
// rails at once: more differences, less time, and a larger share of subtle
// edits (sign strokes, shades, missing stars).
import { hashSeed } from './rng.js';

export const LEVELS = [
  { n: 1, diffs: 3, time: 120, subtle: 0.0, name: 'First Lanterns' },
  { n: 2, diffs: 4, time: 115, subtle: 0.0, name: 'Market Wakes' },
  { n: 3, diffs: 4, time: 110, subtle: 0.25, name: 'Fruit Row' },
  { n: 4, diffs: 5, time: 105, subtle: 0.2, name: 'Sign Alley' },
  { n: 5, diffs: 6, time: 100, subtle: 0.33, name: 'Crowd Hour' },
  { n: 6, diffs: 6, time: 95, subtle: 0.33, name: 'Crate Corner' },
  { n: 7, diffs: 7, time: 90, subtle: 0.43, name: 'Lantern Strings' },
  { n: 8, diffs: 7, time: 85, subtle: 0.43, name: 'Moon Watch' },
  { n: 9, diffs: 8, time: 80, subtle: 0.5, name: 'Glyph Row' },
  { n: 10, diffs: 8, time: 75, subtle: 0.5, name: 'Deep Market' },
  { n: 11, diffs: 9, time: 68, subtle: 0.56, name: 'Last Stalls' },
  { n: 12, diffs: 10, time: 60, subtle: 0.6, name: 'Midnight Fair' },
];

/** The seed that builds level `n`'s market (fixed, so stars stay comparable). */
export function levelSeed(n) {
  return hashSeed(`lantern-pairs-level-${n}`);
}

/** Today's daily scene: seven differences, seeded by the calendar date. */
export function dailyLevel(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return { n: 0, diffs: 7, time: 90, subtle: 0.43, name: 'Daily Market', seed: hashSeed(`lantern-pairs-daily-${key}`), dailyKey: key };
}
