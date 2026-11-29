// Hitstop: the named system that freezes the simulation for a few steps so
// a hit lands. Light hits freeze 2 steps, heavies 6, specials 8, a clash
// 4, a KO 12. While frozen, the sim does not step — the render does.
import { HITSTOP } from '../config.js';

export { HITSTOP };

export function makeHitstop() {
  return { frozen: 0 };
}

export function freeze(hitstop, kind) {
  const steps = HITSTOP[kind] ?? HITSTOP.light;
  hitstop.frozen = Math.max(hitstop.frozen, steps);
}

// True while the sim is frozen. The caller steps the render, not the fight.
export function isFrozen(hitstop) {
  return hitstop.frozen > 0;
}

export function tickHitstop(hitstop) {
  if (hitstop.frozen > 0) hitstop.frozen -= 1;
}
