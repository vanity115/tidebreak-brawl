// combat.js — hit resolution: attack reach boxes, blocking, projectiles,
// hitstop and sparks. A hit only counts during a move's active frames and
// only once per swing, which is what makes ranges and recovery matter.

import { ARENA, makeSpark, movePhase } from './fighters.js';

export class Projectile {
  constructor(owner, move) {
    this.owner = owner;
    this.x = owner.x + owner.facing * 58;
    this.y = owner.y - 118;
    this.vx = owner.facing * move.projectileSpeed;
    this.damage = move.damage;
    this.knockback = move.knockback;
    this.color = move.projectileColor;
    this.dead = false;
    this.trail = [];
  }

  step() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 9) this.trail.shift();
    this.x += this.vx;
    if (this.x < 20 || this.x > ARENA.width - 20) this.dead = true;
  }
}

export function attackReach(fighter) {
  const m = fighter.currentMove;
  const near = fighter.x + fighter.facing * 34;
  const far = fighter.x + fighter.facing * (34 + m.range);
  return { left: Math.min(near, far), right: Math.max(near, far), top: fighter.y - 168, bottom: fighter.y - 30 };
}

export function bodiesOverlap(a, b) {
  return Math.abs(a.x - b.x) < 74 && Math.abs(a.y - b.y) < 190;
}

function applyHit(attacker, defender, move, game, pointX) {
  const blocked = defender.state === 'block' && Math.sign(attacker.x - defender.x) === defender.facing;
  const chip = blocked ? 1 : 0;
  const damage = blocked ? chip : move.damage;
  defender.health = Math.max(0, defender.health - damage);
  attacker.meter = Math.min(100, attacker.meter + (blocked ? 3 : move.meterGain));
  defender.meter = Math.min(100, defender.meter + (blocked ? 5 : 4));
  game.sparks.push(makeSpark(pointX, defender.y - 120, blocked ? '#dfe9ff' : '#ffd166', move.damage >= 10 && !blocked));
  if (blocked) {
    game.sound.block();
    defender.vx = attacker.facing * 2.5;
    return;
  }
  game.sound[move.damage >= 10 ? 'heavyHit' : 'hit']();
  game.hitstop = move.damage >= 10 ? 7 : 4; // hits stop the action for a few frames
  game.shake = move.damage >= 10 ? 7 : 3;
  defender.state = 'hit';
  defender.stateFrame = 0;
  defender.currentMove = null;
  defender.vx = attacker.facing * move.knockback * 0.55;
  defender.vy = move.damage >= 10 ? -4 : 0;
}

export function resolveCombat(game) {
  const [a, b] = game.fighters;
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (attacker.state !== 'attack' || attacker.hasHitThisSwing) continue;
    const move = attacker.currentMove;
    if (!move || move.cost) continue; // specials travel as projectiles instead
    if (movePhase(attacker) !== 'active') continue;
    const reach = attackReach(attacker);
    const inReach = defender.x > reach.left - 30 && defender.x < reach.right + 30 && defender.y > reach.top - 60 && defender.y - 170 < reach.bottom + 120;
    if (inReach) {
      attacker.hasHitThisSwing = true;
      applyHit(attacker, defender, move, game, defender.x - attacker.facing * 30);
    }
  }
  for (const p of game.projectiles) {
    p.step();
    const target = p.owner === a ? b : a;
    if (!p.dead && Math.abs(p.x - target.x) < 44 && p.y > target.y - 180 && p.y < target.y) {
      p.dead = true;
      applyHit(p.owner, target, { damage: p.damage, knockback: p.knockback, meterGain: 0 }, game, p.x);
    }
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);
}

export function separateFighters(a, b) {
  if (!bodiesOverlap(a, b)) return;
  const push = (74 - Math.abs(a.x - b.x)) / 2 + 0.5;
  const dir = a.x < b.x ? -1 : 1;
  a.x += dir * push;
  b.x -= dir * push;
}
