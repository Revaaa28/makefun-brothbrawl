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

export function drawStage(ctx, stage, step, seed = 1, opts = {}) {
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

  // The upper half, dressed: hanging market banners, a crowd watching from
  // the back, and steam rising off the cauldrons — density top to bottom.
  // v4 cover only (opts.quiet): all of it is stripped — the background goes
  // silent so the hero frame's combat state is the only loud thing in it.
  if (!opts.quiet) {
    drawBanners(ctx, stage, step);
    drawCrowd(ctx, seed);
    drawSteam(ctx, step);
  }

  // Floor band and its lit edge.
  ctx.fillStyle = stage.floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = stage.floorLine;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < VIEW_W; x += 46) ctx.fillRect(x, FLOOR_Y + 26, 22, 3);

  // Lantern string across the top.
  drawLanterns(ctx, stage, step);
  // A second, lower lantern row, smaller and dimmer, to fill the middle sky.
  // (Skipped in the v4 cover's quiet mode — one lantern row is kept.)
  if (!opts.quiet) drawLanternRow(ctx, stage, step, 168, 26, 7, 9, 0.85);

  // Drifting embers, always behind the fighters.
  for (const e of EMBERS) {
    const y = e.y - ((step * e.v + e.ph * 40) % 520);
    const a = 0.35 + 0.40 * Math.abs(Math.sin(step * 0.02 + e.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(e.x, y < 60 ? y + 520 : y, e.s, e.s);
  }
  ctx.globalAlpha = 1;
}

function drawLanternRow(ctx, stage, step, yBase, sag, count, r, alpha) {
  ctx.strokeStyle = 'rgba(30,16,8,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, yBase);
  ctx.quadraticCurveTo(VIEW_W / 2, yBase + sag, VIEW_W, yBase);
  ctx.stroke();
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = t * VIEW_W;
    const y = yBase + Math.sin(t * Math.PI) * sag;
    const sway = Math.sin(step * 0.02 + i * 2) * 2;
    ctx.globalAlpha = alpha * 0.40;
    const glow = ctx.createRadialGradient(x + sway, y + 12, 2, x + sway, y + 12, 34);
    glow.addColorStop(0, stage.lantern);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 34, y - 22, 68, 68);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = stage.lantern;
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 12, r, r + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,30,10,0.85)';
    ctx.fillRect(x + sway - r, y - 2, r * 2, 3);
    ctx.fillRect(x + sway - r, y + 22, r * 2, 3);
  }
  ctx.globalAlpha = 1;
}

function drawLanterns(ctx, stage, step) {
  drawLanternRow(ctx, stage, step, 66, 40, 9, 13, 1);
}

// Hanging market banners, off the timer's centre so the HUD stays clean.
function drawBanners(ctx, stage, step) {
  const cols = ['#7a3b2e', '#2e8f86', '#8a6f2e', '#5e2b4a'];
  const xs = [140, 430, 880, 1140];
  xs.forEach((x, i) => {
    const len = 120 + ((i * 37) % 60);
    const sway = Math.sin(step * 0.015 + i * 1.7) * 3;
    ctx.fillStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(x - 26 + sway, 0);
    ctx.lineTo(x + 26 + sway, 0);
    ctx.lineTo(x + 26 + sway, len - 18);
    ctx.lineTo(x + sway, len);
    ctx.lineTo(x - 26 + sway, len - 18);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(x + sway, len - 58, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc(x + sway, len - 58, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

// A crowd watching from the back of the market, silhouetted against the
// rooftops — heads and shoulders only, behind the fighters' feet.
function drawCrowd(ctx, seed) {
  const rng = makeRng(seed * 57 + 3);
  ctx.fillStyle = 'rgba(8,5,8,0.5)';
  for (let i = 0; i < 16; i += 1) {
    const x = 30 + rng() * (VIEW_W - 60);
    const h = 34 + rng() * 22;
    const w = 16 + rng() * 10;
    ctx.beginPath();
    ctx.ellipse(x, 468 - h / 2 + 8, w / 2 + 6, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 468 - h - 2, 9 + rng() * 3, 0, Math.PI * 2);
    ctx.fill();
    // A few of them hold little lanterns.
    if (rng() < 0.3) {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + w / 2 + 8, 468 - h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(8,5,8,0.5)';
    }
  }
}

// Steam wisps rising off the cauldrons and stalls.
function drawSteam(ctx, step) {
  const sources = [[640, 500], [150, 468], [1130, 468]];
  ctx.strokeStyle = 'rgba(232,244,255,0.13)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  sources.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    const drift = Math.sin(step * 0.03 + i * 2.1) * 14;
    ctx.quadraticCurveTo(x - 18 + drift, y - 60, x + 6 + drift, y - 120);
    ctx.quadraticCurveTo(x + 24 + drift, y - 170, x - 4 + drift, y - 210);
    ctx.stroke();
  });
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
  ctx.fillStyle = 'rgba(127,212,200,0.16)';
  for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, 540, 54, 3);
}

function drawRooftop(ctx, stage) {
  ctx.fillStyle = '#2a1836';
  ctx.fillRect(0, 470, VIEW_W, 142);
  ctx.fillStyle = stage.accent;
  ctx.globalAlpha = 0.45;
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
