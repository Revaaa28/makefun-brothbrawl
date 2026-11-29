// The counter wheel and the move classes. Strike beats Feint, Feint beats
// Guard, Guard beats Strike — drawn on the select screen and the HUD so the
// read game is visible in one glance, not hidden in code.
import { WHEEL, MOVE_CLASSES, CHIP } from '../config.js';

export { WHEEL, MOVE_CLASSES };

// The class a move belongs to: jab/heavy/upper are Strikes, sweep is a Feint,
// specials carry their own class on the move definition.
export function moveClass(move) {
  return move.cls;
}

// True when class A beats class B on the wheel.
export function beats(a, b) {
  return WHEEL[a] === b;
}

// Chip damage that leaks through a guard for a move of this class.
export function chipFor(move) {
  return Math.max(1, Math.round(move.dmg * (CHIP[move.cls] ?? 0)));
}

// Wheel position for drawing: three points on a circle, Guard at the top.
export function wheelPoint(cls, cx, cy, r) {
  const idx = MOVE_CLASSES.indexOf(cls);
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 3;
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
}

export const CLASS_COLORS = {
  Strike: '#ff5a3c',
  Feint: '#ffd23c',
  Guard: '#3ca8ff',
};

export const CLASS_GLYPHS = { Strike: '✦', Feint: '➰', Guard: '⛨' };
