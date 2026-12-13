// ASHEN BANNER — campaign data: heroes, undead bestiary, terrain and the
// three mission maps. Pure data, no logic, so balance tweaks live in one place.

export const BOARD_W = 10;
export const BOARD_H = 8;
export const TILE = 72;
export const BOARD_X = 28;
export const BOARD_Y = 108;

// Terrain keyed by the character used in the mission map strings below.
// moveCost 99 = impassable. cover = hit% penalty for attackers shooting in.
// rangeBonus = extra max attack range for a ranged unit standing here.
export const TERRAIN = {
  '.': { name: 'Ashen Field', moveCost: 1, cover: 0, def: 0, rangeBonus: 0 },
  'F': { name: 'Deadwood', moveCost: 2, cover: 20, def: 1, rangeBonus: 0 },
  'H': { name: 'Cinder Hill', moveCost: 2, cover: 10, def: 1, rangeBonus: 1 },
  'R': { name: 'Black River', moveCost: 99, cover: 0, def: 0, rangeBonus: 0 },
  'U': { name: 'Ruins', moveCost: 1, cover: 15, def: 2, rangeBonus: 0 },
  'B': { name: 'Stone Bridge', moveCost: 1, cover: 0, def: 0, rangeBonus: 0 },
  'T': { name: 'Ashen Throne', moveCost: 1, cover: 10, def: 2, rangeBonus: 1 },
};

// The four heroes who carry the banner through all three missions.
// minRange/maxRange: Archer and Pyromancer cannot fire point-blank at 1
// (Pyromancer can), Cleric heals allies instead of only striking.
export const HEROES = [
  { id: 'knight', name: 'Ser Brann', title: 'Knight of the Banner', cls: 'Knight',
    hp: 40, atk: 12, def: 6, move: 4, minRange: 1, maxRange: 1, speed: 6,
    weapon: 'Oathblade', color: '#c8d4e8', cloak: '#37507e', accent: '#e8b34b',
    skill: 'Bulwark: +2 DEF while beside an ally' },
  { id: 'archer', name: 'Wren', title: 'Ashwood Archer', cls: 'Archer',
    hp: 27, atk: 12, def: 2, move: 5, minRange: 2, maxRange: 3, speed: 9,
    weapon: 'Longbow', color: '#b7e3c0', cloak: '#2e5d3a', accent: '#d9c27a',
    skill: 'Deadeye: +15 hit from a hill' },
  { id: 'pyro', name: 'Mira', title: 'Pyromancer', cls: 'Pyromancer',
    hp: 26, atk: 13, def: 2, move: 4, minRange: 1, maxRange: 2, speed: 7,
    weapon: 'Ember Staff', color: '#ffd9b0', cloak: '#7e2f1d', accent: '#ff8a3d',
    skill: 'Ignite: hits set the target Burning (3 dmg/turn)' },
  { id: 'cleric', name: 'Odile', title: 'Cleric of Dawn', cls: 'Cleric',
    hp: 30, atk: 8, def: 3, move: 4, minRange: 1, maxRange: 2, speed: 5,
    weapon: 'Dawn Mace', color: '#fff3c9', cloak: '#8a6d2f', accent: '#ffe98a',
    skill: 'Mend: click a wounded ally in range to heal 14' },
];

