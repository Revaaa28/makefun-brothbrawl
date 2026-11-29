// The blessing choice: after each campaign victory, pick 1 of 3 house
// blessings. Three cards, one choice, a permanent edge for the run.
import { VIEW_W } from '../config.js';

export function drawBlessingScreen(ctx, ui, step) {
  ctx.fillStyle = '#140b06';
  ctx.fillRect(0, 0, VIEW_W, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('THE HOUSE OFFERS A BLESSING', 640, 110);
  ctx.fillStyle = '#fff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`Rival ${ui.campaignRung} beaten — pick 1 of 3.`, 640, 152);

  ui.blessingChoices.forEach((b, i) => {
    const x = 190 + i * 310;
    const y = 220;
    const sel = i === ui.blessingCursor;
    ctx.fillStyle = sel ? 'rgba(255,210,60,0.16)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 270, 240);
    ctx.strokeStyle = sel ? '#ffd23c' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = sel ? 4 : 2;
    ctx.strokeRect(x, y, 270, 240);
    ctx.fillStyle = '#ffd23c';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`[${i + 1}]`, x + 135, y + 44);
    ctx.fillStyle = '#fff';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText(b.name, x + 135, y + 92);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(b.text, x + 135, y + 130);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('A/D choose · F take it', 640, 540);
}
