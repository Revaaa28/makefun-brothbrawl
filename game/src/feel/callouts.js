// Callouts: floating combat text — damage numbers, COUNTER!, BLOCKED,
// combo counts — that rise and fade above the fight.
export function makeCallouts() {
  return { items: [] };
}

export function addCallout(callouts, text, x, y, color = '#ffffff', size = 30) {
  callouts.items.push({ text, x, y, color, size, life: 42, maxLife: 42 });
}

export function stepCallouts(callouts) {
  for (const c of callouts.items) {
    c.y -= 0.9; c.life -= 1;
  }
  callouts.items = callouts.items.filter((c) => c.life > 0);
}

export function clearCallouts(callouts) {
  callouts.items = [];
}

export function drawCallouts(ctx, callouts) {
  for (const c of callouts.items) {
    const a = Math.min(1, c.life / 14);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${c.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,8,4,0.85)';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}
