// The night-market scene generator. A scene is plain data in panel space
// (PANEL_W x PANEL_H): sky, moon, lantern strings, stalls with striped
// awnings and glyph signs, goods piles, crates and strolling silhouettes.
// The renderer draws the model; the injector clones and edits it, so both
// panels always come from one description of the market.
import { makeRng } from './rng.js';

export const PANEL_W = 600;
export const PANEL_H = 540;

/** Lantern body colours, warm first: the market glows red and gold. */
export const LANTERN_COLORS = ['#ff5a3c', '#ffb02e', '#ff7a59', '#ffd23e', '#ff4d6d', '#ffb02e'];
/** Awning stripes per stall, one pair of colours each. */
export const AWNING_PAIRS = [
  ['#e2483d', '#f7e3c3'],
  ['#2e8f86', '#f2e7c9'],
  ['#d98a2b', '#fdf3d8'],
  ['#7a4fa3', '#f3e6ff'],
  ['#3d6fb8', '#e8f1fd'],
  ['#c24b7a', '#ffe9f1'],
];
/** Fruit colours for goods piles. */
export const GOODS_COLORS = ['#ffb02e', '#ff5a3c', '#ffd23e', '#9be15d', '#ff7a59'];

/**
 * Sign glyphs as stroke lists on a 3x3 grid (cells 0..8, row-major). Each
 * glyph is a set of pen strokes between cell centres; the injector's
 * "one stroke changed" difference adds or drops exactly one of them.
 */
export const GLYPHS = [
  [[0, 2], [1, 7], [3, 5], [6, 8]],
  [[1, 7], [3, 5], [0, 6], [2, 8]],
  [[0, 2], [0, 6], [6, 8], [4, 7]],
  [[1, 4], [3, 5], [4, 6], [4, 8]],
  [[0, 8], [2, 6], [3, 5]],
  [[0, 2], [4, 7], [3, 4], [4, 5], [6, 8]],
  [[1, 7], [0, 2], [3, 5], [6, 8], [1, 4]],
  [[0, 4], [4, 8], [3, 5], [1, 7]],
];

/** Build the scene for `seed`: the left panel's picture, and the base the right one is edited from. */
export function buildScene(seed) {
  const rng = makeRng(seed);
  const scene = {
    seed,
    stars: buildStars(rng),
    moon: { x: rng.range(470, 545), y: rng.range(38, 66), r: rng.range(20, 26), phase: rng.int(0, 3) },
    strings: buildLanternStrings(rng),
    bunting: buildBunting(rng),
    crowd: buildCrowd(rng),
    stalls: buildStalls(rng),
    people: buildPeople(rng),
    crates: buildCrates(rng),
    groundGlow: rng.range(0.5, 1),
  };
  return scene;
}

/** A deep copy the injector may freely edit (scenes are plain JSON-shaped data). */
export function cloneScene(scene) {
  return JSON.parse(JSON.stringify(scene));
}

function buildStars(rng) {
  const stars = [];
  for (let i = 0; i < 46; i += 1) {
    stars.push({ x: rng.range(6, PANEL_W - 6), y: rng.range(6, 150), r: rng.range(0.8, 2.1), tw: rng.range(0, 6.28) });
  }
  return stars;
}

/** Three sagging strings of lanterns across the top of the market. */
function buildLanternStrings(rng) {
  const rows = [
    { y: 34, sag: 26, count: 7 },
    { y: 84, sag: 34, count: 6 },
    { y: 138, sag: 30, count: 7 },
  ];
  return rows.map((row, rowIndex) => {
    const lanterns = [];
    for (let i = 0; i < row.count; i += 1) {
      const t = row.count === 1 ? 0.5 : i / (row.count - 1);
      const x = 34 + t * (PANEL_W - 68) + rng.range(-4, 4);
      const y = row.y + Math.sin(t * Math.PI) * row.sag + rng.range(-2, 2);
      lanterns.push({
        id: `lantern-${rowIndex}-${i}`,
        x,
        y,
        r: rng.range(11, 15),
        color: rng.pick(LANTERN_COLORS),
        lit: true,
        phase: rng.range(0, 6.28),
      });
    }
    return { y: row.y, sag: row.sag, lanterns };
  });
}

