// input.js — keyboard state for two players sharing one keyboard.
// `held` answers "is it down right now" for movement and blocking;
// `pressed` answers "did it go down this frame" for attacks, so a move
// comes out once per tap and inputs land when the player means them.

const KEYMAPS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
];

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.tapped = new Set();
    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.tapped.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  endFrame() {
    this.tapped.clear();
  }
}

export function readControls(keyboard, playerIndex) {
  const map = KEYMAPS[playerIndex];
  const held = (action) => keyboard.down.has(map[action]);
  const tapped = (action) => keyboard.tapped.has(map[action]);
  return {
    moveAxis: (held('right') ? 1 : 0) - (held('left') ? 1 : 0),
    jump: tapped('jump'),
    blocking: held('block'),
    light: tapped('light'),
    heavy: tapped('heavy'),
    special: tapped('special'),
  };
}

export function anyStartKey(keyboard) {
  return keyboard.tapped.has('Enter') || keyboard.tapped.has('Space');
}
