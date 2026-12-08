/* ---------------------------------------------------------------
   SNAPSHOT: "Does this all belong together?"

   Three files are checked as one set. Sly swaps one for an older
   version, hoping the mismatch slips past, closing the book's
   thread: four checks, and nothing gets through all four by luck.

   Beat sheet:
     1.0  three files appear, all from the same set
     2.4  checked together: they match
     4.0  Sly arrives
     5.8  he swaps one file for an older version
     6.6  the mismatch is caught, refused
   --------------------------------------------------------------- */

import { beat } from '../easing.js';
import { drawAppParcel, drawCross, drawGuard, drawThief } from '../cast.js';
import { text } from '../primitives.js';
import { LAYOUT, drawSign, drawWorld } from '../world.js';
import { stampGesture, travel } from '../motion.js';

const SLOTS_X = [220, 320, 420];
const GOOD_V = 'v4';
const BAD_V = 'v2';

const T = {
  reveal: 1.0,
  matchOk: 2.4,
  slyIn: [4.0, 5.6],
  swap: 5.8,
  reject: 6.6,
  sulk: 7.8,
};

export function createSceneSnapshot() {
  return {
    id: 'page-snapshot',
    duration: 9,
    cues: [
      { at: T.matchOk, id: 'tick' },
      { at: T.reject, id: 'buzz' },
    ],

    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      drawSign(ctx, LAYOUT.signX, LAYOUT.groundY - 46, 'ONE SET');

      const checkGesture = stampGesture(t, T.matchOk - 0.5, 0.6);
      drawGuard(ctx, 3, {
        x: 150,
        baseY: LAYOUT.groundY,
        arm: t >= T.matchOk - 0.5 && t < T.swap ? checkGesture.arm : 0,
      });

      const appear = beat(t, T.reveal, T.reveal + 0.6);
      SLOTS_X.forEach((x, i) => {
        const swapped = i === 1 && t >= T.swap;
        drawAppParcel(ctx, x, LAYOUT.groundY - 60, 0.4 * appear || 0.001, 0, swapped);
        text(ctx, swapped ? BAD_V : GOOD_V, x, LAYOUT.groundY - 102, {
          size: 14,
          color: swapped ? '#d75f5f' : '#2e9e6b',
          weight: 700,
        });
      });

      const walk = travel(t, T.slyIn[0], T.slyIn[1], LAYOUT.offstageLeft, 320);
      const sad = beat(t, T.sulk, T.sulk + 0.8);
      const atSlots = t >= T.slyIn[1];
      drawThief(ctx, {
        x: atSlots ? 320 : walk.x,
        baseY: LAYOUT.groundY,
        walk: atSlots ? 0 : walk.walk,
        sad,
      });

      drawCross(ctx, 320, LAYOUT.groundY - 150, beat(t, T.reject, T.reject + 0.5));
    },
  };
}
