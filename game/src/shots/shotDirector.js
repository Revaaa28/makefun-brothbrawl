// The shot director: the four recipe screenshots, composed as real game
// states with fixed seeds — a peak incident, the roster, the title with its
// campaign ladder, and a ledger from a real simulated match. Plus a cover
// variant (whip meets guard) so the stronger of the two can be picked by eye.
import { FLOOR_Y } from '../config.js';
import { makeRng } from '../random.js';
import { emptyIntent } from '../input.js';
import { fighterById } from '../data/fighters.js';
import { stageById } from '../data/stages.js';
import { makeMatch, startRound, stepRound } from '../rules/rounds.js';
import { makeFighter, stepFight, beginMove } from '../rules/combat.js';
import { pinPlaque, updateIntents } from '../ai/intents.js';
import { makeHabits, noteMove, tellLine } from '../ai/habits.js';
import { handleFeelEvent } from '../feel/feelDirector.js';
import { ageSparks, spawnStar, spawnBurst } from '../feel/sparks.js';
import { addCallout, clearCallouts } from '../feel/callouts.js';
import { makeAutopilot, autopilotIntents, noteAutopilotHit } from './autopilot.js';
import { roundStats } from '../view/ledger-screen.js';

// Drain one step's events into feel + audio + the match log.
function drainEvents(game, events) {
  for (const e of events) {
    handleFeelEvent(game.feel, e, game.audio);
    if (e.type === 'hit') {
      game.match.log.push({ type: 'hit', round: game.match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, counter: e.counter });
      if (game.auto) noteAutopilotHit(game.auto, game.match.step);
    }
    if (e.type === 'block') game.match.log.push({ type: 'block', round: game.match.round, attacker: e.attacker.def.id, victim: e.victim.def.id, move: e.move.name, chip: e.chip });
    if (e.type === 'throw') game.match.log.push({ type: 'throw', round: game.match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, combo: e.combo });
    if (e.type === 'clash') game.match.log.push({ type: 'clash', round: game.match.round });
  }
  events.length = 0;
}

