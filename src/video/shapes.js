/* ---------------------------------------------------------------
   shapes.js — the vocabulary.

   Every `type` you can write in scenes.js is defined here. A shape
   takes its numbers from the scene data and returns a flat list of
   strokes:

       { d, width, color, dash }

   `d` is an SVG path. `color` is 'ink' (black) or 'red'. Red is only
   ever the attacker, or something breaking, and the scene data is the
   only place that decides which.

   Strokes are returned in drawing order, and the renderer traces them
   in that order, so a box draws itself edge by edge like a pen.

   To add a new thing to the vocabulary: write a function here, add it
   to SHAPES at the bottom, and it becomes usable by name in the data.
   --------------------------------------------------------------- */

import {
  roughLine,
  roughRect,
  roughEllipse,
  roughArc,
  roughArrow,
  roughCloud,
  inkWidth,
} from './sketch.js';

const stroke = (d, rng, { color = 'ink', base = 2.4, dash = null } = {}) => ({
  d,
  width: inkWidth(rng, base),
  color,
  dash,
});

const many = (list, rng, opts) => list.map((d) => stroke(d, rng, opts));

/* ---------------- Plain marks ---------------- */

function line(rng, o) {
  return [stroke(roughLine(rng, o.x1, o.y1, o.x2, o.y2, o.wobble ?? 1.7), rng, o)];
}

function rect(rng, o) {
  return many(roughRect(rng, o.x, o.y, o.w, o.h), rng, o);
}

function circle(rng, o) {
  return [stroke(roughEllipse(rng, o.cx, o.cy, o.r ?? o.rx, o.ry ?? o.r), rng, o)];
}

function arrow(rng, o) {
  return many(roughArrow(rng, o.x1, o.y1, o.x2, o.y2, o.head ?? 13), rng, o);
}

/** A red line struck through something. Same as `line`, but red and heavier by default. */
function strike(rng, o) {
  return [stroke(roughLine(rng, o.x1, o.y1, o.x2, o.y2, 1.1), rng, { ...o, color: o.color ?? 'red', base: o.base ?? 3 })];
}

/** Three dots. The pause after everything has failed. */
function ellipsis(rng, o) {
  const s = o.size ?? 9;
  const gap = s * 3.2;
  // Small radius, fat nib: the stroke fills the circle in, so these
  // land as solid dots rather than three tiny rings.
  return [-1, 0, 1].map((i) =>
    stroke(roughEllipse(rng, o.x + i * gap, o.y, s * 0.22, s * 0.22, 0.5), rng, {
      ...o,
      base: o.base ?? s * 0.62,
    })
  );
}

/* ---------------- Things ---------------- */

/** A parcel: a box with a lid seam and a strip of tape. */
function packageBox(rng, o) {
  const s = o.size ?? 140;
  const w = s;
  const h = s * 0.78;
  const x = o.x - w / 2;
  const y = o.y - h / 2;
  const lid = y + h * 0.26;
  const tape = w * 0.07;
  // A seam across the top and a strip of tape, two lines wide, running
  // the full height. That pairing is what makes it read as a parcel
  // rather than a window.
  return many(
    [
      ...roughRect(rng, x, y, w, h),
      roughLine(rng, x, lid, x + w, lid, 1.4),
      roughLine(rng, x + w * 0.5 - tape, y, x + w * 0.5 - tape, y + h, 1.2),
      roughLine(rng, x + w * 0.5 + tape, y, x + w * 0.5 + tape, y + h, 1.2),
    ],
    rng,
    o
  );
}

/** A tick, drawn as two strokes so it lands with a beat. */
function tick(rng, o) {
  const s = o.size ?? 70;
  return many(
    [
      roughLine(rng, o.x - s * 0.42, o.y + s * 0.04, o.x - s * 0.1, o.y + s * 0.34, 1.1),
      roughLine(rng, o.x - s * 0.1, o.y + s * 0.34, o.x + s * 0.46, o.y - s * 0.34, 1.4),
    ],
    rng,
    { base: 3.4, ...o }
  );
}

