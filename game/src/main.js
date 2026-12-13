// ASHEN BANNER — game controller. A three-mission turn-based tactics
// campaign: four heroes (Knight, Archer, Pyromancer, Cleric) against the
// returning dead on a 10x8 grid with terrain cover, movement/attack range
// highlights, pre-attack forecasts, counterattacks, status effects, an
// initiative turn-order bar, level-ups between missions, and a boss.
// Mouse and keyboard both play the whole game. Deterministic ?seed= and
// staged ?shot= scenes support screenshots and headless playtesting.

import { MISSIONS, BOARD_W, BOARD_H, TILE, BOARD_X, BOARD_Y } from './data.js';
import { reachableTiles, forecastAttack, inAttackRange, unitAt, manhattan } from './board.js';
import { spawnMission, applyDamage, tickStatuses, livingHeroes, livingEnemies } from './units.js';
import { planEnemyActivation } from './ai.js';
import { drawBackdrop, drawBoard, drawTitleScreen, drawLevelUpScreen, drawEndScreen, drawHelpOverlay, tileCenter } from './render.js';
import { drawTopBar, drawSidePanel, END_TURN_BTN, WAIT_BTN } from './hud.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

// Seeded RNG (mulberry32): same seed, same hit rolls — fair and testable.
let rngState = (parseInt(params.get('seed') || '20261213', 10) >>> 0) || 1;
function roll() {
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const state = {
  screen: 'title', missionIndex: 0, mission: MISSIONS[0], units: [],
  heroLevels: [1, 1, 1, 1], round: 1, totalRounds: 0, kills: 0, missionsCleared: 0,
  phase: 'player', selected: null, moved: false, reach: null,
  cursor: { x: 1, y: 6 }, hoverUnit: null, hoverPath: null, forecast: null,
  log: [], floaters: [], projectiles: [], banner: null,
  time: shotMode ? 2.4 : 0, busy: false, help: false, muted: false,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, shotMode ? 0 : ms));
function logLine(text) { state.log.push(text); if (state.log.length > 30) state.log.shift(); }
function floater(unit, text, color, big = false) {
  const { cx, cy } = tileCenter(unit.x, unit.y);
  state.floaters.push({ x: cx, y: cy - 44, text, color, big, t: 0 });
}
function showBanner(text, sub, color) { state.banner = { text, sub, color, t: 0 }; }

// ---------------------------------------------------------------- campaign
function loadMission(index, screen) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.units = spawnMission(state.mission, index, state.heroLevels);
  state.round = 1; state.phase = 'player';
  state.selected = null; state.moved = false; state.reach = null; state.forecast = null;
  state.floaters = []; state.projectiles = [];
  const first = livingHeroes(state.units)[0];
  state.cursor = { x: first.x, y: first.y };
  state.screen = screen;
}

function startCampaign() {
  state.heroLevels = [1, 1, 1, 1];
  state.kills = 0; state.missionsCleared = 0; state.totalRounds = 0;
  state.log = [];
  loadMission(0, 'title');
}

function beginBattle() {
  state.screen = 'battle';
  logLine(`— ${state.mission.name} —`);
  logLine(state.mission.brief);
  showBanner(state.mission.name.replace(/^Mission \w+ — /, '').toUpperCase(),
    'Rout the undead. Click a hero to command.', '#e8b34b');
  sfx.horn();
}

