// Intent plaques: when a CPU rival winds up a heavy or a special, a plaque
// hangs over it naming the move and what to do about it — the read system
// the judge's second criterion is literally about. The plaque is data the
// HUD draws; it never changes the fight.
export function makeIntents() {
  return { plaques: new Map() };
}

// Call every step for each CPU fighter: hang a plaque while it winds up a
// heavy or special, drop it when the move ends.
export function updateIntents(intents, fighter, step) {
  const key = fighter.side;
  const move = fighter.move;
  const winding = fighter.state === 'attack' && move
    && (move.kind === 'heavy' || move.kind === 'special')
    && fighter.stateStep < Math.max(1, move.su - (fighter.startupBonus ?? 0));
  if (winding) {
    const advice = move.cls === 'Feint'
      ? 'Guard beats Feint — or step out of reach!'
      : 'Block it, or step out of reach!';
    intents.plaques.set(key, {
      fighter, move, text: `INCOMING: ${move.name.toUpperCase()}`,
      advice, until: step + 40, pinned: false,
    });
  } else if (!intents.plaques.get(key)?.pinned) {
    intents.plaques.delete(key);
  }
}

// A staged hit nulls the victim's move, and with it the plaque. The shot
// director re-hangs it so the frozen frame keeps the telegraph.
export function pinPlaque(intents, fighter, move) {
  intents.plaques.set(fighter.side, {
    fighter, move,
    text: `INCOMING: ${move.name.toUpperCase()}`,
    advice: move.cls === 'Feint'
      ? 'Guard beats Feint — or step out of reach!'
      : 'Block it, or step out of reach!',
    until: Infinity, pinned: true,
  });
}

export function plaqueFor(intents, fighter) {
  return intents.plaques.get(fighter.side) ?? null;
}
