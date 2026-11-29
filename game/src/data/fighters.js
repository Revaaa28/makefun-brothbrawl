// The roster: four silhouette-first procedural fighters, each with six moves.
// Frame data is su/ac/rc steps, damage, reach in px — and it is printed in
// the game on the select and codex screens, so the match-up is learnable.
// Classes: jab/heavy/upper are Strike, sweep is Feint; specials are Strike
// for Buluk and Kukus, Feint for Cili and Mei. Throws are Feint-class grabs:
// unblockable at close range, stuffed by a live attack, and a throw against
// a throw techs out (same class trades on the wheel).
export const FIGHTERS = [
  {
    id: 'buluk', name: 'BULUK', title: 'Soup Golem',
    subtitle: 'Slow, heavy, and\nimpossible to move.',
    color: '#8a6f4d', dark: '#5d4830', light: '#c9a06a', accent: '#ffb347',
    hp: 112, walk: 2.6, height: 1.12, power: 5, speed: 2, range: 4,
    moves: {
      jab:     { name: 'Ladle Jab',        su: 6,  ac: 3, rc: 10, dmg: 7,  reach: 96,  cls: 'Strike', kind: 'light' },
      heavy:   { name: 'Cauldron Swing',   su: 16, ac: 4, rc: 26, dmg: 18, reach: 150, cls: 'Strike', kind: 'heavy' },
      sweep:   { name: 'Broth Sweep',      su: 11, ac: 4, rc: 18, dmg: 11, reach: 120, cls: 'Feint',  kind: 'mid' },
      upper:   { name: 'Steam Upper',      su: 10, ac: 4, rc: 20, dmg: 13, reach: 106, cls: 'Strike', kind: 'mid' },
      special: { name: 'Cauldron Slam',    su: 15, ac: 6, rc: 26, dmg: 20, reach: 168, cls: 'Strike', kind: 'special', lunge: 130 },
      throw:   { name: 'Cauldron Toss',    su: 9,  ac: 3, rc: 22, dmg: 11, reach: 48,  cls: 'Feint',  kind: 'mid', throw: true },
    },
  },
  {
    id: 'cili', name: 'CILI', title: 'Chili-Oil Imp',
    subtitle: 'Small, fast, and\nburning to be noticed.',
    color: '#e33d2e', dark: '#8f1f14', light: '#ff8a5c', accent: '#ffd23c',
    hp: 92, walk: 4.3, height: 0.82, power: 2, speed: 5, range: 2,
    moves: {
      jab:     { name: 'Ember Flick',      su: 4,  ac: 3, rc: 6,  dmg: 5,  reach: 70,  cls: 'Strike', kind: 'light' },
      heavy:   { name: 'Oil Splash',       su: 10, ac: 4, rc: 15, dmg: 11, reach: 98,  cls: 'Strike', kind: 'heavy' },
      sweep:   { name: 'Low Sizzle',       su: 7,  ac: 4, rc: 12, dmg: 7,  reach: 86,  cls: 'Feint',  kind: 'mid' },
      upper:   { name: 'Flame Pop',        su: 7,  ac: 4, rc: 14, dmg: 9,  reach: 78,  cls: 'Strike', kind: 'mid' },
      special: { name: 'Slick Dash',       su: 9,  ac: 8, rc: 18, dmg: 12, reach: 84,  cls: 'Feint',  kind: 'special', dashThrough: true },
      throw:   { name: 'Oil Slick Grab',   su: 7,  ac: 3, rc: 16, dmg: 8,  reach: 44,  cls: 'Feint',  kind: 'mid', throw: true },
    },
  },
  {
    id: 'mei', name: 'MEI', title: 'Auntie Thousand-Strand',
    subtitle: 'The longest reach\nin the market.',
    color: '#2e8f86', dark: '#17544f', light: '#7fd4c8', accent: '#fff3d6',
    hp: 100, walk: 3.2, height: 1.0, power: 3, speed: 3, range: 5,
    moves: {
      jab:     { name: 'Noodle Flick',     su: 6,  ac: 3, rc: 9,  dmg: 6,  reach: 106, cls: 'Strike', kind: 'light' },
      heavy:   { name: 'Full Extension',   su: 14, ac: 4, rc: 22, dmg: 13, reach: 170, cls: 'Strike', kind: 'heavy' },
      sweep:   { name: 'Low Strand',       su: 10, ac: 4, rc: 16, dmg: 9,  reach: 140, cls: 'Feint',  kind: 'mid' },
      upper:   { name: 'Rising Ladle',     su: 9,  ac: 4, rc: 18, dmg: 10, reach: 120, cls: 'Strike', kind: 'mid' },
      special: { name: 'Thousand-Strand Lash', su: 13, ac: 5, rc: 24, dmg: 15, reach: 196, cls: 'Feint', kind: 'special', pull: 90 },
      throw:   { name: 'Noodle Snare',     su: 8,  ac: 3, rc: 18, dmg: 9,  reach: 52,  cls: 'Feint',  kind: 'mid', throw: true },
    },
  },
  {
    id: 'kukus', name: 'KUKUS', title: 'Steam-Pot Monk',
    subtitle: 'Patient, round,\nand full of pressure.',
    color: '#7a6fb8', dark: '#4a3f7d', light: '#b3a8e8', accent: '#e8f4ff',
    hp: 104, walk: 3.4, height: 0.98, power: 4, speed: 3, range: 3,
    moves: {
      jab:     { name: 'Palm Tap',         su: 5,  ac: 3, rc: 8,  dmg: 6,  reach: 82,  cls: 'Strike', kind: 'light' },
      heavy:   { name: 'Pot Slam',         su: 13, ac: 4, rc: 20, dmg: 14, reach: 124, cls: 'Strike', kind: 'heavy' },
      sweep:   { name: 'Low Steam',        su: 9,  ac: 4, rc: 15, dmg: 9,  reach: 102, cls: 'Feint',  kind: 'mid' },
      upper:   { name: 'Boiling Upper',    su: 8,  ac: 4, rc: 17, dmg: 12, reach: 98,  cls: 'Strike', kind: 'mid' },
      special: { name: 'Steam Burst',      su: 12, ac: 5, rc: 22, dmg: 14, reach: 150, cls: 'Strike', kind: 'special', projectile: true, projSpeed: 7 },
      throw:   { name: 'Steam Lift',       su: 8,  ac: 3, rc: 18, dmg: 9,  reach: 46,  cls: 'Feint',  kind: 'mid', throw: true },
    },
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}

// The six moves in input order, for the select/codex tables.
export const MOVE_ORDER = ['jab', 'heavy', 'sweep', 'upper', 'special', 'throw'];
