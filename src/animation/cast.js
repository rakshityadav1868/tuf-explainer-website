/* ---------------------------------------------------------------
   The cast: the vault, the blocky guards, the thief, and the props
   they carry (stamps, keys, the stamp counter).

   Every character is drawn from its FEET position (x, baseY) so the
   scenes can just move them along the ground line.
   --------------------------------------------------------------- */

import { C, GUARD_COLORS } from './palette.js';
import { circle, fillRR, line, ring, roundRectPath, shadow, strokeRR, text } from './primitives.js';
import { clamp, easeBack, easeOut, lerp } from './easing.js';

/* ===============================================================
   THE VAULT
   =============================================================== */

/**
 * @param {object} o
 *   cx, baseY, w, h: footprint
 *   open   0..1: door swing
 *   jolt   -1..1: horizontal shake offset multiplier
 *   glow   0..1: happy halo when it finally opens
 *   stamps [0..1]x3: pop-in progress of the three stamp marks
 *   sad    0..1: red "nope" flash on the door
 */
export function drawVault(ctx, o) {
  const { cx, baseY, w, h } = o;
  const open = clamp(o.open ?? 0);
  const jolt = o.jolt ?? 0;
  const glow = clamp(o.glow ?? 0);
  const stamps = o.stamps ?? [0, 0, 0];
  const sad = clamp(o.sad ?? 0);
  const showSlots = o.showSlots ?? true;

  const x = cx - w / 2 + jolt * 7;
  const y = baseY - h;

  ctx.save();

  // Happy halo: flat rings, the way a comic draws "it worked".
  if (glow > 0) {
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      ring(ctx, cx, y + h / 2, h * (0.62 + i * 0.11) + glow * 12, C.gold, 4, glow * (0.5 - i * 0.14));
    }
    ctx.restore();
  }

  shadow(ctx, cx, baseY + 4, w * 0.52, 12, 0.16);

  // Body
  fillRR(ctx, x, y, w, h, 22, C.vaultBody);
  strokeRR(ctx, x, y, w, h, 22, C.vaultEdge, 4);

  // Feet
  fillRR(ctx, x + 12, baseY - 10, 26, 14, 5, C.vaultEdge);
  fillRR(ctx, x + w - 38, baseY - 10, 26, 14, 5, C.vaultEdge);

  // Door frame + recessed cavity
  const dx = x + 18;
  const dy = y + 18;
  const dw = w - 36;
  const dh = h - 46;

  fillRR(ctx, dx, dy, dw, dh, 16, C.vaultDark);
  fillRR(ctx, dx + 5, dy + 5, dw - 10, dh - 10, 12, C.vaultCavity);

  // What's inside, visible as the door swings away
  if (open > 0.02) {
    ctx.save();
    roundRectPath(ctx, dx + 5, dy + 5, dw - 10, dh - 10, 12);
    ctx.clip();
    ctx.fillStyle = '#4a5f72';
    ctx.fillRect(dx, dy, dw, dh);
    // Sit the parcel in the part of the cavity the swung door reveals.
    drawAppParcel(ctx, cx + dw * 0.24, dy + dh * 0.54, 0.88, glow);
    ctx.restore();
  }

  // The door itself. Squashing the X axis fakes the swing, and the
  // stamps painted on it ride along for free. The swing stops at ~58°
  // so the three stamps stay readable at the happy ending.
  const angle = open * Math.PI * 0.32;
  const squash = Math.cos(angle);

  ctx.save();
  ctx.translate(dx, dy);
  ctx.scale(Math.max(squash, 0.001), 1);

  fillRR(ctx, 0, 0, dw, dh, 16, C.vaultDoor);
  strokeRR(ctx, 0, 0, dw, dh, 16, C.vaultEdge, 3.5);

  // Dial
  const dialX = dw * 0.5;
  const dialY = dh * 0.5;
  circle(ctx, dialX, dialY, 26, C.vaultBody);
  ring(ctx, dialX, dialY, 26, C.vaultEdge, 3.5);
  circle(ctx, dialX, dialY, 8, C.vaultDark);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + open * 3;
    line(ctx, dialX + Math.cos(a) * 10, dialY + Math.sin(a) * 10, dialX + Math.cos(a) * 22, dialY + Math.sin(a) * 22, C.vaultEdge, 4);
  }

  // Red "nope" flash
  if (sad > 0) {
    ctx.save();
    ctx.globalAlpha = sad * 0.35;
    fillRR(ctx, 0, 0, dw, dh, 16, C.bad);
    ctx.restore();
  }

  // Three stamp slots across the door
  const slotY = [dh * 0.22, dh * 0.5, dh * 0.78];
  const slotX = [dw * 0.2, dw * 0.83, dw * 0.2];
  for (let i = 0; i < 3; i += 1) {
    const filled = clamp(stamps[i] ?? 0);
    if (filled > 0 || showSlots) {
      drawStampMark(ctx, slotX[i], slotY[i], filled, GUARD_COLORS[i].body);
    }
  }

  ctx.restore();

  // Thin side face so the open door has a bit of thickness
  if (open > 0.03) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    const edgeW = Math.sin(angle) * 12;
    fillRR(ctx, dx + dw * squash, dy + 3, edgeW, dh - 6, 4, C.vaultDark);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * The app itself: a little parcel with a face.
 * `fake` turns it into the thief's grubby copy, same shape, wrong
 * everything else, which is exactly the problem TUF solves.
 */
