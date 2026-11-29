// Combat: the fixed-step fight. One fighter state per side, hitboxes measured
// in px, and every consequential moment pushed as an event the feel director
// and the match log can read. Nothing here draws anything.
import {
  ARENA_LEFT, ARENA_RIGHT, BODY_HALF, CHIP, COUNTER_MULT, SPECIAL_COST,
  METER_GAIN_DEALT, METER_GAIN_TAKEN, STEPS_PER_SECOND,
} from '../config.js';
import { beats, chipFor } from '../data/moves.js';
import { resolveWheelClash } from './clash.js';

export function makeFighter(def, side, x) {
  return {
    def, side, x, y: 0, vx: 0, vy: 0,
    hp: def.hp, maxHp: def.hp, displayHp: def.hp,
    meter: 0, facing: side === 0 ? 1 : -1,
    state: 'idle', stateStep: 0, move: null, moveKey: null,
    hasHit: false, combo: 0, comboTimer: 0, comboDamage: 0,
    pips: 0, ko: false, mirror: false,
    // run modifiers from blessings
    dmgBonus: 0, defense: 1, walkMult: 1, startupBonus: 0, meterStart: 0,
    // per-match stats (the ledger reads these)
    stats: {
      hits: 0, cleanHits: 0, damageDealt: 0, cleanDamage: 0, chipDealt: 0,
      damageTaken: 0, blocks: 0, counters: 0, bestCombo: 0, specials: 0,
      moveUses: { Strike: 0, Feint: 0, Guard: 0 },
    },
    projectiles: [],
  };
}

export function resetFighterForRound(f, x) {
  f.x = x; f.y = 0; f.vx = 0; f.vy = 0;
  f.hp = f.maxHp; f.displayHp = f.maxHp;
  f.meter = f.meterStart ?? 0;
  f.state = 'idle'; f.stateStep = 0; f.move = null; f.moveKey = null;
  f.hasHit = false; f.combo = 0; f.comboTimer = 0; f.comboDamage = 0; f.ko = false;
  f.projectiles = [];
}

function startMove(f, key, events) {
  const move = f.def.moves[key];
  if (!move) return false;
  if (key === 'special') {
    if (f.meter < SPECIAL_COST) {
      events.push({ type: 'denied', fighter: f, reason: 'Need 50 meter' });
      return false;
    }
    f.meter -= SPECIAL_COST;
    f.stats.specials += 1;
  }
  f.move = move; f.moveKey = key;
  f.state = 'attack'; f.stateStep = 0; f.hasHit = false;
  f.hasDashed = false; f.hasFired = false;
  f.stats.moveUses[move.cls] = (f.stats.moveUses[move.cls] ?? 0) + 1;
  return true;
}

// Horizontal gap between the fighters' facing edges, in px.
export function gapBetween(a, b) {
  return Math.abs(a.x - b.x) - BODY_HALF * 2;
}

function inReach(attacker, defender) {
  if (!attacker.move) return false;
  return gapBetween(attacker, defender) <= attacker.move.reach;
}

function movePhase(f) {
  if (!f.move || f.state !== 'attack') return null;
  const su = Math.max(1, f.move.su - (f.startupBonus ?? 0));
  if (f.stateStep < su) return 'startup';
  if (f.stateStep < su + f.move.ac) return 'active';
  if (f.stateStep < su + f.move.ac + f.move.rc) return 'recovery';
  return 'done';
}

function endMove(f) {
  f.move = null; f.moveKey = null; f.state = 'idle'; f.stateStep = 0;
}

function applyHit(att, vic, move, opts, events) {
  const counter = opts.counter === true;
  let dmg = move.dmg + (att.dmgBonus ?? 0);
  if (counter) dmg = Math.round(dmg * COUNTER_MULT);
  dmg = Math.max(1, Math.round(dmg * (vic.defense ?? 1)));
  vic.hp = Math.max(0, vic.hp - dmg);
  vic.state = 'hitstun'; vic.stateStep = 0;
  vic.move = null; vic.moveKey = null;
  vic.combo = 0;
  att.combo += 1; att.comboTimer = 90;
  att.comboDamage = (att.comboDamage ?? 0) + dmg;
  att.stats.bestCombo = Math.max(att.stats.bestCombo, att.combo);
  att.stats.hits += 1; att.stats.cleanHits += 1;
  att.stats.damageDealt += dmg; att.stats.cleanDamage += dmg;
  vic.stats.damageTaken += dmg;
  if (counter) att.stats.counters += 1;
  att.meter = Math.min(100, att.meter + dmg * METER_GAIN_DEALT);
  vic.meter = Math.min(100, vic.meter + dmg * METER_GAIN_TAKEN);
  if (move.pull) {
    vic.x += Math.sign(att.x - vic.x) * move.pull;
    vic.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, vic.x));
  }
  if (vic.hp <= 0) vic.ko = true;
  events.push({
    type: 'hit', attacker: att, victim: vic, damage: dmg, counter,
    combo: att.combo, move, weight: move.kind,
  });
  return dmg;
}

