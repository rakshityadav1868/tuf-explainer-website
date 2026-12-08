/* ---------------------------------------------------------------
   TIMESTAMP: "Is this still fresh?"

   A small note gets checked and re-checked, proving the repo is
   current, not whether it is trusted. Sly's trick this time is an
   old copy, hoping nobody checks the date.

   Beat sheet:
     1.2  checked: still current
     3.2  checked again a little later: still current
     4.6  Sly arrives with an old copy
     6.6  refused, it is not fresh
   --------------------------------------------------------------- */

import { beat } from '../easing.js';
import { drawBubble, drawCross, drawGuard, drawThief } from '../cast.js';
import { LAYOUT, drawSign, drawWorld } from '../world.js';
import { stampGesture, travel } from '../motion.js';

const NOTE = { x: 320, y: 150 };

const T = {
  checkA: 1.2,
  checkB: 3.2,
  slyIn: [4.6, 6.2],
  reject: 6.6,
  sulk: 7.8,
};

export function createSceneTimestamp() {
  return {
    id: 'page-timestamp',
    duration: 9,
    cues: [
      { at: T.checkA, id: 'tick' },
      { at: T.checkB, id: 'tick' },
      { at: T.reject, id: 'buzz' },
    ],

    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      drawSign(ctx, LAYOUT.signX, LAYOUT.groundY - 46, 'THE REPO');

      const gestureA = stampGesture(t, T.checkA - 0.5, 0.6);
      const gestureB = stampGesture(t, T.checkB - 0.5, 0.6);
      const checking = t < T.checkB ? gestureA.arm : gestureB.arm;

      drawGuard(ctx, 1, {
        x: NOTE.x - 60,
        baseY: LAYOUT.groundY,
        arm: t >= T.checkA - 0.5 ? checking : 0,
      });

      const label = t < T.checkB ? 'still current, as of now' : 'checked again, still current';
      drawBubble(ctx, NOTE.x, NOTE.y, beat(t, 0.4, 1.0), label, { w: 240 });

      const walk = travel(t, T.slyIn[0], T.slyIn[1], LAYOUT.offstageLeft, NOTE.x - 150);
      const sad = beat(t, T.sulk, T.sulk + 0.8);
      drawThief(ctx, { x: walk.x, baseY: LAYOUT.groundY, walk: walk.walk, sad });

      if (t >= T.slyIn[1]) {
        drawBubble(ctx, walk.x + 50, LAYOUT.groundY - 150, beat(t, T.slyIn[1], T.slyIn[1] + 0.5), 'from a while back...', {
          stroke: '#d75f5f',
          color: '#d75f5f',
          w: 190,
        });
      }

      drawCross(ctx, NOTE.x, NOTE.y + 100, beat(t, T.reject, T.reject + 0.5));
    },
  };
}