function checkMissionEnd() {
  if (state.screen !== 'battle') return true;
  if (!livingEnemies(state.units).length) {
    state.missionsCleared = state.missionIndex + 1;
    if (state.missionIndex >= MISSIONS.length - 1) {
      state.screen = 'victory'; sfx.victory();
      logLine('Malachar is destroyed. The dead rest.');
    } else {
      state.heroLevels = state.heroLevels.map((l) => l + 1);
      sfx.levelup();
      loadMission(state.missionIndex + 1, 'levelup');
      logLine('Mission cleared! The heroes level up.');
    }
    return true;
  }
  if (!livingHeroes(state.units).length) {
    state.screen = 'defeat'; sfx.defeat();
    logLine('The banner has fallen…');
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- selection
function selectHero(hero) {
  state.selected = hero;
  state.moved = false;
  state.reach = reachableTiles(state.mission, state.units, hero);
  state.cursor = { x: hero.x, y: hero.y };
  state.hoverUnit = hero;
  updateForecast();
  sfx.select();
}

function clearSelection() {
  state.selected = null; state.moved = false; state.reach = null;
  state.forecast = null; state.hoverPath = null;
}

function updateForecast() {
  const sel = state.selected;
  const target = unitAt(state.units, state.cursor.x, state.cursor.y);
  if (sel && target && target.side === 'enemy' &&
      inAttackRange(state.mission, sel, sel.x, sel.y, target)) {
    state.forecast = {
      attacker: sel, defender: target,
      fc: forecastAttack(state.mission, state.units, sel, sel.x, sel.y, target),
    };
  } else {
    state.forecast = null;
  }
  state.hoverUnit = target || sel;
  if (sel && !state.moved && state.reach) {
    const node = state.reach.get(`${state.cursor.x},${state.cursor.y}`);
    state.hoverPath = node ? node.path : null;
  } else state.hoverPath = null;
}

// ---------------------------------------------------------------- animation
async function animateMove(unit, path) {
  if (path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1], to = path[i];
    const steps = 7;
    for (let s = 1; s <= steps; s++) {
      unit.px = from.x + (to.x - from.x) * (s / steps);
      unit.py = from.y + (to.y - from.y) * (s / steps);
      await sleep(16);
    }
  }
  unit.x = path[path.length - 1].x; unit.y = path[path.length - 1].y;
  unit.px = unit.x; unit.py = unit.y;
}

async function animateDeath(unit) {
  sfx.death();
  for (let s = 0; s < 12; s++) { unit.alpha = 1 - s / 12; await sleep(28); }
  unit.alpha = 0;
}

// One strike: projectile or lunge, hit roll, damage, status, death.
// Returns true if the defender died. Counterattacks call this recursively
// with isCounter set so they never chain.
async function strike(attacker, defender, isCounter = false) {
  const fc = forecastAttack(state.mission, state.units, attacker, attacker.x, attacker.y, defender);
  const ranged = manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1;
  if (attacker.id === 'archer' || attacker.id === 'cultist') sfx.bow();
  else if (attacker.id === 'pyro' || attacker.id === 'lich') sfx.fire();
  else if (ranged) sfx.bow();
  else sfx.sword();

  if (ranged) {
    const a = tileCenter(attacker.x, attacker.y), b = tileCenter(defender.x, defender.y);
    const proj = { x: a.cx, y: a.cy - 18, tx: b.cx, ty: b.cy - 14, t: 0,
      color: attacker.id === 'pyro' || attacker.id === 'lich' ? '#ff8a3d' : '#ffe9b0',
      kind: attacker.id === 'pyro' || attacker.id === 'lich' ? 'fire' : 'arrow' };
    state.projectiles.push(proj);
    for (let s = 0; s <= 10; s++) { proj.t = s / 10; await sleep(22); }
    state.projectiles = state.projectiles.filter((p) => p !== proj);
  } else {
    const dx = Math.sign(defender.x - attacker.x) * 0.34;
    const dy = Math.sign(defender.y - attacker.y) * 0.34;
    for (let s = 1; s <= 4; s++) { attacker.px = attacker.x + dx * (s / 4); attacker.py = attacker.y + dy * (s / 4); await sleep(18); }
    for (let s = 3; s >= 0; s--) { attacker.px = attacker.x + dx * (s / 4); attacker.py = attacker.y + dy * (s / 4); await sleep(18); }
    attacker.px = attacker.x; attacker.py = attacker.y;
  }

  const hitRoll = roll() * 100;
  if (hitRoll >= fc.hit) {
    floater(defender, 'MISS', '#cbbd9d');
    logLine(`${attacker.name} ${isCounter ? 'counters' : 'attacks'} ${defender.name} — miss! (${fc.hit}%)`);
    sfx.miss();
    return false;
  }
  sfx.hit();
  const died = applyDamage(defender, fc.dmg);
  floater(defender, `-${fc.dmg}`, defender.side === 'hero' ? '#ff8a7a' : '#ffe98a', fc.kills);
  logLine(`${attacker.name} ${isCounter ? 'counters' : 'hits'} ${defender.name} for ${fc.dmg}` +
    `${died ? ' — destroyed!' : ` (HP ${defender.hp})`}`);
  if (!died && attacker.id === 'pyro') { defender.burn = 2; floater(defender, '🔥 BURNING', '#ff8a3d'); }
  if (!died && attacker.id === 'ghoul') { defender.poison = 2; floater(defender, '☠ POISONED', '#9be15d'); }
  // Lich Ash Nova splash.
  if (attacker.id === 'lich' && !isCounter) {
    for (const hero of livingHeroes(state.units)) {
      if (hero !== defender && manhattan(hero.x, hero.y, defender.x, defender.y) === 1) {
        const splashDied = applyDamage(hero, 5);
        floater(hero, '🔥 -5', '#ff8a3d');
        logLine(`Ash Nova scorches ${hero.name} for 5${splashDied ? ' — fallen!' : ''}`);
        if (splashDied) await animateDeath(hero);
      }
    }
  }
  if (died) {
    if (defender.side === 'enemy') state.kills++;
    await animateDeath(defender);
    return true;
  }
  await sleep(180);
  // Counterattack if the defender survives and can reach the attacker.
  if (!isCounter && fc.counter && defender.alive && attacker.alive) {
    await strike(defender, attacker, true);
  }
  return false;
}

async function heroAttack(hero, target) {
  state.busy = true;
  state.forecast = null;
  await strike(hero, target);
  hero.acted = true;
  clearSelection();
  state.busy = false;
  if (!checkMissionEnd()) maybeAutoEndTurn();
}

async function heroHeal(cleric, ally) {
  state.busy = true;
  sfx.heal();
  const amount = Math.min(14, ally.maxHp - ally.hp);
  ally.hp += amount;
  ally.burn = 0; ally.poison = 0;
  floater(ally, `✚ +${amount}`, '#9be15d', true);
  logLine(`Odile mends ${ally.name} for ${amount} (HP ${ally.hp}) and cleanses them.`);
  await sleep(420);
  cleric.acted = true;
  clearSelection();
  state.busy = false;
  maybeAutoEndTurn();
}

function finishHeroActivation(hero) {
  hero.acted = true;
  logLine(`${hero.name} holds position.`);
  clearSelection();
  maybeAutoEndTurn();
}

function maybeAutoEndTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player') return;
  if (livingHeroes(state.units).every((h) => h.acted)) {
    logLine('All heroes have acted — the undead move.');
    endPlayerTurn();
  }
}

