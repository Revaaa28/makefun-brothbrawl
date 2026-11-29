// The select screen: four fighter cards with the full frame-data table on
// each, both players' cursors and locks, and the stage picker. Cards are
// y=84 h=478; the move table ends at y+438 and the lock banner sits in the
// bottom strip (y+h−30) so it can never eat the special row.
import { VIEW_W } from '../config.js';
import { FIGHTERS, MOVE_ORDER } from '../data/fighters.js';
import { STAGES } from '../data/stages.js';
import { CLASS_COLORS } from '../data/moves.js';
import { drawFighterPreview } from './fighters-art.js';

const CARD_Y = 84;
const CARD_H = 478;
const CARD_W = 290;
const CARD_GAP = 12;

function ellipsis(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

function statBar(ctx, x, y, w, label, value, max) {
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 64, y - 6, w - 64, 10);
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(x + 64, y - 6, (w - 64) * (value / max), 10);
}

export function drawSelectScreen(ctx, ui, step) {
  ctx.fillStyle = '#140b06';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`STAGE: ${STAGES[ui.stageIndex].name}  —  P1 W/S changes stage · ${ui.modeLabel}`, 640, 72);

  FIGHTERS.forEach((def, i) => {
    const x = 40 + i * (CARD_W + CARD_GAP);
    const y = CARD_Y;
    const p1Here = ui.p1Cursor === i;
    const p2Here = ui.p2Cursor === i;
    const p1Locked = ui.p1Locked === i;
    const p2Locked = ui.p2Locked === i;

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, CARD_W, CARD_H);
    ctx.strokeStyle = p1Locked || p2Locked ? def.color : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = p1Here || p2Here ? 4 : 2;
    if (p1Here) ctx.strokeStyle = '#ffd23c';
    if (p2Here) ctx.strokeStyle = '#3ca8ff';
    if (p1Here && p2Here) ctx.strokeStyle = '#ff8ae0';
    ctx.strokeRect(x, y, CARD_W, CARD_H);

    // Name and title.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText(def.name, x + CARD_W / 2, y + 32);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.fillText(def.title, x + CARD_W / 2, y + 52);

    // Fighter preview, feet at y+242, scale 0.78: the head clears the
    // title line (at 0.88 the heads overlapped the card titles).
    drawFighterPreview(ctx, def, x + CARD_W / 2, y + 242, 0.78, { step, facing: 1 });

    // Subtitle, two lines, never one long line.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '400 12px system-ui, sans-serif';
    const sub = def.subtitle.split('\n');
    ctx.fillText(sub[0], x + CARD_W / 2, y + 258);
    if (sub[1]) ctx.fillText(sub[1], x + CARD_W / 2, y + 274);

    // Stat bars.
    statBar(ctx, x + 18, y + 296, CARD_W - 36, 'POWER', def.power, 5);
    statBar(ctx, x + 18, y + 314, CARD_W - 36, 'SPEED', def.speed, 5);
    statBar(ctx, x + 18, y + 332, CARD_W - 36, 'RANGE', def.range, 5);

    // Move table: name (capped 158 px) · reach · recovery.
    ctx.textAlign = 'left';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('MOVE', x + 18, y + 356);
    ctx.textAlign = 'right';
    ctx.fillText('RNG · REC', x + CARD_W - 18, y + 356);
    MOVE_ORDER.forEach((key, mi) => {
      const m = def.moves[key];
      const ry = y + 374 + mi * 13.5;
      ctx.textAlign = 'left';
      ctx.fillStyle = CLASS_COLORS[m.cls];
      ctx.fillText('●', x + 18, ry);
      ctx.fillStyle = '#fff';
      ctx.fillText(ellipsis(ctx, m.name, 158), x + 34, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(`R${m.reach} · ${m.rc}f`, x + CARD_W - 18, ry);
    });

    // Cursor tags above the card.
    if (p1Here && !p1Locked) {
      ctx.fillStyle = '#ffd23c';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P1 ▾', x + CARD_W / 2 - 40, y - 10);
    }
    if (p2Here && !p2Locked) {
      ctx.fillStyle = '#3ca8ff';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P2 ▾', x + CARD_W / 2 + 40, y - 10);
    }

    // Lock banner in the bottom strip — below the move table, never over it.
    const by = y + CARD_H - 30;
    if (p1Locked || p2Locked) {
      ctx.fillStyle = def.color;
      ctx.fillRect(x, by, CARD_W, 30);
      ctx.fillStyle = '#140b06';
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const who = [p1Locked ? 'P1' : null, p2Locked ? 'P2' : null].filter(Boolean).join(' + ');
      ctx.fillText(`${who} — ${def.name} LOCKED`, x + CARD_W / 2, by + 20);
    }
  });

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D choose · F lock in    P2: ←/→ choose · K lock in    STRIKE > FEINT > GUARD > STRIKE', 640, 596);
}
