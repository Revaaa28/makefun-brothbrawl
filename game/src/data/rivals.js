// The campaign ladder: four named rivals, each a fighter with a title and a
// star rating, fought in order. The title screen shows BEATEN / NEXT /
// LOCKED for each rung, so the run structure is visible before a fight.
import { fighterById } from './fighters.js';

export const RIVALS = [
  { fighterId: 'cili',  name: 'CILI',  title: 'Chili-Oil Imp',        stars: 1, taunt: 'Too slow, old pot!' },
  { fighterId: 'mei',   name: 'MEI',   title: 'Auntie Thousand-Strand', stars: 2, taunt: 'Eat your noodles, child.' },
  { fighterId: 'kukus', name: 'KUKUS', title: 'Steam-Pot Monk',       stars: 3, taunt: 'The broth decides. Not you.' },
  { fighterId: 'buluk', name: 'BULUK', title: 'Soup Golem',           stars: 4, taunt: 'THE CAULDRON IS MINE.' },
];

export function rivalAt(rung) {
  const r = RIVALS[Math.max(0, Math.min(RIVALS.length - 1, rung))];
  return { ...r, def: fighterById(r.fighterId) };
}

export const RIVAL_COUNT = RIVALS.length;
