// Screenshot scenes behind ?shot=title|play|hint|clear. Each scene reaches
// its frame through the real game logic: levels are started for real,
// differences are found by clicking their recorded zones through the same
// judge path a mouse click takes, hints go through useHint(), and the
// title scene's stars come from recordClear(). Nothing is composited.
import { LEVELS } from './levels.js';
import { recordClear } from './save.js';

/** Stage `name` on `game` (the object main.js builds) and freeze its clock. */
export function stageShot(name, game) {
  if (name === 'title') return stageTitle(game);
  if (name === 'hint') return stageHint(game);
  if (name === 'clear') return stageClear(game);
  return stagePlay(game);
}

/** Title + level select with a few markets already cleared. */
function stageTitle(game) {
  const clears = [
    [LEVELS[0], 3, 34],
    [LEVELS[1], 3, 48],
    [LEVELS[2], 2, 71],
    [LEVELS[3], 3, 52],
    [LEVELS[4], 2, 66],
    [LEVELS[5], 1, 88],
  ];
  for (const [level, stars, time] of clears) recordClear(game.save, level, stars, time);
  game.goTitle();
  game.freezeAt(2.4);
}

/** Mid-hunt on level 7: three differences found, four still hiding. */
function stagePlay(game) {
  game.startLevel(LEVELS[6]);
  clickDiffs(game, 3);
  game.advanceTime(27);
  game.freezeAt(2.4);
}

/** A hint pulse glowing on an unfound difference, one hint left. */
function stageHint(game) {
  game.startLevel(LEVELS[6]);
  clickDiffs(game, 2);
  game.advanceTime(19);
  game.useHint();
  if (game.hint) game.hint.t = 0.45; // mid-pulse, rings at full glow
  game.freezeAt(2.4);
}

/** The clear screen after a full hunt with one honest mistake. */
function stageClear(game) {
  game.startLevel(LEVELS[6]);
  game.clickAtPanel(1, 40, 40); // a real miss: -5s, combo reset
  game.advanceTime(31);
  clickDiffs(game, game.diffs.length); // the last find clears the level
  if (game.screen === 'play') game.finishLevel();
  game.freezeAt(2.4);
}

/**
 * Click `count` difference zones on the right panel, for real, choosing a
 * spread across the scene (greedy max-min distance) the way a player's
 * finds naturally scatter between lanterns, signs and stalls.
 */
function clickDiffs(game, count) {
  const chosen = [];
  const pool = game.diffs.slice();
  while (chosen.length < count && pool.length > 0) {
    let best = pool[0];
    let bestScore = -1;
    for (const cand of pool) {
      const score = chosen.length === 0 ? cand.r : Math.min(...chosen.map((c) => Math.hypot(c.x - cand.x, c.y - cand.y)));
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    chosen.push(best);
    pool.splice(pool.indexOf(best), 1);
  }
  for (const diff of chosen) game.clickAtPanel(1, diff.x, diff.y);
}
