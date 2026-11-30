// Sparks: the particle pool. Bursts spawn at the contact point and age in
// steps, so a staged shot can age them 9 steps and the burst reads as a
// burst. An impact star — a filled 8-point star — marks the exact contact.
export function makeSparks() {
  return { parts: [], stars: [] };
}

export function spawnBurst(sparks, x, y, color, count = 16, speed = 5) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const v = speed * (0.4 + Math.random() * 0.8);
    sparks.parts.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 1.5,
      life: 14 + Math.floor(Math.random() * 10), maxLife: 24,
      size: 2 + Math.random() * 4, color,
    });
  }
}

export function spawnStar(sparks, x, y, color, radius = 26) {
  sparks.stars.push({ x, y, color, radius, life: 10, maxLife: 10 });
}

export function spawnBlockSpark(sparks, x, y) {
  spawnBurst(sparks, x, y, '#7ec8ff', 12, 4);
}

export function ageSparks(sparks, steps) {
  for (let s = 0; s < steps; s += 1) stepSparks(sparks);
}

export function stepSparks(sparks) {
  for (const p of sparks.parts) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.96; p.life -= 1;
  }
  sparks.parts = sparks.parts.filter((p) => p.life > 0);
  for (const st of sparks.stars) st.life -= 1;
  sparks.stars = sparks.stars.filter((st) => st.life > 0);
}

function drawStar(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const ang = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSparks(ctx, sparks) {
  for (const p of sparks.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const st of sparks.stars) {
    drawStar(ctx, st.x, st.y, st.radius, st.color, Math.max(0, st.life / st.maxLife));
  }
}

// The block echo: a glow + impact star drawn ABOVE the title panels, so
// the block reads at contact-sheet size even where the UI veils the fight
// underneath. Used only by the title shot's live block freeze.
export function drawBlockEcho(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 130);
  glow.addColorStop(0, 'rgba(126,200,255,0.55)');
  glow.addColorStop(1, 'rgba(126,200,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 130, y - 130, 260, 260);
  drawStar(ctx, x, y, 40, '#9ed8ff', 0.95);
  drawStar(ctx, x, y, 22, '#ffffff', 0.9);
}
