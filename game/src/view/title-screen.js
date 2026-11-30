// The title screen: a content map. Modes, difficulty, the campaign ladder
// of named rivals with BEATEN / NEXT / LOCKED, the counter wheel and the
// roster strip — one frame that inventories the whole game.
import { VIEW_W, VIEW_H } from '../config.js';
import { FIGHTERS } from '../data/fighters.js';
import { RIVALS } from '../data/rivals.js';
import { STAGES } from '../data/stages.js';
import { drawFighterPreview } from './fighters-art.js';
import { drawMiniWheel } from './hud.js';

export const MENU_ITEMS = ['VERSUS — 2 PLAYERS', 'CPU VERSUS', 'CAMPAIGN', 'CODEX — MOVES & CONTROLS'];
export const DIFFS = ['Easy', 'Normal', 'Hard'];

export function drawTitleScreen(ctx, ui, step, opts = {}) {
  if (opts.backdrop) {
    // Backdrop mode: the title UI floats over a live fight scene (used by
    // the title shot, where a blocked heavy freezes behind the menu). The
    // panels are translucent so the guard arc, sparks and callouts read
    // through, and the text stays on top, crisp.
    // v3: panels thinned (0.48 -> 0.30) so the block freeze — guard arc,
    // fighters' bodies — reads through instead of sitting under a veil.
    // The block echo (glow + star) is drawn above the panels in main.js.
    // v4: the side panels are also SMALLER — trimmed in from the centre
    // gap (inner edges 516/588 -> 496/608) and lightened again (0.30 ->
    // 0.24), the bottom band lightened (0.45 -> 0.40): less of the frozen
    // pair sits behind a panel, so the block reads with less clutter
    // around it. Menu and ladder content are unchanged.
    ctx.fillStyle = 'rgba(20,11,6,0.35)';
    ctx.fillRect(0, 0, VIEW_W, 162);
    ctx.fillStyle = 'rgba(20,11,6,0.24)';
    ctx.fillRect(64, 190, 432, 340);
    ctx.fillRect(608, 190, 608, 340);
    ctx.fillStyle = 'rgba(20,11,6,0.40)';
    ctx.fillRect(0, 534, VIEW_W, 186);
  } else {
    ctx.fillStyle = '#140b06';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Warm market glow behind the title.
    const glow = ctx.createRadialGradient(640, 120, 10, 640, 120, 420);
    glow.addColorStop(0, 'rgba(255,179,71,0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_W, 420);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('BROTHBRAWL', 640, 118);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('A two-player night-market soup duel — last broth cauldron wins.', 640, 152);

  // Menu, left.
  ctx.textAlign = 'left';
  MENU_ITEMS.forEach((item, i) => {
    const y = 220 + i * 52;
    const sel = i === ui.menuIndex;
    if (sel) {
      ctx.fillStyle = 'rgba(255,210,60,0.16)';
      ctx.fillRect(76, y - 34, 430, 44);
      ctx.fillStyle = '#ffd23c';
      ctx.fillText('▶', 88, y);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
    }
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(item, 118, y);
  });
  // Difficulty row.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('CPU DIFFICULTY', 118, 452);
  DIFFS.forEach((d, i) => {
    const x = 118 + i * 110;
    const sel = d === ui.difficulty;
    ctx.fillStyle = sel ? '#ffd23c' : 'rgba(255,255,255,0.55)';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText((sel ? '● ' : '○ ') + d, x, 482);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('P1: A/D move · F select    P2: ←/→ move · K select', 118, 516);

  // Campaign ladder, right.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAMPAIGN LADDER', 600, 208);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(`${ui.campaignRung} / ${RIVALS.length} BEATEN`, 1184, 208);
  ctx.textAlign = 'left';
  RIVALS.forEach((r, i) => {
    const y = 238 + i * 62;
    const state = i < ui.campaignRung ? 'BEATEN' : i === ui.campaignRung ? 'NEXT DUEL' : 'LOCKED';
    const col = state === 'BEATEN' ? '#7fd4c8' : state === 'NEXT DUEL' ? '#ffd23c' : 'rgba(255,255,255,0.4)';
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(600, y - 24, 600, 50);
    ctx.fillStyle = col;
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(`${r.name} — ${r.title}`, 616, y + 2);
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${'★'.repeat(r.stars)}  ${state}`, 1184, y + 2);
    ctx.textAlign = 'left';
  });
  // Blessings held.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`BLESSINGS: ${ui.blessings.length ? ui.blessings.join(' · ') : 'none yet — win a rung, pick 1 of 3'}`, 600, 516);

  // Roster strip along the bottom, fighters standing on y=650. The counts
  // line sits at the very bottom (y=706) so no fighter's head can cover it.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('4 FIGHTERS · 24 MOVES · 3 STAGES · 4-RIVAL CAMPAIGN', 640, 706);
  FIGHTERS.forEach((def, i) => {
    const x = 240 + i * 270;
    drawFighterPreview(ctx, def, x, 650, 0.52, { step });
    ctx.fillStyle = '#fff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(def.name, x, 676);
  });
  // Counter wheel, bottom-right corner, label centred beneath it so it
  // cannot run over KUKUS's name.
  drawMiniWheel(ctx, 1180, 640);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STRIKE > FEINT > GUARD', 1180, 694);
  ctx.textAlign = 'left';
}
