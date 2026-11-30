// audio.js — a tiny synthesized sound kit: no audio files, every effect is
// an oscillator blip shaped at play time, so the game stays fully offline.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freqFrom, freqTo, seconds, type = 'square', volume = 0.12) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds);
  }

  swing() { this.blip(700, 180, 0.08, 'sawtooth', 0.05); }
  hit() { this.blip(220, 60, 0.12, 'square', 0.16); }
  heavyHit() { this.blip(160, 40, 0.2, 'square', 0.2); }
  block() { this.blip(900, 700, 0.06, 'triangle', 0.1); }
  shoot() { this.blip(300, 1200, 0.14, 'sawtooth', 0.08); }
  superShoot() { this.blip(200, 1600, 0.22, 'sawtooth', 0.12); this.blip(1200, 300, 0.2, 'square', 0.06); }
  dash() { this.blip(500, 900, 0.07, 'triangle', 0.05); }
  cursor() { this.blip(660, 660, 0.05, 'square', 0.06); }
  lockIn() { this.blip(520, 1040, 0.12, 'square', 0.09); }
  ko() { this.blip(400, 30, 0.7, 'sawtooth', 0.18); }
  bell() { this.blip(880, 860, 0.3, 'sine', 0.14); }
}
