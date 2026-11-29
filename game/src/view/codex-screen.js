// The codex: the full frame-data table for every fighter and move, the
// counter wheel drawn large, and both players' controls. Depth you can read.
import { VIEW_W } from '../config.js';
import { FIGHTERS, MOVE_ORDER } from '../data/fighters.js';
import { wheelPoint, CLASS_COLORS, CLASS_GLYPHS } from '../data/moves.js';
import { MOVE_CLASSES } from '../data/moves.js';
import { P1_KEYS, P2_KEYS } from '../input.js';

function keyLabel(code) {
  return code.replace('Key', '').replace('Arrow', '');
}

export function drawCodexScreen(ctx, ui, step) {
  ctx.fillStyle = '#140b06';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('CODEX — MOVES, FRAMES & CONTROLS', 640, 52);

  // Frame-data table.
  let y = 96;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('FIGHTER', 60, y);
  ctx.fillText('MOVE', 220, y);
  ctx.fillText('CLASS', 430, y);
  ctx.fillText('START', 540, y);
  ctx.fillText('ACTIVE', 620, y);
  ctx.fillText('RECOVER', 710, y);
  ctx.fillText('DMG', 810, y);
  ctx.fillText('REACH', 880, y);
  y += 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(1000, y); ctx.stroke();
  y += 24;
  for (const def of FIGHTERS) {
    ctx.fillStyle = def.color;
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(def.name, 60, y + 34);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '400 13px system-ui, sans-serif';
    ctx.fillText(def.title, 60, y + 54);
    for (const key of MOVE_ORDER) {
      const m = def.moves[key];
      ctx.fillStyle = '#fff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(m.name, 220, y);
      ctx.fillStyle = CLASS_COLORS[m.cls];
      ctx.fillText(`${CLASS_GLYPHS[m.cls]} ${m.cls}`, 430, y);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(`${m.su}f`, 540, y);
      ctx.fillText(`${m.ac}f`, 620, y);
      ctx.fillText(`${m.rc}f`, 710, y);
      ctx.fillText(String(m.dmg), 810, y);
      ctx.fillText(`${m.reach}px`, 880, y);
      y += 21;
    }
    y += 12;
  }

  // Counter wheel, large, right side.
  const cx = 1120, cy = 250, r = 84;
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.arc(cx, cy, r + 30, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const a = MOVE_CLASSES[i];
    const b = MOVE_CLASSES[(i + 1) % 3];
    const pa = wheelPoint(a, cx, cy, r);
    const pb = wheelPoint(b, cx, cy, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.fillStyle = CLASS_COLORS[a];
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const midX = (pa.x + pb.x) / 2, midY = (pa.y + pb.y) / 2;
    ctx.fillText('›', midX, midY + 5);
  }
  for (const cls of MOVE_CLASSES) {
    const p = wheelPoint(cls, cx, cy, r);
    ctx.fillStyle = CLASS_COLORS[cls];
    ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#140b06';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CLASS_GLYPHS[cls], p.x, p.y + 8);
    ctx.fillStyle = '#fff';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(cls.toUpperCase(), p.x, p.y + 48);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STRIKE beats FEINT', cx, cy + 132);
  ctx.fillText('FEINT beats GUARD', cx, cy + 154);
  ctx.fillText('GUARD beats STRIKE', cx, cy + 176);

  // Controls.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText('CONTROLS', 1040, 470);
  const rows = [
    ['Move', P1_KEYS.left, P2_KEYS.left], ['Jump', P1_KEYS.jump, P2_KEYS.jump],
    ['Guard (hold)', P1_KEYS.guard, P2_KEYS.guard], ['Jab', P1_KEYS.jab, P2_KEYS.jab],
    ['Heavy', P1_KEYS.heavy, P2_KEYS.heavy], ['Sweep', P1_KEYS.sweep, P2_KEYS.sweep],
    ['Upper', P1_KEYS.upper, P2_KEYS.upper], ['Special (50 meter)', P1_KEYS.special, P2_KEYS.special],
    ['Throw (beats guard)', P1_KEYS.throw, P2_KEYS.throw],
  ];
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('P1', 1040, 496);
  ctx.fillText('P2', 1150, 496);
  rows.forEach(([label, k1, k2], i) => {
    const ry = 518 + i * 20;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(label, 1040, ry);
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(keyLabel(k1), 1040 + 130, ry);
    ctx.fillStyle = '#3ca8ff';
    ctx.fillText(keyLabel(k2), 1150, ry);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESC — back to title', 640, 690);
}
