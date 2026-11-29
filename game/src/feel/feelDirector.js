// The feel director: every fight event flows through here and comes out as
// hitstop, shake, sparks, callouts and sound — one place, one mapping, so
// the juice is a system, not scattered tricks.
import { freeze } from './hitstop.js';
import { addShake } from './shake.js';
import { spawnBurst, spawnStar, spawnBlockSpark } from './sparks.js';
import { addCallout } from './callouts.js';
import { FLOOR_Y } from '../config.js';

function contactPoint(att, vic) {
  const midX = (att.x + vic.x) / 2;
  return { x: midX, y: FLOOR_Y - 150 };
}

export function handleFeelEvent(feel, event, audio) {
  const { hitstop, shake, sparks, callouts } = feel;
  if (event.type === 'hit') {
    const { x, y } = contactPoint(event.attacker, event.victim);
    const kind = event.move.kind === 'special' ? 'special'
      : event.move.kind === 'heavy' ? 'heavy'
      : event.move.kind === 'light' ? 'light' : 'mid';
    freeze(hitstop, kind);
    addShake(shake, event.move.kind === 'special' ? 0.55 : event.move.kind === 'heavy' ? 0.4 : 0.22);
    spawnBurst(sparks, x, y, '#ffd23c', 20, 5.5);
    spawnBurst(sparks, x, y, '#ff5a3c', 10, 3.5);
    spawnStar(sparks, x, y, '#fff3d6', 26);
    addCallout(callouts, `-${event.damage}`, x + 40, y - 46, '#ffe9a8', 34);
    if (event.counter) {
      addCallout(callouts, 'COUNTER!', x, y - 88, '#ff5a3c', 40);
    }
    if (event.combo >= 2) {
      addCallout(callouts, `${event.combo} HITS!`, x - 90, y - 60, '#7fd4c8', 26);
    }
    audio?.hit(kind, event.counter);
  } else if (event.type === 'throw') {
    const { x, y } = contactPoint(event.attacker, event.victim);
    freeze(hitstop, 'mid');
    addShake(shake, 0.4);
    spawnBurst(sparks, x, y, '#ffd23c', 16, 5);
    spawnStar(sparks, x, y, '#fff3d6', 22);
    addCallout(callouts, 'THROWN!', x, y - 88, '#ffd23c', 36);
    addCallout(callouts, `-${event.damage}`, x + 40, y - 46, '#ffe9a8', 34);
    if (event.combo >= 2) {
      addCallout(callouts, `${event.combo} HITS!`, x - 90, y - 60, '#7fd4c8', 26);
    }
    audio?.hit('mid', false);
  } else if (event.type === 'block') {
    const { x, y } = contactPoint(event.attacker, event.victim);
    freeze(hitstop, 'light');
    addShake(shake, 0.14);
    spawnBlockSpark(sparks, x, y);
    addCallout(callouts, 'BLOCKED', x, y - 70, '#7ec8ff', 30);
    addCallout(callouts, `chip -${event.chip}`, x + 56, y - 40, '#bcd8ff', 22);
    audio?.block();
  } else if (event.type === 'clash') {
    const { x, y } = contactPoint(event.a, event.b);
    freeze(hitstop, 'clash');
    addShake(shake, 0.3);
    spawnBurst(sparks, x, y, '#ffffff', 18, 5);
    addCallout(callouts, 'CLASH!', x, y - 70, '#ffffff', 32);
    audio?.clash();
  } else if (event.type === 'roundEnd') {
    freeze(hitstop, 'ko');
    addShake(shake, 0.7);
    audio?.ko();
  } else if (event.type === 'projectile') {
    audio?.whoosh();
  } else if (event.type === 'land') {
    addShake(shake, 0.06);
  }
}