function stageCover(game, seed) {
  const rng = makeRng(seed);
  void rng;
  game.newVersus('mei', 'buluk', 'bridge');
  const [a, b] = game.fighters;
  const match = game.match;
  match.round = 2;
  a.pips = 1; b.pips = 0;
  match.timerSteps = 47 * 60;
  a.x = 560; b.x = 762;
  a.hp = 68; a.displayHp = 68; a.meter = 40;
  b.hp = 34; b.displayHp = 34; b.meter = 80;
  match.phase = 'fight'; match.phaseStep = 0;
  a.combo = 2; // the staged hit reads as the third of the combo
  a.comboDamage = 23; // the two staged hits before it, same fiction as the combo count
  const slam = b.def.moves.special;
  const lash = a.def.moves.heavy;
  const events = [];
  beginMove(b, 'special', events);
  beginMove(a, 'heavy', events);
  // Step the real sim until MEI's Full Extension lands its counter.
  let landed = null;
  for (let s = 0; s < 60 && !landed; s += 1) {
    // Only the rival telegraphs: MEI is the player here, her wind-up gets
    // no plaque, or the two plaques would overlap in the middle.
    updateIntents(game.intents, b, match.step);
    stepFight(a, b, [emptyIntent(), emptyIntent()], events);
    for (const e of events) {
      if (e.type === 'hit' && e.attacker === a) landed = e;
    }
    drainEvents(game, events);
    match.step += 1;
  }
  if (!landed || !landed.counter || landed.damage !== 18) {
    game.shotError = `cover staging: expected counter 18, got ${landed ? `${landed.damage} counter=${landed.counter}` : 'no hit'}`;
    return;
  }
  // The hit nulled BULUK's move and its plaque; re-hang it for the frame.
  pinPlaque(game.intents, b, slam);
  // v4: at hero scale (1.5) BULUK's head reaches y~256 and the plaque's
  // usual hang (box y 280-338) would swallow it whole — raise the pinned
  // plaque so its box sits at y ~170-230, clear of his head, the HUD
  // above it and MEI's bun to the left.
  const pinned = game.intents.plaques.get(b.side);
  if (pinned) pinned.yOff = -110;
  // Age the burst so it reads as a burst, then a fresh impact star and a
  // second burst offset toward the victim's chest.
  ageSparks(game.feel.sparks, 9);
  const cx = (a.x + b.x) / 2;
  void cx;
  // v4: the contact point moved with the hero scale — MEI's lash now meets
  // BULUK's chest front at about (685, 385), not the old midpoint; the
  // star sits exactly there and the burst leans into his chest from it.
  spawnStar(game.feel.sparks, 685, FLOOR_Y - 227, '#fff3d6', 32);
  spawnBurst(game.feel.sparks, b.x - 45, FLOOR_Y - 195, '#ffd23c', 14, 4);
  ageSparks(game.feel.sparks, 3);
  // Re-place the narration so nothing collides: the plaque box (centred on
  // BULUK, y ~314-372) used to swallow the COUNTER! callout, and the
  // floating "3 HITS!" duplicated the HUD's combo counter at top-left.
  // COUNTER! goes left of the plaque, above MEI, in empty sky; the damage
  // number stays at the contact point.
  clearCallouts(game.feel.callouts);
  // v4 narration placement, re-derived for the hero scale: COUNTER! moves
  // up-left (at 1.5x MEI's bun reaches y~277 and the old spot struck it);
  // the damage number stays on the victim's chest; the combo total drops
  // to the open band under the contact point, between the fighters' legs,
  // so the eye runs COUNTER! -> plaque -> star/-18 -> combo total.
  addCallout(game.feel.callouts, 'COUNTER!', 420, 292, '#ff5a3c', 48);
  // The damage number sits on the victim's chest, clear of the combo
  // callout.
  addCallout(game.feel.callouts, `-${landed.damage}`, 771, FLOOR_Y - 210, '#ffe9a8', 40);
  // Combo count lives in the floating callouts only (HUD no longer draws
  // it) — with the combo's damage total, so the hit reads as a scored
  // sequence.
  addCallout(game.feel.callouts, `${a.combo} HITS! · ${a.comboDamage} DMG`, 655, FLOOR_Y - 114, '#7fd4c8', 30);
  // Keep the narration, drop nothing else; freeze the frame.
  game.frozen = true;
  game.shotReady = true;
}

function stageCoverB(game, seed) {
  void seed;
  game.newVersus('mei', 'buluk', 'bridge');
  const [a, b] = game.fighters;
  const match = game.match;
  match.round = 2;
  a.pips = 1; b.pips = 0;
  match.timerSteps = 47 * 60;
  a.x = 560; b.x = 762;
  a.hp = 68; a.displayHp = 68; a.meter = 60;
  b.hp = 39; b.displayHp = 39; b.meter = 80;
  match.phase = 'fight'; match.phaseStep = 0;
  b.state = 'guard'; b.stateStep = 0;
  const events = [];
  beginMove(a, 'special', events);
  const guardIntent = { left: false, right: false, jump: false, guard: true, jab: false, heavy: false, sweep: false, upper: false, special: false };
  let blocked = null;
  for (let s = 0; s < 60 && !blocked; s += 1) {
    // BULUK holds the guard for the whole wind-up via a held guard intent.
    stepFight(a, b, [emptyIntent(), guardIntent], events);
    for (const e of events) {
      if (e.type === 'block' && e.attacker === a) blocked = e;
    }
    drainEvents(game, events);
    match.step += 1;
  }
  if (!blocked) {
    game.shotError = 'coverb staging: no block landed';
    return;
  }
  // One narration, not three: clear the feel handler's BLOCKED/chip lines
  // and write the block as a single two-line callout.
  clearCallouts(game.feel.callouts);
  const cx = (a.x + b.x) / 2;
  addCallout(game.feel.callouts, 'FEINT BITES!', cx, FLOOR_Y - 250, '#ffd23c', 36);
  addCallout(game.feel.callouts, `BLOCKED · chip -${blocked.chip}`, cx, FLOOR_Y - 206, '#7ec8ff', 26);
  ageSparks(game.feel.sparks, 6);
  spawnStar(game.feel.sparks, cx, FLOOR_Y - 150, '#7ec8ff', 22);
  ageSparks(game.feel.sparks, 2);
  game.frozen = true;
  game.shotReady = true;
}

