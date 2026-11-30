// BROTHBRAWL — boot, state machine, fixed-step loop, render dispatch.
// Screens: title → select → fight → ledger, plus codex and blessings.
// Shot mode (?shot=<name>&seed=<n>) stages a composed scene and freezes it
// for the screenshot; window.__game is the playtest handle.
import { VIEW_W, VIEW_H, FLOOR_Y, STEPS_PER_SECOND } from './config.js';
import { makeRng, pick } from './random.js';
import { Keyboard, P1_KEYS, P2_KEYS, emptyIntent } from './input.js';
import { FIGHTERS, fighterById } from './data/fighters.js';
import { STAGES, stageById } from './data/stages.js';
import { RIVALS, rivalAt } from './data/rivals.js';
import { pickBlessings } from './data/blessings.js';
import { makeFighter, stepFight } from './rules/combat.js';
import { makeMatch, startRound, stepRound } from './rules/rounds.js';
import { makeBrain, brainIntent, DIFFICULTIES } from './ai/rival-brain.js';
import { makeIntents, updateIntents, plaqueFor } from './ai/intents.js';
import { makeHabits, noteMove, noteGuard, tellLine } from './ai/habits.js';
import { makeHitstop, isFrozen, tickHitstop } from './feel/hitstop.js';
import { makeShake, shakeOffset, tickShake, addShake } from './feel/shake.js';
import { makeSparks, stepSparks, drawSparks, drawBlockEcho } from './feel/sparks.js';
import { makeCallouts, stepCallouts, drawCallouts } from './feel/callouts.js';
import { handleFeelEvent } from './feel/feelDirector.js';
import { drawStage } from './view/arena.js';
import { drawFighter } from './view/fighters-art.js';
import { drawHud, drawPlaque, drawBanner } from './view/hud.js';
import { drawTitleScreen, MENU_ITEMS, DIFFS } from './view/title-screen.js';
import { drawSelectScreen } from './view/select-screen.js';
import { drawLedgerScreen, roundStats, drawKoStrips } from './view/ledger-screen.js';
import { drawCodexScreen } from './view/codex-screen.js';
import { drawBlessingScreen } from './view/blessing-screen.js';
import { makeSynth, synthApi } from './audio/synth.js';
import { makeAutopilot, autopilotIntents, noteAutopilotHit } from './shots/autopilot.js';
import { buildShot } from './shots/shotDirector.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'title',
  step: 0,
  frozen: false,
  shotReady: false,
  shotError: null,
  shotMode: null,
  ui: {
    menuIndex: 0, difficulty: 'Normal', campaignRung: 0, blessings: [],
    p1Cursor: 0, p2Cursor: 1, p1Locked: null, p2Locked: null,
    stageIndex: 1, modeLabel: 'VERSUS — 2 PLAYERS', mode: 'versus',
    blessingChoices: [], blessingCursor: 0,
  },
  fighters: null,
  match: null,
  auto: null,
  ledger: null,
  campaign: null,
  feel: null,
  intents: makeIntents(),
  habits: makeHabits(),
  keyboard: new Keyboard(),
  synth: makeSynth(),
  audio: null,
  rng: makeRng(20261129),
};

game.audio = synthApi(game.synth);

function freshFeel() {
  game.feel = {
    hitstop: makeHitstop(),
    shake: makeShake(),
    sparks: makeSparks(),
    callouts: makeCallouts(),
  };
}
freshFeel();

function applyBlessings(f, mods) {
  if (!mods) return;
  if (mods.maxHpBonus) { f.maxHp += mods.maxHpBonus; f.hp = f.maxHp; f.displayHp = f.maxHp; }
  if (mods.meterStart) f.meterStart = mods.meterStart;
  if (mods.dmgBonus) f.dmgBonus = mods.dmgBonus;
  if (mods.walkMult) f.walkMult = mods.walkMult;
  if (mods.defense) f.defense = mods.defense;
  if (mods.startupBonus) f.startupBonus = mods.startupBonus;
}