// A throw: unblockable, close range, and it loses to a live attack.
// The victim is tossed away from the thrower. No counter multiplier —
// a throw is a read on a guarding opponent, not a punish on a wind-up.
function applyThrow(att, vic, move, events) {
  const dmg = move.dmg + (att.dmgBonus ?? 0);
  vic.hp = Math.max(0, vic.hp - dmg);
  vic.state = 'hitstun'; vic.stateStep = 0;
  vic.move = null; vic.moveKey = null;
  vic.combo = 0;
  vic.x += Math.sign(vic.x - att.x || 1) * 70;
  vic.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, vic.x));
  att.combo += 1; att.comboTimer = 90;
  att.comboDamage = (att.comboDamage ?? 0) + dmg;
  att.stats.bestCombo = Math.max(att.stats.bestCombo, att.combo);
  att.stats.hits += 1; att.stats.cleanHits += 1;
  att.stats.damageDealt += dmg; att.stats.cleanDamage += dmg;
  vic.stats.damageTaken += dmg;
  att.meter = Math.min(100, att.meter + dmg * METER_GAIN_DEALT);
  vic.meter = Math.min(100, vic.meter + dmg * METER_GAIN_TAKEN);
  if (vic.hp <= 0) vic.ko = true;
  events.push({
    type: 'throw', attacker: att, victim: vic, damage: dmg,
    combo: att.combo, move,
  });
}

function applyBlock(att, vic, move, events) {
  const chip = chipFor(move);
  vic.hp = Math.max(0, vic.hp - chip);
  vic.state = 'blockstun'; vic.stateStep = 0;
  vic.move = null; vic.moveKey = null;
  att.stats.damageDealt += chip; att.stats.chipDealt += chip;
  vic.stats.damageTaken += chip; vic.stats.blocks += 1;
  att.meter = Math.min(100, att.meter + chip * METER_GAIN_DEALT);
  if (vic.hp <= 0) vic.ko = true;
  events.push({ type: 'block', attacker: att, victim: vic, chip, move });
}

// Exported for the shot director: begin a move exactly as a key press would.
export function beginMove(f, key, events) {
  return startMove(f, key, events);
}

function resolveHits(att, vic, events) {
  if (att.state !== 'attack' || !att.move || att.hasHit) return;
  if (att.phaseBefore !== 'active') return;
  if (!inReach(att, vic)) return;
  att.hasHit = true;

  // A throw cannot be blocked — but a live attack stuffs it on the spot.
  if (att.move.throw) {
    if (vic.state === 'attack') return; // stuffed: the attempt dies, no damage
    applyThrow(att, vic, att.move, events);
    return;
  }

  const vicGuarding = vic.state === 'guard';
  // A guard only holds against a move coming from the front.
  const facingAttacker = Math.sign(att.x - vic.x) === vic.facing || att.x === vic.x;
  if (vicGuarding && facingAttacker) {
    applyBlock(att, vic, att.move, events);
    return;
  }
  // Counter: the victim was still winding up during this step.
  const counter = vic.state === 'attack' && vic.phaseBefore === 'startup';
  applyHit(att, vic, att.move, { counter }, events);
}

function resolveClashPair(a, b, events) {
  // Both attacks live on the same step, both in range: the wheel decides.
  if (a.state !== 'attack' || b.state !== 'attack') return;
  if (!a.move || !b.move) return;
  if (a.phaseBefore !== 'active' || b.phaseBefore !== 'active') return;
  if (!inReach(a, b) || !inReach(b, a)) return;
  const verdict = resolveWheelClash(a.move, b.move);
  if (verdict === 'trade') {
    endMove(a); endMove(b);
    a.state = 'hitstun'; a.stateStep = 0;
    b.state = 'hitstun'; b.stateStep = 0;
    events.push({ type: 'clash', a, b, result: 'trade' });
  } else if (verdict === 'a') {
    endMove(b);
    b.state = 'hitstun'; b.stateStep = 0;
    events.push({ type: 'clash', a, b, result: 'a' });
  } else {
    endMove(a);
    a.state = 'hitstun'; a.stateStep = 0;
    events.push({ type: 'clash', a, b, result: 'b' });
  }
}

function stepProjectiles(f, foe, events) {
  for (const p of f.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    if (p.life <= 0 || p.x < ARENA_LEFT - 40 || p.x > ARENA_RIGHT + 40) {
      p.dead = true; continue;
    }
    if (!p.hasHit && Math.abs(p.x - foe.x) < BODY_HALF + 14 && foe.state !== 'ko') {
      p.hasHit = true; p.dead = true;
      if (foe.state === 'guard') {
        applyBlock(f, foe, p.move, events);
      } else {
        const counter = foe.state === 'attack' && (foe.phaseBefore ?? movePhase(foe)) === 'startup';
        applyHit(f, foe, p.move, { counter }, events);
      }
    }
  }
  f.projectiles = f.projectiles.filter((p) => !p.dead);
}

