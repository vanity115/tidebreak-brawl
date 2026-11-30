// fighters.js — the two original fighters of Tidebreak Brawl and their move data.
// Every move has a distinct reach and recovery, so a match-up can be learned:
// Marlo hits fast and close with his cutlass; Sable pokes from far away with
// her tide-spear but pays for a miss with long recovery.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 612,
  minX: 70,
  maxX: 1210,
};

export const FIGHTER_DEFS = [
  {
    id: 'marlo',
    name: 'MARLO',
    title: 'the Ember Corsair',
    body: '#c93b2e',
    trim: '#f2a541',
    skin: '#e8b08a',
    hat: '#5d2320',
    weapon: 'cutlass',
    speed: 6.4,
    jumpPower: 17.5,
    maxHealth: 100,
    moves: {
      light: { name: 'Ember Slash', damage: 6, range: 118, startup: 5, active: 6, recovery: 10, knockback: 5, meterGain: 6 },
      heavy: { name: 'Gaff Hook', damage: 11, range: 142, startup: 11, active: 7, recovery: 20, knockback: 11, meterGain: 9 },
      special: { name: 'Ember Shot', damage: 9, range: 900, startup: 13, active: 0, recovery: 24, knockback: 7, meterGain: 0, cost: 50, projectileSpeed: 13, projectileColor: '#ff9c41' },
    },
    controlsLabel: 'A/D move · W jump · S block · F slash · G hook · H ember shot',
  },
  {
    id: 'sable',
    name: 'SABLE',
    title: 'the Tide Ranger',
    body: '#1f7a8c',
    trim: '#9be3d8',
    skin: '#c98d64',
    hat: '#0e3a4a',
    weapon: 'tide-spear',
    speed: 5.8,
    jumpPower: 18.5,
    maxHealth: 100,
    moves: {
      light: { name: 'Tide Jab', damage: 5, range: 168, startup: 6, active: 6, recovery: 12, knockback: 4, meterGain: 6 },
      heavy: { name: 'Breaker Sweep', damage: 12, range: 188, startup: 14, active: 8, recovery: 26, knockback: 13, meterGain: 10 },
      special: { name: 'Tide Bolt', damage: 9, range: 900, startup: 13, active: 0, recovery: 24, knockback: 7, meterGain: 0, cost: 50, projectileSpeed: 14, projectileColor: '#7fe7ff' },
    },
    controlsLabel: '←/→ move · ↑ jump · ↓ block · , jab · . sweep · / tide bolt',
  },
];

let nextSparkId = 1;

export function createFighter(def, x, facing) {
  return {
    def,
    name: def.name,
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    health: def.maxHealth,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | hit | block | ko | win
    stateFrame: 0,
    currentMove: null,
    hasHitThisSwing: false,
    roundsWon: 0,
    walkCycle: 0,
    blink: 0,
  };
}

export function startMove(fighter, kind) {
  const move = fighter.def.moves[kind];
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return false;
  if (move.cost && fighter.meter < move.cost) return false;
  if (move.cost) fighter.meter -= move.cost;
  fighter.currentMove = { ...move, kind, frame: 0 };
  fighter.hasHitThisSwing = false;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  return true;
}

export function movePhase(fighter) {
  const m = fighter.currentMove;
  if (!m) return 'none';
  if (m.frame < m.startup) return 'startup';
  if (m.frame < m.startup + m.active) return 'active';
  return 'recovery';
}

export function makeSpark(x, y, color, big = false) {
  return { id: nextSparkId++, x, y, color, life: big ? 16 : 10, maxLife: big ? 16 : 10, big };
}
