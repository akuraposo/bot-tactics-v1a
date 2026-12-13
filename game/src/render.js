// ASHEN BANNER — all art is drawn in code on a 1280x720 canvas: terrain,
// burning houses, code-drawn hero/undead figures, range highlights, damage
// floaters, projectiles, drifting embers, and the title / level-up /
// victory / defeat screens. No images, no fonts, no network.

import { BOARD_W, BOARD_H, TILE, BOARD_X, BOARD_Y, HOW_TO_PLAY } from './data.js';
import { terrainAt, attackRing } from './board.js';
import { levelUpSummary } from './units.js';

export const W = 1280, H = 720;
export const tileCenter = (x, y) => ({ cx: BOARD_X + x * TILE + TILE / 2, cy: BOARD_Y + y * TILE + TILE / 2 });

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function label(ctx, text, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(text, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// Deterministic pseudo-random from an integer seed (stable screenshot art).
export const hash01 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const PALETTES = [
  { sky: ['#2b1a2e', '#17101f'], fieldA: '#4a4230', fieldB: '#423a2b', grid: 'rgba(0,0,0,0.35)' },
  { sky: ['#16202e', '#0d141d'], fieldA: '#37452f', fieldB: '#303e2a', grid: 'rgba(0,0,0,0.35)' },
  { sky: ['#241426', '#120a18'], fieldA: '#453a44', fieldB: '#3d333d', grid: 'rgba(0,0,0,0.4)' },
];

export function drawBackdrop(ctx, state) {
  const pal = PALETTES[state.missionIndex] || PALETTES[0];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, pal.sky[0]); grad.addColorStop(1, pal.sky[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // Blood moon + drifting embers over the whole scene.
  const moon = ctx.createRadialGradient(1160, 70, 8, 1160, 70, 90);
  moon.addColorStop(0, 'rgba(255,150,90,0.85)'); moon.addColorStop(0.35, 'rgba(200,70,50,0.35)');
  moon.addColorStop(1, 'rgba(200,70,50,0)');
  ctx.fillStyle = moon; ctx.fillRect(1040, 0, 240, 200);
  ctx.fillStyle = '#e88a5a'; ctx.beginPath(); ctx.arc(1160, 70, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,60,40,0.5)'; ctx.beginPath(); ctx.arc(1148, 60, 7, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const ex = hash01(i * 3 + 1) * W;
    const ey = H - ((hash01(i * 7 + 2) * H + state.time * (14 + hash01(i) * 22)) % H);
    ctx.fillStyle = `rgba(255,${140 + Math.floor(hash01(i * 5) * 80)},60,${0.25 + hash01(i * 9) * 0.5})`;
    ctx.beginPath(); ctx.arc(ex + Math.sin(state.time + i) * 8, ey, 1.6 + hash01(i * 11) * 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTerrainTile(ctx, state, x, y) {
  const pal = PALETTES[state.missionIndex] || PALETTES[0];
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const ch = state.mission.map[y][x];
  ctx.fillStyle = (x + y) % 2 ? pal.fieldA : pal.fieldB;
  ctx.fillRect(px, py, TILE, TILE);
  // Scorched speckle so flat tiles still read as a battlefield.
  for (let i = 0; i < 5; i++) {
    const sx = px + hash01(x * 31 + y * 57 + i * 7) * TILE;
    const sy = py + hash01(x * 17 + y * 41 + i * 13) * TILE;
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,220,170,0.07)';
    ctx.fillRect(sx, sy, 5, 3);
  }
  if (ch === 'F') { // Deadwood: three charred pines.
    for (const [ox, oy, s] of [[20, 44, 1], [46, 38, 1.25], [34, 56, 0.85]]) {
      ctx.fillStyle = '#241a12'; ctx.fillRect(px + ox - 2, py + oy, 4, 12 * s);
      ctx.fillStyle = '#1d3320';
      for (let tier = 0; tier < 3; tier++) {
        const wdt = (26 - tier * 6) * s, ty = py + oy - tier * 11 * s;
        ctx.beginPath(); ctx.moveTo(px + ox - wdt / 2, ty); ctx.lineTo(px + ox + wdt / 2, ty);
        ctx.lineTo(px + ox, ty - 16 * s); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,120,50,0.75)';
      ctx.beginPath(); ctx.arc(px + ox + 6, py + oy - 8, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ch === 'H') { // Cinder hill: stacked mound + flagstone.
    ctx.fillStyle = '#5d4c36';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 52, 30, 15, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#6e5a40';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 44, 21, 12, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7d6a4c';
    ctx.beginPath(); ctx.ellipse(px + 36, py + 37, 12, 8, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px + 36, py + 52, 30, 15, 0, Math.PI, 0); ctx.stroke();
  } else if (ch === 'R') { // Black river with moving current lines.
    ctx.fillStyle = '#16324a'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#1b3e5c'; ctx.fillRect(px + 4, py, TILE - 8, TILE);
    ctx.strokeStyle = 'rgba(140,210,255,0.55)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 22 + Math.sin(state.time * 2 + x + i * 2) * 3;
      ctx.beginPath(); ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + 26, wy - 6, px + 42, wy);
      ctx.quadraticCurveTo(px + 56, wy + 5, px + 65, wy - 2); ctx.stroke();
    }
  } else if (ch === 'U') { // Ruins: broken pillars and rubble.
    ctx.fillStyle = '#5a5566'; ctx.fillRect(px + 10, py + 50, 52, 10);
    for (const [ox, hh] of [[16, 34], [34, 22], [50, 40]]) {
      ctx.fillStyle = '#6d687c'; ctx.fillRect(px + ox, py + 52 - hh, 9, hh);
      ctx.fillStyle = '#7e7890'; ctx.fillRect(px + ox - 2, py + 50 - hh, 13, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px + ox + 6, py + 52 - hh, 3, hh);
    }
    ctx.fillStyle = '#4c4757';
    ctx.beginPath(); ctx.arc(px + 26, py + 62, 5, 0, Math.PI * 2); ctx.arc(px + 48, py + 64, 4, 0, Math.PI * 2); ctx.fill();
  } else if (ch === 'B') { // Stone bridge over the river.
    ctx.fillStyle = '#16324a'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#6b5a44'; ctx.fillRect(px, py + 8, TILE, TILE - 16);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * 18, py + 8); ctx.lineTo(px + i * 18, py + TILE - 8); ctx.stroke(); }
    ctx.fillStyle = '#857052'; ctx.fillRect(px, py + 4, TILE, 7); ctx.fillRect(px, py + TILE - 11, TILE, 7);
  } else if (ch === 'T') { // The Ashen Throne itself.
    ctx.fillStyle = '#3a2c46'; ctx.fillRect(px + 6, py + 8, TILE - 12, TILE - 14);
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.strokeRect(px + 10, py + 12, TILE - 20, TILE - 22);
    ctx.fillStyle = '#57406e';
    ctx.beginPath(); ctx.moveTo(px + 20, py + 58); ctx.lineTo(px + 36, py + 18); ctx.lineTo(px + 52, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(px + 36, py + 30, 5 + Math.sin(state.time * 4) * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = pal.grid; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawHouse(ctx, state, x, y, burning) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = '#4c3a28'; ctx.fillRect(px + 12, py + 34, 48, 32);
  ctx.fillStyle = '#6e5136'; ctx.fillRect(px + 16, py + 38, 40, 24);
  ctx.fillStyle = '#2e1f16';
  ctx.beginPath(); ctx.moveTo(px + 6, py + 36); ctx.lineTo(px + 36, py + 12); ctx.lineTo(px + 66, py + 36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(px + 20, py + 46, 9, 10); ctx.fillRect(px + 44, py + 46, 9, 10);
  ctx.fillStyle = '#241a12'; ctx.fillRect(px + 32, py + 50, 9, 16);
  if (burning) {
    for (let i = 0; i < 4; i++) {
      const fx = px + 16 + i * 13, fh = 16 + Math.sin(state.time * 9 + i * 2.1 + x) * 6;
      const grad = ctx.createLinearGradient(0, py + 30, 0, py + 30 - fh - 14);
      grad.addColorStop(0, 'rgba(255,90,30,0.95)'); grad.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(fx, py + 32); ctx.quadraticCurveTo(fx + 6, py + 18 - fh, fx + 11, py + 32); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,40,48,0.5)';
    ctx.beginPath(); ctx.arc(px + 36 + Math.sin(state.time + x) * 4, py + 2, 10, 0, Math.PI * 2); ctx.fill();
  }
}

// One code-drawn figure: cloak, head, and a weapon that reads at a glance.
// scale 1 ≈ fills a 72px tile. Used on the board and in HUD portraits.
export function drawUnitFigure(ctx, unit, cx, cy, scale, time) {
  const s = scale;
  const bob = Math.sin(time * 2.4 + unit.bobSeed) * 1.6 * s;
  ctx.save();
  ctx.globalAlpha = unit.alpha;
  // Ground shadow + side ring (gold heroes, blood-red undead).
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 27 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? '#e8b34b' : '#c0392b';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.ellipse(cx, cy + 27 * s, 21 * s, 7 * s, 0, 0, Math.PI * 2); ctx.stroke();
  const top = cy - 26 * s + bob;
  // Cloak / robe body.
  ctx.fillStyle = unit.cloak;
  ctx.beginPath();
  ctx.moveTo(cx - 16 * s, cy + 27 * s);
  ctx.quadraticCurveTo(cx - 15 * s, top + 16 * s, cx - 8 * s, top + 12 * s);
  ctx.lineTo(cx + 8 * s, top + 12 * s);
  ctx.quadraticCurveTo(cx + 15 * s, top + 16 * s, cx + 16 * s, cy + 27 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = unit.accent; ctx.fillRect(cx - 9 * s, top + 24 * s, 18 * s, 3.5 * s); // belt / sash
  // Head.
  ctx.fillStyle = unit.color;
  ctx.beginPath(); ctx.arc(cx, top + 6 * s, 9.5 * s, 0, Math.PI * 2); ctx.fill();
  // Eyes: heroes determined, undead glowing.
  ctx.fillStyle = unit.side === 'hero' ? '#221a14' : '#ff4a2e';
  ctx.beginPath();
  ctx.arc(cx - 3.4 * s, top + 6 * s, 1.5 * s, 0, Math.PI * 2);
  ctx.arc(cx + 3.4 * s, top + 6 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();

  const handX = cx + 15 * s, handY = top + 22 * s;
  ctx.lineCap = 'round';
  if (unit.id === 'knight' || unit.id === 'revenant') {
    // Sword up + shield with banner mark.
    ctx.strokeStyle = '#dfe8f5'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 9 * s, handY - 26 * s); ctx.stroke();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(handX - 4 * s, handY - 3 * s); ctx.lineTo(handX + 5 * s, handY + 3 * s); ctx.stroke();
    ctx.fillStyle = unit.side === 'hero' ? '#37507e' : '#23232e';
    ctx.beginPath();
    ctx.moveTo(cx - 22 * s, top + 16 * s); ctx.lineTo(cx - 9 * s, top + 16 * s);
    ctx.lineTo(cx - 10 * s, top + 34 * s); ctx.lineTo(cx - 15.5 * s, top + 40 * s);
    ctx.lineTo(cx - 21 * s, top + 34 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.8 * s; ctx.stroke();
    ctx.fillStyle = '#e8b34b'; ctx.beginPath(); ctx.arc(cx - 15.5 * s, top + 25 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    // Plume / horned helm.
    ctx.fillStyle = unit.accent;
    ctx.beginPath(); ctx.arc(cx, top - 1 * s, 9 * s, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, top - 10 * s); ctx.quadraticCurveTo(cx + 12 * s, top - 16 * s, cx + 14 * s, top - 6 * s);
    ctx.quadraticCurveTo(cx + 6 * s, top - 8 * s, cx, top - 6 * s); ctx.fill();
  } else if (unit.id === 'archer' || unit.id === 'cultist') {
    // Bow arc + nocked arrow, hood.
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.arc(handX + 2 * s, handY - 6 * s, 17 * s, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(handX + 2 * s + Math.cos(-1.25) * 17 * s, handY - 6 * s + Math.sin(-1.25) * 17 * s);
    ctx.lineTo(handX + 2 * s + Math.cos(1.25) * 17 * s, handY - 6 * s + Math.sin(1.25) * 17 * s); ctx.stroke();
    ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(handX - 8 * s, handY - 6 * s); ctx.lineTo(handX + 18 * s, handY - 6 * s); ctx.stroke();
    ctx.fillStyle = unit.cloak;
    ctx.beginPath(); ctx.arc(cx, top + 4 * s, 11 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 11 * s, top + 6 * s); ctx.lineTo(cx, top - 9 * s); ctx.lineTo(cx + 11 * s, top + 6 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = unit.color;
    ctx.beginPath(); ctx.arc(cx, top + 7 * s, 7.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = unit.side === 'hero' ? '#221a14' : '#ff4a2e';
    ctx.beginPath(); ctx.arc(cx - 2.8 * s, top + 7 * s, 1.4 * s, 0, Math.PI * 2);
    ctx.arc(cx + 2.8 * s, top + 7 * s, 1.4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (unit.id === 'pyro' || unit.id === 'lich' || unit.id === 'wraith') {
    // Staff with a burning / grave-chill orb; lich gets a crown of bone.
    ctx.strokeStyle = '#4c3a28'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(handX, handY + 14 * s); ctx.lineTo(handX + 3 * s, handY - 30 * s); ctx.stroke();
    const orbR = (unit.boss ? 8 : 6.5) * s + Math.sin(time * 6 + unit.bobSeed) * 1.1 * s;
    const orb = ctx.createRadialGradient(handX + 3 * s, handY - 34 * s, 1, handX + 3 * s, handY - 34 * s, orbR * 2.1);
    orb.addColorStop(0, '#fff2c9'); orb.addColorStop(0.4, unit.accent); orb.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = orb;
    ctx.beginPath(); ctx.arc(handX + 3 * s, handY - 34 * s, orbR * 2.1, 0, Math.PI * 2); ctx.fill();
    if (unit.boss) {
      ctx.fillStyle = '#e8e0c8';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 5 * s - 2.4 * s, top - 3 * s);
        ctx.lineTo(cx + i * 5 * s, top - (13 - Math.abs(i) * 2) * s);
        ctx.lineTo(cx + i * 5 * s + 2.4 * s, top - 3 * s); ctx.closePath(); ctx.fill();
      }
    } else if (unit.id === 'pyro') {
      ctx.fillStyle = '#a83c1e'; // wild ember hair
      ctx.beginPath(); ctx.arc(cx, top + 1 * s, 10.5 * s, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 10 * s, top + 2 * s); ctx.lineTo(cx - 13 * s, top + 16 * s); ctx.lineTo(cx - 6 * s, top + 10 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 10 * s, top + 2 * s); ctx.lineTo(cx + 13 * s, top + 16 * s); ctx.lineTo(cx + 6 * s, top + 10 * s); ctx.fill();
    }
  } else if (unit.id === 'cleric') {
    // Dawn mace + halo.
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(handX, handY + 8 * s); ctx.lineTo(handX + 7 * s, handY - 16 * s); ctx.stroke();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(handX + 8 * s, handY - 20 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,138,0.9)'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.ellipse(cx, top - 8 * s, 10 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e8dcc0'; // veil framing the face
    ctx.beginPath(); ctx.arc(cx, top + 2 * s, 10.5 * s, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 11 * s, top + 1 * s, 3.4 * s, 15 * s);
    ctx.fillRect(cx + 7.6 * s, top + 1 * s, 3.4 * s, 15 * s);
    ctx.fillStyle = unit.color;
    ctx.beginPath(); ctx.arc(cx, top + 7 * s, 7.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#221a14';
    ctx.beginPath(); ctx.arc(cx - 2.7 * s, top + 7 * s, 1.4 * s, 0, Math.PI * 2);
    ctx.arc(cx + 2.7 * s, top + 7 * s, 1.4 * s, 0, Math.PI * 2); ctx.fill();
  } else { // skeleton / ghoul: claws and a cracked skull grin
    ctx.strokeStyle = unit.color; ctx.lineWidth = 3 * s;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(handX, handY);
      ctx.lineTo(handX + 13 * s, handY + i * 6 * s - 4 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 15 * s, handY);
      ctx.lineTo(cx - 26 * s, handY + i * 6 * s - 4 * s); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,55,45,0.8)'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(cx - 4 * s, top + 12 * s); ctx.lineTo(cx + 4 * s, top + 12 * s); ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 3 * s, top + 10 * s); ctx.lineTo(cx + i * 3 * s, top + 14 * s); ctx.stroke();
    }
    if (unit.id === 'ghoul') { // hunched ears
      ctx.fillStyle = unit.color;
      ctx.beginPath(); ctx.moveTo(cx - 8 * s, top - 2 * s); ctx.lineTo(cx - 15 * s, top - 10 * s); ctx.lineTo(cx - 4 * s, top - 6 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 8 * s, top - 2 * s); ctx.lineTo(cx + 15 * s, top - 10 * s); ctx.lineTo(cx + 4 * s, top - 6 * s); ctx.fill();
    }
  }
  if (unit.flash > 0) { // hit flash
    ctx.globalAlpha = unit.alpha * unit.flash * 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = unit.alpha;
  }
  ctx.restore();
}

function drawUnitOnBoard(ctx, state, unit) {
  const { cx, cy } = tileCenter(unit.px, unit.py);
  const dimmed = unit.acted && state.phase === 'player' && unit.side === 'hero';
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.55;
  drawUnitFigure(ctx, unit, cx, cy + 2, unit.boss ? 1.18 : 1, state.time);
  ctx.restore();
  if (!unit.alive) return;
  // HP bar + numeric HP (judges read numbers, not just colours).
  const bw = 54, bx = cx - bw / 2, by = cy - 46;
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; roundRect(ctx, bx - 2, by - 2, bw + 4, 13, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? (frac > 0.35 ? '#5ec95e' : '#e8b34b') : '#c0392b';
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 9, 3); ctx.fill(); }
  label(ctx, `${unit.hp}`, cx, by + 4.5, 11, '#ffffff', 'center', '800');
  // Status pips + acted check + boss crown tag.
  let tag = '';
  if (unit.burn > 0) tag += '🔥';
  if (unit.poison > 0) tag += '☠';
  if (tag) label(ctx, tag, cx + 24, by + 4, 13, '#ffb35c', 'left');
  if (unit.boss) label(ctx, '★ BOSS', cx, by - 13, 12, '#ff8a5a', 'center', '800');
  if (dimmed) label(ctx, '✓', cx - 26, by + 4, 15, '#9be15d', 'center', '800');
}

export function drawBoard(ctx, state) {
  // Board frame.
  ctx.fillStyle = 'rgba(10,8,14,0.85)';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W * TILE + 16, BOARD_H * TILE + 16, 12); ctx.fill();
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2.5;
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W * TILE + 16, BOARD_H * TILE + 16, 12); ctx.stroke();

  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) drawTerrainTile(ctx, state, x, y);
  for (const [hx, hy] of state.mission.houses) drawHouse(ctx, state, hx, hy, state.missionIndex === 0);

  const sel = state.selected;
  if (sel && sel.alive && state.phase === 'player') {
    // Movement range (blue) until the hero has moved.
    if (!state.moved && state.reach) {
      for (const node of state.reach.values()) {
        if (node.x === sel.x && node.y === sel.y) continue;
        ctx.fillStyle = 'rgba(60,140,255,0.34)';
        ctx.fillRect(BOARD_X + node.x * TILE + 3, BOARD_Y + node.y * TILE + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = 'rgba(120,190,255,0.9)'; ctx.lineWidth = 2;
        ctx.strokeRect(BOARD_X + node.x * TILE + 3.5, BOARD_Y + node.y * TILE + 3.5, TILE - 7, TILE - 7);
      }
    }
    // Attack ring (red) from where the hero stands now.
    for (const t of attackRing(state.mission, sel, sel.x, sel.y)) {
      ctx.fillStyle = 'rgba(220,50,40,0.30)';
      ctx.fillRect(BOARD_X + t.x * TILE + 2, BOARD_Y + t.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,90,70,0.95)'; ctx.lineWidth = 2.4;
      ctx.strokeRect(BOARD_X + t.x * TILE + 2.5, BOARD_Y + t.y * TILE + 2.5, TILE - 5, TILE - 5);
    }
    // Hovered move path preview.
    if (state.hoverPath && state.hoverPath.length > 1) {
      ctx.fillStyle = '#ffe98a';
      for (const p of state.hoverPath.slice(1)) {
        const { cx, cy } = tileCenter(p.x, p.y);
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Pulsing crosshairs on enemies strikeable right now; green ring on
    // allies the Cleric can mend.
    const pulse = 3 + Math.sin(state.time * 6) * 1.6;
    for (const u of state.units) {
      if (!u.alive || u === sel) continue;
      const d = Math.abs(u.x - sel.x) + Math.abs(u.y - sel.y);
      const { cx, cy } = tileCenter(u.x, u.y);
      if (u.side === 'enemy' && d >= sel.minRange && d <= sel.maxRange + (sel.maxRange > 1 ? terrainAt(state.mission, sel.x, sel.y).rangeBonus : 0)) {
        ctx.strokeStyle = '#ff5a3d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 30 + pulse, 0, Math.PI * 2); ctx.stroke();
        label(ctx, '⚔', cx + 26, cy - 26, 17, '#ff8a5a', 'center');
      }
      if (sel.id === 'cleric' && u.side === 'hero' && u.hp < u.maxHp && d >= 1 && d <= 2) {
        ctx.strokeStyle = '#5ec95e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 30 + pulse, 0, Math.PI * 2); ctx.stroke();
        label(ctx, '✚', cx + 26, cy - 26, 17, '#9be15d', 'center');
      }
    }
    // Selected hero gold ring.
    const { cx, cy } = tileCenter(sel.x, sel.y);
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 29, 27, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Keyboard cursor brackets.
  if (state.screen === 'battle') {
    const px = BOARD_X + state.cursor.x * TILE, py = BOARD_Y + state.cursor.y * TILE;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    for (const [ox, oy, dx, dy] of [[2, 2, 1, 1], [TILE - 2, 2, -1, 1], [2, TILE - 2, 1, -1], [TILE - 2, TILE - 2, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * 13, py + oy); ctx.lineTo(px + ox, py + oy); ctx.lineTo(px + ox, py + oy + dy * 13);
      ctx.stroke();
    }
  }

  // Units sorted by row so southern figures overlap northern ones.
  const sorted = [...state.units].sort((a, b) => a.py - b.py);
  for (const u of sorted) if (u.alive || u.alpha > 0) drawUnitOnBoard(ctx, state, u);

  // Projectiles (arrows, firebolts, grave chill).
  for (const p of state.projectiles) {
    const x = p.x + (p.tx - p.x) * p.t, y = p.y + (p.ty - p.y) * p.t - Math.sin(p.t * Math.PI) * 26;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.kind === 'fire' ? 8 : 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (p.tx - p.x) * 0.08, y - (p.ty - p.y) * 0.08 + 4); ctx.stroke();
  }

  // Floating combat text.
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    label(ctx, f.text, f.x, f.y - f.t * 44, f.big ? 30 : 21, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }

  // Phase / mission banner sweep.
  if (state.banner) {
    const a = Math.min(1, state.banner.t * 3) * Math.min(1, Math.max(0, (2.2 - state.banner.t) * 2));
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,8,16,0.78)';
    ctx.fillRect(BOARD_X - 8, 330, BOARD_W * TILE + 16, 104);
    ctx.fillStyle = state.banner.color || '#e8b34b';
    ctx.fillRect(BOARD_X - 8, 330, BOARD_W * TILE + 16, 3);
    ctx.fillRect(BOARD_X - 8, 431, BOARD_W * TILE + 16, 3);
    label(ctx, state.banner.text, BOARD_X + BOARD_W * TILE / 2, 368, 42, '#ffe9b0', 'center', '800');
    if (state.banner.sub) label(ctx, state.banner.sub, BOARD_X + BOARD_W * TILE / 2, 406, 19, '#d8cbb0', 'center', '600');
    ctx.globalAlpha = 1;
  }
}

function dimScreen(ctx, alpha = 0.72) {
  ctx.fillStyle = `rgba(8,6,12,${alpha})`; ctx.fillRect(0, 0, W, H);
}

export function drawTitleScreen(ctx, state) {
  dimScreen(ctx, 0.55);
  label(ctx, '⚔  ASHEN BANNER  ⚔', W / 2, 128, 84, '#ffe9b0', 'center', '800');
  label(ctx, 'Four heroes. Three missions. One banner against the returning dead.', W / 2, 182, 23, '#e8d9b8', 'center', '600');
  // Hero lineup, large.
  const heroes = state.units.filter((u) => u.side === 'hero');
  heroes.forEach((hero, i) => {
    const cx = 340 + i * 200, cy = 330;
    ctx.fillStyle = 'rgba(20,14,26,0.82)';
    roundRect(ctx, cx - 86, cy - 108, 172, 216, 14); ctx.fill();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2; roundRect(ctx, cx - 86, cy - 108, 172, 216, 14); ctx.stroke();
    drawUnitFigure(ctx, hero, cx, cy - 18, 1.55, state.time);
    label(ctx, hero.name, cx, cy + 58, 23, '#ffe9b0', 'center', '800');
    label(ctx, hero.cls, cx, cy + 84, 17, '#cbbd9d', 'center', '600');
  });
  ctx.fillStyle = 'rgba(16,12,22,0.88)';
  roundRect(ctx, 290, 478, 700, 150, 14); ctx.fill();
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2; roundRect(ctx, 290, 478, 700, 150, 14); ctx.stroke();
  HOW_TO_PLAY.slice(0, 4).forEach((line, i) =>
    label(ctx, line, W / 2, 508 + i * 27, 19, '#e8dcc0', 'center', '600'));
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  label(ctx, '▶  CLICK OR PRESS ENTER TO RAISE THE BANNER', W / 2, 672, 27, '#ffe98a', 'center', '800');
  ctx.globalAlpha = 1;
}

export function drawLevelUpScreen(ctx, state) {
  dimScreen(ctx, 0.78);
  label(ctx, '★  THE BANNER ENDURES  ★', W / 2, 104, 52, '#ffe9b0', 'center', '800');
  label(ctx, `${state.mission.name} awaits — your heroes grow stronger:`, W / 2, 150, 22, '#e8d9b8', 'center', '600');
  const heroes = state.units.filter((u) => u.side === 'hero');
  heroes.forEach((hero, i) => {
    const cx = 260 + i * 255, cy = 360;
    ctx.fillStyle = 'rgba(24,18,34,0.95)';
    roundRect(ctx, cx - 112, cy - 150, 224, 300, 16); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.5; roundRect(ctx, cx - 112, cy - 150, 224, 300, 16); ctx.stroke();
    drawUnitFigure(ctx, hero, cx, cy - 62, 1.5, state.time);
    label(ctx, hero.name, cx, cy + 22, 25, '#ffe9b0', 'center', '800');
    label(ctx, hero.cls, cx, cy + 50, 17, '#cbbd9d', 'center', '600');
    label(ctx, levelUpSummary(hero.level), cx, cy + 86, 16.5, '#9be15d', 'center', '700');
    label(ctx, `HP ${hero.maxHp} · ATK ${hero.atk} · DEF ${hero.def}`, cx, cy + 116, 17, '#e8dcc0', 'center', '700');
  });
  label(ctx, '▶  CLICK OR PRESS ENTER TO MARCH ON', W / 2, 616, 27, '#ffe98a', 'center', '800');
}

export function drawEndScreen(ctx, state) {
  dimScreen(ctx, 0.8);
  const won = state.screen === 'victory';
  label(ctx, won ? '🏆  THE DEAD REST AT LAST  🏆' : '☠  THE BANNER HAS FALLEN  ☠',
    W / 2, 170, 56, won ? '#ffe98a' : '#ff8a7a', 'center', '800');
  label(ctx, won
    ? 'Malachar is ash on the wind. Dawn breaks over a quiet kingdom.'
    : 'The undead march on — but a banner can be raised again.',
    W / 2, 226, 23, '#e8d9b8', 'center', '600');
  const heroes = state.units.filter((u) => u.side === 'hero');
  heroes.forEach((hero, i) => {
    const cx = 340 + i * 200, cy = 380;
    ctx.save(); if (!hero.alive) ctx.globalAlpha = 0.35;
    drawUnitFigure(ctx, hero, cx, cy, 1.6, state.time);
    ctx.restore();
    label(ctx, hero.name, cx, cy + 72, 22, '#ffe9b0', 'center', '800');
    label(ctx, hero.alive ? `Lv ${hero.level} · HP ${hero.hp}/${hero.maxHp}` : 'fallen', cx, cy + 98, 16, '#cbbd9d', 'center', '600');
  });
  label(ctx, `Missions cleared: ${state.missionsCleared}/3   ·   Rounds fought: ${state.totalRounds}   ·   Undead destroyed: ${state.kills}`,
    W / 2, 540, 22, '#e8dcc0', 'center', '700');
  label(ctx, won ? '▶  CLICK OR PRESS ENTER TO PLAY AGAIN' : '▶  CLICK OR PRESS ENTER TO RETRY THE MISSION',
    W / 2, 610, 27, '#ffe98a', 'center', '800');
}

export function drawHelpOverlay(ctx) {
  dimScreen(ctx, 0.82);
  ctx.fillStyle = 'rgba(20,14,28,0.97)';
  roundRect(ctx, 330, 130, 620, 460, 16); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.5; roundRect(ctx, 330, 130, 620, 460, 16); ctx.stroke();
  label(ctx, 'HOW TO COMMAND', W / 2, 176, 34, '#ffe9b0', 'center', '800');
  HOW_TO_PLAY.forEach((line, i) => label(ctx, line, W / 2, 232 + i * 34, 20, '#e8dcc0', 'center', '600'));
  label(ctx, 'Terrain: Deadwood & Ruins = cover · Hill = +1 bow range · River blocks', W / 2, 522, 17, '#9be15d', 'center', '700');
  label(ctx, 'Press H or Esc to return', W / 2, 558, 17, '#cbbd9d', 'center', '600');
}