game.newVersus = function (defAId, defBId, stageId, opts = {}) {
  const defA = fighterById(defAId);
  const defB = fighterById(defBId);
  const a = makeFighter(defA, 0, 430);
  const b = makeFighter(defB, 1, 850);
  // Mirror matches: side 2 is tinted dark with a blue name tag.
  if (defAId === defBId) b.mirror = true;
  if (opts.playerMods) applyBlessings(a, opts.playerMods);
  if (opts.rivalMods) applyBlessings(b, opts.rivalMods);
  game.fighters = [a, b];
  game.match = makeMatch(defA, defB, stageById(stageId), {
    mode: opts.mode ?? 'versus',
    difficulty: opts.difficulty ?? 'Normal',
    campaign: opts.campaign ?? null,
  });
  game.habits = makeHabits();
  game.intents = makeIntents();
  freshFeel();
  game.auto = null;
  game.ledger = null;
  startRound(game.match, a, b);
  game.screen = 'fight';
  game.frozen = false;
  return game.match;
};

function startCpuMatch() {
  const defA = FIGHTERS[game.ui.p1Locked];
  const defB = FIGHTERS[game.ui.p2Locked ?? game.ui.p2Cursor];
  game.newVersus(defA.id, defB.id, STAGES[game.ui.stageIndex].id, {
    mode: 'cpu', difficulty: game.ui.difficulty,
  });
  game.brainB = makeBrain(defB, game.ui.difficulty, 7);
  game.audio.gong();
}

function startVersusMatch() {
  const defA = FIGHTERS[game.ui.p1Locked];
  const defB = FIGHTERS[game.ui.p2Locked];
  game.newVersus(defA.id, defB.id, STAGES[game.ui.stageIndex].id, { mode: 'versus' });
  game.audio.gong();
}

function startCampaignFight() {
  const rung = game.ui.campaignRung;
  const rival = rivalAt(rung);
  const diff = rung === 0 ? 'Easy' : rung === 1 ? 'Normal' : 'Hard';
  const stage = STAGES[rung % STAGES.length];
  game.campaign = {
    rung, playerMods: game.campaign?.playerMods ?? {},
    playerDef: FIGHTERS[game.ui.p1Locked ?? game.ui.p1Cursor],
  };
  game.newVersus(game.campaign.playerDef.id, rival.fighterId, stage.id, {
    mode: 'campaign', difficulty: diff, campaign: { rung, rival: rival.name },
    playerMods: game.campaign.playerMods,
  });
  game.brainB = makeBrain(rival.def, diff, 100 + rung);
  game.audio.gong();
}

function startDemo() {
  const rng = makeRng(Date.now() % 100000);
  const defA = pick(rng, FIGHTERS);
  let defB = pick(rng, FIGHTERS);
  if (defB.id === defA.id) defB = FIGHTERS[(FIGHTERS.indexOf(defA) + 1) % FIGHTERS.length];
  game.newVersus(defA.id, defB.id, STAGES[Math.floor(rng() * STAGES.length)].id, { mode: 'demo' });
  game.auto = makeAutopilot(defA, defB, 'Normal', 'Hard', 42);
  game.audio.gong();
}

function buildLedger() {
  const match = game.match;
  const [a, b] = game.fighters;
  const winner = match.winner;
  const loser = match.loser;
  const loserSide = loser === a ? 0 : 1;
  let biggest = null;
  for (const e of match.log) {
    if (e.type === 'hit' && (!biggest || e.damage > biggest.damage)) biggest = e;
  }
  const turning = biggest
    ? `Round ${biggest.round}: ${biggest.attacker.toUpperCase()}'s ${biggest.move} for ${biggest.damage}${biggest.counter ? ' — a counter read' : ''}`
    : 'No single blow decided it — pressure did.';
  let footer = 'F — REMATCH · T — TITLE';
  if (game.match.mode === 'campaign') {
    if (winner === a) {
      footer = game.ui.campaignRung >= RIVALS.length - 1
        ? 'CAMPAIGN COMPLETE — THE CAULDRON IS YOURS · T — TITLE'
        : 'RIVAL BEATEN — A BLESSING AWAITS · F — TAKE IT';
    }
  }
  game.ledger = {
    winner, loser, rounds: match.round,
    turningPoint: turning,
    tell: tellLine(game.habits, loserSide),
    roundStats: roundStats(match.log, match.winner.def.id),
    footer,
  };
  game.screen = 'ledger';
}

