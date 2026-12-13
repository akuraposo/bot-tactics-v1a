// ASHEN BANNER — heads-up display: title bar with the initiative turn-order
// strip, and the right-hand command panel (objective, selected-unit card,
// attack forecast, terrain readout, battle log, END TURN / WAIT buttons).

import { BOARD_W, TILE, BOARD_X } from './data.js';
import { terrainAt } from './board.js';
import { livingEnemies, livingHeroes } from './units.js';
import { roundRect, label, drawUnitFigure, W } from './render.js';

export const PANEL_X = BOARD_X + BOARD_W * TILE + 24; // 772
export const PANEL_W = W - PANEL_X - 20;
export const END_TURN_BTN = { x: PANEL_X + 14, y: 636, w: 218, h: 52 };
export const WAIT_BTN = { x: PANEL_X + 246, y: 636, w: 218, h: 52 };

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(18,13,26,0.92)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

export function drawTopBar(ctx, state) {
  label(ctx, '⚔ ASHEN BANNER', 28, 34, 40, '#ffe9b0', 'left', '800');
  label(ctx, state.mission.name, 430, 30, 24, '#f0dfba', 'left', '800');
  const phaseText = state.phase === 'player' ? 'YOUR MOVE' : 'UNDEAD MOVE';
  label(ctx, `ROUND ${state.round} · ${phaseText}`, 792, 62, 19,
    state.phase === 'player' ? '#9be15d' : '#ff8a7a', 'left', '800');
  label(ctx, `☠ ${livingEnemies(state.units).length} undead left`, 792, 30, 20, '#ffb3a0', 'left', '800');
  label(ctx, state.muted ? '🔇 M' : '🔊 M', 1236, 30, 18, '#cbbd9d', 'right', '700');

  // Initiative turn-order strip: fastest first, acted units dimmed, the
  // side currently moving ringed in its colour.
  label(ctx, 'TURN ORDER', 28, 82, 14, '#cbbd9d', 'left', '800');
  const order = [...state.units].filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.uid - b.uid);
  order.forEach((u, i) => {
    const cx = 138 + i * 52, cy = 82;
    ctx.save();
    if (u.acted) ctx.globalAlpha = 0.35;
    ctx.fillStyle = u.cloak;
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#e8b34b' : '#c0392b';
    ctx.lineWidth = (state.phase === 'player') === (u.side === 'hero') ? 3.5 : 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(cx, cy - 3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = u.side === 'hero' ? '#221a14' : '#ff4a2e';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 1.6, 0, Math.PI * 2);
    ctx.arc(cx + 3, cy - 3, 1.6, 0, Math.PI * 2); ctx.fill();
    label(ctx, `${u.speed}`, cx + 15, cy + 13, 12, '#ffe9b0', 'center', '800');
    if (state.selected === u) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 23, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  });
}

function drawUnitCard(ctx, state, unit, y) {
  panelBox(ctx, PANEL_X, y, PANEL_W, 196);
  // Portrait bust.
  ctx.fillStyle = 'rgba(40,30,54,0.9)';
  roundRect(ctx, PANEL_X + 12, y + 12, 104, 128, 10); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? '#e8b34b' : '#c0392b'; ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X + 12, y + 12, 104, 128, 10); ctx.stroke();
  const ghost = { ...unit, px: 0, py: 0, alpha: 1, flash: 0 };
  drawUnitFigure(ctx, ghost, PANEL_X + 64, y + 82, 1.35, state.time);
  label(ctx, unit.side === 'hero' ? `Lv ${unit.level}` : (unit.boss ? '★ BOSS' : 'UNDEAD'),
    PANEL_X + 64, y + 156, 15, unit.side === 'hero' ? '#ffe98a' : '#ff8a7a', 'center', '800');

  const tx = PANEL_X + 132;
  label(ctx, unit.name, tx, y + 28, unit.name.length > 16 ? 22 : 27, '#ffe9b0', 'left', '800');
  label(ctx, `${unit.title} · ${unit.weapon}`, tx, y + 56, 16, '#cbbd9d', 'left', '600');
  // HP bar with numbers.
  const bw = PANEL_W - 146;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, tx, y + 70, bw, 20, 5); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? (frac > 0.35 ? '#5ec95e' : '#e8b34b') : '#c0392b';
  if (frac > 0) { roundRect(ctx, tx, y + 70, bw * frac, 20, 5); ctx.fill(); }
  label(ctx, `HP ${unit.hp} / ${unit.maxHp}`, tx + bw / 2, y + 80, 15, '#ffffff', 'center', '800');
  label(ctx, `⚔ ATK ${unit.atk}    🛡 DEF ${unit.def}    👢 MOV ${unit.move}`, tx, y + 112, 18, '#e8dcc0', 'left', '700');
  const rangeText = unit.minRange === unit.maxRange ? `${unit.maxRange}` : `${unit.minRange}–${unit.maxRange}`;
  label(ctx, `🎯 RNG ${rangeText}    ⚡ SPD ${unit.speed}${unit.acted && unit.side === 'hero' ? '    ✓ acted' : ''}`,
    tx, y + 140, 18, '#e8dcc0', 'left', '700');
  const status = [unit.burn > 0 ? `🔥 Burning ${unit.burn}` : '', unit.poison > 0 ? `☠ Poisoned ${unit.poison}` : '']
    .filter(Boolean).join('   ');
  label(ctx, status || unit.skill || '', PANEL_X + 14, y + 178, 15.5,
    status ? '#ffb35c' : '#9fc7e8', 'left', '600');
}