// ---------------------------------------------------------------- enemy phase
async function runStatusTicks(side) {
  for (const ev of tickStatuses(state.units, side)) {
    floater(ev.unit, ev.text, ev.color);
    logLine(ev.log);
    if (ev.died) {
      if (ev.unit.side === 'enemy') state.kills++;
      await animateDeath(ev.unit);
    }
  }
}

async function endPlayerTurn() {
  if (state.busy || state.phase !== 'player' || state.screen !== 'battle') return;
  clearSelection();
  state.busy = true;
  state.phase = 'enemy';
  showBanner('☠ UNDEAD MOVE ☠', 'Hold the line…', '#c0392b');
  sfx.drum();
  await sleep(650);
  await runStatusTicks('enemy');
  if (checkMissionEnd()) { state.busy = false; return; }

  for (const enemy of state.units.filter((u) => u.side === 'enemy')) {
    if (!enemy.alive || state.screen !== 'battle') continue;
    if (!livingHeroes(state.units).length) break;
    const plan = planEnemyActivation(state.mission, state.units, enemy);
    state.cursor = { x: enemy.x, y: enemy.y };
    state.hoverUnit = enemy;
    await animateMove(enemy, plan.path);
    if (plan.target && plan.target.alive &&
        inAttackRange(state.mission, enemy, enemy.x, enemy.y, plan.target)) {
      await strike(enemy, plan.target);
    }
    if (checkMissionEnd()) break;
    await sleep(140);
  }
  state.busy = false;
  if (state.screen !== 'battle') return;

  state.round++; state.totalRounds++;
  state.phase = 'player';
  for (const u of state.units) u.acted = false;
  showBanner(`ROUND ${state.round}`, 'Your move — click a hero.', '#e8b34b');
  sfx.horn();
  await runStatusTicks('hero');
  if (checkMissionEnd()) return;
  const first = livingHeroes(state.units).find((h) => !h.acted);
  if (first) selectHero(first);
}