export function drawAppParcel(ctx, cx, cy, s = 1, glow = 0, fake = false) {
  const body = fake ? '#c9c4bd' : C.gold;
  const trim = fake ? '#9a938a' : C.goldDeep;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  if (glow > 0) {
    ctx.globalAlpha = glow;
    circle(ctx, 0, 0, 46, 'rgba(255,217,122,0.35)');
    ctx.globalAlpha = 1;
  }

  fillRR(ctx, -34, -30, 68, 60, 12, body);
  strokeRR(ctx, -34, -30, 68, 60, 12, trim, 3);
  ctx.fillStyle = trim;
  ctx.fillRect(-6, -30, 12, 60);
  ctx.fillRect(-34, -6, 68, 10);
  circle(ctx, -9, 12, 3.5, C.ink);
  circle(ctx, 9, 12, 3.5, C.ink);
  ctx.beginPath();
  if (fake) {
    // A sly little smirk instead of a smile.
    ctx.moveTo(-9, 18);
    ctx.lineTo(9, 13);
  } else {
    ctx.arc(0, 12, 10, 0.25 * Math.PI, 0.75 * Math.PI);
  }
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/* ===============================================================
   THE RULE BOARD  (this is the Root role, made visible)
   =============================================================== */

/**
 * The board the vault reads before it opens: WHO is trusted, and HOW
 * MANY of them must stamp. That pairing, a list of keys plus a
 * threshold, is exactly what TUF's root metadata holds.
 *
 * @param {object} o
 *   appear  0..1  unroll
 *   trusted 0..5  how many guard badges have been pinned up yet
 *   rule    0..1  how far the "3 must stamp" line has popped in
 *   locked  0..1  padlock, Root's own keys live offline
 *   glow    0..1  attention pulse
 */
export function drawRuleBoard(ctx, x, y, o = {}) {
  const appear = clamp(o.appear ?? 1);
  if (appear <= 0) return;

  const trusted = o.trusted ?? 5;
  const rule = clamp(o.rule ?? 1);
  const locked = clamp(o.locked ?? 0);
  const glow = clamp(o.glow ?? 0);

  const w = 154;
  const h = 136;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, easeBack(appear)); // unrolls downwards
  ctx.globalAlpha = Math.min(appear * 2, 1);

  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha = glow * 0.5;
    fillRR(ctx, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 22, C.gold);
    ctx.restore();
  }

  shadow(ctx, 0, h / 2 + 8, w * 0.42, 9, 0.12);
  fillRR(ctx, -w / 2, -h / 2, w, h, 14, C.paper);
  strokeRR(ctx, -w / 2, -h / 2, w, h, 14, '#e0cba9', 4);

  // Two pins, so it reads as something posted up in the town square
  circle(ctx, -w / 2 + 16, -h / 2 + 13, 4, C.inkFaint);
  circle(ctx, w / 2 - 16, -h / 2 + 13, 4, C.inkFaint);

  text(ctx, 'THE RULES', 0, -h / 2 + 26, { size: 14, color: C.inkFaint });

  // WHO is trusted, one badge per guard key
  text(ctx, 'trusted guards', 0, -h / 2 + 48, { size: 13, color: C.inkSoft, weight: 600 });
  for (let i = 0; i < 5; i += 1) {
    const dx = (i - 2) * 26;
    const on = i < trusted;
    circle(ctx, dx, -h / 2 + 70, 9, on ? GUARD_COLORS[i].body : '#eef2f5');
    ring(ctx, dx, -h / 2 + 70, 9, on ? GUARD_COLORS[i].hat : C.vaultEdge, 2.5);
  }

  // HOW MANY must sign, the threshold
  if (rule > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(rule * 2, 1);
    ctx.translate(0, h / 2 - 30);
    ctx.scale(easeBack(rule), easeBack(rule));
    fillRR(ctx, -w / 2 + 12, -19, w - 24, 38, 12, C.goodSoft);
    text(ctx, '3 must stamp', 0, 0, { size: 17, color: '#1d6b47' });
    ctx.restore();
  }

  // Root keys are kept offline, the board itself cannot be edited.
  if (locked > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(locked * 2, 1);
    ctx.translate(w / 2 - 4, -h / 2 + 4);
    ctx.scale(easeBack(locked), easeBack(locked));
    drawPadlock(ctx);
    ctx.restore();
  }

  ctx.restore();
}

