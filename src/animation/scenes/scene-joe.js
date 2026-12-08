/* ---------------------------------------------------------------
   The five Joe-and-Mary scenes (pages 2 to 6).

   Same meadow and same cast as the rest of the book. Joe is the blue
   guard, Mary the purple one, the intern the green one, and Sly is
   still Sly. Each scene is one of the examples on the overview page:

     scenePageSign        Joe signs a release, then un-signs it
     scenePageVacation    Joe goes on holiday, Mary signs for the week
     scenePageIntern      the intern signs a small part, Joe approves
     scenePageLeaves      someone leaves, their key is taken off the list
     scenePageThreshold   a critical release needs both Joe and Mary
   --------------------------------------------------------------- */

import { beat, clamp, pulse } from '../easing.js';
import {
  drawAppParcel,
  drawBubble,
  drawCounter,
  drawCross,
  drawGuard,
  drawSparkles,
  drawStampMark,
  drawThief,
} from '../cast.js';
import { LAYOUT, drawSign, drawWorld } from '../world.js';
import { stampGesture, travel } from '../motion.js';
import { C } from '../palette.js';
import { fillRR, strokeRR, text } from '../primitives.js';

const GREEN = '#2e9e6b';
const RED = '#d75f5f';
const G = LAYOUT.groundY;
const JOE = 0;
const MARY = 1;
const INTERN = 2;

/** A small name tag floating above a character. */
function tag(ctx, x, label, alpha = 1, color = C.inkSoft) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = Math.max(54, label.length * 10 + 22);
  fillRR(ctx, x - w / 2, G - 156, w, 26, 13, C.white);
  strokeRR(ctx, x - w / 2, G - 156, w, 26, 13, C.vaultEdge, 2);
  text(ctx, label, x, G - 143, { size: 15, color });
  ctx.restore();
}

/** A parcel on a post, with its own label sign. */
function parcel(ctx, x, label, o = {}) {
  drawSign(ctx, x, G - 46, label);
  drawAppParcel(ctx, x, G - 100, 0.5, o.glow ?? 0, !!o.fake);
}

/** A stamp mark on a parcel; `appear` 0..1 (so 1 -> 0 un-stamps it). */
function mark(ctx, x, appear, color = GREEN) {
  if (appear > 0) drawStampMark(ctx, x + 34, G - 134, appear, color);
}

/* ================================================================
   PAGE 2: Joe signs a release, then un-signs it
   ================================================================ */

const S = { sign: 1.4, bug: 3.4, unsign: 4.8, cross: 5.8, calm: 7.2 };

export function scenePageSign() {
  return {
    id: 'page-sign',
    duration: 10,
    cues: [
      { at: S.sign + 0.4, id: 'stamp' },
      { at: S.bug, id: 'buzz' },
      { at: S.unsign + 0.5, id: 'tick' },
      { at: S.calm, id: 'chime' },
    ],
    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      const A = 330; // v2.0, the release that turns out to be bad
      const B = 560; // v1.0, signed long ago

      parcel(ctx, A, 'RELEASE 2.0');
      parcel(ctx, B, 'RELEASE 1.0', { glow: pulse(beat(t, S.calm, S.calm + 1.2)) * 0.5 });

      const signed = beat(t, S.sign + 0.3, S.sign + 0.8);
      const unsigned = beat(t, S.unsign, S.unsign + 0.9);
      mark(ctx, A, signed * (1 - unsigned));
      mark(ctx, B, 1);

      const g1 = stampGesture(t, S.sign - 0.4, 0.7);
      const g2 = stampGesture(t, S.unsign - 0.5, 0.7);
      let arm = 0;
      if (t >= S.unsign - 0.5) arm = g2.arm;
      else if (t >= S.sign - 0.4) arm = g1.arm;
      drawGuard(ctx, JOE, { x: 230, baseY: G, arm, holds: 'key', sad: beat(t, S.bug, S.bug + 0.8) * (1 - beat(t, S.unsign, S.unsign + 0.6)) });
      tag(ctx, 230, 'Joe');

      drawBubble(ctx, A, 150, beat(t, S.bug, S.bug + 0.4) * (1 - beat(t, S.unsign, S.unsign + 0.3)), 'a security flaw!', { w: 190, stroke: RED, color: RED });
      drawCross(ctx, A, 230, beat(t, S.cross, S.cross + 0.5), 28);
      drawBubble(ctx, A, 150, beat(t, S.cross, S.cross + 0.4), 'no longer trusted', { w: 190, stroke: RED, color: RED });
      drawBubble(ctx, B, 150, beat(t, S.calm, S.calm + 0.4), 'untouched, still good', { w: 200, stroke: GREEN, color: GREEN });
      drawSparkles(ctx, B, G - 90, beat(t, S.calm, S.calm + 1.2), 10, 90);
    },
  };
}

