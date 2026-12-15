// Lantern Pairs: a spot-the-difference stroll through a lantern-lit night
// market. Two procedurally built panels sit side by side; the right one
// carries a handful of injected differences. Find them all before the
// lanterns burn down. This module owns the game state and input; the
// scene, injector, judge, renderer, audio and save live in their own files.
import { buildScene, PANEL_W, PANEL_H } from './generator.js';
import { injectDifferences } from './injector.js';
import { LEVELS, levelSeed, dailyLevel } from './levels.js';
import { judgeClick, findScore, rateClear, MISS_PENALTY_SECONDS, HINTS_PER_LEVEL } from './judge.js';
import { playFind, playMiss, playHint, playClear, toggleMute, isMuted } from './audio.js';
import { loadSave, recordClear } from './save.js';
import { drawPlay, drawTitle, drawClear, drawFail, drawButton, LEFT_PANEL, RIGHT_PANEL, VIEW_W, VIEW_H } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = {
  screen: 'title',
  save: loadSave(),
  titleScene: buildScene(levelSeed(7)),
  level: null,
  left: null,
  right: null,
  diffs: [],
  foundIds: new Set(),
  combo: 0,
  bestCombo: 0,
  score: 0,
  mistakes: 0,
  hintsLeft: HINTS_PER_LEVEL,
  hintsUsed: 0,
  timeLeft: 0,
  timeLimit: 0,
  hint: null,
  miss: null,
  shake: 0,
  particles: [],
  pops: new Map(),
  message: '',
  messageT: 0,
  rating: null,
  tNow: 0,
  frozen: false,
  hoverId: null,
  mouse: { x: -1, y: -1 },
};

game.goTitle = () => {
  game.screen = 'title';
  game.hint = null;
  game.miss = null;
  game.particles = [];
};

game.startLevel = (level) => {
  const seed = level.seed ?? levelSeed(level.n);
  const scene = buildScene(seed);
  const pair = injectDifferences(scene, level.diffs, level.subtle, seed);
  game.level = level;
  game.left = pair.left;
  game.right = pair.right;
  game.diffs = pair.diffs;
  game.foundIds = new Set();
  game.combo = 0;
  game.bestCombo = 0;
  game.score = 0;
  game.mistakes = 0;
  game.hintsLeft = HINTS_PER_LEVEL;
  game.hintsUsed = 0;
  game.timeLimit = level.time;
  game.timeLeft = level.time;
  game.hint = null;
  game.miss = null;
  game.shake = 0;
  game.particles = [];
  game.pops = new Map();
  game.rating = null;
  game.message = `Find ${level.diffs} differences!`;
  game.messageT = 2.2;
  game.screen = 'play';
};

/** One click in panel space (panel 0 = left, 1 = right), judged for real. */
game.clickAtPanel = (panel, px, py) => {
  if (game.screen !== 'play') return;
  const verdict = judgeClick(game.diffs, game.foundIds, px, py);
  if (verdict.result === 'hit') {
    game.foundIds.add(verdict.diff.id);
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    game.score += findScore(game.combo);
    game.pops.set(verdict.diff.id, game.tNow);
    spawnParticles(verdict.diff);
    playFind(game.combo);
    const left = game.diffs.length - game.foundIds.size;
    game.message = left > 0 ? `${verdict.diff.label}. ${left} to go!` : 'Last one found!';
    game.messageT = 2.2;
    if (game.hint && game.hint.diff.id === verdict.diff.id) game.hint = null;
    if (left === 0) game.finishLevel();
  } else if (verdict.result === 'miss') {
    game.mistakes += 1;
    game.combo = 0;
    game.timeLeft = Math.max(0, game.timeLeft - MISS_PENALTY_SECONDS);
    game.miss = { x: px, y: py, panel, t: 0 };
    game.shake = 1;
    playMiss();
    game.message = `Not there — minus ${MISS_PENALTY_SECONDS} seconds.`;
    game.messageT = 2;
    if (game.timeLeft <= 0) game.failLevel();
  }
};

/** Spend a hint: one unfound difference glows for 1.5 seconds. */
game.useHint = () => {
  if (game.screen !== 'play' || game.hintsLeft <= 0) return;
  const unfound = game.diffs.filter((d) => !game.foundIds.has(d.id));
  if (unfound.length === 0) return;
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  // Glow the unfound difference furthest from the panel edges, so the
  // pulse always lands fully in view.
  const edgeClearance = (d) => Math.min(d.x, PANEL_W - d.x, d.y, PANEL_H - d.y);
  const target = unfound.reduce((best, d) => (edgeClearance(d) > edgeClearance(best) ? d : best), unfound[0]);
  game.hint = { diff: target, t: 0 };
  playHint();
  game.message = 'A lantern glows where something changed…';
  game.messageT = 1.8;
};