/** Two strings of triangular festival flags strung across the mid-market. */
function buildBunting(rng) {
  const flagColors = ['#ff5a3c', '#ffb02e', '#2e8f86', '#ff7a59', '#ffd23e', '#c24b7a'];
  return [232, 288].map((y, row) => {
    const flags = [];
    const count = 11;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      flags.push({
        x: 26 + t * (PANEL_W - 52),
        y: y + Math.sin(t * Math.PI) * 20,
        color: flagColors[(i + row * 2) % flagColors.length],
      });
    }
    return { y, flags };
  });
}

/** A soft row of distant shoppers' heads behind the stalls. */
function buildCrowd(rng) {
  const heads = [];
  for (let x = 14; x < PANEL_W - 10; x += rng.range(26, 44)) {
    heads.push({ x, y: rng.range(318, 336), r: rng.range(6, 9) });
  }
  return heads;
}

/** Four to six stalls along the market floor, each with awning, sign and goods. */
function buildStalls(rng) {
  const count = rng.int(4, 5);
  const slot = PANEL_W / count;
  const stalls = [];
  for (let i = 0; i < count; i += 1) {
    const w = slot - rng.range(14, 26);
    const x = i * slot + (slot - w) / 2;
    const baseY = 468;
    const bodyH = rng.range(152, 186);
    stalls.push({
      id: `stall-${i}`,
      x,
      w,
      baseY,
      bodyH,
      awning: rng.pick(AWNING_PAIRS),
      glyph: rng.int(0, GLYPHS.length - 1),
      glyphStrokes: GLYPHS[rng.int(0, GLYPHS.length - 1)].map((s) => s.slice()),
      goods: buildGoods(rng, x, w, baseY),
      counterColor: rng.pick(['#8a5a33', '#7c4a2d', '#96683a']),
    });
    stalls[i].glyphStrokes = GLYPHS[stalls[i].glyph].map((s) => s.slice());
  }
  return stalls;
}

/** Two fruit piles on a stall counter; each pile is a stack of circles. */
function buildGoods(rng, stallX, stallW, baseY) {
  const piles = [];
  const pileCount = 2;
  for (let p = 0; p < pileCount; p += 1) {
    const cx = stallX + stallW * (p === 0 ? 0.3 : 0.72);
    const n = rng.int(5, 8);
    const items = [];
    for (let i = 0; i < n; i += 1) {
      const row = i < 4 ? 0 : i < 7 ? 1 : 2;
      const col = i - (row === 0 ? 0 : row === 1 ? 4 : 7);
      items.push({ dx: (col - (row === 0 ? 1.5 : row === 1 ? 1 : 0)) * 13, dy: -row * 11, r: rng.range(5.5, 7) });
    }
    piles.push({ id: `goods-${p}`, cx, cy: baseY - 34, color: rng.pick(GOODS_COLORS), items });
  }
  return piles;
}

/** Strolling silhouettes in front of the stalls. */
function buildPeople(rng) {
  const people = [];
  const count = rng.int(4, 6);
  for (let i = 0; i < count; i += 1) {
    people.push({
      id: `person-${i}`,
      x: rng.range(30, PANEL_W - 30),
      y: rng.range(496, 526),
      h: rng.range(48, 68),
      tone: rng.pick(['#1c1633', '#241a3d', '#171126']),
      hat: rng.chance(0.4),
      bag: rng.chance(0.5),
      visible: true,
    });
  }
  return people.sort((a, b) => a.y - b.y);
}

/** Crate stacks at the market edges and between stalls. */
function buildCrates(rng) {
  const crates = [];
  const spots = [rng.range(8, 30), rng.range(PANEL_W - 60, PANEL_W - 34), rng.range(240, 330)];
  spots.forEach((x, i) => {
    const stack = rng.int(1, 3);
    for (let s = 0; s < stack; s += 1) {
      crates.push({ id: `crate-${i}-${s}`, x: x + rng.range(-2, 2), y: 500 - s * 24, w: 26, h: 24, visible: true });
    }
  });
  return crates;
}
