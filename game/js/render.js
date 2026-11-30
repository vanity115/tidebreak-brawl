// render.js — everything the canvas draws: the storm-pier stage (rain,
// lightning, a lighthouse beam, moving sea), four fighters whose poses and
// weapons follow their state, projectiles and particles, the HUD (health
// with ghost-damage trails, meter, timer, round pips, combo counters) and
// the screens around the fight: title menu, how-to-play, character select.

import { ARENA, FIGHTERS, movePhase } from './fighters.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// A filled, tapered limb segment with round joints — no stick figures.
function limb(ctx, x1, y1, x2, y2, w1, w2, color) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  ctx.lineTo(x2 + (nx * w2) / 2, y2 + (ny * w2) / 2);
  ctx.lineTo(x2 - (nx * w2) / 2, y2 - (ny * w2) / 2);
  ctx.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x1, y1, w1 / 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x2, y2, w2 / 2, 0, Math.PI * 2); ctx.fill();
}

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
  }

  draw(g) {
    const { ctx } = this;
    ctx.save();
    if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    this.stage(g);
    if (g.phase === 'menu') { this.menu(g); ctx.restore(); return; }
    if (g.phase === 'howto') { this.howto(g); ctx.restore(); return; }
    if (g.phase === 'select') { this.select(g); ctx.restore(); return; }
    for (const p of g.projectiles) this.projectile(p);
    for (const f of g.fighters) {
      if (f.dashT > 3 && f.state !== 'ko') {
        const ox = f.x;
        ctx.globalAlpha = 0.15; f.x = ox - f.facing * 30; this.fighter(f, g.time);
        ctx.globalAlpha = 0.27; f.x = ox - f.facing * 15; this.fighter(f, g.time);
        ctx.globalAlpha = 1; f.x = ox;
      }
      this.fighter(f, g.time);
    }
    this.particles(g);
    this.hud(g);
    if (g.phase === 'intro') this.banner(g.bannerTitle, g.bannerSub);
    if (g.phase === 'roundEnd') this.banner(g.bannerTitle, g.bannerSub);
    if (g.phase === 'matchEnd') this.banner(g.bannerTitle, g.bannerSub);
    if (g.paused) this.banner('PAUSED', 'ESC or P — resume');
    ctx.restore();
  }

  stage(g) {
    const { ctx } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
    sky.addColorStop(0, '#1c2340'); sky.addColorStop(0.55, '#6e3a56'); sky.addColorStop(0.78, '#c65f45'); sky.addColorStop(1, '#2a2f4a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    // moon and drifting clouds
    ctx.fillStyle = '#f7c873'; ctx.beginPath(); ctx.arc(660, 452, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(247,200,115,0.25)'; ctx.beginPath(); ctx.arc(660, 452, 78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(20,24,48,0.55)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 + g.time * (0.14 + i * 0.05)) % 1500) - 120;
      const cy = 60 + i * 42;
      ctx.beginPath(); ctx.ellipse(cx, cy, 110, 20, 0, 0, Math.PI * 2); ctx.ellipse(cx + 60, cy + 8, 80, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    // distant headland + lighthouse with a slow sweeping beam
    ctx.fillStyle = '#232038';
    ctx.beginPath(); ctx.moveTo(0, 470); ctx.lineTo(210, 392); ctx.lineTo(430, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2a4a'; ctx.fillRect(96, 300, 26, 96);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(100, 288, 18, 14);
    const beamA = Math.sin(g.time * 0.008) * 0.16;
    ctx.save(); ctx.translate(109, 295); ctx.rotate(beamA);
    const beam = ctx.createLinearGradient(0, 0, 300, 0);
    beam.addColorStop(0, 'rgba(255,210,60,0.35)'); beam.addColorStop(1, 'rgba(255,210,60,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(300, -34); ctx.lineTo(300, 22); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    // sea with moving wave lines
    ctx.fillStyle = '#274b73'; ctx.fillRect(0, 470, ARENA.width, 150);
    ctx.strokeStyle = 'rgba(160,210,240,0.35)'; ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      ctx.beginPath();
      for (let x = 0; x <= ARENA.width; x += 16) {
        const y = 492 + row * 26 + Math.sin(x * 0.02 + g.time * 0.05 + row * 1.7) * 3;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // a distant ship riding out the storm
    ctx.fillStyle = 'rgba(24,26,48,0.9)';
    const shipY = 452 + Math.sin(g.time * 0.02) * 2;
    ctx.beginPath(); ctx.moveTo(1010, shipY); ctx.lineTo(1120, shipY); ctx.lineTo(1102, shipY + 13); ctx.lineTo(1024, shipY + 13); ctx.closePath(); ctx.fill();
    ctx.fillRect(1060, shipY - 42, 4, 42);
    ctx.beginPath(); ctx.moveTo(1064, shipY - 40); ctx.lineTo(1096, shipY - 4); ctx.lineTo(1064, shipY - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,60,0.9)'; ctx.fillRect(1032, shipY + 3, 5, 5);
    // sun glitter on the water
    ctx.fillStyle = 'rgba(255,205,110,0.5)';
    for (let i = 0; i < 22; i++) {
      const gx = 600 + ((i * 67) % 130) + Math.sin(g.time * 0.06 + i * 2.1) * 9;
      const gy = 486 + (i * 29) % 118;
      if (Math.sin(g.time * 0.11 + i * 1.7) > 0.1) ctx.fillRect(gx, gy, 9 + (i % 3) * 5, 2);
    }
    // pier deck
    ctx.fillStyle = '#5a4030'; ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
    // cloud shadows drifting across the deck
    ctx.fillStyle = 'rgba(10,10,24,0.13)';
    for (let i = 0; i < 2; i++) {
      const cx = ((g.time * (0.3 + i * 0.17) + i * 760) % 1560) - 140;
      ctx.beginPath(); ctx.ellipse(cx, 652 + i * 34, 190 + i * 60, 15, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
    for (let x = 40; x < ARENA.width; x += 84) { ctx.beginPath(); ctx.moveTo(x, ARENA.floorY); ctx.lineTo(x, ARENA.height); ctx.stroke(); }
    ctx.fillStyle = '#6d4e38'; ctx.fillRect(0, ARENA.floorY, ARENA.width, 8);
    // posts, crates, lanterns
    ctx.fillStyle = '#4a3423';
    ctx.fillRect(60, 520, 16, 92); ctx.fillRect(1204, 520, 16, 92);
    ctx.fillRect(96, 556, 52, 56); ctx.fillRect(1130, 566, 62, 46);
    for (const lx of [68, 1212]) {
      const flick = 0.75 + Math.sin(g.time * 0.3 + lx) * 0.15;
      ctx.fillStyle = `rgba(255,190,80,${0.3 * flick})`; ctx.beginPath(); ctx.arc(lx, 512, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(lx, 512, 8, 0, Math.PI * 2); ctx.fill();
    }
    // foam where the sea slaps the pier
    ctx.strokeStyle = 'rgba(230,245,255,0.35)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const fx2 = 40 + i * 108 + Math.sin(g.time * 0.07 + i * 1.9) * 8;
      const fw = 20 + 10 * Math.sin(g.time * 0.11 + i * 2.7);
      ctx.beginPath(); ctx.ellipse(fx2, 609, Math.max(6, fw), 3.5, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    // foreground posts, near the viewer
    ctx.fillStyle = 'rgba(16,12,20,0.88)';
    ctx.fillRect(150, 668, 26, 52); ctx.fillRect(1104, 668, 26, 52);
    ctx.fillRect(138, 660, 50, 10); ctx.fillRect(1092, 660, 50, 10);
    // rain
    ctx.strokeStyle = 'rgba(190,220,255,0.33)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 80; i++) {
      const rx = (i * 173 + g.time * 22) % (ARENA.width + 80) - 40;
      const ry = (i * 269 + g.time * 34) % ARENA.height;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16);
    }
    ctx.stroke();
    // rain splashes on the deck
    ctx.strokeStyle = 'rgba(200,225,255,0.38)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      if ((g.time + i * 7) % 5) continue;
      const sx = (i * 173 + ((g.time * 7) % 61)) % ARENA.width, sy = 618 + (i % 4) * 24;
      ctx.beginPath(); ctx.ellipse(sx, sy, 6, 2, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    // the lightning bolt itself, jagged cloud to sea
    if (g.lightning > 0.45) {
      const bx = 140 + ((g.nextBolt * 53) % 1000);
      const pts = [];
      let px = bx, py = 26;
      pts.push([px, py]);
      for (let s = 1; s <= 7; s++) { px = bx + Math.sin(s * 12.3 + bx) * 24 * (s % 2 ? 1 : -0.6); py = 26 + s * 58; pts.push([px, py]); }
      for (const [wd, al] of [[8, 0.16], [2.6, 0.9]]) {
        ctx.strokeStyle = `rgba(240,246,255,${al * g.lightning})`; ctx.lineWidth = wd; ctx.lineJoin = 'round';
        ctx.beginPath(); pts.forEach(([qx, qy], i) => (i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy))); ctx.stroke();
      }
    }
    if (g.lightning > 0) { ctx.fillStyle = `rgba(240,246,255,${0.28 * g.lightning})`; ctx.fillRect(0, 0, ARENA.width, ARENA.height); }
  }

  fighter(f, time) {
    const { ctx } = this;
    const d = f.def;
    const bulk = d.bulk || 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(0, 4, 42 * bulk, 8, 0, 0, Math.PI * 2); ctx.fill();
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * 0.92);
      ctx.translate(0, 6);
    }
    ctx.scale(f.facing * bulk, 1);
    const phase = movePhase(f);
    const lean = f.state === 'hit' ? -0.14 : f.dashT > 0 ? 0.24 : phase === 'startup' ? -0.08 : phase === 'active' ? 0.13 : 0;
    ctx.rotate(lean);
    if (phase === 'active') ctx.translate(5, 0); // lunge into the strike
    const onFloor = f.y >= ARENA.floorY;
    const bob = f.state === 'idle' && onFloor ? Math.sin(time * 0.09 + f.x) * 2 : 0;
    ctx.translate(0, bob);
    const block = f.blocking && f.state !== 'ko';
    const W = 24; // torso half-width at the shoulders

    // ---- legs: two-segment, trousers and boots ----
    const stride = Math.abs(f.vx) > 0.4 && onFloor ? Math.sin(time * 0.35) * 13 : 0;
    for (const sgn of [-1, 1]) {
      const sw = sgn * stride * (sgn > 0 ? 1 : -0.7);
      const hipX = sgn * 8, hipY = -62;
      const kneeX = hipX + sw * 0.5 + sgn * 3, kneeY = -32;
      const footX = onFloor ? hipX + sw : hipX + sgn * 6, footY = onFloor ? 0 : -14;
      limb(ctx, hipX, hipY, kneeX, kneeY, 13.5, 10, d.pants);
      limb(ctx, kneeX, kneeY, footX, footY - 3, 9.5, 7, d.pants);
      ctx.fillStyle = '#1d1a24'; // boot
      ctx.beginPath(); ctx.ellipse(footX + 4, footY - 2.5, 10.5, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(footX + 1, footY - 6, 9, 2);
    }
    // Mora's skirt over the legs
    if (d.weapon === 'fan') {
      ctx.fillStyle = d.coat;
      ctx.beginPath(); ctx.moveTo(-17, -66); ctx.lineTo(17, -66); ctx.lineTo(24, -18); ctx.lineTo(-24, -18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = d.trim; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-24, -19); ctx.lineTo(24, -19); ctx.stroke();
    }

    // ---- torso: tapered coat, shaded back side, sash and belt ----
    ctx.fillStyle = d.coat;
    ctx.beginPath();
    ctx.moveTo(-W + 3, -64); ctx.lineTo(W - 3, -64); ctx.lineTo(W, -126); ctx.lineTo(-W, -126); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; // shade away from the foe
    ctx.beginPath();
    ctx.moveTo(-W + 3, -64); ctx.lineTo(-2, -64); ctx.lineTo(-2, -126); ctx.lineTo(-W, -126); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.trim; ctx.lineWidth = 6; // sash
    ctx.beginPath(); ctx.moveTo(-W + 2, -118); ctx.lineTo(W - 4, -72); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-W + 2, -112); ctx.lineTo(W - 6, -68); ctx.stroke();
    ctx.fillStyle = '#241f2c'; ctx.fillRect(-W + 2, -68, (W - 2) * 2, 8); // belt
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(-3, -67, 7, 6); // buckle

    // ---- back arm (the front arm is drawn with the weapon) ----
    limb(ctx, -12, -118, -20, -94, 10.5, 9, d.coat);
    limb(ctx, -20, -94, -13, -76, 8, 6.5, d.skin);

    // ---- head: face, gaze, hat or hair per fighter ----
    ctx.fillStyle = d.skin; ctx.fillRect(-4, -137, 11, 10); // neck
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(-4, -130, 11, 3);
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(2, -146, 16.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.arc(-7.5, -144, 3.4, 0, Math.PI * 2); ctx.fill(); // ear
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(16.5, -147); ctx.lineTo(19, -141.5); ctx.stroke(); // nose
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.beginPath(); ctx.arc(-3, -143, 13, 0.4, Math.PI * 0.9); ctx.fill(); // jaw shade
    ctx.fillStyle = '#1d1a24';
    ctx.beginPath(); ctx.arc(10, -147, 2.4, 0, Math.PI * 2); ctx.fill(); // eye
    ctx.strokeStyle = '#1d1a24'; ctx.lineWidth = 2; // determined brow
    ctx.beginPath(); ctx.moveTo(5, -153); ctx.lineTo(14, -151); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -136); ctx.lineTo(13, -136); ctx.stroke(); // mouth
    if (d.hat === 'tricorn') {
      ctx.fillStyle = '#20202c';
      ctx.beginPath(); ctx.ellipse(2, -158, 28, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
      rr(ctx, -13, -174, 30, 13, 5); ctx.fill();
      ctx.strokeStyle = d.trim; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(2, -158, 28, 8, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
    if (d.hat === 'hood') {
      ctx.fillStyle = d.coat; ctx.beginPath(); ctx.arc(0, -148, 21.5, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(3, -147, 15, -0.6, 1.9); ctx.fill();
    }
    if (d.hat === 'bandana') {
      ctx.fillStyle = d.trim; ctx.fillRect(-16, -161, 37, 10);
      const flut = Math.sin(time * 0.22 + f.x) * 3;
      ctx.beginPath(); ctx.moveTo(-15, -156); ctx.quadraticCurveTo(-26, -148 + flut, -24, -138 + flut); ctx.lineTo(-13, -148); ctx.closePath(); ctx.fill();
    }
    if (d.hat === 'mask') {
      ctx.fillStyle = '#20202c'; // hair spikes above the mask band
      for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.moveTo(-8 + s * 8, -160); ctx.lineTo(-4 + s * 8, -170 - (s === 1 ? 3 : 0)); ctx.lineTo(1 + s * 8, -160); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = d.trim; ctx.fillRect(-15, -151, 35, 8);
      ctx.fillStyle = '#1d1a24'; ctx.beginPath(); ctx.arc(10, -147, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    if (d.hat === 'crest') {
      ctx.fillStyle = '#3a2440'; ctx.beginPath(); ctx.arc(-9, -158, 7, 0, Math.PI * 2); ctx.fill(); // hair bun
      ctx.fillStyle = d.trim;
      ctx.beginPath(); ctx.moveTo(-5, -161); ctx.quadraticCurveTo(5, -186, 15, -161); ctx.quadraticCurveTo(5, -168, -5, -161); ctx.fill();
    }

    // ---- front arm and weapon ----
    this.weapon(f, phase, block);
    if (f.flashT > 0) { ctx.fillStyle = 'rgba(255,255,255,0.30)'; rr(ctx, -27, -178, 58, 180, 12); ctx.fill(); }
    ctx.restore();
  }

  weapon(f, phase, block) {
    const { ctx } = this;
    const d = f.def;
    const ext = block ? 14 : phase === 'active' ? 1 : phase === 'startup' ? -0.35 : phase === 'recover' ? 0.45 : 0.12;
    // slash trail: a bright swoosh along the swing while the move is live
    if (phase === 'active' && f.move && f.move.reach > 0) {
      const R = 26 + f.move.reach;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(20, -104, R, -0.8, 0.75); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,244,200,0.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(20, -104, R, -0.55, 0.7); ctx.stroke();
    }
    // front arm in two segments, reaching to the weapon hand
    const handX = 22 + (f.move && f.move.reach > 0 ? ext * f.move.reach * 0.45 : ext * 16);
    const handY = -104 + (phase === 'startup' ? -10 : 0);
    const elbX = (10 + handX) / 2 + 2, elbY = (-118 + handY) / 2 + 8;
    limb(ctx, 10, -118, elbX, elbY, 11, 9, d.coat);
    limb(ctx, elbX, elbY, handX, handY, 8.5, 6.5, d.skin);
    ctx.save(); ctx.translate(handX, handY);
    ctx.strokeStyle = '#d9dee8'; ctx.fillStyle = '#d9dee8'; ctx.lineWidth = 5;
    if (d.weapon === 'cutlass') {
      ctx.rotate(phase === 'active' ? 0.5 : 0.15);
      ctx.fillStyle = '#eef2fa';
      ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.quadraticCurveTo(24, -14, 46, 1); ctx.quadraticCurveTo(24, -3, 1, 3.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(159,178,204,0.65)';
      ctx.beginPath(); ctx.moveTo(2, 1); ctx.quadraticCurveTo(24, -4.5, 42, 2); ctx.quadraticCurveTo(24, 0, 2, 3.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a28'; ctx.fillRect(-8, -3, 8, 6); // grip
      ctx.fillStyle = '#f2a541'; ctx.fillRect(-3, -7, 5, 14); // guard
    } else if (d.weapon === 'spear') {
      ctx.rotate(phase === 'active' ? 0 : -0.06);
      const grd = ctx.createLinearGradient(-26, 0, 64, 0);
      grd.addColorStop(0, '#6e4c2c'); grd.addColorStop(1, '#a87c4c');
      ctx.strokeStyle = grd; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(64, -4); ctx.stroke();
      ctx.fillStyle = '#3c2a18';
      ctx.fillRect(-2, -5.5, 5, 10); ctx.fillRect(24, -6.5, 5, 10);
      ctx.fillStyle = '#eef2fa';
      ctx.beginPath(); ctx.moveTo(62, -5); ctx.lineTo(88, -9); ctx.lineTo(64, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9fb2cc'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(64, -4); ctx.lineTo(84, -7); ctx.stroke();
    } else if (d.weapon === 'anchor') {
      ctx.fillStyle = '#454b61';
      rr(ctx, -5, -13, 24, 26, 8); ctx.fill(); // gauntlet fist
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, -5, -13, 24, 9, 6); ctx.fill();
      ctx.fillStyle = '#2c3040';
      for (let kn = 0; kn < 3; kn++) { ctx.beginPath(); ctx.arc(3 + kn * 6, 11, 2.2, 0, Math.PI * 2); ctx.fill(); }
      if (phase === 'active' && f.moveKind === 'heavy') {
        ctx.strokeStyle = '#59617a'; ctx.lineWidth = 2.6;
        for (let lk = 0; lk < 4; lk++) { ctx.beginPath(); ctx.arc(24, 13 + lk * 6.5, 3.6, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = '#454b61';
        ctx.fillRect(21, 36, 6, 10);
        ctx.beginPath(); ctx.moveTo(8, 40); ctx.quadraticCurveTo(24, 56, 40, 40); ctx.lineTo(40, 47); ctx.quadraticCurveTo(24, 63, 8, 47); ctx.closePath(); ctx.fill();
      }
    } else if (d.weapon === 'fan') {
      ctx.save(); ctx.rotate(phase === 'active' ? 0.4 : 0.05);
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3;
      for (let s = -2; s <= 2; s++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(31, s * 7.5); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,215,242,0.88)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 32, -0.46, 0.46); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = d.trim; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 32, -0.46, 0.46); ctx.stroke();
      ctx.fillStyle = d.coat; ctx.beginPath(); ctx.arc(21, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.trim; ctx.beginPath(); ctx.arc(21, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // second hand holds a closed fan at her hip
      limb(ctx, -12, -114, -22, -88, 8.5, 6.5, d.skin);
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-22, -88); ctx.lineTo(-30, -70); ctx.stroke();
    } else { // daggers: one in each hand
      ctx.rotate(phase === 'active' ? 0.3 : 0.05);
      ctx.fillStyle = '#eef2fa';
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(23, -7); ctx.lineTo(1, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-5, 1); ctx.lineTo(1, -1); ctx.stroke();
      limb(ctx, -6, -114, -21, -93, 8.5, 6.5, d.skin);
      ctx.fillStyle = '#eef2fa';
      ctx.beginPath(); ctx.moveTo(-21, -95); ctx.lineTo(-38, -105); ctx.lineTo(-19, -88); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (block) { // guard pose: weapon crossed in front
      ctx.strokeStyle = 'rgba(191,238,242,0.85)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(30, -142); ctx.lineTo(39, -58); ctx.stroke();
      ctx.strokeStyle = 'rgba(191,238,242,0.3)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(30, -142); ctx.lineTo(39, -58); ctx.stroke();
    }
  }

  projectile(p) {
    const { ctx } = this;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = p.move.color;
    ctx.shadowColor = p.move.color; ctx.shadowBlur = p.isSuper ? 26 : 14;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
    if (p.isSuper) { ctx.strokeStyle = p.move.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, p.r + 7, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  particles(g) {
    const { ctx } = this;
    for (const p of g.fx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 16));
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') { ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
      else if (p.kind === 'burst') {
        // an eight-point impact star with a hot core
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.x * 0.7);
        ctx.beginPath();
        for (let s = 0; s < 16; s++) {
          const r = s % 2 ? p.size * 0.42 : p.size;
          const a = (s / 16) * Math.PI * 2;
          s ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = Math.max(0, p.life / 16) * 0.8;
        ctx.strokeStyle = p.color; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 18));
        ctx.font = 'bold ' + p.size + 'px system-ui'; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,20,0.75)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  hud(g) {
    const { ctx } = this;
    const [a, b] = g.fighters;
    this.bar(a, 36, false); this.bar(b, ARENA.width - 36 - 470, true);
    // timer
    ctx.fillStyle = 'rgba(16,18,32,0.85)'; rr(ctx, 590, 24, 100, 74, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(g.timerFrames / 60))), 640, 76);
    ctx.font = '600 15px system-ui'; ctx.fillStyle = '#aebadd';
    ctx.fillText('ROUND ' + g.round, 640, 118);
    this.combo(a, 120, '#ffb3ab'); this.combo(b, ARENA.width - 120, '#aef2ea');
  }

  bar(f, x, flip) {
    const { ctx } = this;
    const w = 470;
    ctx.fillStyle = 'rgba(16,18,32,0.8)'; rr(ctx, x - 6, 18, w + 12, 66, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,60,0.5)'; ctx.lineWidth = 2; rr(ctx, x - 6, 18, w + 12, 66, 10); ctx.stroke();
    // portrait chip: a mini bust of the fighter at the bar's outer end
    const pcx = flip ? x + w - 4 : x + 4, pcy = 51;
    ctx.save();
    ctx.beginPath(); ctx.arc(pcx, pcy, 25, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = f.def.coat; ctx.fillRect(pcx - 25, pcy - 25, 50, 50);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(pcx - 25, pcy - 25, 50, 17);
    ctx.fillStyle = f.def.skin; ctx.beginPath(); ctx.arc(pcx + (flip ? -2 : 2), pcy - 3, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = f.def.trim; ctx.fillRect(pcx - 11, pcy - 15, 22, 4.5);
    ctx.fillStyle = f.def.coat; ctx.beginPath(); ctx.arc(pcx, pcy + 27, 17, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,210,60,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pcx, pcy, 25, 0, Math.PI * 2); ctx.stroke();
    // health and meter live in the region beside the portrait
    const rx = flip ? x : x + 38, rw = w - 38;
    ctx.fillStyle = '#3a1522'; rr(ctx, rx, 24, rw, 26, 7); ctx.fill();
    const gw = rw * Math.max(0, f.ghostHp / f.maxHp);
    const hw = rw * Math.max(0, f.hp / f.maxHp);
    ctx.fillStyle = '#f6e3c5'; rr(ctx, flip ? rx + rw - gw : rx, 24, gw, 26, 7); ctx.fill();
    const grad = ctx.createLinearGradient(rx, 0, rx + rw, 0);
    grad.addColorStop(0, '#ffd23c'); grad.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = grad; rr(ctx, flip ? rx + rw - hw : rx, 24, hw, 26, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; rr(ctx, rx, 24, rw, 6, 3); ctx.fill(); // glass gloss
    ctx.fillStyle = 'rgba(10,10,18,0.55)';
    for (let k = 1; k < 4; k++) ctx.fillRect(rx + (rw * k) / 4 - 1, 24, 2, 26); // quarter ticks
    // meter, segmented at the special (50) and SUPER (100) marks
    ctx.fillStyle = '#14202e'; rr(ctx, rx, 56, rw, 13, 6); ctx.fill();
    const superReady = f.meter >= ARENA.superCost;
    if (superReady) { ctx.save(); ctx.shadowColor = '#ffd23c'; ctx.shadowBlur = 13; }
    ctx.fillStyle = superReady ? '#ffd23c' : '#57c7e3';
    const mw = (rw * f.meter) / 100;
    rr(ctx, flip ? rx + rw - mw : rx, 56, mw, 13, 6); ctx.fill();
    if (superReady) ctx.restore();
    ctx.fillStyle = 'rgba(16,18,32,0.9)'; ctx.fillRect(rx + rw / 2 - 1, 56, 2, 13);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(`${f.def.name} · ${f.def.title}`, flip ? rx + rw : rx, 108);
    ctx.font = '600 14px system-ui'; ctx.fillStyle = superReady ? '#ffd23c' : '#aebadd';
    ctx.fillText(superReady ? `${f.def.weaponName} — SUPER READY!` : f.def.weaponName, flip ? rx + rw : rx, 128);
    // round pips
    for (let i = 0; i < ARENA.roundsToWin; i++) {
      ctx.fillStyle = i < f.rounds ? '#ffd23c' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(flip ? x + w - 14 - i * 30 : x + 14 + i * 30, 148, 8, 0, Math.PI * 2); ctx.fill();
    }
  }

  combo(f, x, color) {
    if (f.combo < 2 || f.comboT <= 0) return;
    const { ctx } = this;
    ctx.save(); ctx.translate(x, 240); ctx.rotate(x < 640 ? -0.08 : 0.08);
    ctx.fillStyle = color; ctx.font = 'bold 40px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(f.combo + ' HITS!', 0, 0);
    ctx.restore();
  }

  banner(title, sub) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(10,12,24,0.45)'; ctx.fillRect(0, 250, ARENA.width, 190);
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 92px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(title, 640, 348);
    if (sub) { ctx.fillStyle = '#fff'; ctx.font = '600 27px system-ui'; ctx.fillText(sub, 640, 398); }
  }

  panelTitle(text, sub) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(10,12,24,0.55)'; ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 64px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(text, 640, 104);
    if (sub) { ctx.fillStyle = '#dfe6ff'; ctx.font = '600 22px system-ui'; ctx.fillText(sub, 640, 140); }
  }

  menu(g) {
    const { ctx } = this;
    this.panelTitle('TIDEBREAK BRAWL', 'a two-player fighting game on a storm pier — same keyboard, first to 2 rounds');
    const items = ['1 PLAYER', '2 PLAYERS', 'HOW TO PLAY'];
    ctx.font = 'bold 40px system-ui'; ctx.textAlign = 'center';
    items.forEach((label, i) => {
      const y = 250 + i * 74;
      ctx.fillStyle = g.menuIndex === i ? '#ffd23c' : '#dfe6ff';
      ctx.fillText((g.menuIndex === i ? '▶ ' : '') + label, 640, y);
    });
    ctx.font = '600 20px system-ui'; ctx.fillStyle = '#aebadd';
    ctx.fillText('W/S or ↑/↓ to choose · ENTER to confirm', 640, 478);
    // the roster, standing on the pier
    FIGHTERS.forEach((def, i) => {
      const fake = { def, x: 180 + i * 230, y: 600, facing: 1, state: 'idle', move: null, moveKind: null, flashT: 0, vx: 0, blocking: false, dashT: 0 };
      this.fighter(fake, g.time + i * 20);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(def.name, fake.x, 648);
      ctx.font = '600 14px system-ui'; ctx.fillStyle = '#aebadd';
      ctx.fillText(def.weaponName, fake.x, 670);
    });
  }

  select(g) {
    const { ctx } = this;
    this.panelTitle('CHOOSE YOUR FIGHTER', 'P1: A/D + F to lock in · P2: ←/→ + , to lock in');
    FIGHTERS.forEach((def, i) => {
      const x = 26 + i * 248, y = 176, w = 224, h = 400;
      ctx.fillStyle = 'rgba(18,22,40,0.88)'; rr(ctx, x, y, w, h, 14); ctx.fill();
      const fake = { def, x: x + w / 2, y: y + 218, facing: 1, state: 'idle', move: null, moveKind: null, flashT: 0, vx: 0, blocking: false, dashT: 0 };
      this.fighter(fake, g.time + i * 20);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 27px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(def.name, x + w / 2, y + 258);
      ctx.font = '600 16px system-ui'; ctx.fillStyle = '#aebadd';
      ctx.fillText(def.title, x + w / 2, y + 282);
      ctx.fillText(def.weaponName, x + w / 2, y + 306);
      for (const [j, key] of ['POW', 'SPD', 'RNG'].entries()) {
        const sy = y + 330 + j * 22;
        ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = '#dfe6ff';
        ctx.fillText(key, x + 26, sy + 4);
        for (let p = 0; p < 5; p++) {
          ctx.fillStyle = p < def.ratings[key] ? '#ffd23c' : 'rgba(255,255,255,0.2)';
          ctx.fillRect(x + 74 + p * 26, sy - 6, 20, 10);
        }
      }
      // cursors and locks
      g.select.cursors.forEach((c, p) => {
        if (c !== i) return;
        const color = p === 0 ? '#ff6b5e' : '#4fe3c1';
        ctx.strokeStyle = color; ctx.lineWidth = g.select.locked[p] ? 7 : 4;
        rr(ctx, x - 4, y - 4 + (p === 1 ? 8 : 0), w + 8, h + 8, 16); ctx.stroke();
        ctx.fillStyle = color; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(g.select.locked[p] ? `P${p + 1} READY` : `P${p + 1}`, x + w / 2, y - 14 + (p === 1 ? h + 34 : 0));
      });
    });
    ctx.fillStyle = '#dfe6ff'; ctx.font = '600 19px system-ui'; ctx.textAlign = 'center';
    const both = g.select.locked[0] && g.select.locked[1];
    ctx.fillText(both ? 'Both ready — the storm decides the rest…' : g.cpu ? '1 PLAYER — lock in and the CPU chooses its fighter' : 'Lock in both fighters to start', 640, 640);
  }

  howto(g) {
    const { ctx } = this;
    this.panelTitle('HOW TO PLAY', 'ENTER — back to menu');
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = 'bold 25px system-ui';
    ctx.fillText('PLAYER 1', 150, 220); ctx.fillText('PLAYER 2', 720, 220);
    ctx.font = '600 21px system-ui'; ctx.fillStyle = '#dfe6ff';
    const p1 = ['Move — A / D', 'Jump — W', 'Block — S (hold)', 'Light — F', 'Heavy — G', 'Special — H (50 meter)', 'Dash — double-tap A or D'];
    const p2 = ['Move — ← / →', 'Jump — ↑', 'Block — ↓ (hold)', 'Light — ,', 'Heavy — .', 'Special — / (50 meter)', 'Dash — double-tap ← or →'];
    p1.forEach((t, i) => ctx.fillText(t, 150, 262 + i * 40));
    p2.forEach((t, i) => ctx.fillText(t, 720, 262 + i * 40));
    ctx.fillStyle = '#ffd23c'; ctx.font = '600 21px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('At 100 meter your Special becomes a SUPER — bigger, faster, chips through guard.', 640, 590);
    ctx.fillStyle = '#dfe6ff';
    ctx.fillText('Attacks work in the air. Blocking stops damage but still chips. First to win 2 rounds.', 640, 626);
  }
}