// ---- input: one fixed step of the current screen ----
function stepTitle() {
  const kb = game.keyboard;
  const ui = game.ui;
  if (kb.wasPressed('KeyW') || kb.wasPressed('ArrowUp')) { ui.menuIndex = (ui.menuIndex + MENU_ITEMS.length - 1) % MENU_ITEMS.length; game.audio.blip(); }
  if (kb.wasPressed('KeyS') || kb.wasPressed('ArrowDown')) { ui.menuIndex = (ui.menuIndex + 1) % MENU_ITEMS.length; game.audio.blip(); }
  if (kb.wasPressed('KeyA') || kb.wasPressed('ArrowLeft')) {
    const i = DIFFS.indexOf(ui.difficulty);
    ui.difficulty = DIFFS[(i + DIFFS.length - 1) % DIFFS.length];
  }
  if (kb.wasPressed('KeyD') || kb.wasPressed('ArrowRight')) {
    const i = DIFFS.indexOf(ui.difficulty);
    ui.difficulty = DIFFS[(i + 1) % DIFFS.length];
  }
  if (kb.wasPressed('KeyF') || kb.wasPressed('Enter')) {
    game.audio.unlock();
    game.audio.blip();
    const item = ui.menuIndex;
    if (item === 0) { ui.mode = 'versus'; ui.modeLabel = 'VERSUS — 2 PLAYERS'; ui.p1Locked = null; ui.p2Locked = null; game.screen = 'select'; }
    else if (item === 1) { ui.mode = 'cpu'; ui.modeLabel = `CPU VERSUS — ${ui.difficulty}`; ui.p1Locked = null; ui.p2Locked = null; game.screen = 'select'; }
    else if (item === 2) { ui.mode = 'campaign'; ui.modeLabel = 'CAMPAIGN'; ui.p1Locked = null; ui.p2Locked = rivalAt(ui.campaignRung).fighterId ? FIGHTERS.findIndex((f) => f.id === rivalAt(ui.campaignRung).fighterId) : null; game.screen = 'select'; }
    else { game.screen = 'codex'; }
    game.keyboard.clearPressed();
  }
  if (kb.wasPressed('KeyM')) startDemo();
}

function stepSelect() {
  const kb = game.keyboard;
  const ui = game.ui;
  const move = (who, dir) => {
    if (who === 0 && ui.p1Locked === null) ui.p1Cursor = (ui.p1Cursor + 4 + dir) % 4;
    if (who === 1 && ui.p2Locked === null) ui.p2Cursor = (ui.p2Cursor + 4 + dir) % 4;
  };
  if (kb.wasPressed('KeyA')) move(0, -1);
  if (kb.wasPressed('KeyD')) move(0, 1);
  if (kb.wasPressed('ArrowLeft')) move(1, -1);
  if (kb.wasPressed('ArrowRight')) move(1, 1);
  if (kb.wasPressed('KeyW')) ui.stageIndex = (ui.stageIndex + STAGES.length - 1) % STAGES.length;
  if (kb.wasPressed('KeyS')) ui.stageIndex = (ui.stageIndex + 1) % STAGES.length;
  if (kb.wasPressed('KeyF') && ui.p1Locked === null) { ui.p1Locked = ui.p1Cursor; game.audio.blip(); }
  if (kb.wasPressed('KeyK') && ui.p2Locked === null && ui.mode !== 'campaign') { ui.p2Locked = ui.p2Cursor; game.audio.blip(); }
  if (kb.wasPressed('Escape')) { game.screen = 'title'; game.keyboard.clearPressed(); return; }
  const bothLocked = ui.p1Locked !== null && (ui.p2Locked !== null || ui.mode === 'cpu' || ui.mode === 'campaign');
  if (bothLocked) {
    game.keyboard.clearPressed();
    if (ui.mode === 'versus') startVersusMatch();
    else if (ui.mode === 'cpu') {
      if (ui.p2Locked === null) ui.p2Locked = Math.floor(game.rng() * 4);
      startCpuMatch();
    } else if (ui.mode === 'campaign') startCampaignFight();
  }
  // CPU mode: the rival auto-locks a moment after P1 locks.
  if (ui.mode === 'cpu' && ui.p1Locked !== null && ui.p2Locked === null) {
    ui.p2Locked = Math.floor(game.rng() * 4);
  }
}

