// The end ledger: an itemised stat sheet, not a banner. Winner portrait,
// damage split into clean hits and chip through guard, hits, blocks, best
// combo, counters, the turning point of the match, and the coaching line
// that names the loser's tell.
import { VIEW_W } from '../config.js';
import { drawFighterPreview } from './fighters-art.js';

function statRow(ctx, x, y, label, value, w = 460) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(String(value), x + w, y);
}

export function drawLedgerScreen(ctx, ledger, step) {
  const w = ledger.winner;
  const l = ledger.loser;
  ctx.fillStyle = '#140b06';
  ctx.fillRect(0, 0, VIEW_W, 720);
  const glow = ctx.createRadialGradient(320, 300, 10, 320, 300, 380);
  glow.addColorStop(0, 'rgba(255,210,60,0.18)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 640, 720);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(`K.O. — ROUND ${ledger.rounds}`, 640, 96);
  ctx.fillStyle = '#fff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`${w.def.name} WINS THE CAULDRON`, 640, 142);

  // Winner portrait, feet at 452.
  drawFighterPreview(ctx, w.def, 300, 452, 1.02, { step, state: 'win' });
  ctx.fillStyle = w.def.color;
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(w.def.name, 300, 486);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(w.def.title, 300, 512);
  ctx.fillText(`Pips ${w.pips} — ${l.pips}`, 300, 538);

  // Itemised stats.
  const x = 620;
  let y = 210;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('MATCH LEDGER', x, y);
  y += 40;
  const s = w.stats;
  statRow(ctx, x, y, 'Damage dealt (clean hits)', s.cleanDamage); y += 32;
  statRow(ctx, x, y, 'Chip through guard', s.chipDealt); y += 32;
  statRow(ctx, x, y, 'Total damage dealt', s.damageDealt); y += 32;
  statRow(ctx, x, y, 'Hits landed', s.hits); y += 32;
  statRow(ctx, x, y, 'Blocks held', s.blocks); y += 32;
  statRow(ctx, x, y, 'Best combo', `${s.bestCombo} hits`); y += 32;
  statRow(ctx, x, y, 'Counter hits', s.counters); y += 32;
  statRow(ctx, x, y, 'Specials thrown', s.specials); y += 32;
  statRow(ctx, x, y, 'Damage taken', s.damageTaken);

  // Turning point + tell coaching.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fd4c8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`TURNING POINT — ${ledger.turningPoint}`, 80, 596);
  ctx.fillStyle = '#ffd23c';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(`THE TELL — ${ledger.tell}`, 80, 626);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ledger.footer, 640, 668);
}
