// main.js — Tidebreak Brawl: game state, physics, rounds and the loop.
// Flow: menu -> howto | select -> intro (ROUND n / FIGHT!) -> fight ->
// roundEnd -> next round or matchEnd. A round ends on a KO or when the
// 60-second timer runs out (more health wins); first to 2 rounds.
//
// Mechanics beyond the basics: double-tap dash, air attacks, blocking
// with chip damage, a meter that buys a projectile Special at 50 and a
// SUPER at 100, combo counting, hitstop and screen shake on heavy hits.
//
// Screenshot scenes: ?shot=select|faceoff|clash|super|finish stages a
// real, deterministic moment (same rendering, same fighters) so the
// entry's screenshots are true renders of this code.

import { ARENA, FIGHTERS, createFighter, startMove, movePhase, moveTotal } from './fighters.js';
import { Keyboard } from './input.js';
import { Projectile, resolveMelee, applyHit, spawnSparks, spawnDust, stepFx } from './combat.js';
import { Renderer } from './render.js';
import { SoundKit } from './audio.js';
import { CpuBrain, CpuKeys } from './ai.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const kb = new Keyboard();
const sound = new SoundKit();
const brain = new CpuBrain();
const cpuKeys = new CpuKeys();
window.addEventListener('keydown', () => sound.unlock(), { once: false });

const g = {
  phase: 'menu', time: 0, menuIndex: 0,
  select: { cursors: [0, 1], locked: [false, false] },
  fighters: [], projectiles: [], fx: [],
  round: 1, timerFrames: ARENA.roundSeconds * 60,
  bannerTitle: '', bannerSub: '', phaseT: 0,
  hitstop: 0, shake: 0, lightning: 0, nextBolt: 200,
  paused: false, shotMode: false,
  cpu: false, cpuT: 0,
};

function setPhase(p) { g.phase = p; g.phaseT = 0; }

function startMatch() {
  const [i, j] = g.select.cursors;
  g.fighters = [createFighter(FIGHTERS[i], 340, 1), createFighter(FIGHTERS[j], 940, -1)];
  g.round = 1;
  startRound();
}

function startRound() {
  const [a, b] = g.fighters;
  for (const [f, x, dir] of [[a, 340, 1], [b, 940, -1]]) {
    f.x = x; f.y = ARENA.floorY; f.vx = 0; f.vy = 0; f.facing = dir;
    f.hp = f.maxHp; f.ghostHp = f.maxHp; f.meter = 0;
    f.state = 'idle'; f.move = null; f.combo = 0; f.comboT = 0; f.dashT = 0; f.blocking = false;
  }
  g.projectiles = []; g.fx = [];
  g.timerFrames = ARENA.roundSeconds * 60;
  g.bannerTitle = 'ROUND ' + g.round;
  g.bannerSub = `${a.def.name} vs ${b.def.name}`;
  setPhase('intro');
  sound.bell();
}

function endRound(winner, how) {
  if (winner) winner.rounds += 1;
  g.bannerTitle = how === 'ko' ? 'K.O.!' : how === 'draw' ? 'DRAW' : 'TIME UP';
  g.bannerSub = winner ? `${winner.def.name} takes the round` : 'Evenly matched — round replayed';
  setPhase('roundEnd');
  if (how === 'ko') sound.ko();
}

function updateMenu() {
  const up = kb.pressed(0, 'jump') || kb.pressed(1, 'jump');
  const down = kb.pressed(0, 'block') || kb.pressed(1, 'block');
  if (up || down) { g.menuIndex = (g.menuIndex + 1) % 3; sound.cursor(); }
  if (kb.anyPressed('Enter') || kb.pressed(0, 'light') || kb.pressed(1, 'light')) {
    sound.lockIn();
    if (g.menuIndex === 2) setPhase('howto');
    else {
      g.cpu = g.menuIndex === 0;
      g.cpuT = 0;
      g.select = { cursors: [0, 1], locked: [false, false] };
      setPhase('select');
    }
  }
}

function updateHowto() {
  if (kb.anyPressed('Enter', 'Escape')) setPhase('menu');
}

function updateSelect() {
  if (g.cpu && g.select.locked[0] && !g.select.locked[1]) {
    g.cpuT += 1;
    if (g.cpuT === 25) {
      let c = Math.floor(Math.random() * FIGHTERS.length);
      if (c === g.select.cursors[0]) c = (c + 1) % FIGHTERS.length;
      g.select.cursors[1] = c;
      sound.cursor();
    }
    if (g.cpuT > 50) { g.select.locked[1] = true; sound.lockIn(); }
  }
  for (let p = 0; p < 2; p++) {
    if (p === 1 && g.cpu) continue;
    if (!g.select.locked[p]) {
      if (kb.pressed(p, 'left')) { g.select.cursors[p] = (g.select.cursors[p] + FIGHTERS.length - 1) % FIGHTERS.length; sound.cursor(); }
      if (kb.pressed(p, 'right')) { g.select.cursors[p] = (g.select.cursors[p] + 1) % FIGHTERS.length; sound.cursor(); }
      if (kb.pressed(p, 'light')) { g.select.locked[p] = true; sound.lockIn(); }
    } else if (kb.pressed(p, 'block')) {
      g.select.locked[p] = false; sound.cursor();
    }
  }
  if (g.select.locked[0] && g.select.locked[1]) {
    g.phaseT += 1;
    if (g.phaseT > 45) startMatch();
  }
}