function drawForecast(ctx, state, y) {
  const f = state.forecast;
  panelBox(ctx, PANEL_X, y, PANEL_W, 128);
  label(ctx, '⚔ FORECAST — click the enemy to strike', PANEL_X + 14, y + 22, 16, '#ffb35c', 'left', '800');
  const a = f.attacker, d = f.defender, fc = f.fc;
  label(ctx, `${a.name}`, PANEL_X + 14, y + 50, 19, '#ffe9b0', 'left', '800');
  label(ctx, `→ ${fc.dmg} dmg · ${fc.hit}% hit${fc.kills ? ' · ☠ KILL!' : ''}`,
    PANEL_X + 200, y + 50, 19, fc.kills ? '#9be15d' : '#ffffff', 'left', '800');
  label(ctx, `${d.name}  (HP ${d.hp} → ${Math.max(0, d.hp - fc.dmg)})`, PANEL_X + 14, y + 78, 17, '#ffb3a0', 'left', '700');
  if (fc.cover > 0) label(ctx, `cover -${fc.cover}%`, PANEL_X + 330, y + 78, 15, '#9fc7e8', 'left', '600');
  if (fc.counter) {
    label(ctx, `Counter: ${fc.counter.dmg} dmg · ${fc.counter.hit}% hit${fc.counter.kills ? ' · ☠ LETHAL!' : ''}`,
      PANEL_X + 14, y + 106, 17, fc.counter.kills ? '#ff5a3d' : '#e8b34b', 'left', '800');
  } else {
    label(ctx, fc.kills ? 'No counter — the dead do not strike back.' : 'No counterattack in range.',
      PANEL_X + 14, y + 106, 16, '#9be15d', 'left', '600');
  }
}

export function drawSidePanel(ctx, state) {
  // Objective.
  panelBox(ctx, PANEL_X, 108, PANEL_W, 74);
  label(ctx, '🎯 OBJECTIVE', PANEL_X + 14, 128, 15, '#ffb35c', 'left', '800');
  label(ctx, `Rout the undead — ${livingEnemies(state.units).length} remain · ${livingHeroes(state.units).length}/4 heroes standing`,
    PANEL_X + 14, 152, 17.5, '#f0dfba', 'left', '700');
  label(ctx, state.mission.brief, PANEL_X + 14, 172, 13.5, '#cbbd9d', 'left', '600');

  const focus = state.forecast?.defender || state.hoverUnit || state.selected;
  let y = 192;
  if (focus) { drawUnitCard(ctx, state, focus, y); y += 206; }
  if (state.forecast) { drawForecast(ctx, state, y); y += 138; }

  // Terrain readout for the cursor tile.
  const terr = terrainAt(state.mission, state.cursor.x, state.cursor.y);
  const terrNotes = [];
  if (terr.cover) terrNotes.push(`cover ${terr.cover}%`);
  if (terr.def) terrNotes.push(`+${terr.def} DEF`);
  if (terr.rangeBonus) terrNotes.push('+1 ranged range');
  if (terr.moveCost >= 99) terrNotes.push('impassable');
  else if (terr.moveCost > 1) terrNotes.push(`move cost ${terr.moveCost}`);
  label(ctx, `📍 ${terr.name}${terrNotes.length ? ' — ' + terrNotes.join(' · ') : ''}`,
    PANEL_X + 4, y + 12, 16, '#9fc7e8', 'left', '700');
  y += 30;

  // Battle log (latest at the bottom, oldest faded).
  const logLines = state.log.slice(state.forecast ? -3 : -5);
  logLines.forEach((line, i) => {
    ctx.globalAlpha = 0.45 + (i / Math.max(1, logLines.length - 1)) * 0.55;
    label(ctx, line, PANEL_X + 4, y + 12 + i * 21, 14.5, '#d8cbb0', 'left', '600');
    ctx.globalAlpha = 1;
  });

  // Command buttons.
  const canAct = state.screen === 'battle' && state.phase === 'player' && !state.busy;
  const drawBtn = (btn, text, enabled, fill) => {
    ctx.fillStyle = enabled ? fill : 'rgba(60,54,70,0.85)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
    ctx.strokeStyle = enabled ? '#ffe98a' : 'rgba(160,150,140,0.5)'; ctx.lineWidth = 2;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.stroke();
    label(ctx, text, btn.x + btn.w / 2, btn.y + btn.h / 2, 21,
      enabled ? '#ffffff' : '#9a9288', 'center', '800');
  };
  drawBtn(END_TURN_BTN, '⏭ END TURN  (E)', canAct, '#8a2f23');
  drawBtn(WAIT_BTN, '⏳ WAIT  (Space)', canAct && !!state.selected, '#37507e');
  label(ctx, 'Click hero → blue move · red strike · H help', PANEL_X + PANEL_W / 2, 622, 14, '#a99c84', 'center', '600');
}