function stageRoster(game, seed) {
  void seed;
  game.screen = 'select';
  game.ui.modeLabel = 'VERSUS — 2 PLAYERS';
  game.ui.stageIndex = 1; // Lantern Bridge
  game.ui.p1Cursor = 2; game.ui.p2Cursor = 0; // MEI, BULUK
  game.ui.p1Locked = 2; game.ui.p2Locked = 0;
  game.shotReady = true;
}

function stageTitle(game, seed) {
  void seed;
  // The title shot keeps the title menu + campaign ladder, but stages them
  // over a live block freeze: BULUK's Cauldron Swing meets MEI's guard.
  // The pair sits in the clear centre gap between the menu and the ladder
  // so the guard arc, the chip floater and the contact sparks are never
  // behind a panel; the fighters' bodies read through the translucent UI.
  game.newVersus('mei', 'buluk', 'bridge');
  const [a, b] = game.fighters; // a = MEI (defender), b = BULUK (attacker)
  const match = game.match;
  match.round = 1;
  a.pips = 0; b.pips = 0;
  match.timerSteps = 99 * 60;
  a.x = 470; b.x = 640;
  a.hp = 100; a.displayHp = 100; a.meter = 20;
  b.hp = 112; b.displayHp = 112; b.meter = 80;
  match.phase = 'fight'; match.phaseStep = 0;
  const events = [];
  beginMove(b, 'heavy', events);
  const guardIntent = { left: false, right: false, jump: false, guard: true, jab: false, heavy: false, sweep: false, upper: false, special: false, throw: false };
  let blocked = null;
  for (let s = 0; s < 60 && !blocked; s += 1) {
    stepFight(a, b, [guardIntent, emptyIntent()], events);
    for (const e of events) {
      if (e.type === 'block' && e.attacker === b) blocked = e;
    }
    drainEvents(game, events);
    match.step += 1;
  }
  if (!blocked) {
    game.shotError = 'title staging: no block landed';
    return;
  }
  // Step a few more with the guard held: the attacker sinks into recovery
  // — the punish window — while the defender is still in blockstun/guard.
  for (let s = 0; s < 6; s += 1) {
    stepFight(a, b, [guardIntent, emptyIntent()], events);
    drainEvents(game, events);
    match.step += 1;
  }
  // One narration, not three: clear the feel handler's BLOCKED/chip lines
  // and write the block as a single pair of callouts.
  // v3: the block is the dominant element now — bigger star + burst, and
  // callouts upsized (42/32) so BLOCKED + the chip number read in under
  // 2 seconds at contact size. A second burst leans toward MEI's guard.
  clearCallouts(game.feel.callouts);
  const cx = (a.x + b.x) / 2;
  spawnStar(game.feel.sparks, cx, FLOOR_Y - 150, '#7ec8ff', 36);
  spawnBurst(game.feel.sparks, cx, FLOOR_Y - 150, '#7ec8ff', 14, 5);
  spawnBurst(game.feel.sparks, a.x + 40, FLOOR_Y - 150, '#9ed8ff', 8, 3);
  ageSparks(game.feel.sparks, 4);
  addCallout(game.feel.callouts, 'BLOCKED! · PUNISH!', 640, 188, '#7ec8ff', 36);
  addCallout(game.feel.callouts, `chip -${blocked.chip}`, cx, FLOOR_Y - 200, '#ffe9a8', 32);
  game.ui.menuIndex = 2; // CAMPAIGN highlighted
  game.ui.difficulty = 'Normal';
  game.ui.campaignRung = 2; // CILI, MEI beaten; KUKUS next; BULUK locked
  game.ui.blessings = ['Extra Broth'];
  game.titleFight = true;
  game.screen = 'title';
  game.frozen = true;
  game.shotReady = true;
}

