// The HUD: numbered health bars with ghost damage bars, round pips, the
// 99-second timer, meter bars, names, the counter wheel, combo counts and
// the intent plaques. Pips mirror from each bar's outer edge so they never
// drift onto the ROUND label.
import { VIEW_W, FLOOR_Y, SPECIAL_COST } from '../config.js';
import { wheelPoint, CLASS_COLORS, CLASS_GLYPHS } from '../data/moves.js';
import { MOVE_CLASSES } from '../data/moves.js';

function bar(ctx, x, y, w, h, frac, color, ghostFrac, flip) {
  ctx.fillStyle = 'rgba(10,6,4,0.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  // Ghost bar: the pale trail of damage just taken.
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  const gw = w * Math.max(0, Math.min(1, ghostFrac));
  if (flip) ctx.fillRect(x + w - gw, y, gw, h);
  else ctx.fillRect(x, y, gw, h);
  ctx.fillStyle = color;
  const fw = w * Math.max(0, Math.min(1, frac));
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
}

function pips(ctx, cx, y, count, color, alignLeft) {
  for (let i = 0; i < 2; i += 1) {
    const px = alignLeft ? cx + i * 26 : cx - i * 26;
    ctx.fillStyle = i < count ? color : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHud(ctx, a, b, match, step) {
  // Health bars, numbers, names — P1 left, P2 right (P2's bar drains left).
  const barY = 26, barW = 460, barH = 26;
  const aFrac = a.hp / a.maxHp, bFrac = b.hp / b.maxHp;
  const aGhost = a.displayHp / a.maxHp, bGhost = b.displayHp / b.maxHp;
  bar(ctx, 40, barY, barW, barH, aFrac, a.def.color, aGhost, false);
  bar(ctx, VIEW_W - 40 - barW, barY, barW, barH, bFrac, b.def.color, bGhost, true);

  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${a.def.name}  ${a.hp}`, 44, barY + 46);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.hp}  ${b.def.name}`, VIEW_W - 44, barY + 46);

  // Round pips from each bar's outer edge.
  pips(ctx, 44, barY + 66, a.pips, '#ffd23c', true);
  pips(ctx, VIEW_W - 44, barY + 66, b.pips, '#ffd23c', false);

  // Timer, centred, with the round label above it.
  const secs = Math.max(0, Math.ceil(match.timerSteps / 60));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(String(secs), VIEW_W / 2, 58);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`ROUND ${match.round}${match.suddenDeath ? ' — SUDDEN DEATH' : ''}`, VIEW_W / 2, 82);

  // Meter bars under the health bars, with the cost line at 50.
  meterBar(ctx, 40, barY + 78, barW, a, false);
  meterBar(ctx, VIEW_W - 40 - barW, barY + 78, barW, b, true);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = a.meter >= SPECIAL_COST ? '#7fd4c8' : 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText(`EMBER ${Math.floor(a.meter)}${a.meter >= SPECIAL_COST ? ' — SPECIAL READY' : ''}`, 44, barY + 104);
  ctx.fillStyle = b.meter >= SPECIAL_COST ? '#7fd4c8' : 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'right';
  ctx.fillText(`EMBER ${Math.floor(b.meter)}${b.meter >= SPECIAL_COST ? ' — SPECIAL READY' : ''}`, VIEW_W - 44, barY + 104);
  // Combo counts live in the floating callouts at the contact point, not
  // here — one "N HITS!" per hit, never two.
}

function meterBar(ctx, x, y, w, f, flip) {
  ctx.fillStyle = 'rgba(10,6,4,0.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#2e8f86';
  const fw = w * Math.max(0, Math.min(1, f.meter / 100));
  if (flip) ctx.fillRect(x + w - fw, y, fw, 8);
  else ctx.fillRect(x, y, fw, 8);
  // The 50-meter cost line.
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(x + w * 0.5 - 1, y - 2, 2, 12);
}

export function drawMiniWheel(ctx, cx, cy) {
  const r = 26;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(10,6,4,0.7)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.fill();
  for (const cls of MOVE_CLASSES) {
    const p = wheelPoint(cls, cx, cy, r);
    ctx.fillStyle = CLASS_COLORS[cls];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140b06';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CLASS_GLYPHS[cls], p.x, p.y + 5);
  }
  ctx.restore();
}

// Intent plaques hang above the rival that is winding up — high enough that
// they never cover the COUNTER! callout at the contact point.
export function drawPlaque(ctx, plaque, step) {
  const f = plaque.fighter;
  const x = f.x;
  const y = FLOOR_Y - 302 + (plaque.yOff ?? 0) + Math.sin(step * 0.08) * 3;
  const w = 340;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,8,4,0.92)';
  ctx.strokeStyle = '#ff5a3c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -30, w, 58, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(plaque.text, 0, -6);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(plaque.advice, 0, 16);
  ctx.restore();
}

// The round banner: ROUND 2 — FIGHT! / K.O. / TIME UP.
export function drawBanner(ctx, text, sub, step, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,4,0.9)';
  ctx.strokeText(text, VIEW_W / 2, 330);
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(text, VIEW_W / 2, 330);
  if (sub) {
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, VIEW_W / 2, 372);
  }
  ctx.restore();
}
