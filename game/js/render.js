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
    for (const f of g.fighters) this.fighter(f, g.time);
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
    // pier deck
    ctx.fillStyle = '#5a4030'; ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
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
    // rain
    ctx.strokeStyle = 'rgba(190,220,255,0.33)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 80; i++) {
      const rx = (i * 173 + g.time * 22) % (ARENA.width + 80) - 40;
      const ry = (i * 269 + g.time * 34) % ARENA.height;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16);
    }
    ctx.stroke();
    if (g.lightning > 0) { ctx.fillStyle = `rgba(240,246,255,${0.28 * g.lightning})`; ctx.fillRect(0, 0, ARENA.width, ARENA.height); }
  }

  fighter(f, time) {
    const { ctx } = this;
    const d = f.def;
    ctx.save();
    ctx.translate(f.x, f.y);
    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 4, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * 0.92);
      ctx.translate(0, 6);
    }
    ctx.scale(f.facing, 1);
    const phase = movePhase(f);
    const lean = f.state === 'hit' ? -0.12 : f.dashT > 0 ? 0.22 : phase === 'startup' ? -0.06 : phase === 'active' ? 0.1 : 0;
    ctx.rotate(lean);
    const bob = f.state === 'idle' && f.y >= ARENA.floorY ? Math.sin(time * 0.09 + f.x) * 2 : 0;
    ctx.translate(0, bob);
    const block = f.blocking && f.state !== 'ko';
    // legs
    ctx.strokeStyle = '#2c2c38'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    const stride = Math.abs(f.vx) > 0.4 && f.y >= ARENA.floorY ? Math.sin(time * 0.35) * 12 : 0;
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-10 + stride, 0); ctx.moveTo(0, -62); ctx.lineTo(12 - stride, 0); ctx.stroke();
    // coat / torso
    ctx.fillStyle = d.coat; rr(ctx, -24, -128, 48, 70, 10); ctx.fill();
    ctx.strokeStyle = d.trim; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-20, -120); ctx.lineTo(20, -70); ctx.stroke();
    ctx.fillStyle = '#2c2c38'; ctx.fillRect(-24, -66, 48, 8);
    // head and hat
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(2, -146, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20202c';
    if (d.hat === 'tricorn') { ctx.beginPath(); ctx.ellipse(2, -158, 27, 8, 0, Math.PI, Math.PI * 2); ctx.fill(); rr(ctx, -12, -172, 28, 12, 4); ctx.fill(); }
    if (d.hat === 'hood') { ctx.fillStyle = d.coat; ctx.beginPath(); ctx.arc(0, -148, 21, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); }
    if (d.hat === 'bandana') { ctx.fillStyle = d.trim; ctx.fillRect(-16, -160, 36, 9); ctx.beginPath(); ctx.moveTo(18, -156); ctx.lineTo(30, -146); ctx.lineTo(18, -148); ctx.fill(); }
    if (d.hat === 'mask') { ctx.fillStyle = d.trim; ctx.fillRect(-14, -150, 34, 8); }
    if (d.hat === 'crest') { ctx.fillStyle = d.trim; ctx.beginPath(); ctx.moveTo(-6, -160); ctx.quadraticCurveTo(4, -184, 14, -160); ctx.quadraticCurveTo(4, -166, -6, -160); ctx.fill(); }
    ctx.fillStyle = '#20202c'; ctx.beginPath(); ctx.arc(10, -146, 2.6, 0, Math.PI * 2); ctx.fill();
    // arms and weapon
    this.weapon(f, phase, block);
    if (f.flashT > 0) { ctx.fillStyle = 'rgba(255,255,255,0.30)'; rr(ctx, -26, -176, 56, 178, 12); ctx.fill(); }
    ctx.restore();
  }

  weapon(f, phase, block) {
    const { ctx } = this;
    const d = f.def;
    const ext = block ? 14 : phase === 'active' ? 1 : phase === 'startup' ? -0.35 : phase === 'recover' ? 0.45 : 0.12;
    // swing arc showing the move's true reach while active
    if (phase === 'active' && f.move && f.move.reach > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.13)';
      ctx.beginPath(); ctx.moveTo(20, -104);
      ctx.arc(20, -104, 24 + f.move.reach, -0.85, 0.85); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = d.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
    const handX = 22 + (f.move && f.move.reach > 0 ? ext * f.move.reach * 0.45 : ext * 16);
    const handY = -104 + (phase === 'startup' ? -10 : 0);
    ctx.beginPath(); ctx.moveTo(8, -118); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.save(); ctx.translate(handX, handY);
    ctx.strokeStyle = '#d9dee8'; ctx.fillStyle = '#d9dee8'; ctx.lineWidth = 5;
    if (d.weapon === 'cutlass') {
      ctx.rotate(phase === 'active' ? 0.5 : 0.15);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(26, -12, 44, 2); ctx.stroke();
      ctx.fillStyle = '#f2a541'; ctx.fillRect(-4, -6, 7, 12);
    } else if (d.weapon === 'spear') {
      ctx.rotate(phase === 'active' ? 0 : -0.06);
      ctx.strokeStyle = '#8a6844'; ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(64, -4); ctx.stroke();
      ctx.fillStyle = '#d9dee8'; ctx.beginPath(); ctx.moveTo(64, -4); ctx.lineTo(84, -8); ctx.lineTo(66, 4); ctx.closePath(); ctx.fill();
    } else if (d.weapon === 'anchor') {
      ctx.fillStyle = '#3c4152';
      rr(ctx, -4, -12, 22, 24, 7); ctx.fill(); // gauntlet fist
      if (phase === 'active' && f.moveKind === 'heavy') {
        ctx.strokeStyle = '#3c4152'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(24, 8); ctx.lineTo(24, 34); ctx.moveTo(8, 26); ctx.quadraticCurveTo(24, 42, 40, 26); ctx.stroke();
      }
    } else if (d.weapon === 'fan') {
      ctx.save(); ctx.rotate(phase === 'active' ? 0.4 : 0.05);
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3;
      for (let s = -2; s <= 2; s++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, s * 7); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,215,242,0.85)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 31, -0.45, 0.45); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else { // daggers: one in each hand
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, -6); ctx.stroke();
      ctx.strokeStyle = d.skin; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-4, -116); ctx.lineTo(-20, -94); ctx.stroke();
      ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-20, -94); ctx.lineTo(-34, -104); ctx.stroke();
    }
    ctx.restore();
    if (block) { // guard pose: weapon crossed in front
      ctx.strokeStyle = 'rgba(191,238,242,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(30, -140); ctx.lineTo(38, -60); ctx.stroke();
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
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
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
    ctx.fillStyle = '#3a1522'; rr(ctx, x, 24, w, 26, 7); ctx.fill();
    const gw = w * Math.max(0, f.ghostHp / f.maxHp);
    const hw = w * Math.max(0, f.hp / f.maxHp);
    ctx.fillStyle = '#f6e3c5'; rr(ctx, flip ? x + w - gw : x, 24, gw, 26, 7); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ffd23c'); grad.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = grad; rr(ctx, flip ? x + w - hw : x, 24, hw, 26, 7); ctx.fill();
    // meter, segmented at the special (50) and SUPER (100) marks
    ctx.fillStyle = '#14202e'; rr(ctx, x, 56, w, 13, 6); ctx.fill();
    ctx.fillStyle = f.meter >= ARENA.superCost ? '#ffd23c' : '#57c7e3';
    rr(ctx, flip ? x + w - (w * f.meter) / 100 : x, 56, (w * f.meter) / 100, 13, 6); ctx.fill();
    ctx.fillStyle = 'rgba(16,18,32,0.9)'; ctx.fillRect(x + w / 2 - 1, 56, 2, 13);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(`${f.def.name} · ${f.def.title}`, flip ? x + w : x, 108);
    ctx.font = '600 14px system-ui'; ctx.fillStyle = '#aebadd';
    ctx.fillText(f.meter >= ARENA.superCost ? `${f.def.weaponName} — SUPER READY` : f.def.weaponName, flip ? x + w : x, 128);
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
