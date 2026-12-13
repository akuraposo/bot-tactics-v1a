// ASHEN BANNER — undead AI. Each enemy plans one activation: it scores every
// reachable tile against every hero it could strike from there, preferring
// kills, then wounded targets, then raw expected damage, with a small bonus
// for ending in cover. With no shot available it advances on the nearest
// hero (ranged units keep their distance instead of walking into melee).

import { reachableTiles, forecastAttack, inAttackRange, terrainAt, manhattan } from './board.js';
import { livingHeroes } from './units.js';

// Returns { path, target|null } — main.js animates the move then the attack.
export function planEnemyActivation(mission, units, enemy) {
  const heroes = livingHeroes(units);
  if (!heroes.length) return { path: [{ x: enemy.x, y: enemy.y }], target: null };
  const reach = reachableTiles(mission, units, enemy);

  let best = null;
  for (const node of reach.values()) {
    for (const hero of heroes) {
      if (!inAttackRange(mission, enemy, node.x, node.y, hero)) continue;
      const fc = forecastAttack(mission, units, enemy, node.x, node.y, hero);
      const expected = (fc.dmg * fc.hit) / 100;
      let score = expected * 10;
      if (fc.kills) score += 500;                       // finish them
      score += (1 - hero.hp / hero.maxHp) * 38;          // hunt the wounded
      if (hero.id === 'cleric') score += 12;             // kill the healer
      if (hero.id === 'pyro' || hero.id === 'archer') score += 12;
      score += terrainAt(mission, node.x, node.y).cover * 0.4; // end in cover
      if (fc.counter) score -= (fc.counter.dmg * fc.counter.hit) / 100 * 6;
      score -= node.cost * 0.5;                          // slight laziness
      if (!best || score > best.score) best = { score, path: node.path, target: hero, x: node.x, y: node.y };
    }
  }
  if (best) return { path: best.path, target: best.target };

  // No attack this turn: advance. Melee closes distance; ranged units move
  // to a tile that puts them in range next turn without standing adjacent.
  let bestMove = null;
  for (const node of reach.values()) {
    const nearest = Math.min(...heroes.map((h) => manhattan(node.x, node.y, h.x, h.y)));
    let score;
    if (enemy.maxRange > 1) {
      const ideal = enemy.maxRange;
      score = -Math.abs(nearest - ideal) * 10 + terrainAt(mission, node.x, node.y).cover * 0.5;
      if (nearest <= 1) score -= 40; // do not hug the knight
    } else {
      score = -nearest * 10 + terrainAt(mission, node.x, node.y).cover * 0.3;
    }
    if (!bestMove || score > bestMove.score) bestMove = { score, path: node.path };
  }
  return { path: bestMove.path, target: null };
}