/* ================================================================
   PAGE 3: Joe goes on holiday
   ================================================================ */

const V = { ask: 0.8, leave: [2.2, 3.8], walkMary: [3.9, 4.9], sign: 5.2, back: [7.0, 8.4], revoke: 8.9, tryAgain: 10.0 };

export function scenePageVacation() {
  return {
    id: 'page-vacation',
    duration: 12.5,
    cues: [
      { at: V.ask, id: 'tick' },
      { at: V.sign + 0.4, id: 'stamp' },
      { at: V.revoke, id: 'buzz' },
      { at: V.tryAgain + 0.4, id: 'buzz' },
    ],
    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      const P = 520;
      parcel(ctx, P, 'THIS WEEK');
      const signedP = beat(t, V.sign + 0.3, V.sign + 0.8);
      mark(ctx, P, signedP);

      // Joe leaves, keeping his key the whole time, then comes back.
      const out = travel(t, V.leave[0], V.leave[1], 200, LAYOUT.offstageLeft);
      const back = travel(t, V.back[0], V.back[1], LAYOUT.offstageLeft, 200);
      const joeX = t < V.back[0] ? out.x : back.x;
      const joeWalk = t < V.back[0] ? out.walk : back.walk;
      drawGuard(ctx, JOE, { x: joeX, baseY: G, walk: joeWalk, holds: 'key' });
      if (joeX > 20) tag(ctx, joeX, 'Joe');

      // Mary steps up to the post while he is away.
      const toPost = travel(t, V.walkMary[0], V.walkMary[1], 280, 420);
      const toLine = travel(t, V.revoke + 0.6, V.revoke + 1.6, 420, 290);
      const maryX = t < V.revoke + 0.6 ? toPost.x : toLine.x;
      const maryWalk = t < V.revoke + 0.6 ? toPost.walk : toLine.walk;
      const gs = stampGesture(t, V.sign - 0.4, 0.7);
      const gTry = stampGesture(t, V.tryAgain - 0.4, 0.7);
      let arm = 0;
      if (t >= V.tryAgain - 0.4) arm = gTry.arm;
      else if (t >= V.sign - 0.4) arm = gs.arm;
      drawGuard(ctx, MARY, { x: maryX, baseY: G, walk: maryWalk, arm });
      tag(ctx, maryX, 'Mary');

      // The delegation: a note on Mary's head, then crossed out.
      const note = beat(t, V.ask, V.ask + 0.5);
      const revoked = beat(t, V.revoke, V.revoke + 0.5);
      if (note > 0 && revoked < 1) drawBubble(ctx, maryX + 36, G - 190, note * (1 - revoked), 'may sign this week', { w: 196, stroke: GREEN, color: GREEN });
      drawBubble(ctx, maryX + 36, G - 190, revoked * (1 - beat(t, V.tryAgain + 1.2, V.tryAgain + 1.6)), 'delegation revoked', { w: 196, stroke: RED, color: RED });

      drawBubble(ctx, 150, G - 190, beat(t, V.back[1], V.back[1] + 0.4), "I'm back", { w: 110 });
      drawCross(ctx, P, 230, beat(t, V.tryAgain + 0.7, V.tryAgain + 1.2), 28);
    },
  };
}

/* ================================================================
   PAGE 4: Joe gets an intern
   ================================================================ */

const I = { first: 1.0, ships: 2.2, overreach: 4.6 };

export function scenePageIntern() {
  return {
    id: 'page-intern',
    duration: 12,
    cues: [
      { at: I.first + 0.4, id: 'stamp' },
      { at: I.ships, id: 'chime' },
      { at: I.overreach + 0.5, id: 'buzz' },
    ],
    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      const SMALL = 440;
      const REST = 640;
      parcel(ctx, SMALL, 'HER PART', { glow: pulse(beat(t, I.ships, I.ships + 1.2)) * 0.5 });
      parcel(ctx, REST, 'THE REST');

      const s1 = beat(t, I.first + 0.3, I.first + 0.8);
      mark(ctx, SMALL, s1, GUARD_INTERN);

      text(ctx, 'her delegation covers only her part', 340, 60, { size: 15, color: C.inkSoft });

      const gi = stampGesture(t, I.first - 0.4, 0.7);
      const go = stampGesture(t, I.overreach - 0.5, 0.7);
      let armI = 0;
      if (t >= I.overreach - 0.5) armI = go.arm;
      else if (t >= I.first - 0.4) armI = gi.arm;
      drawGuard(ctx, INTERN, { x: 330, baseY: G, arm: armI });
      tag(ctx, 330, 'Intern');

      drawGuard(ctx, JOE, { x: 230, baseY: G, arm: 0 });
      tag(ctx, 230, 'Joe');

      drawBubble(ctx, REST, 150, beat(t, I.overreach + 0.5, I.overreach + 0.9), 'not trusted', { w: 150, stroke: RED, color: RED });
      drawCross(ctx, REST, 230, beat(t, I.overreach + 0.5, I.overreach + 1.0), 26);
    },
  };
}
const GUARD_INTERN = '#2e9e6b';

