// The difference injector. It clones the left scene, picks targets from a
// pool of seven edit kinds, applies the edits to the clone and records a
// circular hit zone for each one. Every difference is therefore solvable
// by construction: the zone is recorded at injection time, zones never
// overlap, and each edit changes exactly one readable element.
import { cloneScene, GLYPHS, LANTERN_COLORS } from './generator.js';
import { makeRng } from './rng.js';

export const TIER_OBVIOUS = 0;
export const TIER_MEDIUM = 1;
export const TIER_SUBTLE = 2;

/** The seven difference kinds, with the tier each is normally drawn at. */
export const DIFF_KINDS = {
  lanternOut: { tier: TIER_OBVIOUS, label: 'A lantern went dark' },
  awningSwap: { tier: TIER_OBVIOUS, label: 'An awning changed colour' },
  personGone: { tier: TIER_OBVIOUS, label: 'A stroller vanished' },
  moonPhase: { tier: TIER_MEDIUM, label: 'The moon changed phase' },
  lanternColor: { tier: TIER_MEDIUM, label: 'A lantern changed colour' },
  goodsCount: { tier: TIER_MEDIUM, label: 'A goods pile grew or shrank' },
  personMove: { tier: TIER_MEDIUM, label: 'A stroller moved' },
  crateAdd: { tier: TIER_MEDIUM, label: 'An extra crate appeared' },
  signStroke: { tier: TIER_SUBTLE, label: 'A sign glyph lost or gained a stroke' },
  goodsShade: { tier: TIER_SUBTLE, label: 'A goods pile changed shade' },
  starGone: { tier: TIER_SUBTLE, label: 'A bright star is missing' },
};

const MIN_GAP = 64; // panel pixels between two difference centres

/**
 * Build a level's pair: returns { left, right, diffs } where `diffs` holds
 * one entry per injected difference with its hit zone in panel space.
 * `subtleShare` (0..1) steers how many picks come from the subtle pool.
 */
export function injectDifferences(scene, count, subtleShare, seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const right = cloneScene(scene);
  const candidates = buildCandidates(scene, rng);
  const subtle = candidates.filter((c) => c.tier === TIER_SUBTLE);
  const rest = candidates.filter((c) => c.tier !== TIER_SUBTLE);
  const wantSubtle = Math.min(subtle.length, Math.round(count * subtleShare));
  const ordered = [
    ...rng.shuffle(subtle).slice(0, wantSubtle),
    ...rng.shuffle(rest),
    ...rng.shuffle(subtle).slice(wantSubtle),
  ];
  const diffs = [];
  const usedTargets = new Set();
  for (const cand of ordered) {
    if (diffs.length >= count) break;
    if (usedTargets.has(cand.targetKey)) continue;
    if (diffs.some((d) => Math.hypot(d.x - cand.x, d.y - cand.y) < MIN_GAP)) continue;
    const diff = { id: `diff-${diffs.length}`, kind: cand.kind, tier: cand.tier, x: cand.x, y: cand.y, r: cand.r, target: cand.target, label: DIFF_KINDS[cand.kind].label };
    applyDiff(right, diff, rng);
    diffs.push(diff);
    usedTargets.add(cand.targetKey);
  }
  return { left: scene, right, diffs };
}