/** A key: a round bow, a shaft, two teeth. */
function key(rng, o) {
  const s = o.size ?? 60;
  const bow = s * 0.26;
  const cx = o.x - s * 0.32;
  const cy = o.y;
  const tipX = o.x + s * 0.5;
  return many(
    [
      roughEllipse(rng, cx, cy, bow, bow, 1.1),
      roughLine(rng, cx + bow, cy, tipX, cy, 1.0),
      roughLine(rng, tipX - s * 0.16, cy, tipX - s * 0.16, cy + s * 0.19, 0.7),
      roughLine(rng, tipX - s * 0.02, cy, tipX - s * 0.02, cy + s * 0.13, 0.7),
    ],
    rng,
    o
  );
}

/** A cloud. Open, exposed, online. */
function cloud(rng, o) {
  const s = o.size ?? 120;
  return [stroke(roughCloud(rng, o.x, o.y, s, s * 0.62), rng, o)];
}

/** A shut box with a padlock shackle on top. Closed, offline. */
function safeBox(rng, o) {
  const s = o.size ?? 96;
  const w = s;
  const h = s * 0.8;
  const x = o.x - w / 2;
  const y = o.y - h / 2 + s * 0.08;
  return many(
    [
      ...roughRect(rng, x, y, w, h),
      roughArc(rng, o.x, y, s * 0.24, 190, 350, 1.0),
      roughEllipse(rng, o.x, y + h * 0.45, s * 0.07, s * 0.07, 0.8),
    ],
    rng,
    o
  );
}

/** A person. Head, body, two arms, two legs. Nothing more. */
function figure(rng, o) {
  const s = o.size ?? 80;
  const headR = s * 0.16;
  const top = o.y - s * 0.5;
  const neck = top + headR * 2;
  const hip = neck + s * 0.36;
  const body = many(
    [
      roughEllipse(rng, o.x, top + headR, headR, headR, 1.1),
      roughLine(rng, o.x, neck, o.x, hip, 1.2),
      roughLine(rng, o.x - s * 0.24, neck + s * 0.14, o.x + s * 0.24, neck + s * 0.14, 1.4),
      roughLine(rng, o.x, hip, o.x - s * 0.2, hip + s * 0.32, 1.2),
      roughLine(rng, o.x, hip, o.x + s * 0.2, hip + s * 0.32, 1.2),
    ],
    rng,
    o
  );
  if (!o.glasses) return body;

  // Two small lenses and a bridge, in a finer nib than the body.
  const eyeY = top + headR * 1.05;
  const lens = headR * 0.3;
  return [
    ...body,
    ...many(
      [
        roughEllipse(rng, o.x - headR * 0.42, eyeY, lens, lens, 0.3),
        roughEllipse(rng, o.x + headR * 0.42, eyeY, lens, lens, 0.3),
        roughLine(rng, o.x - headR * 0.12, eyeY, o.x + headR * 0.12, eyeY, 0.2),
      ],
      rng,
      { ...o, base: 1.5 }
    ),
  ];
}

/**
 * A head-and-shoulders portrait, crying or happy. A cartoon, not a
 * likeness: the same few strokes whoever it is meant to be.
 *
 *   mood 'crying'  brows up in the middle, eyes squeezed shut, a wailing
 *                  mouth, tears streaming and flying, shoulders slumped
 *   mood 'happy'   dot eyes, a smile, shoulders square
 */
