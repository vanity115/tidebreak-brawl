// fighters.js — the roster and the rules of a body: five original fighters
// with five different weapons. Every move lists its full range (startup /
// active / recover frames), damage and reach in pixels, so ranges are real,
// learnable facts of the game rather than decoration.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 612,
  minX: 70,
  maxX: 1210,
  gravity: 0.8,
  roundSeconds: 60,
  roundsToWin: 2,
  meterMax: 100,
  specialCost: 50,
  superCost: 100,
};

export const FIGHTERS = [
  {
    id: 'marlo', name: 'MARLO', title: 'the Ember Corsair',
    weapon: 'cutlass', weaponName: 'Ember Cutlass', hat: 'tricorn',
    coat: '#c8433a', trim: '#f2a541', skin: '#e8b08a',
    speed: 4.4, jump: 13.5, hp: 100,
    bulk: 1.0, pants: '#3a3f52',
    ratings: { POW: 3, SPD: 4, RNG: 2 },
    moves: {
      light:   { name: 'Ember Slash',   startup: 5,  active: 4, recover: 8,  damage: 6,  reach: 62 },
      heavy:   { name: 'Gaff Hook',     startup: 11, active: 5, recover: 16, damage: 12, reach: 70 },
      special: { name: 'Ember Shot',    startup: 12, active: 0, recover: 18, damage: 8,  reach: 0, projectileSpeed: 8.5, color: '#ff9a3c' },
      super:   { name: 'Ember Tempest', startup: 14, active: 0, recover: 22, damage: 16, reach: 0, projectileSpeed: 11,  color: '#ffd23c' },
    },
    blurb: 'Fast blade, short reach. Rules the close game.',
  },
  {
    id: 'sable', name: 'SABLE', title: 'the Tide Ranger',
    weapon: 'spear', weaponName: 'Tide Spear', hat: 'hood',
    coat: '#2e7f86', trim: '#bfeef2', skin: '#8a5a3b',
    speed: 3.7, jump: 12.5, hp: 100,
    bulk: 0.95, pants: '#274b52',
    ratings: { POW: 3, SPD: 3, RNG: 5 },
    moves: {
      light:   { name: 'Tide Jab',       startup: 7,  active: 4, recover: 10, damage: 6,  reach: 96 },
      heavy:   { name: 'Breaker Sweep',  startup: 14, active: 6, recover: 20, damage: 13, reach: 108 },
      special: { name: 'Tide Bolt',      startup: 13, active: 0, recover: 20, damage: 9,  reach: 0, projectileSpeed: 9.5, color: '#7fe7f2' },
      super:   { name: 'Maelstrom Lance', startup: 16, active: 0, recover: 24, damage: 18, reach: 0, projectileSpeed: 12,  color: '#bffcff' },
    },
    blurb: 'The longest weapon on the pier. Slow to recover.',
  },
  {
    id: 'brine', name: 'BRINE', title: 'the Storm Brawler',
    weapon: 'anchor', weaponName: 'Anchor Gauntlets', hat: 'bandana',
    coat: '#5b4a8a', trim: '#cfc4f2', skin: '#6e4630',
    speed: 3.1, jump: 11.5, hp: 118,
    bulk: 1.24, pants: '#3c3450',
    ratings: { POW: 5, SPD: 2, RNG: 2 },
    moves: {
      light:   { name: 'Harbour Hook',   startup: 8,  active: 4, recover: 12, damage: 8,  reach: 56 },
      heavy:   { name: 'Anchor Drop',    startup: 17, active: 6, recover: 24, damage: 19, reach: 64 },
      special: { name: 'Chain Toss',     startup: 15, active: 0, recover: 22, damage: 10, reach: 0, projectileSpeed: 7.5,  color: '#cfc4f2' },
      super:   { name: 'Wrecking Chain', startup: 18, active: 0, recover: 26, damage: 24, reach: 0, projectileSpeed: 10,   color: '#efeaff' },
    },
    blurb: 'Slow, huge, hard to kill. One Anchor Drop ends arguments.',
  },
  {
    id: 'vex', name: 'VEX', title: 'the Mist Duelist',
    weapon: 'daggers', weaponName: 'Twin Mist Daggers', hat: 'mask',
    coat: '#3f6e4e', trim: '#d8f2c4', skin: '#d9a066',
    speed: 5.2, jump: 14.5, hp: 88,
    bulk: 0.9, pants: '#2c4436',
    ratings: { POW: 2, SPD: 5, RNG: 1 },
    moves: {
      light:   { name: 'Mist Flick',     startup: 3,  active: 3, recover: 6,  damage: 4,  reach: 48 },
      heavy:   { name: 'Cross Shear',    startup: 9,  active: 4, recover: 13, damage: 10, reach: 54 },
      special: { name: 'Mist Dart',      startup: 10, active: 0, recover: 15, damage: 7,  reach: 0, projectileSpeed: 10.5, color: '#c4f2d8' },
      super:   { name: 'Phantom Flurry', startup: 12, active: 0, recover: 20, damage: 14, reach: 0, projectileSpeed: 13,   color: '#eafff2' },
    },
    blurb: 'Featherweight and lightning quick. Gone before you swing.',
  },
  {
    id: 'mora', name: 'MORA', title: 'the Gale Dancer',
    weapon: 'fan', weaponName: 'Storm Fan', hat: 'crest',
    coat: '#8a4a7a', trim: '#ffe08a', skin: '#c47e4d',
    speed: 4.8, jump: 14, hp: 92,
    bulk: 0.95, pants: '#5e3355',
    ratings: { POW: 3, SPD: 5, RNG: 3 },
    moves: {
      light:   { name: 'Fan Flick',     startup: 4,  active: 3, recover: 7,  damage: 5,  reach: 58 },
      heavy:   { name: 'Gale Arc',      startup: 12, active: 5, recover: 15, damage: 11, reach: 66 },
      special: { name: 'Gale Disc',     startup: 11, active: 0, recover: 16, damage: 8,  reach: 0, projectileSpeed: 10,   color: '#ffd7f2' },
      super:   { name: 'Cyclone Waltz', startup: 13, active: 0, recover: 21, damage: 15, reach: 0, projectileSpeed: 12.5, color: '#fff0fa' },
    },
    blurb: 'A dancer on the gale — quick feet, quicker fan.',
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

// A fighter body: position, velocity, the move it is in the middle of, and
// the display state the renderer needs (ghost health trails real health so
// a big hit stays readable after it lands).
export function createFighter(def, x, facing) {
  return {
    def, x, y: ARENA.floorY, vx: 0, vy: 0, facing,
    hp: def.hp, maxHp: def.hp, ghostHp: def.hp,
    meter: 0, rounds: 0,
    state: 'idle', // idle | attack | hit | ko | dash
    move: null, moveKind: null, moveT: 0, hasHit: false, projectileSpawned: false,
    hitT: 0, dashT: 0, dashDir: 0,
    combo: 0, comboT: 0, comboOf: null, comboWindow: 0, lastMoveWasSuper: false,
    blocking: false, flashT: 0,
  };
}

export function startMove(f, kind) {
  f.state = 'attack';
  f.moveKind = kind;
  f.move = f.def.moves[kind];
  f.moveT = 0;
  f.hasHit = false;
  f.projectileSpawned = false;
  f.dashT = 0;
}

// Where in its move a fighter is: 'startup' | 'active' | 'recover' | null.
export function movePhase(f) {
  if (f.state !== 'attack' || !f.move) return null;
  const m = f.move;
  if (f.moveT < m.startup) return 'startup';
  if (f.moveT < m.startup + m.active) return 'active';
  return 'recover';
}

export function moveTotal(m) {
  return m.startup + m.active + m.recover;
}
