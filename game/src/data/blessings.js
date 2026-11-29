// House blessings: after each campaign victory the player picks 1 of 3.
// Each blessing is one small, named, permanent edge for the rest of the run.
export const BLESSINGS = [
  { id: 'broth',   name: 'Extra Broth',   text: '+12 max health',      apply: (s) => { s.maxHp += 12; s.hp = Math.min(s.maxHp, s.hp + 12); } },
  { id: 'ember',   name: 'Ember Start',   text: 'Start each round with 50 meter', apply: (s) => { s.meterStart = 50; } },
  { id: 'sharp',   name: 'Sharp Ladle',   text: '+2 damage on every hit', apply: (s) => { s.dmgBonus = (s.dmgBonus ?? 0) + 2; } },
  { id: 'steady',  name: 'Steady Feet',   text: 'Walk 15% faster',     apply: (s) => { s.walkMult = (s.walkMult ?? 1) * 1.15; } },
  { id: 'thick',   name: 'Thick Skin',    text: 'Take 15% less damage', apply: (s) => { s.defense = (s.defense ?? 1) * 0.85; } },
  { id: 'quick',   name: 'Quick Hands',   text: 'Startup 1 step faster', apply: (s) => { s.startupBonus = (s.startupBonus ?? 0) + 1; } },
];

export function pickBlessings(rng, count = 3) {
  const pool = [...BLESSINGS];
  const out = [];
  while (out.length < count && pool.length > 0) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}
