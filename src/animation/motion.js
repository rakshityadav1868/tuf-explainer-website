/* ---------------------------------------------------------------
   Movement helpers shared by the scenes.
   --------------------------------------------------------------- */

import { beat, easeInOut } from './easing.js';

/**
 * Walk a character from `fromX` to `toX` between two scene times.
 * The returned walk phase is distance-based, so the legs always match
 * the speed and nobody moon-walks.
 *
 * @returns {{ x: number, walk: number, done: boolean, moving: boolean }}
 */
export function travel(t, start, end, fromX, toX) {
  const p = beat(t, start, end);
  const eased = easeInOut(p);
  const x = fromX + (toX - fromX) * eased;
  const moving = t > start && t < end;
  return {
    x,
    walk: moving ? (Math.abs(x - fromX) / 24) * Math.PI : 0,
    moving,
    done: p >= 1,
  };
}

/**
 * A stamping gesture: raise the arm, press, release.
 * Returns 0..1 arm position plus the exact moment of contact.
 */
export function stampGesture(t, start, dur = 0.5) {
  const p = beat(t, start, start + dur);
  // Up quickly, hold, then snap down onto the door.
  const arm = p < 0.45 ? easeInOut(p / 0.45) : 1 - easeInOut((p - 0.45) / 0.55) * 0.85;
  return { arm, contactAt: start + dur * 0.55, pressed: t >= start + dur * 0.55 };
}