// ---------------------------------------------------------------- input
async function clickTile(x, y) {
  if (state.screen !== 'battle' || state.busy || state.phase !== 'player') return;
  state.cursor = { x, y };
  const unit = unitAt(state.units, x, y);
  const sel = state.selected;
  if (sel) {
    if (unit && unit.side === 'enemy' && inAttackRange(state.mission, sel, sel.x, sel.y, unit)) {
      await heroAttack(sel, unit); return;
    }
    if (sel.id === 'cleric' && unit && unit.side === 'hero' && unit !== sel &&
        unit.hp < unit.maxHp && manhattan(sel.x, sel.y, unit.x, unit.y) <= 2) {
      await heroHeal(sel, unit); return;
    }
    if (!state.moved && state.reach && state.reach.has(`${x},${y}`) && !(x === sel.x && y === sel.y)) {
      state.busy = true;
      const path = state.reach.get(`${x},${y}`).path;
      await animateMove(sel, path);
      state.moved = true;
      state.busy = false;
      logLine(`${sel.name} advances. Strike, mend, or Space to wait.`);
      updateForecast();
      return;
    }
    if (unit && unit.side === 'hero' && !unit.acted && unit !== sel) { selectHero(unit); return; }
    if (x === sel.x && y === sel.y) { state.moved = true; updateForecast(); return; }
    if (!state.moved) clearSelection();
    updateForecast();
    return;
  }
  if (unit && unit.side === 'hero' && !unit.acted) selectHero(unit);
  else updateForecast();
}

function advanceScreen() {
  if (state.screen === 'title') beginBattle();
  else if (state.screen === 'levelup') beginBattle();
  else if (state.screen === 'victory') { startCampaign(); beginBattle(); }
  else if (state.screen === 'defeat') { loadMission(state.missionIndex, 'battle'); beginBattle(); }
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (canvas.width / rect.width),
    y: (evt.clientY - rect.top) * (canvas.height / rect.height),
  };
}
const inBtn = (p, btn) => p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h;

canvas.addEventListener('pointermove', (evt) => {
  const p = canvasPos(evt);
  const tx = Math.floor((p.x - BOARD_X) / TILE), ty = Math.floor((p.y - BOARD_Y) / TILE);
  if (tx >= 0 && ty >= 0 && tx < BOARD_W && ty < BOARD_H && state.screen === 'battle') {
    if (state.cursor.x !== tx || state.cursor.y !== ty) {
      state.cursor = { x: tx, y: ty };
      updateForecast();
    }
  }
});

canvas.addEventListener('pointerdown', (evt) => {
  const p = canvasPos(evt);
  if (state.help) { state.help = false; return; }
  if (state.screen !== 'battle') { advanceScreen(); return; }
  if (inBtn(p, END_TURN_BTN)) { endPlayerTurn(); return; }
  if (inBtn(p, WAIT_BTN)) { if (state.selected && !state.busy) finishHeroActivation(state.selected); return; }
  const tx = Math.floor((p.x - BOARD_X) / TILE), ty = Math.floor((p.y - BOARD_Y) / TILE);
  if (tx >= 0 && ty >= 0 && tx < BOARD_W && ty < BOARD_H) clickTile(tx, ty);
});

window.addEventListener('keydown', (evt) => {
  const key = evt.key;
  if (key === 'h' || key === 'H') { state.help = !state.help; return; }
  if (key === 'm' || key === 'M') { state.muted = toggleMute(); return; }
  if (state.help) { if (key === 'Escape') state.help = false; return; }
  if (state.screen !== 'battle') {
    if (key === 'Enter' || key === ' ') { evt.preventDefault(); advanceScreen(); }
    return;
  }
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
  if (dirs[key]) {
    evt.preventDefault();
    state.cursor.x = Math.max(0, Math.min(BOARD_W - 1, state.cursor.x + dirs[key][0]));
    state.cursor.y = Math.max(0, Math.min(BOARD_H - 1, state.cursor.y + dirs[key][1]));
    updateForecast();
  } else if (key === 'Enter') {
    evt.preventDefault(); clickTile(state.cursor.x, state.cursor.y);
  } else if (key === 'Tab') {
    evt.preventDefault();
    const ready = livingHeroes(state.units).filter((h) => !h.acted);
    if (ready.length) {
      const idx = ready.indexOf(state.selected);
      selectHero(ready[(idx + 1) % ready.length]);
    }
  } else if (key === 'e' || key === 'E') {
    endPlayerTurn();
  } else if (key === ' ') {
    evt.preventDefault();
    if (state.selected && !state.busy && state.phase === 'player') finishHeroActivation(state.selected);
  } else if (key === 'Escape') {
    if (state.selected && !state.moved) clearSelection();
    updateForecast();
  }
});