// Undead bestiary. The Lich is the campaign boss: long range, and his
// Ash Nova also scorches heroes standing beside his target.
export const ENEMIES = {
  skeleton: { name: 'Skeleton', hp: 17, atk: 8, def: 2, move: 4, minRange: 1, maxRange: 1, speed: 5,
    weapon: 'Rusty Blade', color: '#e8e4d8', cloak: '#4a4a55', accent: '#b03a2e' },
  ghoul: { name: 'Ghoul', hp: 19, atk: 9, def: 1, move: 5, minRange: 1, maxRange: 1, speed: 8,
    weapon: 'Venom Claws', color: '#b9d98a', cloak: '#3d4a26', accent: '#9be15d',
    skill: 'Venom: hits Poison (2 dmg/turn)' },
  wraith: { name: 'Wraith', hp: 17, atk: 11, def: 1, move: 5, minRange: 1, maxRange: 2, speed: 10,
    weapon: 'Grave Chill', color: '#cfe8ff', cloak: '#2c3e5e', accent: '#7fd4ff' },
  cultist: { name: 'Hex Archer', hp: 16, atk: 9, def: 1, move: 4, minRange: 2, maxRange: 3, speed: 7,
    weapon: 'Bone Bow', color: '#e3c8ff', cloak: '#4b2a63', accent: '#c07fff' },
  revenant: { name: 'Revenant', hp: 30, atk: 13, def: 4, move: 4, minRange: 1, maxRange: 1, speed: 4,
    weapon: 'Grave Greatsword', color: '#d8d2c4', cloak: '#23232e', accent: '#e8b34b' },
  lich: { name: 'Malachar, the Ash Lich', hp: 44, atk: 14, def: 3, move: 3, minRange: 1, maxRange: 3, speed: 8,
    weapon: 'Ash Nova', color: '#f2e9d8', cloak: '#1c1430', accent: '#ff5a3d', boss: true,
    skill: 'Ash Nova splashes heroes beside the target for 5' },
};

// Three linked missions. Map rows are 10 wide, 8 tall, terrain chars above.
// heroes/enemies: [kind-or-hero-index, x, y]. Objective is always the same
// honest one: rout the undead before the banner falls.
export const MISSIONS = [
  {
    name: 'Mission I — The Burning Village',
    brief: 'The dead came with the dusk. Hold the village green and rout them.',
    map: [
      '..F....F..',
      '.F..UU..F.',
      '....UU....',
      '.H......H.',
      '....FF....',
      '.F......F.',
      '....UU....',
      '..F....F..',
    ],
    heroes: [[0, 1, 6], [1, 0, 7], [2, 2, 7], [3, 1, 7]],
    enemies: [
      ['skeleton', 4, 1], ['skeleton', 6, 2], ['ghoul', 8, 1],
      ['skeleton', 3, 3], ['cultist', 7, 0], ['ghoul', 5, 4],
    ],
    houses: [[0, 1], [9, 2], [0, 4], [9, 5], [2, 0], [8, 7]],
  },
  {
    name: 'Mission II — The Black River Bridge',
    brief: 'One bridge, held by hex archers. Cross the river and break them.',
    map: [
      '....R.F...',
      '.F..R...H.',
      '....R..F..',
      '.H..B.....',
      '....B..U..',
      '..F.R..U..',
      '....R.....',
      '.F..R..F..',
    ],
    heroes: [[0, 1, 4], [1, 0, 3], [2, 1, 5], [3, 0, 5]],
    enemies: [
      ['skeleton', 5, 3], ['skeleton', 6, 4], ['cultist', 8, 2],
      ['cultist', 9, 5], ['ghoul', 7, 3], ['wraith', 8, 6], ['revenant', 6, 1],
    ],
    houses: [[9, 0], [0, 0]],
  },
  {
    name: 'Mission III — The Ashen Throne',
    brief: 'Malachar waits on the throne of ash. End him, and the dead rest.',
    map: [
      'U...TT...U',
      '..F....F..',
      '.U..HH..U.',
      '....FF....',
      '.H......H.',
      '..U....U..',
      '.F..UU..F.',
      '....FF....',
    ],
    heroes: [[0, 4, 7], [1, 2, 6], [2, 7, 6], [3, 5, 7]],
    enemies: [
      ['lich', 5, 0], ['revenant', 4, 1], ['revenant', 6, 1],
      ['wraith', 2, 2], ['wraith', 8, 2], ['cultist', 1, 0],
      ['cultist', 9, 1], ['ghoul', 5, 3],
    ],
    houses: [],
  },
];

export const HOW_TO_PLAY = [
  'Click a hero — blue tiles are where they can move,',
  'red tiles are who they can strike from here.',
  'Hover an enemy to read the forecast: damage, hit %,',
  'and the counterattack you would eat. Click to commit.',
  'Forest and ruins give cover. Hills extend bow range.',
  'Odile heals: click a wounded ally in range instead.',
  'Keys: arrows + Enter, Tab next hero, E end turn,',
  'Space wait, Esc cancel, H help, M mute.',
];
