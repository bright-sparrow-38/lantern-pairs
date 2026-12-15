// Click judging, combo scoring and the end-of-level rating. A click is
// tested against the injector's recorded zones: inside an unfound zone is
// a find, inside a found zone is ignored, anywhere else costs five seconds.

export const MISS_PENALTY_SECONDS = 5;
export const HINTS_PER_LEVEL = 2;

/**
 * Judge one click at panel coordinates (x, y).
 * Returns { result: 'hit'|'already'|'miss', diff }.
 */
export function judgeClick(diffs, foundIds, x, y) {
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of diffs) {
    const dist = Math.hypot(diff.x - x, diff.y - y);
    if (dist <= diff.r && dist < nearestDist) {
      nearest = diff;
      nearestDist = dist;
    }
  }
  if (!nearest) return { result: 'miss', diff: null };
  if (foundIds.has(nearest.id)) return { result: 'already', diff: nearest };
  return { result: 'hit', diff: nearest };
}

/** Points for a find: a base award plus a combo bonus that grows per streak. */
export function findScore(combo) {
  return 100 + Math.min(combo, 8) * 25;
}

/**
 * The clear-screen rating. S needs a fast, clean hunt; every mistake and
 * every hint spent pulls the grade down one step at a time.
 */
export function rateClear({ timeUsed, timeLimit, mistakes, hintsUsed }) {
  const ratio = timeLimit > 0 ? timeUsed / timeLimit : 1;
  let points = 0;
  if (ratio <= 0.45) points += 3;
  else if (ratio <= 0.65) points += 2;
  else if (ratio <= 0.85) points += 1;
  if (mistakes === 0) points += 2;
  else if (mistakes <= 2) points += 1;
  if (hintsUsed === 0) points += 1;
  const grade = points >= 6 ? 'S' : points >= 4 ? 'A' : points >= 2 ? 'B' : 'C';
  const stars = grade === 'S' || grade === 'A' ? 3 : grade === 'B' ? 2 : 1;
  return { grade, stars, points };
}

/** mm:ss for HUD clocks and clear screens. */
export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
