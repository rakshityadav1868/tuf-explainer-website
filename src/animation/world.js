/* ---------------------------------------------------------------
   The world every page shares: same meadow, same vault, same marks
   on the ground. Keeping the layout constants here is what makes
   page 2 feel like it continues page 1.
   --------------------------------------------------------------- */

import { C } from './palette.js';
import { circle, fillRR, text } from './primitives.js';

/** Fixed stage landmarks (authored against the 800x450 stage). */
export const LAYOUT = {
  groundY: 374,
  vault: { cx: 592, baseY: 374, w: 234, h: 236 },
  /** Where a character stands to reach the vault door. */
  stampSpot: 470,
  /** Where characters enter from. */
  offstageLeft: -70,
  /** Resting line-up positions for the five guards. */
  guardLine: [132, 200, 268, 336, 404],
  /** Where the signpost stands, clear of the line-up. */
  signX: 58,
  /** The rule board hangs in the sky above the guards (pages 2-4). */
  board: { x: 96, y: 116 },
  /** The stamp counter floats above the vault, where the action is. */
  counter: { x: 646, y: 76 },
  /** Where a refusal cross is stamped, the middle of the door. */
  refuseMark: { x: 592, y: 250 },
};

const CLOUDS = [
  { x: 120, y: 74, s: 1.0 },
  { x: 400, y: 48, s: 0.72 },
  { x: 660, y: 92, s: 0.86 },
];

/**
 * Sky, hills, ground and clouds. `t` only drives a very slow cloud
 * drift so a paused frame still looks composed.
 */
export function drawWorld(ctx, t, stage) {
  // Sky. Flat colour on purpose: the whole picture is printed art,
  // so nothing in it is allowed to have a gradient.
  ctx.fillStyle = C.skyTop;
  ctx.fillRect(0, 0, stage.w, stage.h);

  // Rolling hills behind the vault
  hill(ctx, 180, 330, 300, 130, C.hillFar);
  hill(ctx, 640, 336, 340, 120, C.hillFar);
  hill(ctx, 400, 350, 420, 120, C.hill);

  // Clouds (drift slowly and wrap around)
  CLOUDS.forEach((c, i) => {
    const x = ((c.x + t * (5 + i * 2)) % (stage.w + 160)) - 80;
    cloud(ctx, x, c.y, c.s);
  });

  // Ground
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, LAYOUT.groundY, stage.w, stage.h - LAYOUT.groundY);
  ctx.fillStyle = C.groundLine;
  ctx.fillRect(0, LAYOUT.groundY, stage.w, 3);

  // A few pebbles so the ground is not empty
  ctx.globalAlpha = 0.5;
  [70, 205, 330, 500, 700, 760].forEach((x, i) => {
    circle(ctx, x, LAYOUT.groundY + 22 + (i % 3) * 12, 3 + (i % 2), C.groundLine);
  });
  ctx.globalAlpha = 1;
}

function hill(ctx, cx, baseY, w, h, fill) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx, baseY - h, cx + w / 2, baseY);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function cloud(ctx, x, y, s) {
  ctx.save();
  ctx.globalAlpha = 0.9;
  circle(ctx, x, y, 22 * s, C.cloud);
  circle(ctx, x + 24 * s, y + 6 * s, 16 * s, C.cloud);
  circle(ctx, x - 24 * s, y + 8 * s, 14 * s, C.cloud);
  fillRR(ctx, x - 34 * s, y + 4 * s, 68 * s, 18 * s, 9 * s, C.cloud);
  ctx.restore();
}

/**
 * A small signpost by the vault. It is the one place we name the
 * thing being protected, so the pictures stay wordless.
 */
export function drawSign(ctx, x = LAYOUT.signX, y = LAYOUT.groundY - 46, label = 'THE APP') {
  ctx.save();
  fillRR(ctx, x - 4, y, 8, 46, 3, '#d9bb91');
  fillRR(ctx, x - 46, y - 34, 92, 40, 10, C.paper);
  ctx.strokeStyle = '#e0cba9';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x, y - 14, { size: 15, color: C.inkSoft, weight: 700 });
  ctx.restore();
}
