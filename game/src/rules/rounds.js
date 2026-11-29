// Rounds: best-of-3, a 99-second timer, KO or timeout decisions, and the
// sudden-death note when a timeout lands on equal health.
import { ROUND_SECONDS, ROUNDS_TO_WIN, STEPS_PER_SECOND } from '../config.js';
import { resetFighterForRound } from './combat.js';

export function makeMatch(defA, defB, stage, opts = {}) {
  const match = {
    defA, defB, stage,
    round: 1, phase: 'intro', phaseStep: 0,
    timerSteps: ROUND_SECONDS * STEPS_PER_SECOND,
    suddenDeath: false, winner: null, loser: null,
    log: [], events: [],
    mode: opts.mode ?? 'versus',
    difficulty: opts.difficulty ?? 'Normal',
    campaign: opts.campaign ?? null,
    step: 0,
  };
  return match;
}

export function startRound(match, a, b) {
  resetFighterForRound(a, 430);
  resetFighterForRound(b, 850);
  match.timerSteps = ROUND_SECONDS * STEPS_PER_SECOND;
  match.suddenDeath = false;
  match.phase = 'intro';
  match.phaseStep = 0;
  match.events.push({ type: 'roundStart', round: match.round });
}

function decideTimeout(match, a, b) {
  if (a.hp === b.hp && !match.suddenDeath) {
    match.suddenDeath = true;
    match.timerSteps = 20 * STEPS_PER_SECOND;
    match.phase = 'fight';
    match.events.push({ type: 'suddenDeath' });
    return null;
  }
  if (a.hp === b.hp) return a.stats.damageDealt >= b.stats.damageDealt ? a : b;
  return a.hp > b.hp ? a : b;
}

function endRound(match, a, b, winner, reason) {
  const loser = winner === a ? b : a;
  winner.pips += 1;
  loser.state = 'ko'; loser.ko = true; loser.stateStep = 0;
  winner.state = 'win'; winner.stateStep = 0;
  match.roundWinner = winner;
  match.phase = 'roundEnd';
  match.phaseStep = 0;
  match.events.push({ type: 'roundEnd', round: match.round, winner, loser, reason });
  match.log.push({
    round: match.round, winner: winner.def.id, reason,
    hpLeft: winner.hp, damage: winner.stats.damageDealt,
  });
  if (winner.pips >= ROUNDS_TO_WIN) {
    match.phase = 'matchEnd';
    match.phaseStep = 0;
    match.winner = winner; match.loser = loser;
    match.events.push({ type: 'matchEnd', winner, loser });
  }
}

// Step the round state machine around the fight step the caller already ran.
// `stepped` is the fight step function the caller passes in.
export function stepRound(match, a, b, inputs, stepFightFn, events) {
  match.step += 1;
  match.phaseStep += 1;
  if (match.phase === 'intro') {
    if (match.phaseStep >= 75) { match.phase = 'fight'; match.phaseStep = 0; }
    return;
  }
  if (match.phase === 'fight') {
    stepFightFn(a, b, inputs, events);
    if (a.ko || b.ko) {
      const winner = a.ko ? b : a;
      endRound(match, a, b, winner, 'KO');
      return;
    }
    match.timerSteps -= 1;
    if (match.timerSteps <= 0) {
      const winner = decideTimeout(match, a, b);
      if (winner) endRound(match, a, b, winner, match.suddenDeath ? 'Sudden death' : 'Time');
    }
    return;
  }
  if (match.phase === 'roundEnd') {
    // Loser stays down; the winner idles. A short beat, then the next round.
    if (match.phaseStep >= 110) {
      match.round += 1;
      startRound(match, a, b);
    }
    return;
  }
  // matchEnd: frozen until the caller moves on.
}

export { ROUND_SECONDS, ROUNDS_TO_WIN };