/** The list of people allowed to sign: Joe, Mary, Sam. `gone` strikes Sam out. */
function drawSignerList(ctx, x, y, appear, gone, glow) {
  if (appear <= 0) return;
  const w = 176;
  const h = 128;
  ctx.save();
  ctx.globalAlpha = Math.min(appear * 2, 1);
  if (glow > 0) { ctx.save(); ctx.globalAlpha = glow * 0.4; fillRR(ctx, x - w / 2 - 8, y - 8, w + 16, h + 16, 20, C.gold); ctx.restore(); }
  fillRR(ctx, x - w / 2, y, w, h, 14, C.paper);
  strokeRR(ctx, x - w / 2, y, w, h, 14, '#d9bb91', 3);
  text(ctx, 'who may sign', x, y + 18, { size: 15, color: C.inkSoft });
  [['Joe', 0], ['Mary', 1], ['Sam', 3]].forEach(([name, gi], i) => {
    const ry = y + 48 + i * 28;
    const out = name === 'Sam' ? gone : 0;
    ctx.save();
    ctx.globalAlpha = 1 - out * 0.65;
    ctx.fillStyle = ['#4a9ed4', '#7b5fc4', '#ef8b4d'][i];
    ctx.beginPath(); ctx.arc(x - 56, ry, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, name, x - 30, ry, { size: 17, color: C.ink ?? '#3c3229', align: 'left' });
    ctx.restore();
    if (out > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 66, ry); ctx.lineTo(x - 66 + 110 * out, ry); ctx.stroke(); }
  });
  ctx.restore();
}

/* ================================================================
   PAGE 5: Someone leaves, or an account is compromised
   ================================================================ */

const L = { leave: [1.0, 2.6], board: 3.0, remove: 3.6, resign: 4.8, thief: [6.2, 7.6], refuse: 7.8, old: 9.3 };

export function scenePageLeaves() {
  return {
    id: 'page-leaves',
    duration: 12,
    cues: [
      { at: L.remove, id: 'tick' },
      { at: L.resign + 0.4, id: 'stamp' },
      { at: L.refuse, id: 'buzz' },
      { at: L.old, id: 'chime' },
    ],
    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      const OLD = 560;
      parcel(ctx, OLD, 'SIGNED LAST YEAR', { glow: pulse(beat(t, L.old, L.old + 1.2)) * 0.5 });
      mark(ctx, OLD, 1);

      // The list of people trusted to sign: three names, then two.
      drawSignerList(ctx, 110, 60, beat(t, L.board - 0.6, L.board), beat(t, L.remove, L.remove + 0.7), pulse(beat(t, L.resign, L.resign + 1.0)));

      // One signer walks away.
      const out = travel(t, L.leave[0], L.leave[1], 400, LAYOUT.offstageLeft);
      drawGuard(ctx, 3, { x: out.x, baseY: G, walk: out.walk, holds: 'key' });
      if (out.x > 20) tag(ctx, out.x, 'Sam');
      drawGuard(ctx, JOE, { x: 230, baseY: G, arm: t >= L.resign - 0.4 && t < L.resign + 1.2 ? stampGesture(t, L.resign - 0.4, 0.7).arm : 0 });
      tag(ctx, 230, 'Joe');
      drawGuard(ctx, MARY, { x: 310, baseY: G });
      tag(ctx, 310, 'Mary');

      // Joe re-signs the metadata with the shorter list.
      { const rs = beat(t, L.resign + 0.3, L.resign + 0.8); if (rs > 0) drawStampMark(ctx, 190, 190, rs, GREEN); }
      drawBubble(ctx, 110, 250, beat(t, L.resign + 0.5, L.resign + 0.9), 're-signed', { w: 120, stroke: GREEN, color: GREEN });

      // Sly shows up with the old key.
      const walk = travel(t, L.thief[0], L.thief[1], LAYOUT.offstageLeft, 410);
      drawThief(ctx, { x: t < L.thief[0] ? LAYOUT.offstageLeft : walk.x, baseY: G, walk: walk.walk, holds: 'fakekey', sad: beat(t, L.refuse + 0.3, L.refuse + 1.0) });
      drawBubble(ctx, 410, G - 190, beat(t, L.refuse - 0.2, L.refuse + 0.3) * (1 - beat(t, L.old - 0.4, L.old)), 'that key is off the list', { w: 214, stroke: RED, color: RED });
      drawCross(ctx, 470, 250, beat(t, L.refuse, L.refuse + 0.5) * (1 - beat(t, L.old - 0.4, L.old)), 26);
      drawBubble(ctx, OLD, 150, beat(t, L.old, L.old + 0.4), 'old work still works', { w: 190, stroke: GREEN, color: GREEN });
    },
  };
}

