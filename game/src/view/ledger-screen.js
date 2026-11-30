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

// Per-round totals from the match log, for one fighter (the ledger's
// winner, so the numbers add up to the ledger's own totals): hits (clean
// hits and throws) and damage including chip through guard are the
// fighter's own attacks; blocks are the fighter's own guards held.
export function roundStats(log, fighterId) {
  const per = {};
  for (const e of log ?? []) {
    if (e.type !== 'hit' && e.type !== 'throw' && e.type !== 'block') continue;
    const r = e.round ?? 1;
    per[r] ??= { round: r, hits: 0, damage: 0, blocks: 0 };
    if (e.type === 'block') {
      if (e.attacker === fighterId) per[r].damage += e.chip ?? 0;
      if (e.victim === fighterId) per[r].blocks += 1;
    } else if (e.attacker === fighterId) {
      per[r].hits += 1;
      per[r].damage += e.damage ?? 0;
    }
  }
  return Object.keys(per).sort((a, b) => a - b).map((r) => per[r]);
}

// The K.O. shot's proof strips: the ledger's numbers compressed into
// two bars under the frozen fight frame — the result line (winner, pips,
// total damage, hits, blocks, the clean/chip split) and the roster line
// the menu shots used to carry. The fight stays dominant above them.
export function drawKoStrips(ctx, ledger) {
  const w = ledger.winner;
  const l = ledger.loser;
  const s = w.stats;
  const lines = [
    { text: `${w.def.name} WINS ${w.pips}–${l.pips} · TOTAL DMG ${s.damageDealt} · ${s.hits} HITS · ${s.blocks} BLK · CLEAN ${s.cleanDamage} / CHIP ${s.chipDealt}`, color: '#ffd23c' },
    { text: 'BULUK · CILI · MEI · KUKUS — 24 MOVES · 3 STAGES · 4-RIVAL CAMPAIGN', color: 'rgba(255,255,255,0.85)' },
  ];
  ctx.save();
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    const y = 640 + i * 38;
    ctx.fillStyle = 'rgba(10,6,4,0.82)';
    ctx.fillRect(0, y, VIEW_W, 34);
    ctx.fillStyle = line.color;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(line.text, VIEW_W / 2, y + 24);
  });
  ctx.restore();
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

  // Per-round breakdown, one line, so the match reads round by round.
  const rs = ledger.roundStats ?? [];
  if (rs.length) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(`PER-ROUND — ${rs.map((r) => `R${r.round}: ${r.damage} dmg · ${r.hits} hits · ${r.blocks} blk`).join('    ')}`, 80, 566);
  }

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
