/* ---------------------------------------------------------------
   PAGE 4: "Two keys still isn't enough"

   The last question a curious child (or adopter) asks: what if the
   thief steals MORE keys? Sly returns with two. Two real stamps land
   and it is still refused, because the board says three.

   Then the second half of the answer: he cannot cheat by editing the
   board either, Root's own keys live offline, so the padlock stays
   shut. Finally, where this actually runs.

   Beat sheet:
     0.4  Sly is back with two stolen keys
     1.4  first stolen stamp                        (stamp -> 1 of 3)
     2.6  second stolen stamp                       (stamp -> 2 of 3)
     3.7  refused: two is not three                 (buzz)
     5.0  he reaches for the rule board, padlocked (tick)
     6.2  he gives up and leaves
     7.0  the guards celebrate                      (chime)
     8.2  PyPI, Docker, car updates
   --------------------------------------------------------------- */

import { beat, clamp, easeBack, easeOut, pulse } from '../easing.js';
import {
  drawAppParcel,
  drawCounter,
  drawCross,
  drawGuard,
  drawRuleBoard,
  drawStampMark,
  drawThief,
} from '../cast.js';
import { LAYOUT, drawSign, drawWorld } from '../world.js';
import { stampGesture, travel } from '../motion.js';
import { C } from '../palette.js';
import { fillRR, shadow, strokeRR, text } from '../primitives.js';

const APP = { x: LAYOUT.vault.cx, y: LAYOUT.vault.baseY - LAYOUT.vault.h / 2 };
const STAMP_OFFSETS = [
  [-55, -10],
  [55, -10],
];

const T = {
  press1: 1.4,
  contact1: 1.4 + 0.7 * 0.55,
  press2: 2.6,
  contact2: 2.6 + 0.7 * 0.55,
  refuse: 3.7,
  lock: 5.0,
  flee: [6.2, 7.7],
  cheer: 7.0,
  cards: 8.2,
};

const CARDS = [
  { x: 168, label: 'PyPI', tint: C.guardBody },
  { x: 342, label: 'Docker', tint: C.lilac },
  { x: 516, label: 'car updates', tint: C.peach },
];

export function createScene4() {
  return {
    id: 'page-4',
    duration: 11.8,
    cues: [
      { at: T.contact1, id: 'stamp' },
      { at: T.contact2, id: 'stamp' },
      { at: T.refuse, id: 'buzz' },
      { at: T.lock, id: 'tick' },
      { at: T.cheer, id: 'chime' },
      ...CARDS.map((card, i) => ({ at: T.cards + i * 0.55, id: 'tick' })),
    ],

    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      drawSign(ctx);

      const stamp1 = beat(t, T.contact1, T.contact1 + 0.4);
      const stamp2 = beat(t, T.contact2, T.contact2 + 0.4);
      const safeGlow = beat(t, T.cheer, T.cheer + 0.8) * 0.7;
      const fade = clamp(1 - beat(t, T.cards - 0.8, T.cards - 0.2));

      // The app, still unaccepted: two stolen stamps land, never
      // enough, that is the whole point.
      drawAppParcel(ctx, APP.x, APP.y, 1.3, safeGlow * 0.3);
      [stamp1, stamp2].forEach((s, i) => {
        if (s <= 0) return;
        drawStampMark(ctx, APP.x + STAMP_OFFSETS[i][0], APP.y + STAMP_OFFSETS[i][1], s, '#d75f5f');
      });

      // The board, and the padlock that says Root is kept offline.
      drawRuleBoard(ctx, LAYOUT.board.x, LAYOUT.board.y, {
        appear: fade,
        trusted: 5,
        rule: 1,
        locked: beat(t, T.lock, T.lock + 0.5),
        glow: pulse(beat(t, T.lock, T.lock + 1.2)) * 0.6,
      });

      // Sly: two presses, one refusal, a look at the board, then off.
      const gesture1 = stampGesture(t, T.press1, 0.7);
      const gesture2 = stampGesture(t, T.press2, 0.7);
      const flee = travel(t, T.flee[0], T.flee[1], LAYOUT.stampSpot, LAYOUT.offstageLeft);

      let arm = 0;
      if (t >= T.press2) arm = gesture2.arm;
      else if (t >= T.press1) arm = gesture1.arm;

      drawThief(ctx, {
        x: t >= T.flee[0] ? flee.x : LAYOUT.stampSpot,
        baseY: LAYOUT.groundY,
        walk: flee.walk,
        arm,
        holds: 'key',
        sad: beat(t, T.refuse + 0.4, T.refuse + 1.2),
      });

      // All five guards still on duty at the end.
      LAYOUT.guardLine.forEach((x, i) =>
        drawGuard(ctx, i, {
          x,
          baseY: LAYOUT.groundY,
          cheer: beat(t, T.cheer + i * 0.1, T.cheer + 0.5 + i * 0.1),
        }),
      );

      // The counter sticks at 2 of 3, then clears for the closing cards.
      drawCounter(ctx, LAYOUT.counter.x, LAYOUT.counter.y, stamp1 + stamp2, 3, {
        appear: beat(t, 0.2, 0.7) * fade,
      });

      drawCross(
        ctx,
        LAYOUT.refuseMark.x,
        LAYOUT.refuseMark.y,
        beat(t, T.refuse + 0.1, T.refuse + 0.6) * clamp(1 - beat(t, T.cheer, T.cheer + 0.4)),
      );

      // Where this really runs.
      CARDS.forEach((card, i) => {
        drawUseCard(ctx, card, beat(t, T.cards + i * 0.55, T.cards + 0.55 + i * 0.55));
      });
    },
  };
}

/** A little rounded card that drops in from above. */
function drawUseCard(ctx, card, appear) {
  if (appear <= 0) return;
  const p = clamp(appear);
  const w = 162;
  const h = 58;
  const y = 104 - (1 - easeBack(p)) * 40;

  ctx.save();
  ctx.globalAlpha = Math.min(p * 2, 1) * (0.4 + easeOut(p) * 0.6);
  shadow(ctx, card.x, y + h / 2 + 8, w * 0.4, 8, 0.1);
  fillRR(ctx, card.x - w / 2, y - h / 2, w, h, 16, C.white);
  strokeRR(ctx, card.x - w / 2, y - h / 2, w, h, 16, card.tint, 3.5);
  text(ctx, card.label, card.x, y, { size: 21, color: card.tint });
  ctx.restore();
}
