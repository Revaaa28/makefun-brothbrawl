// The wheel decides a clash: same class trades, the beating class wins,
// and the loser’s move dies on the spot.
import { beats } from '../data/moves.js';

// 'a' when A's class beats B's, 'b' when B's beats A's, 'trade' otherwise.
export function resolveWheelClash(moveA, moveB) {
  if (moveA.cls === moveB.cls) return 'trade';
  if (beats(moveA.cls, moveB.cls)) return 'a';
  if (beats(moveB.cls, moveA.cls)) return 'b';
  return 'trade';
}
