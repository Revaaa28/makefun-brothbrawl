// Synthesised WebAudio sound: hits, blocks, clashes, the KO gong and UI
// blips. No samples, no network — every sound is an oscillator or a noise
// buffer built at runtime. Silent until the first key press unlocks audio.
export function makeSynth() {
  return { ctx: null, unlocked: false };
}

function ensure(synth) {
  if (synth.ctx) return synth.ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    synth.ctx = new AC();
    synth.unlocked = true;
  } catch {
    synth.ctx = null;
  }
  return synth.ctx;
}

export function unlockAudio(synth) {
  const ctx = ensure(synth);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(synth, freq, dur, type, gain, slideTo) {
  const ctx = ensure(synth);
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(synth, dur, gain, filterFreq) {
  const ctx = ensure(synth);
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export function hitSound(synth, kind, counter) {
  if (kind === 'special') { noise(synth, 0.22, 0.5, 900); tone(synth, 90, 0.3, 'sine', 0.5, 45); }
  else if (kind === 'heavy') { noise(synth, 0.16, 0.42, 1200); tone(synth, 140, 0.18, 'triangle', 0.4, 70); }
  else if (kind === 'mid') { noise(synth, 0.1, 0.32, 1800); tone(synth, 200, 0.12, 'triangle', 0.3, 110); }
  else { noise(synth, 0.07, 0.26, 2400); tone(synth, 260, 0.08, 'square', 0.18, 150); }
  if (counter) tone(synth, 880, 0.12, 'sine', 0.25, 1320);
}

export function blockSound(synth) {
  tone(synth, 620, 0.1, 'square', 0.2, 420);
  noise(synth, 0.06, 0.2, 4000);
}

export function clashSound(synth) {
  tone(synth, 520, 0.14, 'square', 0.28, 240);
  tone(synth, 780, 0.14, 'square', 0.2, 360);
}

export function koSound(synth) {
  tone(synth, 98, 1.4, 'sine', 0.5, 49);
  tone(synth, 147, 1.1, 'sine', 0.3, 73);
  noise(synth, 0.5, 0.3, 500);
}

export function whooshSound(synth) {
  noise(synth, 0.18, 0.22, 3000);
}

export function blipSound(synth) {
  tone(synth, 660, 0.07, 'sine', 0.2, 880);
}

export function gongSound(synth) {
  tone(synth, 196, 0.9, 'sine', 0.4, 98);
}

// One object with every sound the feel director and the UI call.
export function synthApi(synth) {
  return {
    hit: (kind, counter) => hitSound(synth, kind, counter),
    block: () => blockSound(synth),
    clash: () => clashSound(synth),
    ko: () => koSound(synth),
    whoosh: () => whooshSound(synth),
    blip: () => blipSound(synth),
    gong: () => gongSound(synth),
    unlock: () => unlockAudio(synth),
  };
}
