// Progress persistence in localStorage: unlocked levels, best stars and
// times per level, and the daily scene's best result. Everything degrades
// to an in-memory save when storage is unavailable.

const KEY = 'lantern-pairs-save-v1';

let memoryFallback = null;

export function emptySave() {
  return { unlocked: 1, stars: {}, bestTime: {}, daily: {} };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...emptySave(), ...JSON.parse(raw) };
  } catch {
    if (memoryFallback) return memoryFallback;
  }
  return emptySave();
}

export function storeSave(save) {
  memoryFallback = save;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: the in-memory copy above keeps the session going.
  }
}

/** Record a clear: keep the best stars/time and unlock the next level. */
export function recordClear(save, level, stars, timeUsed) {
  if (level.n > 0) {
    save.stars[level.n] = Math.max(save.stars[level.n] ?? 0, stars);
    const prev = save.bestTime[level.n];
    if (prev === undefined || timeUsed < prev) save.bestTime[level.n] = Math.round(timeUsed);
    save.unlocked = Math.max(save.unlocked, Math.min(12, level.n + 1));
  } else if (level.dailyKey) {
    const prev = save.daily[level.dailyKey];
    if (!prev || stars > prev.stars || (stars === prev.stars && timeUsed < prev.time)) {
      save.daily[level.dailyKey] = { stars, time: Math.round(timeUsed) };
    }
  }
  storeSave(save);
  return save;
}