function face(rng, o) {
  const s = o.size ?? 200;
  const { x, y } = o;
  const hx = s * 0.3;
  const hy = s * 0.38;
  const crying = o.mood === 'crying';
  const eyeY = y - hy * 0.08;
  const eyeDX = hx * 0.4;
  const mirror = (fn) => [fn(-1), fn(1)];

  const parts = [
    roughEllipse(rng, x, y, hx, hy, 1.6),
    roughLine(rng, x - hx * 0.75, y - hy * 0.62, x - hx * 0.15, y - hy * 0.92, 1),
    roughLine(rng, x - hx * 0.25, y - hy * 0.9, x + hx * 0.35, y - hy * 0.98, 1),
    roughLine(rng, x + hx * 0.2, y - hy * 0.95, x + hx * 0.8, y - hy * 0.58, 1),
    roughArc(rng, x - hx, y, hx * 0.16, 90, 270, 0.6),
    roughArc(rng, x + hx, y, hx * 0.16, -90, 90, 0.6),
  ];

  if (crying) {
    parts.push(
      // Brows raised where they meet.
      ...mirror((d) =>
        roughLine(rng, x + d * (eyeDX + hx * 0.22), eyeY - hy * 0.2, x + d * (eyeDX - hx * 0.2), eyeY - hy * 0.36, 0.6)
      ),
      // Eyes squeezed shut.
      ...mirror((d) => roughArc(rng, x + d * eyeDX, eyeY + hy * 0.08, hx * 0.2, 200, 340, 0.5))
    );
  } else {
    parts.push(...mirror((d) => roughArc(rng, x + d * eyeDX, eyeY - hy * 0.1, hx * 0.22, 210, 330, 0.5)));
  }

  parts.push(
    roughLine(rng, x + hx * 0.02, eyeY + hy * 0.05, x - hx * 0.1, y + hy * 0.28, 0.6),
    roughLine(rng, x - hx * 0.1, y + hy * 0.28, x + hx * 0.06, y + hy * 0.3, 0.4)
  );

  if (crying) {
    // A wailing mouth: a downturned arc closed along the bottom.
    const r = hx * 0.36;
    const cy = y + hy * 0.8;
    const endY = cy + Math.sin((205 * Math.PI) / 180) * r;
    parts.push(
      roughArc(rng, x, cy, r, 205, 335, 0.6),
      roughLine(rng, x - r * 0.9, endY, x + r * 0.9, endY, 0.6),
      // Tears: a stream from each eye, then drops flying off.
      ...mirror((d) => roughLine(rng, x + d * eyeDX, eyeY + hy * 0.2, x + d * (eyeDX + hx * 0.08), y + hy * 0.85, 2.4)),
      ...mirror((d) => roughEllipse(rng, x + d * (eyeDX + hx * 0.1), y + hy * 1.0, hx * 0.06, hx * 0.09, 0.4)),
      ...mirror((d) => roughEllipse(rng, x + d * hx * 1.35, eyeY + hy * 0.05, hx * 0.06, hx * 0.08, 0.4)),
      ...mirror((d) => roughEllipse(rng, x + d * hx * 1.6, eyeY + hy * 0.35, hx * 0.05, hx * 0.07, 0.4))
    );
  } else {
    parts.push(roughArc(rng, x, y + hy * 0.28, hx * 0.42, 25, 155, 0.6));
  }

  // Neck, then shoulders: slumped when crying, square when not.
  const neckBase = y + hy * 1.25;
  const shoulderY = crying ? y + hy * 1.95 : y + hy * 1.42;
  const shoulderX = crying ? hx * 1.55 : hx * 1.45;
  parts.push(
    ...mirror((d) => roughLine(rng, x + d * hx * 0.3, y + hy * 0.95, x + d * hx * 0.32, neckBase, 0.5)),
    ...mirror((d) => roughLine(rng, x + d * hx * 0.32, neckBase, x + d * shoulderX, shoulderY, 1.2)),
    ...mirror((d) => roughLine(rng, x + d * shoulderX, shoulderY, x + d * hx * 1.7, y + hy * 2.3, 1))
  );

  const strokes = many(parts, rng, o);
  if (!crying) {
    // Eyes last, as fat dots, so they land like a blink.
    strokes.push(
      ...mirror((d) =>
        stroke(roughEllipse(rng, x + d * eyeDX, eyeY + hy * 0.02, hx * 0.04, hx * 0.04, 0.3), rng, { ...o, base: 6 })
      )
    );
  }
  return strokes;
}