/** A small closed padlock. */
export function drawPadlock(ctx, color = C.inkSoft) {
  ctx.beginPath();
  ctx.arc(0, -6, 8, Math.PI, 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  fillRR(ctx, -12, -6, 24, 20, 5, C.gold);
  strokeRR(ctx, -12, -6, 24, 20, 5, C.goldDeep, 2.5);
  circle(ctx, 0, 3, 3, C.goldDeep);
}

/* ===============================================================
   STAMP MARKS
   =============================================================== */

/**
 * One independent stamp on the door. Deliberately drawn as a whole,
 * self-contained mark, never a fragment of something bigger,
 * because TUF thresholds count complete signatures, not key shares.
 */
export function drawStampMark(ctx, x, y, appear, color) {
  if (appear <= 0) {
    // Empty slot: a faint dashed outline showing a stamp could go here
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([6, 6]);
    strokeRR(ctx, x - 22, y - 22, 44, 44, 12, C.vaultEdge, 2.5);
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  const p = clamp(appear);
  const s = easeBack(Math.min(p * 1.4, 1));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-0.12 + (x % 7) * 0.01) * (1 - p * 0.4));
  ctx.scale(s, s);
  ctx.globalAlpha = Math.min(p * 2, 1);

  fillRR(ctx, -22, -22, 44, 44, 12, '#ffffff');
  strokeRR(ctx, -22, -22, 44, 44, 12, color, 4);

  // A tick inside, "this one guard says yes"
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  ctx.lineTo(-2, 10);
  ctx.lineTo(12, -9);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Impact ripple in the first moments
  if (p < 0.6) {
    ring(ctx, x, y, 24 + p * 46, color, 3, (1 - p / 0.6) * 0.5);
  }
}

/* ===============================================================
   CHARACTERS
   =============================================================== */

/**
 * A blocky little person.
 * @param {object} o
 *   x, baseY: feet position
 *   colors: { body, hat }
 *   walk: walk-cycle phase in radians (0 = standing still)
 *   arm: 0..1 stamping-arm raise
 *   holds: 'stamp' | 'key' | null
 *   mask: draw a thief's eye band
 *   look: -1..1 head tilt/turn
 *   sad: 0..1 droop
 *   cheer: 0..1 arms-up celebration
 *   scale: size multiplier
 */