// ---------------------------------------------------------------- staged shots
function place(unit, x, y, hp) {
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp != null) unit.hp = hp;
}
const byId = (id) => state.units.find((u) => u.id === id);
const enemies = () => state.units.filter((u) => u.side === 'enemy');

function stageShot(name) {
  if (name === 'cover') {
    loadMission(0, 'battle');
    state.round = 3;
    place(byId('knight'), 4, 4, 33); place(byId('archer'), 2, 5, 27);
    place(byId('pyro'), 3, 6, 21); place(byId('cleric'), 5, 6, 30);
    const e = enemies();
    place(e[0], 5, 4, 11); place(e[1], 4, 2, 18); place(e[2], 6, 3, 20);
    place(e[3], 3, 2, 9); place(e[4], 7, 1, 17); place(e[5], 6, 5, 14);
    e[2].burn = 1;
    selectHero(byId('knight'));
    state.cursor = { x: 4, y: 4 }; updateForecast();
    state.log = ['Mira ignites the Ghoul — burning!', 'Ser Brann holds the village green.',
      'Wren looses an arrow — Skeleton hit for 9.', 'Round 3 — your move.'];
  } else if (name === 'forecast') {
    state.heroLevels = [3, 3, 3, 3];
    loadMission(2, 'battle');
    state.round = 4;
    place(byId('knight'), 4, 3, 38); place(byId('archer'), 3, 4, 27);
    place(byId('pyro'), 5, 2, 25); place(byId('cleric'), 6, 4, 31);
    const lich = byId('lich'); place(lich, 5, 0, 31);
    selectHero(byId('pyro'));
    state.moved = true;
    state.cursor = { x: 5, y: 0 }; updateForecast();
    state.log = ['Malachar raises the Ash Nova…', 'Mira steps into the ruins, staff blazing.',
      'Round 4 — strike the Lich!'];
  } else if (name === 'levelup') {
    state.heroLevels = [2, 2, 2, 2];
    loadMission(1, 'levelup');
  } else if (name === 'title') {
    loadMission(0, 'title');
  }
  state.banner = null;
}

// ---------------------------------------------------------------- main loop
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!shotMode) {
    state.time += dt;
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.25);
    for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    if (state.banner) { state.banner.t += dt; if (state.banner.t > 2.2) state.banner = null; }
  }
  drawBackdrop(ctx, state);
  drawBoard(ctx, state);
  if (state.screen === 'battle') {
    drawTopBar(ctx, state);
    drawSidePanel(ctx, state);
  }
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'levelup') drawLevelUpScreen(ctx, state);
  else if (state.screen === 'victory' || state.screen === 'defeat') drawEndScreen(ctx, state);
  if (state.help) drawHelpOverlay(ctx);
  requestAnimationFrame(frame);
}

startCampaign();
if (shotMode) stageShot(shotMode);
requestAnimationFrame(frame);

// Headless playtest / inspection hook: read-only state snapshot plus the
// tile-to-pixel mapping the test driver clicks with real mouse events.
window.__ashen = {
  state: () => ({
    screen: state.screen, phase: state.phase, busy: state.busy,
    missionIndex: state.missionIndex, round: state.round, kills: state.kills,
    selected: state.selected ? state.selected.id : null, moved: state.moved,
    reach: state.reach ? [...state.reach.keys()] : [],
    forecast: state.forecast ? { dmg: state.forecast.fc.dmg, hit: state.forecast.fc.hit } : null,
    units: state.units.map((u) => ({
      id: u.id, name: u.name, side: u.side, x: u.x, y: u.y,
      hp: u.hp, maxHp: u.maxHp, alive: u.alive, acted: u.acted,
      minRange: u.minRange, maxRange: u.maxRange,
    })),
    log: state.log.slice(-4),
  }),
  tilePx: (x, y) => ({ x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 }),
};