/* ---------------- The concrete props ---------------- */

/*
   Three scenes stop illustrating and start showing the viewer their own
   world: a terminal, pypi.org, a counter. These are the pieces those
   scenes are built from. They are still drawn by the same pen — the
   panel wobbles, the corners are not quite square — because a
   pixel-accurate mock would sit outside the film. It only has to read
   as a terminal at a glance.
*/

/** A rounded rectangle as one closed path, so it can be filled. */
function roundedPath(rng, x, y, w, h, r, wobble = 0.35) {
  const j = () => (rng() * 2 - 1) * wobble;
  const p = (a, b) => `${(a + j()).toFixed(1)} ${(b + j()).toFixed(1)}`;
  return [
    `M${p(x + r, y)}`,
    `L${p(x + w - r, y)}`,
    `Q${p(x + w, y)} ${p(x + w, y + r)}`,
    `L${p(x + w, y + h - r)}`,
    `Q${p(x + w, y + h)} ${p(x + w - r, y + h)}`,
    `L${p(x + r, y + h)}`,
    `Q${p(x, y + h)} ${p(x, y + h - r)}`,
    `L${p(x, y + r)}`,
    `Q${p(x, y)} ${p(x + r, y)}`,
    'Z',
  ].join(' ');
}

/**
 * A filled panel: the terminal's dark ground, or a bar's track. `fill`
 * names a colour in video.css ('panel' or 'bar'); it appears whole
 * rather than being traced, because a screen is not drawn with a pen.
 */
function panel(rng, o) {
  return [{ d: roundedPath(rng, o.x, o.y, o.w, o.h, o.r ?? 12, o.wobble ?? 0.35), fill: o.fill ?? 'panel' }];
}

/** The same outline, drawn rather than filled: a search field, a card. */
function outline(rng, o) {
  return [stroke(roundedPath(rng, o.x, o.y, o.w, o.h, o.r ?? 10, o.wobble ?? 0.5), rng, o)];
}

/** A tick. Two strokes, drawn short-then-long like a real hand does it. */
function check(rng, o) {
  const s = o.size ?? 20;
  const { x, y } = o;
  return many(
    [
      roughLine(rng, x - s * 0.5, y, x - s * 0.1, y + s * 0.42, 0.5),
      roughLine(rng, x - s * 0.1, y + s * 0.42, x + s * 0.55, y - s * 0.5, 0.5),
    ],
    rng,
    o
  );
}

/** A block cursor. A short, very fat stroke, so it fills in solid. */
function caret(rng, o) {
  const h = o.size ?? 22;
  return [
    stroke(roughLine(rng, o.x, o.y - h * 0.42, o.x, o.y + h * 0.12, 0.3), rng, {
      ...o,
      base: o.base ?? h * 0.52,
    }),
  ];
}

/** A magnifying glass, for the search field. */
function magnifier(rng, o) {
  const r = (o.size ?? 18) * 0.38;
  return [
    stroke(roughEllipse(rng, o.x, o.y, r, r, 0.8), rng, o),
    stroke(roughLine(rng, o.x + r * 0.72, o.y + r * 0.72, o.x + r * 1.5, o.y + r * 1.5, 0.5), rng, o),
  ];
}

/**
 * A scrollbar. The thumb is deliberately tiny: the list behind it is
 * enormous and the viewer is nowhere near the end of it, which is the
 * whole point of the scene it appears in.
 */
function scrollbar(rng, o) {
  const thumb = o.thumb ?? 16;
  const top = o.y + (o.at01 ?? 0) * (o.h - thumb);
  return [
    stroke(roughLine(rng, o.x, o.y, o.x, o.y + o.h, 0.6), rng, { ...o, base: o.base ?? 2, color: o.track ?? 'ink' }),
    stroke(roughLine(rng, o.x, top, o.x, top + thumb, 0.4), rng, { ...o, base: o.thick ?? 9 }),
  ];
}

