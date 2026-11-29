// Procedural fighter art, silhouette-first. Every fighter is drawn in code
// from its own palette and body plan, so the four read apart at a glance:
// a trapezoid golem, a tiny horned imp, a tall whip auntie, a round pot.
// Local space: feet at y=0, the figure faces +x, height ~200 units; the
// caller translates to the fighter's floor position and mirrors by facing.
import { FLOOR_Y } from '../config.js';

export { FLOOR_Y };

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// How far the weapon is swung, 0 (held back) to 1 (fully extended),
// from the attack's phase.
function swingAmount(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const su = Math.max(1, f.move.su - (f.startupBonus ?? 0));
  const total = su + f.move.ac + f.move.rc;
  const t = f.stateStep;
  if (t < su) return -0.55 + (0.55 * t) / su;      // wind-up: pull back
  if (t < su + f.move.ac) return 1;                 // active: fully out
  const rc = (t - su - f.move.ac) / Math.max(1, f.move.rc);
  return 1 - rc * 0.9;                              // recovery: lower
  void total;
}

function drawWeapon(ctx, f, handX, handY, amount) {
  const def = f.def;
  const reach = (f.move?.reach ?? 90) * 0.55;
  const ext = Math.max(30, reach * (0.35 + 0.65 * Math.max(0, amount)));
  if (def.id === 'mei') {
    // Noodle whip: a double strand — the main 7 px lash with a cream
    // outline pass, plus a second thinner strand below it, so the whip
    // reads as a weapon at contact-sheet size, not a stray curve.
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(handX + ext * 0.55, handY - 26 - amount * 10, handX + ext, handY + 8);
    ctx.stroke();
    ctx.strokeStyle = def.light;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.quadraticCurveTo(handX + ext * 0.55, handY - 26 - amount * 10, handX + ext, handY + 8);
    ctx.stroke();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY + 12);
    ctx.quadraticCurveTo(handX + ext * 0.5, handY - 6 - amount * 8, handX + ext * 0.92, handY + 26);
    ctx.stroke();
    return;
  }
  if (def.id === 'buluk') {
    // A ladle: long handle, round bowl.
    const ang = -0.5 + amount * 0.9;
    const hx = handX + Math.cos(ang) * ext;
    const hy = handY + Math.sin(ang) * ext * 0.5;
    limb(ctx, handX, handY, hx, hy, 9, '#6b4a26');
    disc(ctx, hx, hy, 15, def.dark);
    disc(ctx, hx, hy, 9, '#c96a2e');
    return;
  }
  if (def.id === 'cili') {
    // A chili-oil flask, swung like a club.
    const ang = -0.7 + amount * 1.1;
    const hx = handX + Math.cos(ang) * ext * 0.7;
    const hy = handY + Math.sin(ang) * ext * 0.5;
    limb(ctx, handX, handY, hx, hy, 7, '#3a1410');
    disc(ctx, hx, hy, 11, '#ff5a3c');
    return;
  }
  // KUKUS: a ladle-palm — a flat fan held like a paddle.
  const ang = -0.4 + amount * 0.8;
  const hx = handX + Math.cos(ang) * ext * 0.8;
  const hy = handY + Math.sin(ang) * ext * 0.4;
  limb(ctx, handX, handY, hx, hy, 8, def.dark);
  ellipse(ctx, hx, hy, 16, 10, def.light);
}