game.finishLevel = () => {
  const timeUsed = game.timeLimit - game.timeLeft;
  game.rating = rateClear({ timeUsed, timeLimit: game.timeLimit, mistakes: game.mistakes, hintsUsed: game.hintsUsed });
  game.timeUsed = timeUsed;
  recordClear(game.save, game.level, game.rating.stars, timeUsed);
  playClear();
  game.screen = 'clear';
};

game.failLevel = () => {
  game.screen = 'fail';
  game.hint = null;
};

/** Let `seconds` of hunt time pass (the timer's own decrement, reused by shots). */
game.advanceTime = (seconds) => {
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
};

/** Freeze the animation clock at `t` for a screenshot frame. */
game.freezeAt = (t) => {
  game.tNow = t;
  game.frozen = true;
  game.shake = 0;
  game.miss = null;
  game.particles = [];
  game.messageT = 0;
};

function spawnParticles(diff) {
  const colors = ['#ffd23e', '#ffb02e', '#fff6d8', '#ff7a59'];
  for (const panel of [LEFT_PANEL, RIGHT_PANEL]) {
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2;
      game.particles.push({
        x: panel.x + diff.x,
        y: panel.y + diff.y,
        vx: Math.cos(ang) * (40 + (i % 3) * 22),
        vy: Math.sin(ang) * (40 + (i % 3) * 22) - 18,
        r: 2.5 + (i % 3),
        color: colors[i % colors.length],
        t: 0,
        life: 0.55,
      });
    }
  }
}

function update(dt) {
  game.tNow += dt;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 3.2);
  if (game.miss) {
    game.miss.t += dt;
    if (game.miss.t > 0.45) game.miss = null;
  }
  if (game.hint) {
    game.hint.t += dt;
    if (game.hint.t > 1.5) game.hint = null;
  }
  for (const p of game.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
  }
  game.particles = game.particles.filter((p) => p.t < p.life);
  if (game.screen === 'play') {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.failLevel();
    }
  }
}

function popFor(diff) {
  const start = game.pops.get(diff.id);
  if (start === undefined) return 1;
  const k = Math.min(1, (game.tNow - start) / 0.25);
  return 1 + (1 - k) * 0.55;
}

function playView() {
  return {
    left: game.left,
    right: game.right,
    diffs: game.diffs,
    foundIds: game.foundIds,
    timeLeft: game.timeLeft,
    timeLimit: game.timeLimit,
    combo: game.combo,
    score: game.score,
    hint: game.hint,
    miss: game.miss,
    shake: game.shake,
    particles: game.particles,
    t: game.tNow,
    popFor,
    showAll: game.screen === 'clear',
    levelLabel: game.level.n > 0 ? `LEVEL ${game.level.n}` : 'DAILY MARKET',
    levelName: game.level.name,
    message: game.messageT > 0 ? game.message : '',
    muted: isMuted(),
  };
}

function titleButtons() {
  const buttons = [];
  const cols = 4;
  const bw = 196;
  const bh = 86;
  const gapX = 18;
  const gapY = 16;
  const startX = VIEW_W / 2 - (cols * bw + (cols - 1) * gapX) / 2;
  const startY = 196;
  LEVELS.forEach((level, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    buttons.push({
      id: `level-${level.n}`,
      kind: 'level',
      n: level.n,
      name: level.name,
      stars: game.save.stars[level.n] ?? 0,
      locked: level.n > game.save.unlocked,
      x: startX + col * (bw + gapX),
      y: startY + row * (bh + gapY),
      w: bw,
      h: bh,
    });
  });
  const daily = dailyLevel();
  const dailyBest = game.save.daily[daily.dailyKey];
  buttons.push({
    id: 'daily',
    kind: 'action',
    accent: true,
    label: dailyBest ? `DAILY MARKET · BEST ${'★'.repeat(dailyBest.stars)}` : 'DAILY MARKET · 7 DIFFERENCES',
    x: VIEW_W / 2 - 230,
    y: startY + 3 * (bh + gapY) + 8,
    w: 460,
    h: 52,
    fontSize: 20,
  });
  return buttons;
}

