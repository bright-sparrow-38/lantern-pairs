// All drawing for Lantern Pairs: the two night-market panels, the HUD with
// its big found-counter, title and level select, hint pulses, particles
// and the clear screen. The renderer only reads the scene model the
// generator built and the state main.js hands it; time `t` (seconds) is
// passed in so screenshot scenes can freeze the lanterns mid-breath.
import { PANEL_W, PANEL_H } from './generator.js';
import { formatTime } from './judge.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const LEFT_PANEL = { x: 24, y: 148 };
export const RIGHT_PANEL = { x: 656, y: 148 };

const GOLD = '#ffb02e';
const CREAM = '#fdf3d8';
const INK = '#1c1633';
const DISPLAY_FONT = "'Segoe UI', system-ui, -apple-system, sans-serif";

/** Draw one market panel (scene model) with its top-left corner at (ox, oy). */
export function drawScene(ctx, scene, ox, oy, t) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  drawSky(ctx, scene, t);
  drawRooftops(ctx);
  drawLanternStrings(ctx, scene, t);
  drawBunting(ctx, scene);
  drawCrowd(ctx, scene);
  drawStalls(ctx, scene, t);
  drawGround(ctx, scene);
  drawCrates(ctx, scene);
  drawPeople(ctx, scene);
  ctx.restore();
}

function drawSky(ctx, scene, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, '#171233');
  grad.addColorStop(0.45, '#2c1a4d');
  grad.addColorStop(0.78, '#4a2358');
  grad.addColorStop(1, '#5c2a4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  for (const star of scene.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + star.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawMoon(ctx, scene.moon);
}

