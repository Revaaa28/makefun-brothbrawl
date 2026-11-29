// The CPU rival brain: a planner that approaches, spaces, and picks moves
// by range, with a reaction delay and a mistake rate per difficulty. On
// Hard it also reads the player's favourite move class (see habits.js) and
// answers it with the class that beats it.
import { makeRng } from '../random.js';
import { beats } from '../data/moves.js';
import { favouriteClass } from './habits.js';

export const DIFFICULTIES = {
  Easy:   { react: 26, mistake: 0.30, aggression: 0.55, name: 'Easy' },
  Normal: { react: 15, mistake: 0.15, aggression: 0.70, name: 'Normal' },
  Hard:   { react: 8,  mistake: 0.05, aggression: 0.85, name: 'Hard' },
};

export function makeBrain(def, difficulty, rngSeed = 1) {
  const params = DIFFICULTIES[difficulty] ?? DIFFICULTIES.Normal;
  return {
    def, params, rng: makeRng(rngSeed),
    plan: null, planStep: 0, thinkStep: 0, lastGap: 0,
  };
}

// Pick the best move for this gap: the longest-reach move that still
// connects, or the jab up close. Returns a move key or null.
function chooseMove(brain, f, foe) {
  const gap = Math.abs(f.x - foe.x) - 68;
  const moves = f.def.moves;
  const inRange = (m) => gap <= m.reach + 8;
  const r = brain.rng;
  if (brain.params.aggression > 0 && r() < 0.22 && f.meter >= 50 && inRange(moves.special)) return 'special';
  // A throw when nose-to-nose: it beats a guard, loses to a live attack.
  if (gap <= (moves.throw?.reach ?? 48) + 8 && r() < 0.30) return 'throw';
  if (inRange(moves.heavy) && r() < 0.45) return 'heavy';
  if (inRange(moves.upper) && foe.y > 0 && r() < 0.7) return 'upper';
  if (inRange(moves.sweep) && r() < 0.35) return 'sweep';
  if (inRange(moves.jab)) return 'jab';
  return null;
}

// One step of CPU thinking. Returns an intent in the same shape as the
// keyboard's, so the fight cannot tell a CPU from a human.
export function brainIntent(brain, f, foe, habits, playerId) {
  const rng = brain.rng;
  const params = brain.params;
  brain.thinkStep += 1;

  // Hard reads the player's habits: answer their favourite class with the
  // class that beats it, by favouring a move of that class.
  let favoured = null;
  if (params.name === 'Hard' && habits) {
    const fav = favouriteClass(habits, playerId);
    if (fav) {
      const answer = { Strike: 'Guard', Feint: 'Strike', Guard: 'Feint' }[fav];
      favoured = answer;
    }
  }

  if (brain.plan) {
    brain.planStep += 1;
    if (brain.planStep > brain.plan.ttl) brain.plan = null;
    else return planIntent(brain, f, foe);
  }
  if (brain.thinkStep < params.react) return idleIntent(f, foe);

  if (rng() < params.mistake) {
    // A mistake: walk the wrong way, or guard at nothing, for a beat.
    brain.plan = { kind: rng() < 0.5 ? 'retreat' : 'guard', ttl: 20 + Math.floor(rng() * 20) };
    brain.planStep = 0;
    return planIntent(brain, f, foe);
  }

  const gap = Math.abs(f.x - foe.x) - 68;
  const toward = foe.x > f.x ? 1 : -1;
  const move = chooseMove(brain, f, foe);
  if (move) {
    // If Hard is answering a habit, prefer a move of the answering class.
    if (favoured) {
      const favMove = Object.entries(f.def.moves)
        .find(([k, m]) => m.cls === favoured && gap <= m.reach + 8);
      if (favMove) return actionIntent(favMove[0]);
    }
    return actionIntent(move);
  }
  if (gap > 60) {
    brain.plan = { kind: 'approach', ttl: 30 + Math.floor(rng() * 40), dir: toward };
    brain.planStep = 0;
    return planIntent(brain, f, foe);
  }
  if (gap < 10 && rng() < 0.3) {
    brain.plan = { kind: 'retreat', ttl: 15 + Math.floor(rng() * 15) };
    brain.planStep = 0;
    return planIntent(brain, f, foe);
  }
  // In range, no move chosen: sometimes guard, sometimes shuffle.
  if (foe.state === 'attack' && rng() < 0.55) {
    brain.plan = { kind: 'guard', ttl: 12 + Math.floor(rng() * 14) };
    brain.planStep = 0;
    return planIntent(brain, f, foe);
  }
  return idleIntent(f, foe);
}

function idleIntent(f, foe) {
  const intent = { left: false, right: false, jump: false, guard: false, jab: false, heavy: false, sweep: false, upper: false, special: false, throw: false };
  return intent;
}

function actionIntent(key) {
  const intent = idleIntent();
  intent[key] = true;
  return intent;
}

function planIntent(brain, f, foe) {
  const intent = idleIntent();
  const toward = foe.x > f.x ? 1 : -1;
  if (brain.plan.kind === 'approach') {
    if (toward > 0) intent.right = true; else intent.left = true;
  } else if (brain.plan.kind === 'retreat') {
    if (toward > 0) intent.left = true; else intent.right = true;
  } else if (brain.plan.kind === 'guard') {
    intent.guard = true;
  }
  return intent;
}

export { beats };