// One fixed step of the fight. `inputs` is [intentA, intentB].
// Returns nothing; consequential moments are pushed onto `events`.
// Phases are captured before anyone steps, so a hit and a clash are
// judged on the phase the step actually happened in — a counter is a hit
// that lands while the victim is still winding up on that same step.
export function stepFight(a, b, inputs, events) {
  a.phaseBefore = movePhase(a);
  b.phaseBefore = movePhase(b);
  const pair = [a, b];
  for (let i = 0; i < 2; i += 1) {
    const f = pair[i];
    const foe = pair[1 - i];
    const input = inputs[i];
    f.facing = f.x < foe.x ? 1 : -1;
    if (f.comboTimer > 0) {
      f.comboTimer -= 1;
      if (f.comboTimer === 0) { f.combo = 0; f.comboDamage = 0; }
    }
    // Ghost (damage) bar eases toward real health every step.
    if (f.displayHp > f.hp) f.displayHp = Math.max(f.hp, f.displayHp - 0.55);
    else f.displayHp = f.hp;

    if (f.state === 'ko' || f.state === 'down') { f.stateStep += 1; continue; }

    if (f.state === 'hitstun' || f.state === 'blockstun') {
      const stun = f.state === 'hitstun' ? 14 : 9;
      f.stateStep += 1;
      if (f.stateStep >= stun) { f.state = 'idle'; f.stateStep = 0; }
      continue;
    }

    if (f.state === 'attack') {
      const phase = movePhase(f);
      if (phase === 'done') { endMove(f); continue; }
      // Specials with movement baked in.
      if (f.move.lunge && phase === 'active' && f.stateStep === Math.max(1, f.move.su - (f.startupBonus ?? 0))) {
        f.x += f.facing * f.move.lunge;
        f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
      }
      if (f.move.dashThrough && phase === 'active' && !f.hasDashed) {
        f.hasDashed = true;
        f.x += f.facing * 150;
        f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
      }
      if (f.move.projectile && phase === 'active' && !f.hasFired) {
        f.hasFired = true;
        f.projectiles.push({
          x: f.x + f.facing * 60, y: 0, vx: f.facing * f.move.projSpeed,
          life: 120, move: f.move, hasHit: false, dead: false,
        });
        events.push({ type: 'projectile', fighter: f, move: f.move });
      }
      f.stateStep += 1;
      if (f.move) {
        // Keep the flags honest per move, not per fighter lifetime.
        if (phase !== 'active') { f.hasDashed = false; f.hasFired = false; }
      }
      continue;
    }

    // Idle / walk / jump / guard: read the intent.
    const speed = f.def.walk * (f.walkMult ?? 1);
    let moving = false;
    if (input.left && !input.right) { f.x -= speed; moving = true; }
    if (input.right && !input.left) { f.x += speed; moving = true; }
    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
    if (input.jump && f.y === 0) { f.vy = -11; f.y = 0.01; }
    if (f.y > 0 || f.vy !== 0) {
      f.y += f.vy; f.vy += 0.55;
      if (f.y <= 0) { f.y = 0; f.vy = 0; events.push({ type: 'land', fighter: f }); }
    }
    if (input.guard && f.y === 0) {
      if (f.state !== 'guard') { f.state = 'guard'; f.stateStep = 0; }
      else f.stateStep += 1;
      continue;
    }
    if (f.state === 'guard' && !input.guard) { f.state = 'idle'; f.stateStep = 0; }
    if (moving && f.state !== 'walk') { f.state = 'walk'; f.stateStep = 0; }
    if (!moving && f.state === 'walk') { f.state = 'idle'; f.stateStep = 0; }
    if (moving) f.stateStep += 1;

    const action = ['jab', 'heavy', 'sweep', 'upper', 'special', 'throw'].find((k) => input[k]);
    if (action && f.y === 0) startMove(f, action, events);
  }

  // Keep the fighters from standing inside each other.
  const minGap = BODY_HALF * 2 - 6;
  if (Math.abs(a.x - b.x) < minGap) {
    const mid = (a.x + b.x) / 2;
    const dir = a.x <= b.x ? -1 : 1;
    a.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, mid + dir * minGap / 2));
    b.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, mid - dir * minGap / 2));
  }

  resolveClashPair(a, b, events);
  resolveHits(a, b, events);
  resolveHits(b, a, events);
  stepProjectiles(a, b, events);
  stepProjectiles(b, a, events);
}

export { CHIP, STEPS_PER_SECOND };
