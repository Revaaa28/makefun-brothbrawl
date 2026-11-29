// Screen shake: trauma rises on hits, decays every step, and the offset is
// the square of the trauma so big hits shake much harder than small ones.
export function makeShake() {
  return { trauma: 0 };
}

export function addShake(shake, amount) {
  shake.trauma = Math.min(1, shake.trauma + amount);
}

export function shakeOffset(shake, rng) {
  const t = shake.trauma * shake.trauma;
  return {
    x: (rng() * 2 - 1) * 14 * t,
    y: (rng() * 2 - 1) * 10 * t,
  };
}

export function tickShake(shake) {
  shake.trauma = Math.max(0, shake.trauma - 0.09);
}
