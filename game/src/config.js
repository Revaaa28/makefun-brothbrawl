// BROTHBRAWL shared constants — the numbers the whole fight is tuned on.
// Frame data lives in data/fighters.js; these are the rules that never change.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;          // ground line the fighters stand on
export const STEPS_PER_SECOND = 60;  // fixed-step simulation
export const ROUND_SECONDS = 99;     // round timer
export const ROUNDS_TO_WIN = 2;      // best-of-3
export const ARENA_LEFT = 70;        // fighters may not walk past these walls
export const ARENA_RIGHT = 1210;
export const BODY_HALF = 34;         // half-width used for the hit-range gap

// Feel: hitstop freezes the simulation for this many steps, by move weight.
export const HITSTOP = { light: 2, mid: 4, heavy: 6, special: 8, clash: 4, ko: 12 };
// Chip damage through a guard, as a share of the move's damage.
export const CHIP = { Strike: 0.10, Feint: 0.30, Guard: 0 };
// A hit that lands while the victim is still winding up is a counter hit.
export const COUNTER_MULT = 1.4;
// Meter: a special costs 50; meter is earned by dealing and by taking damage.
export const SPECIAL_COST = 50;
export const METER_GAIN_DEALT = 1.1;
export const METER_GAIN_TAKEN = 0.6;
// Counter wheel: Strike beats Feint, Feint beats Guard, Guard beats Strike.
export const WHEEL = { Strike: 'Feint', Feint: 'Guard', Guard: 'Strike' };
export const MOVE_CLASSES = ['Strike', 'Feint', 'Guard'];
