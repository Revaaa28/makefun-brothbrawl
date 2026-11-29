// The autopilot: drives a fighter with the rival brain, for demo matches
// and for the simulated ledger match. It also keeps matches from stalling:
// if nobody has landed a hit in a while, both brains are told to close in.
import { makeBrain, brainIntent, DIFFICULTIES } from '../ai/rival-brain.js';
import { emptyIntent } from '../input.js';

export function makeAutopilot(defA, defB, diffA, diffB, seed) {
  return {
    brainA: makeBrain(defA, diffA, seed),
    brainB: makeBrain(defB, diffB, seed + 101),
    lastHitStep: 0,
    seed,
  };
}

// One step of autopilot intents. `habits` is shared so Hard reads the
// (simulated) player's habits too.
export function autopilotIntents(auto, a, b, habits, step) {
  if (step - auto.lastHitStep > 600) {
    // Stall breaker: nudge both brains toward each other.
    auto.brainA.plan = { kind: 'approach', ttl: 40, dir: b.x > a.x ? 1 : -1 };
    auto.brainA.planStep = 0;
    auto.brainB.plan = { kind: 'approach', ttl: 40, dir: a.x > b.x ? 1 : -1 };
    auto.brainB.planStep = 0;
  }
  const ia = brainIntent(auto.brainA, a, b, habits, 0);
  const ib = brainIntent(auto.brainB, b, a, habits, 1);
  return [ia, ib];
}

export function noteAutopilotHit(auto, step) {
  auto.lastHitStep = step;
}

export { DIFFICULTIES, emptyIntent };
