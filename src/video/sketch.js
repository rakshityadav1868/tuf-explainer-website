/* ---------------------------------------------------------------
   sketch.js — the pen.

   Low-level helpers that turn geometry into paths that look like
   they were drawn by a person: uneven, slightly wobbly, never
   perfectly straight or perfectly round.

   Nothing in here knows anything about TUF, scenes or timing. It
   only knows how to hold a pen. The vocabulary of *things* you can
   draw lives in shapes.js; what gets drawn and when lives in
   scenes.js.
   --------------------------------------------------------------- */

export const NS = 'http://www.w3.org/2000/svg';

/** Create an SVG element with attributes. */
export function svgEl(name, attrs = {}) {
  const el = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * A tiny seeded random number generator (mulberry32).
 *
 * Seeded on purpose: the wobble has to be identical every time a
 * frame is drawn, otherwise scrubbing back and forth would make the
 * drawing shimmer. Same seed, same hand.
 */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turn a string into a stable numeric seed. */
export function seedFrom(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const f = (n) => Math.round(n * 10) / 10;

/** Smooth a list of points into one path, quadratic through midpoints. */
function smooth(pts, close = false) {
  if (pts.length < 2) return '';
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    d += ` Q${f(px)} ${f(py)} ${f((px + cx) / 2)} ${f((py + cy) / 2)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${f(last[0])} ${f(last[1])}`;
  return close ? `${d} Z` : d;
}

/**
 * A line that a hand drew: it drifts off true in the middle and
 * settles again near the ends, the way a stroke does when your wrist
 * is doing the work instead of a ruler.
 */
export function roughLine(rng, x1, y1, x2, y2, wobble = 1.7) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(2, Math.min(16, Math.round(len / 42)));
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const belly = Math.sin(t * Math.PI); // 0 at the ends, 1 in the middle
    const off = (rng() * 2 - 1) * wobble * (0.3 + belly);
    pts.push([x1 + dx * t + nx * off, y1 + dy * t + ny * off]);
  }
  return smooth(pts);
}

/**
 * A rectangle as four separate strokes, so it draws itself edge by
 * edge like a real pen, with corners that overshoot a little.
 */
export function roughRect(rng, x, y, w, h, wobble = 1.7) {
  const o = () => (rng() * 2 - 1) * 3;
  return [
    roughLine(rng, x + o(), y + o(), x + w + o(), y + o(), wobble),
    roughLine(rng, x + w + o(), y + o(), x + w + o(), y + h + o(), wobble),
    roughLine(rng, x + w + o(), y + h + o(), x + o(), y + h + o(), wobble),
    roughLine(rng, x + o(), y + h + o(), x + o(), y + o(), wobble),
  ];
}

/**
 * A hand-cut rectangle as ONE closed path: edges that drift a little,
 * corners never quite square. The same path clips a photo and strokes
 * its border, so the ink always sits exactly on the cut.
 */
export function roughFrame(rng, x, y, w, h, wobble = 1.6) {
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ].map(([cx, cy]) => [cx + (rng() * 2 - 1) * 2.5, cy + (rng() * 2 - 1) * 2.5]);
  const pts = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const steps = Math.max(2, Math.round(len / 40));
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const off = (rng() * 2 - 1) * wobble * Math.sin(t * Math.PI);
      pts.push([a[0] + dx * t - (dy / len) * off, a[1] + dy * t + (dx / len) * off]);
    }
  });
  return `M${pts.map(([px, py]) => `${f(px)} ${f(py)}`).join(' L')} Z`;
}

/**
 * A closed, lumpy blob that can be filled: a puddle. Centred on (cx, cy)
 * so it can be scaled about its own middle.
 */