function drawGuardWeapon(ctx, f, handX, handY) {
  // Guard pose: the weapon held vertical in front of the body, a shield.
  const def = f.def;
  ctx.strokeStyle = def.id === 'mei' ? def.accent : def.dark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(handX, handY - 52);
  ctx.lineTo(handX, handY + 30);
  ctx.stroke();
  ctx.fillStyle = 'rgba(124,200,255,0.35)';
  ctx.beginPath();
  ctx.arc(handX + 6, handY - 10, 34, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.lineTo(handX + 6, handY - 10);
  ctx.closePath();
  ctx.fill();
}

// Draw one fighter. `f` carries def, x, y (hop), state, stateStep, move,
// facing and mirror. The figure is drawn with feet at local (0,0) facing +x.
export function drawFighter(ctx, f, opts = {}) {
  const def = f.def;
  const scale = (opts.scale ?? 1) * def.height;
  const main = f.mirror ? def.dark : def.color;
  const dark = def.dark;
  const light = def.light;
  const accent = def.accent;
  const bob = f.state === 'idle' ? Math.sin((opts.step ?? 0) * 0.06 + f.side * 2) * 2 : 0;

  ctx.save();
  ctx.translate(f.x, FLOOR_Y - (f.y ?? 0) * 8);
  ctx.scale(f.facing * scale, scale);
  if (f.state === 'ko' || f.state === 'down') {
    ctx.rotate(-Math.PI / 2 * 0.94);
    ctx.translate(0, 26);
  } else if (f.state === 'hitstun') {
    ctx.rotate(-0.16);
  } else if (f.state === 'attack' && f.move) {
    ctx.rotate(0.05 * swingAmount(f));
  }

  const hipY = -96 + bob;
  const shoulderY = -158 + bob;
  const headY = -186 + bob;

  if (def.id === 'buluk') {
    // Trapezoid golem: wide stone shoulders, cauldron belly.
    limb(ctx, -14, -8, -26, -96, 16, dark);
    limb(ctx, 14, -8, 30, -96, 16, dark);
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-58, -70); ctx.lineTo(58, -70); ctx.lineTo(38, -168); ctx.lineTo(-38, -168);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, 0, -112, 34, 26, '#c96a2e');
    ellipse(ctx, 0, -112, 24, 16, '#e08a3e');
    disc(ctx, 0, headY, 26, main);
    disc(ctx, -8, headY - 8, 8, light);
    disc(ctx, 10, headY - 8, 8, light);
    ctx.fillStyle = '#241a12';
    ctx.fillRect(-14, headY - 4, 10, 4);
    ctx.fillRect(8, headY - 4, 10, 4);
    limb(ctx, 30, shoulderY, 52, shoulderY + 22, 12, main);
  } else if (def.id === 'cili') {
    // Tiny horned imp: round body, big head, tail.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-20, -70);
    ctx.quadraticCurveTo(-58, -50, -44, -14);
    ctx.stroke();
    limb(ctx, -10, -6, -18, -72, 9, dark);
    limb(ctx, 10, -6, 20, -72, 9, dark);
    ellipse(ctx, 0, -104, 40, 44, main);
    disc(ctx, 0, headY + 8, 30, main);
    // Horns.
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(-20, headY - 14); ctx.lineTo(-30, headY - 40); ctx.lineTo(-10, headY - 20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, headY - 14); ctx.lineTo(30, headY - 40); ctx.lineTo(10, headY - 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    disc(ctx, -10, headY + 4, 5, '#fff3d6');
    disc(ctx, 12, headY + 4, 5, '#fff3d6');
    ctx.fillStyle = dark;
    ctx.fillRect(-6, headY + 16, 16, 3);
    limb(ctx, 26, shoulderY + 8, 44, shoulderY + 26, 8, main);
  } else if (def.id === 'mei') {
    // Tall auntie: skirt flare at the torso base, hair bun, second arm.
    limb(ctx, -12, -6, -22, -88, 11, dark);
    limb(ctx, 12, -6, 24, -88, 11, dark);
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-26, -62); ctx.lineTo(26, -62); ctx.lineTo(40, -150); ctx.lineTo(-40, -150);
    ctx.closePath(); ctx.fill();
    // Skirt flare.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-34, -58); ctx.lineTo(34, -58); ctx.lineTo(48, -18); ctx.lineTo(-48, -18);
    ctx.closePath(); ctx.fill();
    // Pale apron stripe.
    ctx.fillStyle = accent;
    ctx.fillRect(-7, -150, 14, 88);
    // Gold sash belt + knot at the waist, so the torso reads as a dress,
    // not a plain column.
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(-32, -70, 64, 10);
    disc(ctx, 34, -65, 7, '#ffd23c');
    disc(ctx, 0, headY, 24, main);
    // Hair bun with a gold pin through it.
    disc(ctx, -4, headY - 24, 13, dark);
    disc(ctx, -4, headY - 24, 5, accent);
    limb(ctx, -14, headY - 30, 8, headY - 20, 3, '#ffd23c');
    ctx.fillStyle = '#fff3d6';
    disc(ctx, -9, headY - 4, 4, '#fff3d6');
    disc(ctx, 10, headY - 4, 4, '#fff3d6');
    // Second arm, resting on the hip.
    limb(ctx, -30, shoulderY, -44, shoulderY + 34, 9, main);
    limb(ctx, 30, shoulderY, 50, shoulderY + 20, 9, main);
  } else {
    // KUKUS: round pot body, lid hat, steam wisps.
    limb(ctx, -12, -6, -20, -80, 11, dark);
    limb(ctx, 12, -6, 22, -80, 11, dark);
    ellipse(ctx, 0, -102, 52, 58, main);
    ellipse(ctx, 0, -102, 38, 42, light);
    disc(ctx, 0, headY, 24, main);
    // Lid hat.
    ellipse(ctx, 0, headY - 16, 30, 8, dark);
    disc(ctx, 0, headY - 22, 6, accent);
    // Steam wisps.
    ctx.strokeStyle = 'rgba(232,244,255,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 28); ctx.quadraticCurveTo(-22, headY - 48, -12, headY - 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, headY - 28); ctx.quadraticCurveTo(22, headY - 50, 12, headY - 64);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    disc(ctx, -9, headY - 2, 4, '#fff3d6');
    disc(ctx, 10, headY - 2, 4, '#fff3d6');
    limb(ctx, 34, shoulderY, 54, shoulderY + 18, 10, main);
  }

  // Arms and weapon, by state.
  const handX = 52;
  const handY = shoulderY + 18;
  if (f.state === 'guard' || f.state === 'blockstun') {
    drawGuardWeapon(ctx, f, handX + 6, handY);
  } else if (f.state === 'attack' && f.move?.throw) {
    // Throw: both arms reach for the grab, no weapon in hand.
    limb(ctx, 30, shoulderY, 66, shoulderY + 2, 10, main);
    limb(ctx, -28, shoulderY + 6, 58, shoulderY + 28, 9, main);
    disc(ctx, 66, shoulderY + 2, 6, light);
    disc(ctx, 58, shoulderY + 28, 6, light);
  } else if (f.state === 'attack' && f.move) {
    drawWeapon(ctx, f, handX, handY, swingAmount(f));
  } else if (f.state === 'win') {
    limb(ctx, 30, shoulderY, 56, shoulderY - 52, 10, main);
    disc(ctx, 56, shoulderY - 52, 7, light);
  } else {
    // Idle / walk / jump / hitstun: weapon held low at the side.
    drawWeapon(ctx, f, handX, handY, f.state === 'hitstun' ? -0.3 : 0.05);
  }

  // Hitstun flash: a pale tint of the fighter's own colour, never white-out.
  if (f.state === 'hitstun' && f.stateStep < 4) {
    ctx.globalAlpha = 0.32;
    ellipse(ctx, 0, -120, 58, 62, light);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Shadow on the floor.
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, 56 * scale, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A still preview of a fighter for select/title/ledger screens. Feet land
// at (x, feetY): the caller translates there directly — no 612 compensation
// is needed because the figure's local origin is its feet.
export function drawFighterPreview(ctx, def, x, feetY, scale, opts = {}) {
  const fake = {
    def, x: 0, y: 0, facing: opts.facing ?? 1, side: opts.side ?? 0,
    state: opts.state ?? 'idle', stateStep: opts.step ?? 0,
    move: opts.move ?? null, mirror: opts.mirror ?? false,
    startupBonus: 0,
  };
  // drawFighter places feet at local (f.x, FLOOR_Y), so shift the origin
  // up by FLOOR_Y and the figure's feet land exactly on feetY.
  ctx.save();
  ctx.translate(x, feetY - FLOOR_Y);
  drawFighter(ctx, fake, { scale, step: opts.step ?? 0 });
  ctx.restore();
}