export function drawFigure(ctx, o) {
  const {
    x,
    baseY,
    colors = { body: C.guardBody, hat: C.guardHelmet },
    walk = 0,
    arm = 0,
    holds = null,
    mask = false,
    sad = 0,
    cheer = 0,
    scale = 1,
    skin = C.guardSkin,
    dim = 0,
  } = o;

  const stride = walk === 0 ? 0 : Math.sin(walk);
  const bob = walk === 0 ? 0 : Math.abs(Math.sin(walk * 2)) * 2.2;

  ctx.save();
  ctx.translate(x, baseY - bob);
  ctx.scale(scale, scale);
  if (dim) ctx.globalAlpha = 1 - dim * 0.6;

  shadow(ctx, 0, bob + 2, 24, 7, 0.15);

  // Legs
  const legSwing = stride * 7;
  fillRR(ctx, -13 + legSwing, -20, 12, 21, 5, colors.hat);
  fillRR(ctx, 2 - legSwing, -20, 12, 21, 5, colors.hat);

  // Body
  const droop = sad * 5;
  fillRR(ctx, -23, -74 + droop, 46, 56, 14, colors.body);

  // Belt
  fillRR(ctx, -23, -36 + droop, 46, 9, 4, colors.hat);

  // Back arm, tucked in, but it goes up for a celebration too
  ctx.save();
  ctx.translate(-25, -66 + droop);
  ctx.rotate(lerp(-0.1, 2.6, cheer));
  fillRR(ctx, -5, -4, 10, 30, 5, colors.hat);
  ctx.restore();

  // Front arm, reaches out to stamp, or shoots up to cheer.
  // Stamping is a sideways reach at the door; cheering is overhead.
  const armAngle = cheer > 0 ? lerp(0.1, -2.6, cheer) : lerp(0.1, -1.35, arm);
  ctx.save();
  ctx.translate(20, -66 + droop);
  ctx.rotate(armAngle);
  fillRR(ctx, -5, -4, 11, 32, 5, colors.body);
  if (holds) {
    ctx.translate(0, 30);
    if (holds === 'stamp') drawStampTool(ctx, colors.hat);
    if (holds === 'key') drawKey(ctx, C.vaultDark, 0.85);
    if (holds === 'fakekey') drawKey(ctx, C.bad, 0.85, true);
  }
  ctx.restore();

  // Head
  const headY = -74 + droop;
  fillRR(ctx, -19, headY - 34, 38, 36, 12, skin);

  // Eyes
  const eyeY = headY - 16;
  if (mask) {
    fillRR(ctx, -20, eyeY - 8, 40, 15, 5, C.thiefDark);
    circle(ctx, -8, eyeY, 3.4, C.white);
    circle(ctx, 8, eyeY, 3.4, C.white);
  } else {
    circle(ctx, -8, eyeY, 3.6, C.ink);
    circle(ctx, 8, eyeY, 3.6, C.ink);
  }

  // Mouth
  ctx.beginPath();
  if (sad > 0.5) ctx.arc(0, headY - 2, 7, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(0, headY - 7, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Hat / helmet
  if (mask) {
    // Thief's flat cap
    fillRR(ctx, -22, headY - 44, 44, 14, 6, C.thiefDark);
    fillRR(ctx, -30, headY - 34, 26, 7, 3, C.thiefDark);
  } else {
    // Guard's cap with a badge
    fillRR(ctx, -22, headY - 44, 44, 15, 7, colors.hat);
    fillRR(ctx, -24, headY - 32, 48, 7, 3, colors.hat);
    circle(ctx, 0, headY - 37, 4.5, C.gold);
  }

  ctx.restore();
}

/** Convenience wrapper: guard #i keeps its colour on every page. */
export function drawGuard(ctx, index, o) {
  drawFigure(ctx, { colors: GUARD_COLORS[index % GUARD_COLORS.length], holds: 'stamp', ...o });
}

export function drawThief(ctx, o) {
  drawFigure(ctx, {
    colors: { body: C.thiefBody, hat: C.thiefDark },
    skin: C.thiefSkin,
    mask: true,
    ...o,
  });
}

/* ===============================================================
   PROPS
   =============================================================== */

/** The block-on-a-handle stamp every guard carries. */
export function drawStampTool(ctx, color) {
  fillRR(ctx, -4, -2, 8, 12, 3, C.inkSoft);
  fillRR(ctx, -13, 8, 26, 10, 4, C.inkSoft);
  fillRR(ctx, -15, 16, 30, 12, 4, color);
}

/** A key. `fake` adds a crooked bit and a red tint. */
export function drawKey(ctx, color, s = 1, fake = false) {
  ctx.save();
  ctx.scale(s, s);
  circle(ctx, 0, 6, 9, color);
  circle(ctx, 0, 6, 4, C.paper);
  fillRR(ctx, -3, 12, 6, 26, 3, color);
  fillRR(ctx, 0, 28, 10, 5, 2, color);
  fillRR(ctx, 0, 34, fake ? 5 : 8, 5, 2, color);
  if (fake) {
    // A tiny scribble to say "not the real thing"
    line(ctx, -10, 20, 10, 26, C.bad, 2.5);
  }
  ctx.restore();
}

/* ===============================================================
   THE COUNTER
   =============================================================== */

/**
 * The floating "N of 3" card. This is the heart of the lesson, so it
 * gets its own prop: three separate slots that fill one at a time.
 */
export function drawCounter(ctx, x, y, filled, total = 3, o = {}) {
  const appear = clamp(o.appear ?? 1);
  const complete = filled >= total;
  if (appear <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(easeBack(appear), easeBack(appear));
  ctx.globalAlpha = Math.min(appear * 2, 1);

  const w = 196;
  const h = 78;
  shadow(ctx, 0, h / 2 + 6, w * 0.42, 9, 0.12);
  fillRR(ctx, -w / 2, -h / 2, w, h, 18, C.white);
  strokeRR(ctx, -w / 2, -h / 2, w, h, 18, complete ? C.good : C.vaultEdge, 4);

  // `filled` arrives as a float while a stamp is popping in; round it
  // so the label and the dots always agree.
  text(ctx, `${Math.round(filled)} of ${total} stamps`, 0, -h / 2 + 21, {
    size: 17,
    color: complete ? C.good : C.inkSoft,
  });

  // One dot per required signature, independent, never merging.
  const gap = 44;
  for (let i = 0; i < total; i += 1) {
    const dx = (i - (total - 1) / 2) * gap;
    const dy = 12;
    const on = i + 0.5 < filled;
    const pop = on ? easeOut(clamp((filled - i) * 2)) : 0;
    circle(ctx, dx, dy, 15 + pop * 2, on ? GUARD_COLORS[i].body : '#eef2f5');
    ring(ctx, dx, dy, 15 + pop * 2, on ? GUARD_COLORS[i].hat : C.vaultEdge, 3);
    if (on) {
      ctx.beginPath();
      ctx.moveTo(dx - 6, dy + 0);
      ctx.lineTo(dx - 1.5, dy + 5.5);
      ctx.lineTo(dx + 7, dy - 5);
      ctx.strokeStyle = C.white;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* ===============================================================
   FEEDBACK MARKS
   =============================================================== */

/** A red cross that pops in when something is refused. */
export function drawCross(ctx, x, y, appear, size = 34) {
  if (appear <= 0) return;
  const p = clamp(appear);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(easeBack(p), easeBack(p));
  ctx.globalAlpha = Math.min(p * 2, 1);
  circle(ctx, 0, 0, size, C.badSoft);
  ring(ctx, 0, 0, size, C.bad, 4);
  line(ctx, -size * 0.4, -size * 0.4, size * 0.4, size * 0.4, C.bad, 7);
  line(ctx, size * 0.4, -size * 0.4, -size * 0.4, size * 0.4, C.bad, 7);
  ctx.restore();
}

/** Confetti-ish sparkles for the happy ending. */
export function drawSparkles(ctx, cx, cy, p, count = 14, spread = 190) {
  if (p <= 0) return;
  const e = easeOut(clamp(p));
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + i;
    const r = spread * e * (0.55 + ((i * 37) % 45) / 100);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.7 - e * 12;
    ctx.globalAlpha = (1 - e) * 0.95;
    const col = [C.gold, C.goodSoft, C.white, C.peach][i % 4];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + e * 4);
    fillRR(ctx, -4, -4, 9, 9, 3, col);
    ctx.restore();
  }
  ctx.restore();
}

/** A speech-free thought bubble with a symbol drawn by the caller. */
export function drawBubble(ctx, x, y, appear, label, o = {}) {
  const p = clamp(appear);
  if (p <= 0) return;
  const w = o.w ?? 168;
  const h = o.h ?? 52;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(easeBack(p), easeBack(p));
  ctx.globalAlpha = Math.min(p * 2, 1);
  fillRR(ctx, -w / 2, -h / 2, w, h, 16, C.white);
  strokeRR(ctx, -w / 2, -h / 2, w, h, 16, o.stroke ?? C.vaultEdge, 3);
  ctx.beginPath();
  ctx.moveTo(-8, h / 2 - 1);
  ctx.lineTo(2, h / 2 + 14);
  ctx.lineTo(12, h / 2 - 1);
  ctx.closePath();
  ctx.fillStyle = C.white;
  ctx.fill();
  text(ctx, label, 0, 0, { size: o.size ?? 17, color: o.color ?? C.inkSoft });
  ctx.restore();
}