function updateFighter(f, foe, i) {
  const inp = i === 1 && g.cpu ? cpuKeys : kb;
  const onGround = f.y >= ARENA.floorY;
  f.blocking = inp.held(i, 'block') && onGround && f.state === 'idle';
  if (f.flashT > 0) f.flashT -= 1;
  if (f.comboT > 0) f.comboT -= 1; else f.combo = 0;
  if (foe.comboWindow > 0) foe.comboWindow -= 1;
  if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 0.3);

  if (f.state === 'ko') { f.vx *= 0.8; }
  else if (f.state === 'hit') {
    f.hitT += 1; f.vx *= 0.82;
    if (f.hitT > 13 && onGround) { f.state = 'idle'; f.vx = 0; }
  } else if (f.state === 'attack') {
    f.moveT += 1;
    if (f.move.reach === 0 && !f.projectileSpawned && f.moveT >= f.move.startup) {
      f.projectileSpawned = true;
      g.projectiles.push(new Projectile(f, f.move, f.lastMoveWasSuper));
      if (f.lastMoveWasSuper) sound.superShoot(); else sound.shoot();
    }
    if (onGround) f.vx *= 0.6;
    if (f.moveT >= moveTotal(f.move)) { f.state = 'idle'; f.move = null; }
  } else {
    // idle: movement, dash, jump, attacks (ground or air)
    let vx = 0;
    if (inp.held(i, 'left')) vx -= f.def.speed;
    if (inp.held(i, 'right')) vx += f.def.speed;
    if (!onGround) vx *= 0.85;
    const dash = inp.takeDash(i);
    if (dash && onGround) { f.dashT = 11; f.dashDir = dash; sound.dash(); spawnDust(g.fx, f.x, f.y, 5); }
    if (f.dashT > 0) { vx = f.dashDir * 11.5; f.dashT -= 1; if (g.time % 3 === 0) spawnDust(g.fx, f.x, f.y, 2); }
    f.vx = vx;
    if (onGround) f.facing = foe.x >= f.x ? 1 : -1;
    if (inp.pressed(i, 'jump') && onGround) { f.vy = -f.def.jump; spawnDust(g.fx, f.x, f.y, 6); }
    if (inp.pressed(i, 'light')) { startMove(f, 'light'); sound.swing(); }
    else if (inp.pressed(i, 'heavy')) { startMove(f, 'heavy'); sound.swing(); }
    else if (inp.pressed(i, 'special')) {
      if (f.meter >= ARENA.superCost) { f.meter -= ARENA.superCost; f.lastMoveWasSuper = true; startMove(f, 'super'); }
      else if (f.meter >= ARENA.specialCost) { f.meter -= ARENA.specialCost; f.lastMoveWasSuper = false; startMove(f, 'special'); }
    }
  }

  // physics
  f.x += f.vx;
  f.y += f.vy;
  if (f.y < ARENA.floorY) f.vy += ARENA.gravity;
  if (f.y >= ARENA.floorY) {
    if (f.vy > 6) spawnDust(g.fx, f.x, ARENA.floorY, 5);
    f.y = ARENA.floorY; f.vy = 0;
    if (f.state === 'hit' && f.hitT > 13) f.state = 'idle';
  }
  f.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, f.x));
}

function updateFight() {
  if (kb.anyPressed('Escape', 'KeyP')) { g.paused = !g.paused; return; }
  if (g.paused) return;
  if (g.hitstop > 0) { g.hitstop -= 1; return; }
  const [a, b] = g.fighters;
  if (g.cpu) brain.think(b, a, cpuKeys, g.time);
  updateFighter(a, b, 0);
  updateFighter(b, a, 1);
  // body push-apart
  if (Math.abs(a.x - b.x) < 54 && Math.abs(a.y - b.y) < 90) {
    const push = (54 - Math.abs(a.x - b.x)) / 2 * Math.sign(a.x - b.x || 1);
    a.x += push; b.x -= push;
  }
  for (const [atk, def] of [[a, b], [b, a]]) {
    const r = resolveMelee(atk, def, g.fx);
    if (r === 'hit') {
      g.hitstop = atk.move.damage >= 12 ? 5 : 3;
      g.shake = atk.move.damage >= 12 ? 7 : 3;
      if (atk.move.damage >= 12) sound.heavyHit(); else sound.hit();
    } else if (r === 'block') { g.hitstop = 1; sound.block(); }
  }
  for (const p of g.projectiles) {
    p.step();
    const target = p.owner === a ? b : a;
    if (!p.dead && p.hits(target)) {
      const r = applyHit(p.owner, target, p.move.damage, g.fx, true);
      if (r === 'hit') { g.hitstop = p.isSuper ? 5 : 3; g.shake = p.isSuper ? 8 : 3; sound.heavyHit(); }
      if (r === 'block') sound.block();
      p.dead = true;
    }
  }
  // opposing projectiles cancel out
  const [pa, pb] = [g.projectiles.filter((p) => p.owner === a), g.projectiles.filter((p) => p.owner === b)];
  for (const x of pa) for (const y of pb) {
    if (!x.dead && !y.dead && Math.abs(x.x - y.x) < 24 && Math.abs(x.y - y.y) < 24) {
      x.dead = y.dead = true; spawnSparks(g.fx, (x.x + y.x) / 2, x.y, '#ffffff', 12);
    }
  }
  g.projectiles = g.projectiles.filter((p) => !p.dead);
  g.fx = stepFx(g.fx);
  if (g.shake > 0) g.shake *= 0.85;
  // round endings
  if (a.hp <= 0 || b.hp <= 0) {
    endRound(a.hp <= 0 ? b : a, 'ko');
  } else {
    g.timerFrames -= 1;
    if (g.timerFrames <= 0) {
      if (a.hp === b.hp) endRound(null, 'draw');
      else endRound(a.hp > b.hp ? a : b, 'time');
    }
  }
}