/** Every edit this scene could take, as candidates with a hit zone. */
function buildCandidates(scene, rng) {
  const out = [];
  const push = (kind, x, y, r, target, targetKey) => out.push({ kind, tier: DIFF_KINDS[kind].tier, x, y, r, target, targetKey });

  scene.strings.forEach((str, si) => {
    str.lanterns.forEach((lan, li) => {
      push('lanternOut', lan.x, lan.y, 26, { si, li }, `lantern-${si}-${li}`);
      push('lanternColor', lan.x, lan.y, 24, { si, li }, `lantern-${si}-${li}`);
    });
  });
  scene.stalls.forEach((stall, i) => {
    push('awningSwap', stall.x + stall.w / 2, stall.baseY - stall.bodyH + 10, 30, { stall: i }, `stall-${i}`);
    push('signStroke', stall.x + stall.w / 2, stall.baseY - stall.bodyH + 52, 24, { stall: i }, `sign-${i}`);
    stall.goods.forEach((pile, pi) => {
      push('goodsCount', pile.cx, pile.cy - 8, 24, { stall: i, pile: pi }, `goods-${i}-${pi}`);
      push('goodsShade', pile.cx, pile.cy - 8, 22, { stall: i, pile: pi }, `goods-${i}-${pi}`);
    });
  });
  scene.people.forEach((person, i) => {
    push('personGone', person.x, person.y - person.h / 2, 26, { person: i }, `person-${i}`);
    push('personMove', person.x + 34, person.y - person.h / 2, 30, { person: i }, `person-${i}`);
  });
  push('moonPhase', scene.moon.x, scene.moon.y, 30, {}, 'moon');
  push('crateAdd', 566, 488, 26, {}, 'crate-add');
  const bright = scene.stars.filter((s) => s.r > 1.7);
  if (bright.length > 0) {
    const star = rng.pick(bright);
    push('starGone', star.x, star.y, 20, { x: star.x, y: star.y }, 'star');
  }
  return out;
}

/** Apply one recorded difference to the right-hand scene. */
export function applyDiff(scene, diff, rng) {
  const t = diff.target;
  switch (diff.kind) {
    case 'lanternOut':
      scene.strings[t.si].lanterns[t.li].lit = false;
      break;
    case 'lanternColor': {
      const lan = scene.strings[t.si].lanterns[t.li];
      const others = LANTERN_COLORS.filter((c) => c !== lan.color);
      lan.color = others[Math.floor(rng.next() * others.length)];
      break;
    }
    case 'awningSwap': {
      const stall = scene.stalls[t.stall];
      const swap = { '#e2483d': '#2e8f86', '#2e8f86': '#e2483d', '#d98a2b': '#7a4fa3', '#7a4fa3': '#d98a2b', '#3d6fb8': '#c24b7a', '#c24b7a': '#3d6fb8' };
      stall.awning = [swap[stall.awning[0]] ?? '#2e8f86', stall.awning[1]];
      break;
    }
    case 'signStroke': {
      const stall = scene.stalls[t.stall];
      const full = GLYPHS[stall.glyph];
      if (stall.glyphStrokes.length > 2) stall.glyphStrokes = stall.glyphStrokes.slice(0, -1);
      else stall.glyphStrokes = full.concat([[0, 4]]);
      break;
    }
    case 'goodsCount': {
      const pile = scene.stalls[t.stall].goods[t.pile];
      if (pile.items.length > 5) pile.items = pile.items.slice(0, -2);
      else pile.items = pile.items.concat([{ dx: -6, dy: -22, r: 6 }, { dx: 7, dy: -22, r: 6 }]);
      break;
    }
    case 'goodsShade': {
      const pile = scene.stalls[t.stall].goods[t.pile];
      const shades = { '#ffb02e': '#ffd23e', '#ffd23e': '#ffb02e', '#ff5a3c': '#ff7a59', '#ff7a59': '#ff5a3c', '#9be15d': '#ffd23e' };
      pile.color = shades[pile.color] ?? '#ffd23e';
      break;
    }
    case 'personGone':
      scene.people[t.person].visible = false;
      break;
    case 'personMove':
      scene.people[t.person].x += 68;
      break;
    case 'moonPhase':
      scene.moon.phase = (scene.moon.phase + 2) % 4;
      break;
    case 'crateAdd':
      scene.crates.push({ id: 'crate-extra', x: 552, y: 476, w: 26, h: 24, visible: true });
      break;
    case 'starGone':
      scene.stars = scene.stars.filter((s) => !(Math.abs(s.x - t.x) < 1 && Math.abs(s.y - t.y) < 1));
      break;
    default:
      break;
  }
}