function stepCodex() {
  if (game.keyboard.wasPressed('Escape') || game.keyboard.wasPressed('KeyF')) {
    game.screen = 'title';
    game.keyboard.clearPressed();
  }
}

function stepBlessing() {
  const kb = game.keyboard;
  const ui = game.ui;
  if (kb.wasPressed('KeyA') || kb.wasPressed('ArrowLeft')) ui.blessingCursor = (ui.blessingCursor + 2) % 3;
  if (kb.wasPressed('KeyD') || kb.wasPressed('ArrowRight')) ui.blessingCursor = (ui.blessingCursor + 1) % 3;
  const pickIdx = kb.wasPressed('Digit1') ? 0 : kb.wasPressed('Digit2') ? 1 : kb.wasPressed('Digit3') ? 2 : kb.wasPressed('KeyF') ? ui.blessingCursor : -1;
  if (pickIdx >= 0) {
    const b = ui.blessingChoices[pickIdx];
    const mods = game.campaign.playerMods;
    if (b.id === 'broth') mods.maxHpBonus = (mods.maxHpBonus ?? 0) + 12;
    if (b.id === 'ember') mods.meterStart = 50;
    if (b.id === 'sharp') mods.dmgBonus = (mods.dmgBonus ?? 0) + 2;
    if (b.id === 'steady') mods.walkMult = (mods.walkMult ?? 1) * 1.15;
    if (b.id === 'thick') mods.defense = (mods.defense ?? 1) * 0.85;
    if (b.id === 'quick') mods.startupBonus = (mods.startupBonus ?? 0) + 1;
    game.ui.blessings = [...game.ui.blessings, b.name];
    game.ui.campaignRung += 1;
    game.screen = 'title';
    game.keyboard.clearPressed();
  }
}

function stepLedger() {
  const kb = game.keyboard;
  if (kb.wasPressed('KeyF')) {
    game.keyboard.clearPressed();
    const mode = game.match.mode;
    if (mode === 'campaign' && game.match.winner === game.fighters[0] && game.ui.campaignRung < RIVALS.length - 1) {
      game.ui.blessingChoices = pickBlessings(game.rng, 3);
      game.ui.blessingCursor = 0;
      game.screen = 'blessing';
    } else if (mode === 'demo') startDemo();
    else if (mode === 'campaign') startCampaignFight();
    else if (mode === 'cpu') startCpuMatch();
    else startVersusMatch();
  }
  if (kb.wasPressed('KeyT') || kb.wasPressed('Escape')) {
    game.screen = 'title';
    game.keyboard.clearPressed();
  }
}

function stepFightScreen() {
  const kb = game.keyboard;
  const [a, b] = game.fighters;
  const match = game.match;
  const events = [];

  // Inputs: humans from the keyboard, CPU from its brain, demo from both.
  let i1 = emptyIntent();
  let i2 = emptyIntent();
  if (match.mode === 'demo' && game.auto) {
    [i1, i2] = autopilotIntents(game.auto, a, b, game.habits, match.step);
  } else {
    i1 = kb.stepIntent(P1_KEYS);
    if (match.mode === 'cpu' && game.brainB) {
      i2 = brainIntent(game.brainB, b, a, game.habits, 0);
    } else if (match.mode === 'campaign' && game.brainB) {
      i2 = brainIntent(game.brainB, b, a, game.habits, 0);
    } else {
      i2 = kb.stepIntent(P2_KEYS);
    }
  }

  // Habits: note every move a fighter starts, and every guard.
  const prevA = a.moveKey; const prevB = b.moveKey;
  stepRound(match, a, b, [i1, i2], stepFight, events);
  if (a.moveKey && a.moveKey !== prevA) noteMove(game.habits, 0, a.move.cls);
  if (b.moveKey && b.moveKey !== prevB) noteMove(game.habits, 1, b.move.cls);
  if (i1.guard && a.state === 'guard' && a.stateStep === 0) noteGuard(game.habits, 0);
  if (i2.guard && b.state === 'guard' && b.stateStep === 0) noteGuard(game.habits, 1);

  // Intents: CPU rivals telegraph their heavies and specials.
  if (match.mode === 'cpu' || match.mode === 'campaign' || match.mode === 'demo') {
    updateIntents(game.intents, b, match.step);
    if (match.mode === 'demo') updateIntents(game.intents, a, match.step);
  }

  // Feel: every event through the director, then into the log.
  for (const e of events) {
    handleFeelEvent(game.feel, e, game.audio);
    if (e.type === 'hit') {
      match.log.push({ type: 'hit', round: match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, counter: e.counter });
      if (game.auto) noteAutopilotHit(game.auto, match.step);
    }
    if (e.type === 'block') match.log.push({ type: 'block', round: match.round, attacker: e.attacker.def.id, victim: e.victim.def.id, move: e.move.name, chip: e.chip });
    if (e.type === 'throw') {
      match.log.push({ type: 'throw', round: match.round, attacker: e.attacker.def.id, move: e.move.name, damage: e.damage, combo: e.combo });
      if (game.auto) noteAutopilotHit(game.auto, match.step);
    }
    if (e.type === 'clash') match.log.push({ type: 'clash', round: match.round });
  }

  // To the ledger once the match has sat on its ending for a beat.
  if (match.phase === 'matchEnd' && match.phaseStep >= 90) buildLedger();
}