export function roughBlob(rng, cx, cy, rx, ry, lump = 0.1) {
  const steps = 24;
  const phase = rng() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const k = 1 + lump * Math.sin(a * 3 + phase) + (rng() * 2 - 1) * lump * 0.4;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  // Start and finish halfway along the first edge, so the join is as
  // round as everywhere else.
  let d = `M${f((pts[0][0] + pts[1][0]) / 2)} ${f((pts[0][1] + pts[1][1]) / 2)}`;
  for (let i = 1; i <= steps; i += 1) {
    const p = pts[i % steps];
    const q = pts[(i + 1) % steps];
    d += ` Q${f(p[0])} ${f(p[1])} ${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
  }
  return `${d} Z`;
}

/**
 * A stroke with a width of its own: a filled outline around a centreline,
 * rounded at both ends. `widths[i]` is the full width at `pts[i]`. Build
 * it from a centreline that has been cut short and the end is still
 * round, which is what lets a stream run down, or be pulled back up.
 */
export function ribbon(pts, widths) {
  const n = pts.length;
  if (n < 2) return '';
  const left = [];
  const right = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    const h = widths[i] / 2;
    left.push([pts[i][0] + nx * h, pts[i][1] + ny * h]);
    right.push([pts[i][0] - nx * h, pts[i][1] - ny * h]);
  }
  const P = ([x, y]) => `${f(x)} ${f(y)}`;
  const tip = f(widths[n - 1] / 2);
  const top = f(widths[0] / 2);
  return [
    `M${P(left[0])}`,
    ...left.slice(1).map((p) => `L${P(p)}`),
    `A${tip} ${tip} 0 0 0 ${P(right[n - 1])}`,
    ...right
      .slice(0, -1)
      .reverse()
      .map((p) => `L${P(p)}`),
    `A${top} ${top} 0 0 0 ${P(left[0])}`,
    'Z',
  ].join(' ');
}

/** A circle nobody could draw with a compass. Starts and ends at a random angle. */
export function roughEllipse(rng, cx, cy, rx, ry, wobble = 2.4) {
  const steps = 28;
  const start = rng() * Math.PI * 2;
  const sweep = Math.PI * 2 + 0.15 + rng() * 0.35; // slight overshoot past the join
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = start + (i / steps) * sweep;
    const jitter = (rng() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * (rx + jitter), cy + Math.sin(a) * (ry + jitter)]);
  }
  return smooth(pts);
}

/** A part-circle, used for padlock shackles and the "expiring" arc. */
export function roughArc(rng, cx, cy, r, fromDeg, toDeg, wobble = 1.4) {
  const steps = 14;
  const a0 = (fromDeg * Math.PI) / 180;
  const a1 = (toDeg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + (i / steps) * (a1 - a0);
    const jitter = (rng() * 2 - 1) * wobble;
    pts.push([cx + Math.cos(a) * (r + jitter), cy + Math.sin(a) * (r + jitter)]);
  }
  return smooth(pts);
}

/** An arrow: one shaft plus two short barbs. Returned as separate strokes. */
export function roughArrow(rng, x1, y1, x2, y2, head = 13) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const spread = 0.42 + rng() * 0.1;
  return [
    roughLine(rng, x1, y1, x2, y2, 1.4),
    roughLine(rng, x2, y2, x2 - Math.cos(a - spread) * head, y2 - Math.sin(a - spread) * head, 0.8),
    roughLine(rng, x2, y2, x2 - Math.cos(a + spread) * head, y2 - Math.sin(a + spread) * head, 0.8),
  ];
}

/** A lumpy cloud outline, drawn as one continuous stroke. */
export function roughCloud(rng, cx, cy, w, h) {
  const rx = w / 2;
  const ry = h / 2;
  const steps = 40;
  const bumps = 5;
  const phase = rng() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const lobe = 1 + 0.16 * Math.sin(a * bumps + phase);
    const flat = a > Math.PI * 0.15 && a < Math.PI * 0.85 ? 0.72 : 1; // flatter underside
    const jitter = (rng() * 2 - 1) * 1.6;
    pts.push([cx + Math.cos(a) * (rx * lobe + jitter), cy + Math.sin(a) * (ry * lobe * flat + jitter)]);
  }
  return smooth(pts, true);
}

/** Stroke width with a little variation, so no two lines match exactly. */
export function inkWidth(rng, base = 2.4) {
  return Math.round((base + (rng() * 2 - 1) * 0.45) * 10) / 10;
}

/** A degree or two off square. Boxes should never sit perfectly level. */
export function tilt(rng, amount = 1.2) {
  return Math.round((rng() * 2 - 1) * amount * 100) / 100;
}
