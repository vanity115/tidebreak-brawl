// input.js — keyboard state for two players sharing one keyboard.
// `held` answers "is it down right now" for movement and blocking;
// `pressed` answers "did it go down this frame" for attacks, so a move
// comes out once per tap. Double-tapping a direction is a dash: the last
// tap time per direction is kept so the game can ask `dashDir(player)`.

export const KEYMAPS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
];

const DASH_WINDOW_MS = 260;

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.tapped = new Set();
    this.lastTapAt = new Map(); // code -> ms timestamp of latest keydown
    this.dash = [0, 0]; // pending dash direction per player: -1 | 0 | 1
    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) {
        const now = performance.now();
        for (let p = 0; p < 2; p++) {
          if (e.code === KEYMAPS[p].left || e.code === KEYMAPS[p].right) {
            const dir = e.code === KEYMAPS[p].left ? -1 : 1;
            const prevCode = dir < 0 ? KEYMAPS[p].left : KEYMAPS[p].right;
            if (now - (this.lastTapAt.get(prevCode) || -1e9) < DASH_WINDOW_MS) this.dash[p] = dir;
          }
        }
        this.lastTapAt.set(e.code, now);
        this.tapped.add(e.code);
      }
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
  }

  held(player, action) {
    return this.down.has(KEYMAPS[player][action]);
  }

  pressed(player, action) {
    return this.tapped.has(KEYMAPS[player][action]);
  }

  anyPressed(...codes) {
    return codes.some((c) => this.tapped.has(c));
  }

  // Returns and clears a pending dash for the player (0 when none).
  takeDash(player) {
    const d = this.dash[player];
    this.dash[player] = 0;
    return d;
  }

  endFrame() {
    this.tapped.clear();
  }
}
