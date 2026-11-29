// Meter: what a special costs, what earns it, and the spend check.
import { SPECIAL_COST, METER_GAIN_DEALT, METER_GAIN_TAKEN } from '../config.js';

export { SPECIAL_COST };

export function canSpecial(f) {
  return f.meter >= SPECIAL_COST;
}

export function gainOnDeal(f, dmg) {
  f.meter = Math.min(100, f.meter + dmg * METER_GAIN_DEALT);
}

export function gainOnTake(f, dmg) {
  f.meter = Math.min(100, f.meter + dmg * METER_GAIN_TAKEN);
}

export function spendSpecial(f) {
  if (!canSpecial(f)) return false;
  f.meter -= SPECIAL_COST;
  return true;
}
