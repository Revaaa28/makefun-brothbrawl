// Habits: the CPU's memory of the human. Every move class the player uses
// is counted; the favourite class is what Hard answers, and the defeat
// ledger names it as the player's tell — with the counter to beat it.
import { MOVE_CLASSES } from '../data/moves.js';

export function makeHabits() {
  return { uses: { 0: { Strike: 0, Feint: 0, Guard: 0 }, 1: { Strike: 0, Feint: 0, Guard: 0 } } };
}

export function noteMove(habits, playerId, moveClass) {
  if (!habits.uses[playerId]) return;
  if (moveClass in habits.uses[playerId]) habits.uses[playerId][moveClass] += 1;
}

export function noteGuard(habits, playerId) {
  noteMove(habits, playerId, 'Guard');
}

export function favouriteClass(habits, playerId) {
  const uses = habits.uses[playerId];
  if (!uses) return null;
  let best = null; let bestN = 0;
  for (const cls of MOVE_CLASSES) {
    if (uses[cls] > bestN) { best = cls; bestN = uses[cls]; }
  }
  const total = MOVE_CLASSES.reduce((s, c) => s + uses[c], 0);
  if (total < 4 || bestN < total * 0.4) return null;
  return best;
}

// The coaching line the ledger prints: name the tell, name the counter.
export function tellLine(habits, playerId) {
  const uses = habits.uses[playerId];
  if (!uses) return 'Read the rival: watch the wind-up, then answer it.';
  const fav = favouriteClass(habits, playerId);
  if (!fav) return 'No clear habit yet — vary your moves and the rival cannot read you.';
  const counter = { Strike: 'Guard', Feint: 'Strike', Guard: 'Feint' }[fav];
  const count = uses[fav];
  return `Next time, read the tell: you threw ${fav} ${count} times. ${counter} beats ${fav}.`;
}

export function habitCounts(habits, playerId) {
  return { ...(habits.uses[playerId] ?? {}) };
}
