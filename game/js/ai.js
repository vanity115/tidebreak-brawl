// ai.js — the CPU opponent for 1 PLAYER mode. The brain re-plans every
// few frames and writes a small key-state (held / pressed / dash) that
// main.js reads through the same interface as the real keyboard, so the
// CPU fighter obeys exactly the same rules as a human one: it approaches,
// strikes inside its weapon's real reach, blocks some attacks, jumps in,
// dashes, and spends meter on Specials and SUPERs like a player would.

export class CpuKeys {
  constructor() {
    this.heldSet = new Set();
    this.pressedSet = new Set();
    this.dashDir = 0;
  }
  held(_p, action) { return this.heldSet.has(action); }
  pressed(_p, action) { return this.pressedSet.has(action); }
  takeDash(_p) { const d = this.dashDir; this.dashDir = 0; return d; }
}

export class CpuBrain {
  constructor() {
    this.plan = { hold: new Set(), tap: new Set(), dash: 0 };
    this.planT = 0;
    this.blockT = 0;
  }

  think(me, foe, keys, time) {
    this.planT -= 1;
    if (this.blockT > 0) this.blockT -= 1;
    if (this.planT <= 0) {
      this.planT = 5 + Math.floor(Math.random() * 4);
      this.plan = this.decide(me, foe);
    }
    keys.heldSet = new Set(this.plan.hold);
    if (this.blockT > 0) keys.heldSet.add('block');
    keys.pressedSet = this.plan.tap;
    this.plan.tap = new Set(); // a tap fires once, on the frame it was planned
    if (this.plan.dash) { keys.dashDir = this.plan.dash; this.plan.dash = 0; }
  }

  decide(me, foe) {
    const hold = new Set(), tap = new Set();
    let dash = 0;
    if (me.state === 'ko' || foe.state === 'ko') return { hold, tap, dash };
    const dx = foe.x - me.x;
    const dist = Math.abs(dx);
    const toward = dx >= 0 ? 'right' : 'left';
    const away = dx >= 0 ? 'left' : 'right';
    const reach = Math.max(me.def.moves.light.reach, me.def.moves.heavy.reach);
    const foeAttacking = foe.state === 'attack' && foe.moveT < foe.move.startup + 4;

    // defence first: block a share of incoming attacks when close
    if (foeAttacking && dist < reach + 130 && Math.random() < 0.6) {
      this.blockT = 9 + Math.floor(Math.random() * 6);
      return { hold, tap, dash };
    }
    // spend meter: SUPER at range, Special to snipe a jumper or at mid range
    if (me.meter >= 100 && dist > 120 && dist < 620 && Math.random() < 0.75) { tap.add('special'); return { hold, tap, dash }; }
    if (me.meter >= 50 && ((foe.y < 560 && dist < 420) || (dist > 260 && dist < 560)) && Math.random() < 0.4) { tap.add('special'); return { hold, tap, dash }; }

    if (dist > reach + 46) {
      // approach: walk in, sometimes dash or jump in
      hold.add(toward);
      const r = Math.random();
      if (dist > 300 && r < 0.10) dash = dx >= 0 ? 1 : -1;
      else if (dist < 300 && r < 0.16) { tap.add('jump'); hold.add(toward); }
    } else if (dist < reach * 0.55 && Math.random() < 0.3) {
      hold.add(away); // too close: step back out of the pocket sometimes
    } else {
      // in striking range: mix light and heavy, anti-air a jumping foe
      const r = Math.random();
      if (foe.y < 540 && r < 0.5) tap.add('heavy');
      else if (r < 0.55) tap.add('light');
      else if (r < 0.75) tap.add('heavy');
      else if (r < 0.82) hold.add(away);
      else hold.add(toward);
    }
    return { hold, tap, dash };
  }
}