function drawMoon(ctx, moon) {
  const glow = ctx.createRadialGradient(moon.x, moon.y, 2, moon.x, moon.y, moon.r * 2.6);
  glow.addColorStop(0, 'rgba(255,240,190,0.5)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moon.x - moon.r * 3, moon.y - moon.r * 3, moon.r * 6, moon.r * 6);
  ctx.fillStyle = '#ffedb8';
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();
  // Phase shadow: an offset disc of sky colour eats into the moon.
  const offsets = [0, 0.55, 1.05, 1.6];
  const off = offsets[moon.phase % 4] * moon.r;
  if (off > 0) {
    ctx.fillStyle = '#1d1540';
    ctx.beginPath();
    ctx.arc(moon.x - off, moon.y - off * 0.18, moon.r * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRooftops(ctx) {
  ctx.fillStyle = '#221741';
  const roofs = [[0, 196, 90], [80, 182, 120], [190, 200, 100], [280, 176, 130], [400, 194, 110], [500, 184, 110]];
  for (const [x, y, w] of roofs) {
    ctx.beginPath();
    ctx.moveTo(x, y + 26);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w, y + 26);
    ctx.lineTo(x + w, y + 60);
    ctx.lineTo(x, y + 60);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLanternStrings(ctx, scene, t) {
  for (const str of scene.strings) {
    ctx.strokeStyle = 'rgba(20,12,40,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, str.y - 6);
    ctx.quadraticCurveTo(PANEL_W / 2, str.y + str.sag * 2 + 8, PANEL_W - 10, str.y - 6);
    ctx.stroke();
    for (const lan of str.lanterns) drawLantern(ctx, lan, t);
  }
}

function drawLantern(ctx, lan, t) {
  const breathe = 1 + 0.05 * Math.sin(t * 1.6 + lan.phase);
  const r = lan.r * breathe;
  if (lan.lit) {
    const glow = ctx.createRadialGradient(lan.x, lan.y, 2, lan.x, lan.y, r * 3.4);
    glow.addColorStop(0, hexA(lan.color, 0.55));
    glow.addColorStop(1, hexA(lan.color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(lan.x - r * 3.5, lan.y - r * 3.5, r * 7, r * 7);
  }
  ctx.strokeStyle = 'rgba(20,12,40,0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lan.x, lan.y - r - 7);
  ctx.lineTo(lan.x, lan.y - r);
  ctx.stroke();
  ctx.fillStyle = lan.lit ? lan.color : '#4a4258';
  ctx.beginPath();
  ctx.ellipse(lan.x, lan.y, r * 0.86, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lan.lit ? 'rgba(120,30,10,0.55)' : 'rgba(20,16,30,0.6)';
  ctx.lineWidth = 1.2;
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(lan.x, lan.y, Math.abs(r * 0.86 * (1 - Math.abs(k))) + 1.5, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a1d';
  ctx.fillRect(lan.x - 4, lan.y - r - 2, 8, 3);
  ctx.fillRect(lan.x - 4, lan.y + r - 1, 8, 3);
  ctx.strokeStyle = lan.lit ? '#ffd23e' : '#5a5266';
  ctx.beginPath();
  ctx.moveTo(lan.x, lan.y + r + 2);
  ctx.lineTo(lan.x, lan.y + r + 9);
  ctx.stroke();
  if (lan.lit) {
    ctx.fillStyle = 'rgba(255,246,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(lan.x - r * 0.25, lan.y - r * 0.3, r * 0.22, r * 0.34, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBunting(ctx, scene) {
  for (const row of scene.bunting) {
    ctx.strokeStyle = 'rgba(20,12,40,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, row.y - 4);
    ctx.quadraticCurveTo(PANEL_W / 2, row.y + 44, PANEL_W - 8, row.y - 4);
    ctx.stroke();
    for (const flag of row.flags) {
      ctx.fillStyle = flag.color;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(flag.x - 9, flag.y);
      ctx.lineTo(flag.x + 9, flag.y);
      ctx.lineTo(flag.x, flag.y + 15);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawCrowd(ctx, scene) {
  ctx.fillStyle = 'rgba(24,16,48,0.75)';
  for (const head of scene.crowd) {
    ctx.beginPath();
    ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(head.x - head.r, head.y + head.r * 0.4, head.r * 2, 16);
  }
}

function drawStalls(ctx, scene, t) {
  for (const stall of scene.stalls) {
    const top = stall.baseY - stall.bodyH;
    // Body and counter.
    ctx.fillStyle = '#3a2350';
    ctx.fillRect(stall.x + 4, top + 26, stall.w - 8, stall.bodyH - 26);
    ctx.fillStyle = stall.counterColor;
    ctx.fillRect(stall.x, stall.baseY - 30, stall.w, 12);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(stall.x + 6, stall.baseY - 18, stall.w - 12, 18);
    // Warm interior glow behind the goods.
    const glow = ctx.createRadialGradient(stall.x + stall.w / 2, stall.baseY - 40, 6, stall.x + stall.w / 2, stall.baseY - 40, stall.w * 0.75);
    glow.addColorStop(0, 'rgba(255,190,80,0.34)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(stall.x - 10, top + 20, stall.w + 20, stall.bodyH);
    drawStallShelves(ctx, stall, top);
    drawAwning(ctx, stall, top);
    drawSign(ctx, stall, top);
    for (const pile of stall.goods) drawGoodsPile(ctx, pile);
    drawStallLantern(ctx, stall, top, t);
  }
}

/** Two shelf lines with little jars and boxes inside the stall body. */
function drawStallShelves(ctx, stall, top) {
  const shelfYs = [top + 96, top + 128];
  for (const y of shelfYs) {
    if (y > stall.baseY - 44) continue;
    ctx.strokeStyle = 'rgba(255,190,90,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stall.x + 10, y);
    ctx.lineTo(stall.x + stall.w - 10, y);
    ctx.stroke();
    const jarColors = ['#c24b7a', '#2e8f86', '#ffb02e', '#7a4fa3', '#ff7a59'];
    const jars = 4;
    for (let i = 0; i < jars; i += 1) {
      const jx = stall.x + 16 + (i * (stall.w - 36)) / (jars - 1);
      ctx.fillStyle = jarColors[(i + (y > top + 100 ? 2 : 0)) % jarColors.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(jx - 4, y - 10, 8, 10);
      ctx.globalAlpha = 1;
    }
  }
}

function drawAwning(ctx, stall, top) {
  const [a, b] = stall.awning;
  const stripes = 6;
  const sw = stall.w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.beginPath();
    ctx.moveTo(stall.x + i * sw, top);
    ctx.lineTo(stall.x + (i + 1) * sw, top);
    ctx.lineTo(stall.x + (i + 1) * sw - 3, top + 22);
    ctx.arc(stall.x + i * sw + sw / 2 - 1.5, top + 22, sw / 2 - 1.5, 0, Math.PI, false);
    ctx.lineTo(stall.x + i * sw + 3, top + 22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,10,30,0.35)';
  ctx.fillRect(stall.x, top + 20, stall.w, 3);
}

function drawSign(ctx, stall, top) {
  const cx = stall.x + stall.w / 2;
  const cy = top + 52;
  ctx.fillStyle = '#2a1a3e';
  roundRect(ctx, cx - 17, cy - 17, 34, 34, 5);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  roundRect(ctx, cx - 17, cy - 17, 34, 34, 5);
  ctx.stroke();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const cell = (i) => [cx - 9 + (i % 3) * 9, cy - 9 + Math.floor(i / 3) * 9];
  for (const [from, to] of stall.glyphStrokes) {
    const [x1, y1] = cell(from);
    const [x2, y2] = cell(to);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function drawGoodsPile(ctx, pile) {
  for (const item of pile.items) {
    ctx.fillStyle = pile.color;
    ctx.beginPath();
    ctx.arc(pile.cx + item.dx, pile.cy + item.dy, item.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(pile.cx + item.dx - 2, pile.cy + item.dy - 2, item.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStallLantern(ctx, stall, top, t) {
  const x = stall.x + stall.w - 12;
  const y = top + 34;
  const breathe = 1 + 0.06 * Math.sin(t * 1.8 + stall.x);
  const r = 8 * breathe;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 3);
  glow.addColorStop(0, 'rgba(255,176,46,0.5)');
  glow.addColorStop(1, 'rgba(255,176,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx, scene) {
  const grad = ctx.createLinearGradient(0, 468, 0, PANEL_H);
  grad.addColorStop(0, '#33204d');
  grad.addColorStop(1, '#1d1233');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 468, PANEL_W, PANEL_H - 468);
  ctx.globalAlpha = 0.16 + scene.groundGlow * 0.1;
  ctx.fillStyle = '#ffb02e';
  for (const stall of scene.stalls) {
    ctx.beginPath();
    ctx.ellipse(stall.x + stall.w / 2, 492, stall.w * 0.62, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCrates(ctx, scene) {
  for (const crate of scene.crates) {
    if (!crate.visible) continue;
    ctx.fillStyle = '#7c4a2d';
    ctx.fillRect(crate.x, crate.y, crate.w, crate.h);
    ctx.strokeStyle = '#54301a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(crate.x, crate.y, crate.w, crate.h);
    ctx.beginPath();
    ctx.moveTo(crate.x, crate.y);
    ctx.lineTo(crate.x + crate.w, crate.y + crate.h);
    ctx.moveTo(crate.x + crate.w, crate.y);
    ctx.lineTo(crate.x, crate.y + crate.h);
    ctx.stroke();
  }
}

function drawPeople(ctx, scene) {
  for (const person of scene.people) {
    if (!person.visible) continue;
    const { x, y, h } = person;
    ctx.fillStyle = person.tone;
    ctx.beginPath();
    ctx.arc(x, y - h + 7, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.quadraticCurveTo(x - 9, y - h + 16, x, y - h + 13);
    ctx.quadraticCurveTo(x + 9, y - h + 16, x + 8, y);
    ctx.closePath();
    ctx.fill();
    if (person.hat) {
      ctx.fillRect(x - 10, y - h + 2, 20, 3);
      ctx.fillRect(x - 5, y - h - 4, 10, 6);
    }
    if (person.bag) {
      ctx.fillStyle = '#4a2c5a';
      ctx.fillRect(x + 8, y - h + 20, 8, 11);
    }
    ctx.strokeStyle = 'rgba(255,190,90,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y - h + 7, 6.5, -0.6, 1.1);
    ctx.stroke();
  }
}

/** The double-ring marker drawn on both panels over a found difference. */
export function drawFoundMarker(ctx, ox, oy, diff, t, pop = 1) {
  const x = ox + diff.x;
  const y = oy + diff.y;
  const r = (diff.r + 6) * pop;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4.5;
  ctx.shadowColor = 'rgba(255,176,46,0.8)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff6d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 4.5, 0, Math.PI * 2);
  ctx.stroke();
  drawSparkle(ctx, x + r * 0.72, y - r * 0.72, 6 + Math.sin(t * 3 + diff.x) * 1.2);
  ctx.restore();
}

function drawSparkle(ctx, x, y, r) {
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/** The 1.5s lantern-glow pulse a hint puts on one unfound difference. */
export function drawHintPulse(ctx, ox, oy, diff, phase) {
  const x = ox + diff.x;
  const y = oy + diff.y;
  const wave = 0.5 + 0.5 * Math.sin(phase * Math.PI * 4);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 64);
  glow.addColorStop(0, `rgba(255,217,138,${0.5 + wave * 0.3})`);
  glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 66, y - 66, 132, 132);
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([9, 6]);
  ctx.lineDashOffset = -phase * 30;
  ctx.beginPath();
  ctx.arc(x, y, diff.r + 10 + wave * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The red X flash where a miss landed. */
export function drawMissFlash(ctx, ox, oy, miss) {
  const x = ox + miss.x;
  const y = oy + miss.y;
  const a = Math.max(0, 1 - miss.t / 0.45);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#ff5a5a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const r = 11;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

/** A pill button; `btn` carries x/y/w/h/label and an optional accent flag. */
export function drawButton(ctx, btn, hover) {
  ctx.save();
  ctx.fillStyle = btn.accent ? GOLD : 'rgba(42,28,74,0.92)';
  if (hover) ctx.fillStyle = btn.accent ? '#ffc14d' : 'rgba(64,44,105,0.95)';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.strokeStyle = btn.accent ? '#c47f12' : 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.stroke();
  ctx.fillStyle = btn.accent ? INK : CREAM;
  ctx.font = `700 ${btn.fontSize ?? 19}px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  ctx.restore();
}

/** The play screen: HUD on top, the two panels, markers and particles. */
export function drawPlay(ctx, view) {
  drawBackdrop(ctx);
  const shakeX = view.shake > 0 ? Math.sin(view.t * 90) * view.shake * 6 : 0;
  const shakeY = view.shake > 0 ? Math.cos(view.t * 110) * view.shake * 4 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawPanelFrame(ctx, LEFT_PANEL, 'ORIGINAL');
  drawPanelFrame(ctx, RIGHT_PANEL, 'SPOT THE CHANGES');
  drawScene(ctx, view.left, LEFT_PANEL.x, LEFT_PANEL.y, view.t);
  drawScene(ctx, view.right, RIGHT_PANEL.x, RIGHT_PANEL.y, view.t);
  for (const diff of view.diffs) {
    if (!view.foundIds.has(diff.id) && !view.showAll) continue;
    drawFoundMarker(ctx, LEFT_PANEL.x, LEFT_PANEL.y, diff, view.t, view.popFor(diff));
    drawFoundMarker(ctx, RIGHT_PANEL.x, RIGHT_PANEL.y, diff, view.t, view.popFor(diff));
  }
  if (view.hint) {
    drawHintPulse(ctx, LEFT_PANEL.x, LEFT_PANEL.y, view.hint.diff, view.hint.t);
    drawHintPulse(ctx, RIGHT_PANEL.x, RIGHT_PANEL.y, view.hint.diff, view.hint.t);
  }
  if (view.miss) drawMissFlash(ctx, view.miss.panel === 0 ? LEFT_PANEL.x : RIGHT_PANEL.x, view.miss.panel === 0 ? LEFT_PANEL.y : RIGHT_PANEL.y, view.miss);
  drawParticles(ctx, view.particles);
  ctx.restore();
  drawHud(ctx, view);
  drawFooter(ctx, view);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#120c2a');
  grad.addColorStop(1, '#241238');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawPanelFrame(ctx, panel, label) {
  ctx.save();
  ctx.fillStyle = '#0e0a20';
  roundRect(ctx, panel.x - 6, panel.y - 6, PANEL_W + 12, PANEL_H + 12, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,46,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, panel.x - 6, panel.y - 6, PANEL_W + 12, PANEL_H + 12, 14);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = `800 15px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, panel.x + 2, panel.y - 14);
  ctx.restore();
}

function drawHud(ctx, view) {
  const found = view.foundIds.size;
  const total = view.diffs.length;
  const remaining = total - found;
  ctx.save();
  // Level name, left.
  ctx.fillStyle = CREAM;
  ctx.font = `800 24px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(view.levelLabel, 24, 40);
  ctx.font = `600 15px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText(view.levelName, 24, 63);
  // The big counter, centre: found / total and how many remain.
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = `900 52px ${DISPLAY_FONT}`;
  ctx.fillText(`${found} / ${total}`, VIEW_W / 2, 52);
  ctx.font = `800 19px ${DISPLAY_FONT}`;
  ctx.fillStyle = remaining > 0 ? '#ffe9a8' : '#9be15d';
  ctx.fillText(remaining > 0 ? `${remaining} TO FIND` : 'ALL FOUND!', VIEW_W / 2, 80);
  // Found pips under the counter.
  const pipW = 16;
  const startX = VIEW_W / 2 - (total * pipW) / 2;
  for (let i = 0; i < total; i += 1) {
    ctx.fillStyle = i < found ? GOLD : 'rgba(255,243,216,0.25)';
    ctx.beginPath();
    ctx.arc(startX + i * pipW + pipW / 2, 96, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer bar + clock, right.
  const barX = 930;
  const barW = 326;
  const frac = Math.max(0, view.timeLeft / view.timeLimit);
  ctx.fillStyle = 'rgba(255,243,216,0.18)';
  roundRect(ctx, barX, 30, barW, 16, 8);
  ctx.fill();
  ctx.fillStyle = view.timeLeft <= 15 ? '#ff5a5a' : GOLD;
  if (frac > 0) {
    roundRect(ctx, barX, 30, Math.max(14, barW * frac), 16, 8);
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = view.timeLeft <= 15 ? '#ff8a8a' : CREAM;
  ctx.font = `900 34px ${DISPLAY_FONT}`;
  ctx.fillText(formatTime(view.timeLeft), barX + barW, 82);
  ctx.font = `700 14px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText('TIME LEFT', barX + barW, 102);
  // Combo flame + score, left under the level name.
  if (view.combo >= 2) {
    drawFlame(ctx, 30, 96, 1 + Math.min(view.combo, 8) * 0.06);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb02e';
    ctx.font = `900 22px ${DISPLAY_FONT}`;
    ctx.fillText(`COMBO x${view.combo}`, 52, 104);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbb8e8';
  ctx.font = `700 15px ${DISPLAY_FONT}`;
  ctx.fillText(`SCORE ${view.score}`, view.combo >= 2 ? 210 : 24, 104);
  ctx.restore();
}

function drawFlame(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ff7a2e';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(8, -2, 6, 5);
  ctx.quadraticCurveTo(4, 11, 0, 11);
  ctx.quadraticCurveTo(-5, 11, -6, 4);
  ctx.quadraticCurveTo(-7, -3, 0, -13);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(4, 1, 3, 5);
  ctx.quadraticCurveTo(2, 9, 0, 9);
  ctx.quadraticCurveTo(-3, 8, -3, 4);
  ctx.quadraticCurveTo(-3, 0, 0, -5);
  ctx.fill();
  ctx.restore();
}

function drawFooter(ctx, view) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `600 16px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText('Click a difference on either picture. A miss costs 5 seconds.', 24, 724);
  ctx.fillText(view.muted ? 'M: sound off' : 'M: sound on', 24, 752);
  ctx.textAlign = 'center';
  ctx.fillStyle = view.message ? '#ffe9a8' : 'rgba(203,184,232,0.6)';
  ctx.font = `700 17px ${DISPLAY_FONT}`;
  ctx.fillText(view.message ?? '', VIEW_W / 2, 756);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The title screen: name, level grid with stars and locks, daily entry. */
export function drawTitle(ctx, view) {
  drawBackdrop(ctx);
  drawScene(ctx, view.scene, VIEW_W / 2 - PANEL_W / 2, 120, view.t);
  ctx.fillStyle = 'rgba(14,9,32,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = `900 84px ${DISPLAY_FONT}`;
  ctx.shadowColor = 'rgba(255,176,46,0.55)';
  ctx.shadowBlur = 26;
  ctx.fillText('LANTERN PAIRS', VIEW_W / 2, 108);
  ctx.shadowBlur = 0;
  ctx.fillStyle = CREAM;
  ctx.font = `600 21px ${DISPLAY_FONT}`;
  ctx.fillText('A spot-the-difference stroll through the night market', VIEW_W / 2, 142);
  ctx.restore();
  for (const btn of view.buttons) {
    if (btn.kind === 'level') drawLevelButton(ctx, btn, view.hoverId === btn.id);
    else drawButton(ctx, btn, view.hoverId === btn.id);
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cbb8e8';
  ctx.font = `600 16px ${DISPLAY_FONT}`;
  ctx.fillText('Click differences on either picture · a miss costs 5s · 2 hints per level · M mutes', VIEW_W / 2, 772);
  ctx.restore();
}

function drawLevelButton(ctx, btn, hover) {
  ctx.save();
  ctx.fillStyle = btn.locked ? 'rgba(30,22,52,0.9)' : hover ? 'rgba(78,54,125,0.96)' : 'rgba(46,32,82,0.95)';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.strokeStyle = btn.locked ? 'rgba(150,130,190,0.35)' : 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  if (btn.locked) {
    drawPadlock(ctx, btn.x + btn.w / 2, btn.y + 34);
    ctx.fillStyle = '#8d7bb3';
    ctx.font = `700 15px ${DISPLAY_FONT}`;
    ctx.fillText(`LEVEL ${btn.n}`, btn.x + btn.w / 2, btn.y + 70);
  } else {
    ctx.fillStyle = CREAM;
    ctx.font = `900 26px ${DISPLAY_FONT}`;
    ctx.fillText(`${btn.n}`, btn.x + btn.w / 2, btn.y + 34);
    ctx.font = `700 13px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#cbb8e8';
    ctx.fillText(btn.name.toUpperCase(), btn.x + btn.w / 2, btn.y + 54);
    drawStars(ctx, btn.x + btn.w / 2, btn.y + 72, btn.stars);
  }
  ctx.restore();
}

/** A small padlock glyph for locked levels (drawn, so no emoji font is needed). */
function drawPadlock(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = '#8d7bb3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 7, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#8d7bb3';
  roundRect(ctx, cx - 10, cy - 2, 20, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#241238';
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Three star slots, `filled` of them gold. */
export function drawStars(ctx, cx, cy, filled, scale = 1) {
  for (let i = 0; i < 3; i += 1) {
    drawStar(ctx, cx + (i - 1) * 22 * scale, cy, 8 * scale, i < filled ? GOLD : 'rgba(255,243,216,0.22)');
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** The clear screen: grade, stars, hunt statistics over the circled pair. */
export function drawClear(ctx, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,7,28,0.52)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  const boxW = 480;
  const boxH = 400;
  const boxX = cx - boxW / 2;
  const boxY = 150;
  ctx.fillStyle = 'rgba(32,20,62,0.97)';
  roundRect(ctx, boxX, boxY, boxW, boxH, 20);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  roundRect(ctx, boxX, boxY, boxW, boxH, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = `900 40px ${DISPLAY_FONT}`;
  ctx.fillText('MARKET CLEARED!', cx, boxY + 58);
  ctx.fillStyle = GOLD;
  ctx.font = `900 96px ${DISPLAY_FONT}`;
  ctx.shadowColor = 'rgba(255,176,46,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText(view.rating.grade, cx, boxY + 158);
  ctx.shadowBlur = 0;
  drawStars(ctx, cx, boxY + 190, view.rating.stars, 1.7);
  const rows = [
    ['Time', formatTime(view.timeUsed)],
    ['Mistakes', String(view.mistakes)],
    ['Best combo', `x${view.bestCombo}`],
    ['Score', String(view.score)],
  ];
  ctx.font = `600 20px ${DISPLAY_FONT}`;
  rows.forEach(([label, value], i) => {
    const y = boxY + 238 + i * 32;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbb8e8';
    ctx.fillText(label, cx - 170, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = CREAM;
    ctx.fillText(value, cx + 170, y);
  });
  ctx.restore();
  for (const btn of view.buttons) drawButton(ctx, btn, view.hoverId === btn.id);
}

/** The time-up screen. */
export function drawFail(ctx, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,7,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(32,20,62,0.97)';
  roundRect(ctx, cx - 260, 220, 520, 300, 20);
  ctx.fill();
  ctx.strokeStyle = '#ff8a8a';
  ctx.lineWidth = 2.4;
  roundRect(ctx, cx - 260, 220, 520, 300, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a8a';
  ctx.font = `900 42px ${DISPLAY_FONT}`;
  ctx.fillText("TIME'S UP", cx, 290);
  ctx.fillStyle = CREAM;
  ctx.font = `600 21px ${DISPLAY_FONT}`;
  ctx.fillText(`You found ${view.foundIds.size} of ${view.diffs.length} differences.`, cx, 338);
  ctx.fillText('The market keeps its secrets — this time.', cx, 368);
  ctx.restore();
  for (const btn of view.buttons) drawButton(ctx, btn, view.hoverId === btn.id);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
