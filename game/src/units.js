// ASHEN BANNER — unit lifecycle: spawning a mission's two forces, status
// effects (Burning / Poisoned), damage and death, and hero level-ups
// between missions.

import { HEROES, ENEMIES } from './data.js';

let nextUid = 1;

function makeUnit(template, side, x, y, level) {
  return {
    uid: nextUid++,
    id: template.id || template.name.toLowerCase().replace(/\s+/g, '-'),
    name: template.name, title: template.title || template.name,
    cls: template.cls || template.name, weapon: template.weapon,
    skill: template.skill || '', boss: !!template.boss,
    side, x, y, level: level || 1,
    maxHp: template.hp, hp: template.hp,
    atk: template.atk, def: template.def, move: template.move,
    minRange: template.minRange, maxRange: template.maxRange, speed: template.speed,
    color: template.color, cloak: template.cloak, accent: template.accent,
    acted: false, alive: true, burn: 0, poison: 0,
    // Render-only offsets for slide / lunge / death-fade animation.
    px: x, py: y, alpha: 1, flash: 0, bobSeed: (x * 7 + y * 13) % 10,
  };
}

// Heroes persist across the campaign (level and grown stats carry over);
// enemies are spawned fresh per mission, scaled a touch in later missions.
export function spawnMission(mission, missionIndex, heroLevels) {
  const units = [];
  for (const [heroIdx, x, y] of mission.heroes) {
    const level = heroLevels[heroIdx] || 1;
    const hero = makeUnit(HEROES[heroIdx], 'hero', x, y, level);
    applyLevelGrowth(hero, level);
    units.push(hero);
  }
  for (const [kind, x, y] of mission.enemies) {
    const enemy = makeUnit({ ...ENEMIES[kind], id: kind }, 'enemy', x, y, missionIndex + 1);
    if (missionIndex > 0 && !enemy.boss) {
      enemy.maxHp += missionIndex * 3; enemy.hp = enemy.maxHp;
      enemy.atk += missionIndex;
    }
    units.push(enemy);
  }
  return units;
}

// Deterministic growth: every level is +4 HP, +1 ATK, and +1 DEF on even
// levels, so the level-up card can promise exactly what was gained.
export function applyLevelGrowth(unit, level) {
  const gained = level - 1;
  if (gained <= 0) return;
  unit.maxHp += gained * 4; unit.hp = unit.maxHp;
  unit.atk += gained;
  unit.def += Math.floor(gained / 2);
}

export function levelUpSummary(level) {
  return `Lv ${level - 1} → ${level}: +4 HP · +1 ATK${level % 2 === 1 ? ' · +1 DEF' : ''}`;
}

// Returns true if the unit died from this damage.
export function applyDamage(unit, amount) {
  unit.hp -= amount;
  unit.flash = 1;
  if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; return true; }
  return false;
}

// Burning and Poison tick at the start of the afflicted side's phase.
// Returns log lines + floating-text events for the renderer.
export function tickStatuses(units, side) {
  const events = [];
  for (const u of units) {
    if (!u.alive || u.side !== side) continue;
    if (u.burn > 0) {
      u.burn--;
      const died = applyDamage(u, 3);
      events.push({ unit: u, text: '🔥 -3', color: '#ff8a3d', died,
        log: `${u.name} burns for 3${died ? ' and falls!' : ''}` });
    }
    if (u.alive && u.poison > 0) {
      u.poison--;
      const died = applyDamage(u, 2);
      events.push({ unit: u, text: '☠ -2', color: '#9be15d', died,
        log: `${u.name} suffers poison for 2${died ? ' and falls!' : ''}` });
    }
  }
  return events;
}

export const livingHeroes = (units) => units.filter((u) => u.alive && u.side === 'hero');
export const livingEnemies = (units) => units.filter((u) => u.alive && u.side === 'enemy');