function stageLedger(game, seed) {
  // A real simulated match: MEI on Easy autopilot vs KUKUS on Hard, on the
  // Rooftop Cauldron, stepped until a winner is declared.
  const rng = makeRng(seed);
  void rng;
  game.newVersus('mei', 'kukus', 'rooftop', { mode: 'demo' });
  const [a, b] = game.fighters;
  const match = game.match;
  match.phase = 'fight'; match.phaseStep = 0;
  game.auto = makeAutopilot(a.def, b.def, 'Easy', 'Hard', seed);
  game.habits = makeHabits();
  const prevMove = [null, null];
  let biggest = null;
  let steps = 0;
  const events = [];
  while (match.phase !== 'matchEnd' && steps < 40000) {
    const [ia, ib] = autopilotIntents(game.auto, a, b, game.habits, match.step);
    // Note moves for the habit tracker (both sides, as if both were players).
    const curMove = [a.moveKey, b.moveKey];
    for (let i = 0; i < 2; i += 1) {
      if (curMove[i] && curMove[i] !== prevMove[i]) {
        const mv = (i === 0 ? a : b).def.moves[curMove[i]];
        noteMove(game.habits, i, mv.cls);
      }
      prevMove[i] = curMove[i];
    }
    stepRound(match, a, b, [ia, ib], (x, y, ins, ev) => stepFight(x, y, ins, ev), events);
    for (const e of events) {
      if (e.type === 'hit') {
        if (!biggest || e.damage > biggest.damage) {
          biggest = { round: match.round, attacker: e.attacker.def.name, move: e.move.name, damage: e.damage, counter: e.counter };
        }
        match.log.push({ type: 'hit', round: match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, counter: e.counter });
        noteAutopilotHit(game.auto, match.step);
      }
      if (e.type === 'throw') {
        match.log.push({ type: 'throw', round: match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, combo: e.combo });
        noteAutopilotHit(game.auto, match.step);
      }
      if (e.type === 'block') {
        match.log.push({ type: 'block', round: match.round, attacker: e.attacker.def.id, victim: e.victim.def.id, move: e.move.name, chip: e.chip });
      }
      if (e.type === 'clash') match.log.push({ type: 'clash', round: match.round });
    }
    events.length = 0;
    steps += 1;
  }
  if (match.phase !== 'matchEnd') {
    game.shotError = `ledger sim: no winner in ${steps} steps`;
    return;
  }
  const winner = match.winner;
  const loser = match.loser;
  const loserSide = loser === a ? 0 : 1;
  const turning = biggest
    ? `Round ${biggest.round}: ${biggest.attacker}'s ${biggest.move} for ${biggest.damage}${biggest.counter ? ' — a counter read' : ''}`
    : 'No single blow decided it — pressure did.';
  game.ledger = {
    winner, loser, rounds: match.round,
    turningPoint: turning,
    tell: tellLine(game.habits, loserSide),
    roundStats: roundStats(game.match.log, winner.def.id),
    footer: 'F — REMATCH · T — TITLE',
  };
  game.screen = 'ledger';
  game.frozen = true;
  game.shotReady = true;
}

export function buildShot(game, name, seed) {
  game.shotError = null;
  game.shotReady = false;
  game.frozen = false;
  game.titleFight = false;
  if (name === 'cover') stageCover(game, seed);
  else if (name === 'coverb') stageCoverB(game, seed);
  else if (name === 'roster') stageRoster(game, seed);
  else if (name === 'title') stageTitle(game, seed);
  else if (name === 'ledger') stageLedger(game, seed);
  else game.shotError = `unknown shot ${name}`;
  if (!game.shotReady && !game.shotError) game.shotError = `shot ${name} never became ready`;
}

export { fighterById, stageById, makeMatch, startRound };
