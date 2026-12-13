// ASHEN BANNER — board maths: terrain lookup, movement flood-fill with
// terrain costs, attack-range rings, and the combat forecast both the UI
// and the enemy AI reason with (one source of truth, no hidden numbers).

import { BOARD_W, BOARD_H, TERRAIN } from './data.js';

export const inBoard = (x, y) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
export const tileKey = (x, y) => `${x},${y}`;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function terrainAt(mission, x, y) {
  if (!inBoard(x, y)) return TERRAIN.R;
  return TERRAIN[mission.map[y][x]] || TERRAIN['.'];
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs. Allies can be passed through but not stopped
// on; enemies block the path entirely. Returns Map key -> {x,y,cost,path}.
export function reachableTiles(mission, units, unit) {
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(tileKey(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const terr = terrainAt(mission, nx, ny);
      if (terr.moveCost >= 99) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terr.moveCost;
      if (cost > unit.move) continue;
      const key = tileKey(nx, ny);
      if (best.has(key) && best.get(key).cost <= cost) continue;
      const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
      best.set(key, node);
      queue.push(node);
    }
  }
  // Cannot end the move standing on another unit.
  for (const [key, node] of [...best]) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(key);
  }
  return best;
}

// Effective max range from a tile: hills and the throne extend ranged fire.
export function maxRangeFrom(mission, unit, x, y) {
  const bonus = unit.maxRange > 1 ? terrainAt(mission, x, y).rangeBonus : 0;
  return unit.maxRange + bonus;
}

export function inAttackRange(mission, unit, fromX, fromY, target) {
  const d = manhattan(fromX, fromY, target.x, target.y);
  return d >= unit.minRange && d <= maxRangeFrom(mission, unit, fromX, fromY);
}

// All tiles a unit could strike from a given tile (for the red highlight).
export function attackRing(mission, unit, fromX, fromY) {
  const tiles = [];
  const max = maxRangeFrom(mission, unit, fromX, fromY);
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const d = manhattan(fromX, fromY, x, y);
    if (d >= unit.minRange && d <= max) tiles.push({ x, y });
  }
  return tiles;
}

// Knight Bulwark: +2 DEF beside any living ally.
export function effectiveDef(mission, units, unit) {
  let def = unit.def + terrainAt(mission, unit.x, unit.y).def;
  if (unit.id === 'knight') {
    const beside = units.some((u) => u.alive && u !== unit && u.side === unit.side &&
      manhattan(u.x, u.y, unit.x, unit.y) === 1);
    if (beside) def += 2;
  }
  return def;
}

// The forecast shown before committing, and scored by the AI: expected
// damage, hit chance after cover, whether it kills, and the counterattack
// the defender gets if they survive and the attacker is in their range.
export function forecastAttack(mission, units, attacker, fromX, fromY, defender) {
  const cover = terrainAt(mission, defender.x, defender.y).cover;
  let hit = 92 - cover - Math.max(0, defender.speed - attacker.speed) * 2;
  if (attacker.id === 'archer' && terrainAt(mission, fromX, fromY).name === 'Cinder Hill') hit += 15;
  hit = Math.max(35, Math.min(100, hit));
  const dmg = Math.max(1, attacker.atk - effectiveDef(mission, units, defender));
  const kills = dmg >= defender.hp;
  let counter = null;
  if (!kills && inAttackRange(mission, defender, defender.x, defender.y, { x: fromX, y: fromY })) {
    const cCover = terrainAt(mission, fromX, fromY).cover;
    const cHit = Math.max(35, Math.min(100, 92 - cCover - Math.max(0, attacker.speed - defender.speed) * 2));
    const cDmg = Math.max(1, defender.atk - effectiveDef(mission, units, attacker));
    counter = { dmg: cDmg, hit: cHit, kills: cDmg >= attacker.hp };
  }
  return { dmg, hit, kills, counter, cover };
}
