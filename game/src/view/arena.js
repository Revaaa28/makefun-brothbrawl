// The arena: three night-market stages, drawn in code. Sky gradient, a
// mid-ground that stays behind the sprites, lanterns, a floor band and
// drifting embers. The stage dresses the fight and never fights it.
import { VIEW_W, VIEW_H, FLOOR_Y } from '../config.js';
import { makeRng } from '../random.js';

const EMBERS = [];
{
  const rng = makeRng(99);
  for (let i = 0; i < 46; i += 1) {
    EMBERS.push({ x: rng() * VIEW_W, y: 80 + rng() * 480, s: 1 + rng() * 2.4, v: 0.25 + rng() * 0.6, ph: rng() * 6 });
  }
}

export function drawStage(ctx, stage, step, seed = 1) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(0.72, stage.skyBot);
  grad.addColorStop(1, '#140b06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Distant rooftops, darker than the sky.
  ctx.fillStyle = 'rgba(10,6,10,0.55)';
  const rng = makeRng(seed * 31 + 7);
  let rx = -20;
  while (rx < VIEW_W) {
    const w = 90 + rng() * 130;
    const h = 60 + rng() * 110;
    ctx.fillRect(rx, 470 - h, w, h);
    ctx.beginPath();
    ctx.moveTo(rx - 8, 470 - h); ctx.lineTo(rx + w / 2, 470 - h - 34); ctx.lineTo(rx + w + 8, 470 - h);
    ctx.closePath(); ctx.fill();
    rx += w + 14;
  }

  if (stage.props === 'stalls') drawStalls(ctx);
  else if (stage.props === 'bridge') drawBridge(ctx, stage);
  else drawRooftop(ctx, stage);

  // Floor band and its lit edge.
  ctx.fillStyle = stage.floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = stage.floorLine;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < VIEW_W; x += 46) ctx.fillRect(x, FLOOR_Y + 26, 22, 3);

  // Lantern string across the top.
  drawLanterns(ctx, stage, step);

  // Drifting embers, always behind the fighters.
  for (const e of EMBERS) {
    const y = e.y - ((step * e.v + e.ph * 40) % 520);
    const a = 0.25 + 0.35 * Math.abs(Math.sin(step * 0.02 + e.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(e.x, y < 60 ? y + 520 : y, e.s, e.s);
  }
  ctx.globalAlpha = 1;
}

function drawLanterns(ctx, stage, step) {
  ctx.strokeStyle = 'rgba(30,16,8,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.quadraticCurveTo(VIEW_W / 2, 108, VIEW_W, 66);
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const t = (i + 0.5) / 9;
    const x = t * VIEW_W;
    const y = 66 + Math.sin(t * Math.PI) * 40;
    const sway = Math.sin(step * 0.02 + i) * 3;
    const glow = ctx.createRadialGradient(x + sway, y + 16, 2, x + sway, y + 16, 46);
    glow.addColorStop(0, stage.lantern);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = glow;
    ctx.fillRect(x - 46, y - 30, 92, 92);
    ctx.globalAlpha = 1;
    ctx.fillStyle = stage.lantern;
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 16, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,30,10,0.85)';
    ctx.fillRect(x + sway - 13, y - 4, 26, 4);
    ctx.fillRect(x + sway - 13, y + 30, 26, 4);
  }
}

function drawStalls(ctx) {
  // Market stall awnings on the left and right, low and dark.
  for (const [x, c] of [[40, '#7a3b2e'], [1010, '#5e2b4a']]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, 430); ctx.lineTo(x + 230, 430); ctx.lineTo(x + 210, 470); ctx.lineTo(x + 20, 470);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x + 14 + i * 44, 430, 20, 40);
    ctx.fillStyle = '#2c1a12';
    ctx.fillRect(x + 16, 470, 198, 142);
  }
  // The cauldron that started the fight, centre-back, steaming.
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.ellipse(640, 520, 90, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.ellipse(640, 500, 82, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath(); ctx.ellipse(640, 498, 68, 18, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBridge(ctx, stage) {
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(640, 420, 1280, 470); ctx.stroke();
  ctx.fillStyle = stage.accent;
  ctx.globalAlpha = 0.5;
  for (let x = 60; x < VIEW_W; x += 120) {
    ctx.fillRect(x, 428, 4, 40);
    ctx.beginPath(); ctx.arc(x + 2, 424, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Water shimmer below the bridge line.
  ctx.fillStyle = 'rgba(127,212,200,0.10)';
  for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, 540, 54, 3);
}

function drawRooftop(ctx, stage) {
  ctx.fillStyle = '#1c0f22';
  ctx.fillRect(0, 470, VIEW_W, 142);
  ctx.fillStyle = stage.accent;
  ctx.globalAlpha = 0.35;
  for (let x = 90; x < VIEW_W; x += 170) {
    ctx.beginPath(); ctx.arc(x, 470, 26, Math.PI, 0); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A big cauldron on the roof, right side.
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.ellipse(1090, 500, 80, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath(); ctx.ellipse(1090, 482, 66, 18, 0, 0, Math.PI * 2); ctx.fill();
}
