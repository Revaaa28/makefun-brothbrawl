// Two keyboard mappings into one intent shape, so humans, the CPU and the
// shot autopilot all drive the fight through the same door.
// Intent: { left, right, jump, guard, jab, heavy, sweep, upper, special }
// The four action fields are edge-triggered (true only on the step the key
// goes down); movement and guard are held levels.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', guard: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', sweep: 'KeyV', upper: 'KeyT', special: 'KeyH',
  throw: 'KeyR',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', guard: 'ArrowDown',
  jab: 'KeyK', heavy: 'KeyL', sweep: 'KeyM', upper: 'KeyU', special: 'KeyO',
  throw: 'KeyP',
};

export const ACTION_FIELDS = ['jab', 'heavy', 'sweep', 'upper', 'special', 'throw'];

export function emptyIntent() {
  return {
    left: false, right: false, jump: false, guard: false,
    jab: false, heavy: false, sweep: false, upper: false, special: false,
    throw: false,
  };
}

// Tracks the physical keyboard and hands out one fresh intent per step.
// Pressed edges are consumed exactly once, even when several fixed steps
// run inside one animation frame.
export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
    };
    this.onKeyUp = (e) => { this.down.delete(e.code); };
    this.onBlur = () => { this.down.clear(); this.pressed.clear(); };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  // Read one step's intent for a key map, then clear only the pressed
  // edges this map consumed — P1 and P2 are read in the same step, so a
  // shared clear would eat the second player's presses.
  stepIntent(keys) {
    const intent = emptyIntent();
    intent.left = this.down.has(keys.left);
    intent.right = this.down.has(keys.right);
    intent.jump = this.pressed.has(keys.jump);
    intent.guard = this.down.has(keys.guard);
    for (const f of ACTION_FIELDS) intent[f] = this.pressed.has(keys[f]);
    this.pressed.delete(keys.jump);
    for (const f of ACTION_FIELDS) this.pressed.delete(keys[f]);
    return intent;
  }

  // One-shot UI keys (menus): true once per physical press.
  wasPressed(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  }

  clearPressed() { this.pressed.clear(); }
}
