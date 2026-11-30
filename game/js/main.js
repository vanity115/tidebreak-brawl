// main.js — Tidebreak Brawl: game state, physics, rounds and the loop.
// Phases: title -> intro (ROUND n / FIGHT!) -> fight -> roundEnd -> next
// round or matchEnd. A round ends on a KO or when the 60-second timer
// runs out (more health wins); the match is first to 2 rounds.
//
// Screenshot scenes: ?shot=faceoff|clash|special|finish stages a real,
// deterministic moment of the game (same rendering, same fighters) so the
// entry's screenshots are true renders of this code.

import { ARENA, FIGHTER_DEFS, createFighter, startMove, movePhase } from './fighters.js';
import { Keyboard, readControls, anyStartKey } from './input.js';
import { Projectile, resolveCombat, separateFighters } from './combat.js';
import { drawStage, drawFighter, drawProjectiles, drawSparks, drawHUD, drawBanner, drawTitleCard } from './render.js';
import { SoundKit } from './audio.js';

const ROUND_SECONDS = 60;
const WINS_NEEDED = 2;

class Game {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.keyboard = new Keyboard();
    this.sound = new SoundKit();
    this.phase = 'title';
    this.phaseFrame = 0;
    this.round = 1;
    this.timeLeft = ROUND_SECONDS;
    this.projectiles = [];
    this.sparks = [];
    this.hitstop = 0;
    this.shake = 0;
    this.winner = null;
    this.resetMatch();
  }

  resetMatch() {
    this.fighters = [
      createFighter(FIGHTER_DEFS[0], 330, 1),
      createFighter(FIGHTER_DEFS[1], 950, -1),
    ];
    this.round = 1;
    this.winner = null;
    this.beginRound();
  }

  beginRound() {
    const wins = this.fighters.map((f) => f.roundsWon);
    this.fighters = [
      createFighter(FIGHTER_DEFS[0], 330, 1),
      createFighter(FIGHTER_DEFS[1], 950, -1),
    ];
    this.fighters[0].roundsWon = wins[0];
    this.fighters[1].roundsWon = wins[1];
    this.projectiles = [];
    this.sparks = [];
    this.timeLeft = ROUND_SECONDS;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.sound.bell();
  }

  step() {
    this.phaseFrame++;
    const [p1, p2] = this.fighters;
    if (this.phase === 'title') {
      if (anyStartKey(this.keyboard)) { this.sound.unlock(); this.phase = 'intro'; this.phaseFrame = 0; }
      return;
    }
    if (this.phase === 'intro') {
      if (this.phaseFrame > 95) { this.phase = 'fight'; this.phaseFrame = 0; }
      return;
    }
    if (this.phase === 'roundEnd') {
      if (this.phaseFrame > 170) {
        if (this.winner && this.winner.roundsWon >= WINS_NEEDED) this.phase = 'matchEnd';
        else { this.round++; this.beginRound(); }
      }
      return;
    }
    if (this.phase === 'matchEnd') {
      if (anyStartKey(this.keyboard)) { this.resetMatch(); this.phase = 'intro'; this.phaseFrame = 0; }
      return;
    }
    // fight phase
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.timeLeft -= 1 / 60;
    this.controlFighter(p1, 0, p2);
    this.controlFighter(p2, 1, p1);
    this.physics(p1);
    this.physics(p2);
    separateFighters(p1, p2);
    resolveCombat(this);
    this.updateSparks();
    if (p1.health <= 0 || p2.health <= 0 || this.timeLeft <= 0) this.endRound();
  }

  controlFighter(fighter, index, foe) {
    if (fighter.state === 'ko') return;
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
    const c = readControls(this.keyboard, index);
    if (fighter.state === 'hit') return;
    if (fighter.state === 'attack') {
      const move = fighter.currentMove;
      move.frame++;
      if (move.frame === move.startup && move.cost) {
        this.projectiles.push(new Projectile(fighter, move));
        this.sound.shoot();
      }
      if (move.frame >= move.startup + move.active + move.recovery) {
        fighter.currentMove = null;
        fighter.state = 'idle';
      }
      return;
    }
    if (c.blocking && fighter.y >= ARENA.floorY) { fighter.state = 'block'; fighter.vx = 0; return; }
    if (fighter.state === 'block' && !c.blocking) fighter.state = 'idle';
    if (c.light && startMove(fighter, 'light')) { this.sound.swing(); return; }
    if (c.heavy && startMove(fighter, 'heavy')) { this.sound.swing(); return; }
    if (c.special && startMove(fighter, 'special')) return;
    if (c.jump && fighter.y >= ARENA.floorY) { fighter.vy = -fighter.def.jumpPower; fighter.y -= 2; }
    fighter.vx = c.moveAxis * fighter.def.speed;
    fighter.state = c.moveAxis !== 0 ? 'walk' : 'idle';
    if (fighter.state === 'walk') fighter.walkCycle += 0.32;
  }

  physics(fighter) {
    fighter.x += fighter.vx;
    fighter.y += fighter.vy;
    if (fighter.y < ARENA.floorY) fighter.vy += 1.05; else { fighter.y = ARENA.floorY; fighter.vy = 0; }
    if (fighter.state !== 'attack') fighter.vx *= fighter.y >= ARENA.floorY ? 0.6 : 0.92;
    fighter.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, fighter.x));
    fighter.stateFrame++;
  }

  updateSparks() {
    for (const s of this.sparks) s.life--;
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  endRound() {
    const [p1, p2] = this.fighters;
    let winner;
    if (p1.health <= 0 && p2.health <= 0) winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
    else if (p1.health <= 0) winner = p2;
    else if (p2.health <= 0) winner = p1;
    else winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
    if (p1.health <= 0) { p1.state = 'ko'; this.sound.ko(); }
    if (p2.health <= 0) { p2.state = 'ko'; this.sound.ko(); }
    if (winner) { winner.roundsWon++; if (winner.state !== 'ko') winner.state = 'win'; }
    this.winner = winner;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
  }

  draw(t) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) { ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); this.shake *= 0.8; if (this.shake < 0.4) this.shake = 0; }
    drawStage(ctx, t);
    drawFighter(ctx, this.fighters[0], t);
    drawFighter(ctx, this.fighters[1], t);
    drawProjectiles(ctx, this.projectiles);
    drawSparks(ctx, this.sparks);
    ctx.restore();
    drawHUD(this.ctx, this);
    if (this.phase === 'title') drawTitleCard(this.ctx, this.fighters);
    if (this.phase === 'intro') drawBanner(this.ctx, this.phaseFrame < 55 ? `ROUND ${this.round}` : 'FIGHT!', 'First to win 2 rounds takes the match');
    if (this.phase === 'roundEnd') {
      const ko = this.fighters.some((f) => f.state === 'ko');
      drawBanner(this.ctx, ko ? 'K.O.!' : 'TIME!', this.winner ? `${this.winner.name} takes the round` : 'A dead-even round — no pip awarded');
    }
    if (this.phase === 'matchEnd' && this.winner) {
      drawBanner(this.ctx, `${this.winner.name} WINS!`, `${this.winner.def.name}, ${this.winner.def.title}, rules the tidebreak — press ENTER for a rematch`);
    }
  }
}

