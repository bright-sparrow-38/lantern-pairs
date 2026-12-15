// WebAudio sound effects, synthesised on the fly: a bright chime for a
// find, a low thud for a miss, a shimmer for a hint and a small arpeggio
// when the last difference falls. M mutes; nothing loads over the network.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** A found difference: two rising notes, brighter as the combo grows. */
export function playFind(combo = 0) {
  if (!ensureCtx()) return;
  const t = ctx.currentTime;
  const lift = Math.min(combo, 8) * 30;
  tone(880 + lift, t, 0.16, 'sine', 0.18);
  tone(1318 + lift, t + 0.07, 0.22, 'sine', 0.14);
}

/** A miss: one low, dull thud. */
export function playMiss() {
  if (!ensureCtx()) return;
  tone(140, ctx.currentTime, 0.18, 'triangle', 0.2);
}

/** A hint: a soft two-note shimmer. */
export function playHint() {
  if (!ensureCtx()) return;
  const t = ctx.currentTime;
  tone(1568, t, 0.2, 'sine', 0.1);
  tone(2093, t + 0.1, 0.26, 'sine', 0.08);
}

/** Level clear: a five-note lantern-festival arpeggio. */
export function playClear() {
  if (!ensureCtx()) return;
  const t = ctx.currentTime;
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 'sine', 0.15));
}

/** Toggle mute; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
