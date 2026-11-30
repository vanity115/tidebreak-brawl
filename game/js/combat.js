// combat.js — hit resolution: melee reach boxes, blocking with chip
// damage, projectiles (a SUPER is bigger, faster and chips harder), and
// the particle effects (sparks, dust, splashes) that sell every hit.

import { ARENA, movePhase } from './fighters.js';

export class Projectile {
  constructor(owner, move, isSuper) {
    this.owner = owner;
    this.move = move;
    this.isSuper = isSuper;
    this.x = owner.x + owner.facing * 58;
    this.y = owner.y - 118;
    this.vx = owner.facing * move.projectileSpeed;
    this.r = isSuper ? 17 : 10;
    this.dead = false;
  }

  step() {
    this.x += this.vx;
    if (this.x < -30 || this.x > ARENA.width + 30) this.dead = true;
  }

  hits(f) {
    if (f === this.owner || f.state === 'ko') return false;
    const top = f.y - 168, bottom = f.y;
    return Math.abs(this.x - f.x) < 34 + this.r && this.y > top && this.y < bottom;
  }
}

// One melee swing connecting: returns 'hit', 'block' or null (whiff).
// Blocking is holding away-or-block while standing on the ground; a blocked
// hit still chips, and a blocked SUPER chips more.
export function resolveMelee(attacker, defender, fx) {
  if (attacker.hasHit || movePhase(attacker) !== 'active') return null;
  const m = attacker.move;
  const reachEdge = attacker.x + attacker.facing * (44 + m.reach);
  const near = attacker.facing > 0
    ? defender.x > attacker.x && defender.x - 30 < reachEdge
    : defender.x < attacker.x && defender.x + 30 > reachEdge;
  const heightOk = Math.abs(defender.y - attacker.y) < 120;
  if (!near || !heightOk) return null;
  attacker.hasHit = true;
  return applyHit(attacker, defender, m.damage, fx, false);
}

export function applyHit(attacker, defender, damage, fx, fromProjectile) {
  const blocked = defender.blocking && defender.y >= ARENA.floorY;
  const chip = fromProjectile && attacker.lastMoveWasSuper ? 3 : 1;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - chip);
    defender.vx = attacker.facing * 2.4;
    attacker.meter = Math.min(ARENA.meterMax, attacker.meter + 3);
    spawnSparks(fx, defender.x - attacker.facing * 30, defender.y - 110, '#bfeef2', 6);
    spawnBurst(fx, defender.x - attacker.facing * 30, defender.y - 110, '#bfeef2', 10);
    spawnText(fx, defender.x, defender.y - 168, '-' + chip, '#bfeef2', 17);
    return 'block';
  }
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = defender.hp <= 0 ? 'ko' : 'hit';
  defender.hitT = 0;
  defender.vx = attacker.facing * (damage >= 12 ? 5 : 3);
  if (defender.y >= ARENA.floorY && damage >= 12) { defender.vy = -4; defender.y -= 1; }
  defender.flashT = 5;
  defender.lastHitBy = attacker;
  attacker.combo = defender.comboOf === attacker && defender.comboWindow > 0 ? attacker.combo + 1 : 1;
  defender.comboOf = attacker;
  defender.comboWindow = 55;
  attacker.comboT = 55;
  attacker.meter = Math.min(ARENA.meterMax, attacker.meter + 8);
  defender.meter = Math.min(ARENA.meterMax, defender.meter + 5);
  const hx = defender.x - attacker.facing * 26, hy = defender.y - 112;
  spawnSparks(fx, hx, hy, damage >= 12 ? '#ffd23c' : '#ffffff', damage >= 12 ? 22 : 12);
  spawnBurst(fx, hx, hy, damage >= 12 ? '#ffd23c' : '#ffffff', damage >= 12 ? 26 : 16);
  if (damage >= 12) spawnRing(fx, hx, hy, '#ffd23c');
  if (fromProjectile && attacker.lastMoveWasSuper) { spawnRing(fx, hx, hy, '#fff3b0'); spawnBurst(fx, hx, hy, '#fff3b0', 30); }
  spawnText(fx, defender.x + (Math.random() - 0.5) * 16, defender.y - 172, '-' + damage,
    damage >= 12 ? '#ffd23c' : '#ffffff', damage >= 12 ? 25 : 19);
  if (defender.hp <= 0) { spawnRing(fx, defender.x, defender.y - 100, '#ffffff'); spawnBurst(fx, defender.x, defender.y - 100, '#ffd23c', 40); }
  return 'hit';
}

export function spawnSparks(fx, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.5 + Math.random() * 4.5;
    fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 14 + Math.random() * 10, color, size: 2 + Math.random() * 3 });
  }
}

export function spawnBurst(fx, x, y, color, size) {
  fx.push({ kind: 'burst', x, y, vx: 0, vy: 0, life: 11, color, size: size * 0.4, grow: size * 0.16 });
}

export function spawnRing(fx, x, y, color) {
  fx.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 16, color, size: 6, grow: 3.4 });
}

export function spawnText(fx, x, y, text, color, size) {
  fx.push({ kind: 'text', x, y, vx: (Math.random() - 0.5) * 0.6, vy: -1.15, life: 34, color, size, text });
}

export function spawnDust(fx, x, y, n) {
  for (let i = 0; i < n; i++) {
    fx.push({ kind: 'dust', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.9, life: 22 + Math.random() * 12, color: '#cbb79a', size: 3 + Math.random() * 4 });
  }
}

export function stepFx(fx) {
  for (const p of fx) {
    p.x += p.vx; p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'burst' || p.kind === 'ring') p.size += p.grow;
    p.life -= 1;
  }
  return fx.filter((p) => p.life > 0);
}