// Deterministic scenes for the entry screenshots: same code paths, staged.
function stageShotScene(game, shot) {
  const [p1, p2] = game.fighters;
  game.phase = 'fight';
  if (shot === 'faceoff') {
    game.phase = 'intro'; game.phaseFrame = 20;
    p1.x = 400; p2.x = 880;
  } else if (shot === 'clash') {
    p1.x = 520; p2.x = 668; p1.health = 76; p2.health = 63; p1.meter = 62; p2.meter = 34;
    game.timeLeft = 41;
    startMove(p1, 'heavy');
    p1.currentMove.frame = p1.currentMove.startup + 1;
    game.sparks.push({ id: 7, x: p2.x - 26, y: p2.y - 118, color: '#ffd166', life: 14, maxLife: 16, big: true });
  } else if (shot === 'special') {
    p1.x = 350; p2.x = 930; p1.health = 88; p2.health = 71; p1.meter = 12; p2.meter = 50;
    game.timeLeft = 27;
    const bolt = new Projectile(p2, p2.def.moves.special);
    bolt.x = 640; bolt.y = p2.y - 118;
    for (let i = 0; i < 8; i++) bolt.trail.push({ x: 640 + i * 17, y: bolt.y });
    game.projectiles.push(bolt);
    p2.state = 'attack'; p2.currentMove = { ...p2.def.moves.special, kind: 'special', frame: 16 };
  } else if (shot === 'finish') {
    p1.x = 560; p2.x = 760; p1.health = 34; p2.health = 0; p1.meter = 80; p2.meter = 20;
    p1.roundsWon = 1; p2.roundsWon = 1;
    p2.state = 'ko';
    game.winner = p1; p1.roundsWon = 2;
    game.phase = 'matchEnd';
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShotScene(game, shot);

let last = 0;
function frame(t) {
  if (t - last >= 1000 / 60) {
    if (!shot) game.step();
    game.draw(t);
    game.keyboard.endFrame();
    last = t;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