/* ================================================================
   PAGE 6: A critical project needs both Joe and Mary
   ================================================================ */

const Q = { slyIn: [0.6, 1.8], slyStamp: 2.2, refuse: 3.2, slyOut: [4.0, 5.2], joe: 5.8, mary: 7.2, ships: 8.4 };

export function scenePageThreshold() {
  return {
    id: 'page-threshold',
    duration: 11.5,
    cues: [
      { at: Q.slyStamp + 0.4, id: 'stamp' },
      { at: Q.refuse, id: 'buzz' },
      { at: Q.joe + 0.4, id: 'stamp' },
      { at: Q.mary + 0.4, id: 'stamp' },
      { at: Q.ships, id: 'chime' },
    ],
    draw(ctx, t, stage) {
      drawWorld(ctx, t, stage);
      const P = 520;
      parcel(ctx, P, 'CRITICAL', { glow: pulse(beat(t, Q.ships, Q.ships + 1.2)) * 0.6 });

      const sly = beat(t, Q.slyStamp + 0.3, Q.slyStamp + 0.7) * (1 - beat(t, Q.slyOut[0], Q.slyOut[0] + 0.5));
      const joe = beat(t, Q.joe + 0.3, Q.joe + 0.7);
      const mary = beat(t, Q.mary + 0.3, Q.mary + 0.7);
      if (sly > 0) drawStampMark(ctx, P + 34, G - 134, sly, RED);
      if (joe > 0) drawStampMark(ctx, P - 34, G - 134, joe, GREEN);
      if (mary > 0) drawStampMark(ctx, P + 4, G - 160, mary, '#7b5fc4');

      const filled = Math.max(sly, joe) + mary;
      drawCounter(ctx, 600, 90, filled, 2, { appear: beat(t, 0.3, 0.8) });
      text(ctx, 'this release needs 2 signers', 600, 144, { size: 15, color: C.inkSoft });

      const walk = travel(t, Q.slyIn[0], Q.slyIn[1], LAYOUT.offstageLeft, 410);
      const out = travel(t, Q.slyOut[0], Q.slyOut[1], 410, LAYOUT.offstageLeft);
      const sx = t < Q.slyOut[0] ? walk.x : out.x;
      const sw = t < Q.slyOut[0] ? walk.walk : out.walk;
      drawThief(ctx, { x: sx, baseY: G, walk: sw, arm: t >= Q.slyStamp - 0.4 && t < Q.slyOut[0] ? stampGesture(t, Q.slyStamp - 0.4, 0.7).arm : 0, holds: 'key', sad: beat(t, Q.refuse + 0.3, Q.refuse + 1.0) });
      drawCross(ctx, P, 240, beat(t, Q.refuse, Q.refuse + 0.5) * (1 - beat(t, Q.joe, Q.joe + 0.3)), 26);
      drawBubble(ctx, 410, G - 190, beat(t, Q.refuse, Q.refuse + 0.4) * (1 - beat(t, Q.slyOut[0], Q.slyOut[0] + 0.3)), 'one signer is not enough', { w: 230, stroke: RED, color: RED });

      drawGuard(ctx, JOE, { x: 230, baseY: G, arm: t >= Q.joe - 0.4 && t < Q.joe + 1 ? stampGesture(t, Q.joe - 0.4, 0.7).arm : 0, holds: 'key' });
      tag(ctx, 230, 'Joe');
      drawGuard(ctx, MARY, { x: 320, baseY: G, arm: t >= Q.mary - 0.4 && t < Q.mary + 1 ? stampGesture(t, Q.mary - 0.4, 0.7).arm : 0, holds: 'key' });
      tag(ctx, 320, 'Mary');
      drawSparkles(ctx, P, G - 90, beat(t, Q.ships, Q.ships + 1.4), 14, 120);
    },
  };
}