function update() {
  g.phaseT += 1;
  g.nextBolt -= 1;
  if (g.nextBolt <= 0) { g.lightning = 1; g.nextBolt = 260 + Math.floor(Math.random() * 380); }
  if (g.lightning > 0) g.lightning *= 0.88;
  switch (g.phase) {
    case 'menu': updateMenu(); break;
    case 'howto': updateHowto(); break;
    case 'select': updateSelect(); break;
    case 'intro':
      if (g.phaseT === 75) { g.bannerTitle = 'FIGHT!'; g.bannerSub = ''; sound.bell(); }
      if (g.phaseT > 105) setPhase('fight');
      break;
    case 'fight': updateFight(); break;
    case 'roundEnd':
      g.fx = stepFx(g.fx);
      if (g.phaseT > 165) {
        const [a, b] = g.fighters;
        if (a.rounds >= ARENA.roundsToWin || b.rounds >= ARENA.roundsToWin) {
          const w = a.rounds > b.rounds ? a : b;
          g.bannerTitle = w.def.name + ' WINS!';
          g.bannerSub = `${w.def.name}, ${w.def.title}, rules the tidebreak — ENTER for a rematch, ESC for menu`;
          setPhase('matchEnd');
        } else { g.round += 1; startRound(); }
      }
      break;
    case 'matchEnd':
      if (kb.anyPressed('Enter')) startMatch();
      else if (kb.anyPressed('Escape')) setPhase('menu');
      break;
  }
}

// ---- deterministic screenshot scenes -------------------------------------
function stageShot(name) {
  g.shotMode = true;
  const marlo = () => createFighter(FIGHTERS[0], 430, 1);
  const sable = () => createFighter(FIGHTERS[1], 850, -1);
  if (name === 'select') {
    g.select = { cursors: [4, 1], locked: [true, false] };
    setPhase('select');
    return;
  }
  if (name === 'faceoff') {
    g.fighters = [marlo(), sable()];
    setPhase('fight');
    return;
  }
  if (name === 'clash') {
    const a = marlo(), b = sable();
    a.x = 560; b.x = 668; b.hp = 62; b.ghostHp = 74; a.meter = 35; b.meter = 20;
    startMove(a, 'light'); a.moveT = a.move.startup + 1;
    b.state = 'hit'; b.flashT = 2; b.comboOf = a; a.combo = 3; a.comboT = 50;
    g.fighters = [a, b];
    spawnSparks(g.fx, 640, 494, '#ffd23c', 16);
    g.timerFrames = 41 * 60;
    setPhase('fight');
    return;
  }
  if (name === 'super') {
    const a = createFighter(FIGHTERS[2], 380, 1); // BRINE
    const b = createFighter(FIGHTERS[3], 900, -1); // VEX
    b.hp = 40; b.ghostHp = 52; a.meter = 0;
    a.lastMoveWasSuper = true;
    startMove(a, 'super'); a.moveT = a.move.startup + 3; a.projectileSpawned = true;
    const p = new Projectile(a, a.move, true); p.x = 690;
    g.projectiles = [p];
    g.fighters = [a, b];
    g.timerFrames = 33 * 60;
    setPhase('fight');
    return;
  }
  if (name === 'finish') {
    const a = marlo(), b = sable();
    a.x = 520; a.hp = 38; a.ghostHp = 38; a.rounds = 2; a.meter = 65;
    b.x = 810; b.hp = 0; b.ghostHp = 0; b.state = 'ko'; b.rounds = 1;
    g.fighters = [a, b];
    g.bannerTitle = 'MARLO WINS!';
    g.bannerSub = 'MARLO, the Ember Corsair, rules the tidebreak — ENTER for a rematch, ESC for menu';
    setPhase('matchEnd');
    return;
  }
  setPhase('menu');
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

function loop() {
  g.time += 1;
  if (!g.shotMode) update();
  renderer.draw(g);
  kb.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