// ---- the fixed-step loop ----
let last = 0;
let acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!last) last = ts;
  let dt = ts - last;
  last = ts;
  if (dt > 250) dt = 250;
  acc += dt;
  const stepMs = 1000 / STEPS_PER_SECOND;
  let n = 0;
  while (acc >= stepMs && n < 5) {
    acc -= stepMs;
    n += 1;
    if (!game.frozen) stepGame();
  }
  render();
}

function stepGame() {
  game.step += 1;
  if (game.screen === 'title') stepTitle();
  else if (game.screen === 'select') stepSelect();
  else if (game.screen === 'codex') stepCodex();
  else if (game.screen === 'blessing') stepBlessing();
  else if (game.screen === 'ledger') stepLedger();
  else if (game.screen === 'fight') {
    if (isFrozen(game.feel.hitstop)) { tickHitstop(game.feel.hitstop); return; }
    stepFightScreen();
  }
  // Feel state always ages with the render steps.
  stepSparks(game.feel.sparks);
  stepCallouts(game.feel.callouts);
  tickShake(game.feel.shake);
}

// ---- render ----
function render() {
  const s = game.step;
  ctx.save();
  const shakeRng = makeRng(s * 7919 + 13);
  const off = game.screen === 'fight' ? shakeOffset(game.feel.shake, shakeRng) : { x: 0, y: 0 };
  ctx.translate(off.x, off.y);

  if (game.screen === 'title') {
    if (game.titleFight && game.fighters && game.match) {
      // The title shot's live block freeze: the fight scene behind the
      // translucent title UI.
      const [a, b] = game.fighters;
      drawStage(ctx, game.match.stage, s, 5);
      drawFighter(ctx, a, { step: s, scale: 1.15 });
      drawFighter(ctx, b, { step: s, scale: 1.15 });
      drawSparks(ctx, game.feel.sparks);
      drawTitleScreen(ctx, game.ui, s, { backdrop: true });
      // v3: the block echo sits above the panels — glow + star at the
      // contact point, so BLOCKED reads in under 2 seconds at contact size.
      drawBlockEcho(ctx, (a.x + b.x) / 2, FLOOR_Y - 150);
      // The narration floats above the UI, or the translucent panels dim it.
      drawCallouts(ctx, game.feel.callouts);
    } else {
      drawStage(ctx, stageById(STAGES[1].id), s, 5);
      drawTitleScreen(ctx, game.ui, s);
    }
  } else if (game.screen === 'select') {
    drawSelectScreen(ctx, game.ui, s);
  } else if (game.screen === 'codex') {
    drawCodexScreen(ctx, game.ui, s);
  } else if (game.screen === 'blessing') {
    drawBlessingScreen(ctx, game.ui, s);
  } else if (game.screen === 'ledger' && game.ledger) {
    drawLedgerScreen(ctx, game.ledger, s);
  } else if (game.screen === 'fight' && game.fighters && game.match) {
    const [a, b] = game.fighters;
    const match = game.match;
    // v4 cover shot only: the stage goes quiet (no banners, crowd, steam
    // or second lantern row) and the fighters grow to hero scale — the
    // combat state is the only loud thing in the frame. Live play and
    // every other shot keep the dressed stage at 1.15.
    const hero = game.shotMode === 'cover';
    drawStage(ctx, match.stage, s, 3, { quiet: hero });
    // Projectiles under the fighters.
    for (const f of [a, b]) {
      for (const p of f.projectiles) {
        ctx.fillStyle = '#e8f4ff';
        ctx.beginPath();
        ctx.arc(p.x, FLOOR_Y - 150, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(232,244,255,0.5)';
        ctx.beginPath();
        ctx.arc(p.x, FLOOR_Y - 150, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFighter(ctx, a, { step: s, scale: hero ? 1.5 : 1.15 });
    drawFighter(ctx, b, { step: s, scale: hero ? 1.5 : 1.15 });
    drawSparks(ctx, game.feel.sparks);
    // v5 block shot: the echo glow rides above the sparks, the way the
    // title shot lifts its block out of the panels — here it lifts the
    // guard contact out of the busy stage.
    if (game.blockEchoAt) drawBlockEcho(ctx, game.blockEchoAt.x, game.blockEchoAt.y);
    drawCallouts(ctx, game.feel.callouts);
    drawHud(ctx, a, b, match, s);
    const pa = plaqueFor(game.intents, a);
    const pb = plaqueFor(game.intents, b);
    if (pa) drawPlaque(ctx, pa, s);
    if (pb) drawPlaque(ctx, pb, s);
    if (match.phase === 'intro') {
      if (match.phaseStep < 40) drawBanner(ctx, `ROUND ${match.round}`, 'First to 2 rounds takes the cauldron', s);
      else drawBanner(ctx, 'FIGHT!', '', s);
    } else if (match.phase === 'roundEnd' && match.phaseStep < 60) {
      drawBanner(ctx, 'K.O.', `${match.roundWinner.def.name} takes round ${match.round}`, s);
    }
    // v5 K.O. shot: the match-end frame carries its own banner plus the
    // ledger's proof strips along the bottom — the result as a fight
    // frame, not a screen.
    if (game.koShot && game.ledger) {
      drawBanner(ctx, 'K.O.', `${game.ledger.winner.def.name} TAKES THE CAULDRON`, s);
      drawKoStrips(ctx, game.ledger);
    }
  }
  ctx.restore();
}

// ---- boot ----
game.keyboard.attach();
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  game.audio.unlock();
});

// The playtest handle: state a driver can read without touching the DOM.
window.__game = {
  get screen() { return game.screen; },
  get step() { return game.step; },
  get shotReady() { return game.shotReady; },
  get shotError() { return game.shotError; },
  get match() { return game.match; },
  get fighters() { return game.fighters; },
  get ui() { return game.ui; },
  get ledger() { return game.ledger; },
  state() {
    const m = game.match;
    const [a, b] = game.fighters ?? [null, null];
    return {
      screen: game.screen,
      phase: m?.phase ?? null,
      round: m?.round ?? null,
      timer: m ? Math.ceil(m.timerSteps / 60) : null,
      a: a ? { id: a.def.id, x: Math.round(a.x), hp: a.hp, state: a.state, move: a.moveKey ?? null, pips: a.pips, meter: Math.round(a.meter) } : null,
      b: b ? { id: b.def.id, x: Math.round(b.x), hp: b.hp, state: b.state, move: b.moveKey ?? null, pips: b.pips, meter: Math.round(b.meter), mirror: !!b.mirror } : null,
      winner: m?.winner?.def.id ?? null,
      log: m?.log.length ?? 0,
      shotReady: game.shotReady,
      shotError: game.shotError,
    };
  },
};

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  game.shotMode = shotName;
  const seed = Number(params.get('seed') ?? '1');
  buildShot(game, shotName, seed);
  render();
  window.__shotReady = game.shotReady;
  if (game.shotError) console.error('shot error:', game.shotError);
} else {
  requestAnimationFrame(frame);
}