function playButtons() {
  return [
    { id: 'hint', kind: 'action', accent: game.hintsLeft > 0, label: `HINT (${game.hintsLeft})`, x: 862, y: 700, w: 180, h: 46, fontSize: 19 },
    { id: 'menu', kind: 'action', label: 'MENU', x: 1056, y: 700, w: 180, h: 46, fontSize: 19 },
  ];
}

function clearButtons() {
  const buttons = [];
  const y = 622;
  if (game.level.n > 0 && game.level.n < 12) {
    buttons.push({ id: 'next', kind: 'action', accent: true, label: 'NEXT LEVEL', x: VIEW_W / 2 - 320, y, w: 200, h: 50, fontSize: 19 });
    buttons.push({ id: 'replay', kind: 'action', label: 'REPLAY', x: VIEW_W / 2 - 100, y, w: 200, h: 50, fontSize: 19 });
    buttons.push({ id: 'menu', kind: 'action', label: 'MENU', x: VIEW_W / 2 + 120, y, w: 200, h: 50, fontSize: 19 });
  } else {
    buttons.push({ id: 'replay', kind: 'action', accent: true, label: 'REPLAY', x: VIEW_W / 2 - 210, y, w: 200, h: 50, fontSize: 19 });
    buttons.push({ id: 'menu', kind: 'action', label: 'MENU', x: VIEW_W / 2 + 10, y, w: 200, h: 50, fontSize: 19 });
  }
  return buttons;
}

function failButtons() {
  return [
    { id: 'replay', kind: 'action', accent: true, label: 'TRY AGAIN', x: VIEW_W / 2 - 210, y: 540, w: 200, h: 50, fontSize: 19 },
    { id: 'menu', kind: 'action', label: 'MENU', x: VIEW_W / 2 + 10, y: 540, w: 200, h: 50, fontSize: 19 },
  ];
}

function currentButtons() {
  if (game.screen === 'title') return titleButtons();
  if (game.screen === 'play') return playButtons();
  if (game.screen === 'clear') return clearButtons();
  return failButtons();
}

function draw() {
  if (game.screen === 'title') {
    drawTitle(ctx, { scene: game.titleScene, t: game.tNow, buttons: titleButtons(), hoverId: game.hoverId });
  } else if (game.screen === 'play') {
    drawPlay(ctx, playView());
    for (const btn of playButtons()) drawPlayButton(btn);
  } else if (game.screen === 'clear') {
    drawPlay(ctx, playView());
    drawClear(ctx, { rating: game.rating, timeUsed: game.timeUsed, mistakes: game.mistakes, bestCombo: game.bestCombo, score: game.score, buttons: clearButtons(), hoverId: game.hoverId });
  } else {
    drawPlay(ctx, playView());
    drawFail(ctx, { foundIds: game.foundIds, diffs: game.diffs, buttons: failButtons(), hoverId: game.hoverId });
  }
}

function drawPlayButton(btn) {
  drawButton(ctx, btn, game.hoverId === btn.id);
}

function toViewCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function buttonAt(x, y) {
  for (const btn of currentButtons()) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) return btn;
  }
  return null;
}

function activate(btn) {
  if (!btn) return;
  if (btn.kind === 'level') {
    if (!btn.locked) game.startLevel(LEVELS[btn.n - 1]);
    return;
  }
  if (btn.id === 'daily') game.startLevel(dailyLevel());
  else if (btn.id === 'hint') game.useHint();
  else if (btn.id === 'menu') game.goTitle();
  else if (btn.id === 'replay') game.startLevel(game.level);
  else if (btn.id === 'next') game.startLevel(LEVELS[game.level.n]);
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toViewCoords(event);
  game.mouse = { x, y };
  const btn = buttonAt(x, y);
  game.hoverId = btn ? btn.id : null;
  canvas.style.cursor = btn ? 'pointer' : game.screen === 'play' ? 'crosshair' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toViewCoords(event);
  const btn = buttonAt(x, y);
  if (btn) {
    activate(btn);
    return;
  }
  if (game.screen !== 'play') return;
  const panels = [LEFT_PANEL, RIGHT_PANEL];
  for (let i = 0; i < panels.length; i += 1) {
    const px = x - panels[i].x;
    const py = y - panels[i].y;
    if (px >= 0 && px < PANEL_W && py >= 0 && py < PANEL_H) {
      game.clickAtPanel(i, px, py);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') toggleMute();
  else if (event.key === 'h' || event.key === 'H') game.useHint();
  else if (event.key === 'Escape') game.goTitle();
});

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  draw();
  window.__shotReady = true;
} else {
  game.goTitle();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.frozen) update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