/** A repository: a server of three stacked slabs, each with a light. */
function repo(rng, o) {
  const w = o.w ?? 96;
  const h = o.h ?? 108;
  const slab = h / 3;
  const x = o.x - w / 2;
  const top = o.y - h / 2;
  const parts = [];
  for (let i = 0; i < 3; i += 1) {
    const y = top + i * slab;
    parts.push(roundedPath(rng, x, y + 3, w, slab - 6, 6, 0.6));
    parts.push(roughLine(rng, x + w * 0.6, y + slab / 2, x + w * 0.84, y + slab / 2, 0.4));
  }
  return many(parts, rng, o);
}

/** An ellipse as one closed path, so it can be filled. */
const oval = (cx, cy, rx, ry) =>
  `M${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}` +
  ` A${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;

/**
 * The attacker: a solid red hooded silhouette, a shadowed face, two pale
 * eyes. Filled rather than outlined, so it reads as "hacker" at a glance
 * even when small. `x, y` is the centre.
 */
function hacker(rng, o) {
  const s = o.size ?? 60;
  const P = (dx, dy) => `${(o.x + dx * s).toFixed(1)} ${(o.y + dy * s).toFixed(1)}`;
  const hood =
    `M${P(-0.46, 0.5)} C${P(-0.46, 0.08)} ${P(-0.38, -0.08)} ${P(-0.24, -0.14)}` +
    ` C${P(-0.32, -0.52)} ${P(0.32, -0.52)} ${P(0.24, -0.14)}` +
    ` C${P(0.38, -0.08)} ${P(0.46, 0.08)} ${P(0.46, 0.5)} Z`;
  return [
    { d: hood, fill: 'red' },
    { d: oval(o.x, o.y - 0.2 * s, 0.14 * s, 0.15 * s), fill: 'ink' },
    { d: oval(o.x - 0.055 * s, o.y - 0.21 * s, 0.03 * s, 0.018 * s), fill: 'paper' },
    { d: oval(o.x + 0.055 * s, o.y - 0.21 * s, 0.03 * s, 0.018 * s), fill: 'paper' },
    stroke(hood, rng, { ...o, color: 'red', base: o.base ?? 2 }),
  ];
}

/** A shield, filled with paper so it covers whatever is behind it. `x, y` is the centre. */
function shield(rng, o) {
  const s = o.size ?? 60;
  const P = (dx, dy) => `${(o.x + dx * s).toFixed(1)} ${(o.y + dy * s).toFixed(1)}`;
  const d =
    `M${P(0, -0.5)} C${P(0.2, -0.38)} ${P(0.34, -0.4)} ${P(0.42, -0.4)}` +
    ` C${P(0.44, 0.05)} ${P(0.32, 0.32)} ${P(0, 0.52)}` +
    ` C${P(-0.32, 0.32)} ${P(-0.44, 0.05)} ${P(-0.42, -0.4)}` +
    ` C${P(-0.34, -0.4)} ${P(-0.2, -0.38)} ${P(0, -0.5)} Z`;
  return [{ d, fill: 'paper' }, stroke(d, rng, { ...o, base: o.base ?? 3.2 })];
}

/** A small hand-drawn button outline for the end card. */
function buttonBox(rng, o) {
  return many(roughRect(rng, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h), rng, o);
}

export const SHAPES = {
  line,
  rect,
  circle,
  arrow,
  strike,
  ellipsis,
  package: packageBox,
  tick,
  key,
  cloud,
  box: safeBox,
  figure,
  face,
  button: buttonBox,
  panel,
  outline,
  check,
  caret,
  magnifier,
  scrollbar,
  repo,
  hacker,
  shield,
};
