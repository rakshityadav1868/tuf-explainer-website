/* ---------------------------------------------------------------
   renderer.js — the drawing engine.

   Turns one scene from scenes.js into live SVG, then moves it to a
   given time. It knows nothing about what the video is about; give
   it different data and it draws something else.

   Two rules make the whole thing scrub-safe:

     1. Nothing is stateful. Every frame is computed from the scene
        time alone, so dragging the scrub bar backwards is the same
        operation as playing forwards.
     2. Nothing fades. Strokes are traced with stroke-dasharray, and
        text is revealed by a clip that widens, like a pen crossing
        the page. Under `prefers-reduced-motion` both of those snap
        straight to finished at the same moment they would have
        started, so the timing is identical and the motion is gone.
   --------------------------------------------------------------- */

import { SHAPES } from './shapes.js';
import {
  inkWidth,
  makeRng,
  ribbon,
  roughBlob,
  roughEllipse,
  roughFrame,
  seedFrom,
  svgEl,
  tilt as tiltOf,
} from './sketch.js';

const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** Cut a centreline down to its first `upTo` (0..1), easing into the last point. */
function along(pts, widths, upTo) {
  const last = (pts.length - 1) * clamp01(upTo);
  const k = Math.floor(last);
  const frac = last - k;
  const p = pts.slice(0, k + 1);
  const w = widths.slice(0, k + 1);
  if (frac > 0) {
    const [a, b] = [pts[k], pts[k + 1]];
    p.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
    w.push(widths[k] + (widths[k + 1] - widths[k]) * frac);
  }
  return { p, w };
}

/** A drop hanging from its tip at (0, 0), so it can grow from where it hangs. */
const DROP = 'M0 0 C2.5 4 6 8 6 11.5 A6 6 0 0 1 -6 11.5 C-6 8 -2.5 4 0 0 Z';

/** A five-pointed star and a scrap of paper, both about 2 units across, for confetti. */
const STAR = (() => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.45 : 1.1;
    return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  });
  return `M${pts.join(' L')} Z`;
})();
const BIT = 'M-1 -0.45 H1 V0.45 H-1 Z';

/** Show or hide by removing the attribute, never setting "visible"; see update(). */
const shown = (el, on) => (on ? el.removeAttribute('visibility') : el.setAttribute('visibility', 'hidden'));

/** Roughly how wide a string will be, used only if getBBox is unavailable. */
const estimateWidth = (text, size) => text.length * size * 0.52;

const group3 = (n) => Math.round(n).toLocaleString('en-US');

/**
 * What a counter reads at progress `p`.
 *
 * `to` may be a number, or a word when a real figure cannot be
 * verified: the digits still spin, and the counter settles on the word
 * rather than inventing a precise number the film cannot stand behind.
 */
function rollText(spec, p) {
  const { from = 0, to, prefix = '', suffix = '' } = spec;
  const word = typeof to === 'string';
  if (p >= 1) return `${prefix}${word ? to : group3(to)}${suffix}`;
  // Ease out: the roll is fast at first and lands softly.
  const e = 1 - (1 - p) * (1 - p) * (1 - p);
  const target = word ? spec.spin ?? 9999999 : to;
  return `${prefix}${group3(from + (target - from) * e)}${suffix}`;
}

/** The widest string a counter can ever show, for measuring its clip. */
function widestRoll(spec) {
  const { from = 0, to, prefix = '', suffix = '' } = spec;
  const settled = typeof to === 'string' ? to : group3(to);
  const spun = group3(typeof to === 'string' ? spec.spin ?? 9999999 : Math.max(from, to));
  const body = settled.length >= spun.length ? settled : spun;
  return `${prefix}${body}${suffix}`;
}

export class SceneRenderer {
  /**
   * @param {SVGSVGElement} svg    the stage
   * @param {{width:number,height:number}} stage
   */
  constructor(svg, stage) {
    this.svg = svg;
    this.stage = stage;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.defs = svgEl('defs');
    this.svg.appendChild(this.defs);
    this._addInkFilters();

    this.layer = svgEl('g', { class: 'vid-layer' });
    this.svg.appendChild(this.layer);

    this.current = null; // { scene, units: [] }
    this.uid = 0;
  }

  /**
   * The organic edge. A little turbulence displaces every stroke so
   * the outlines are never mechanically clean. Kept low: enough to
   * read as ink on paper, not enough to look like noise.
   */
  _addInkFilters() {
    const filter = (id, freq, scale, seed) => {
      const el = svgEl('filter', {
        id,
        x: '-12%',
        y: '-12%',
        width: '124%',
        height: '124%',
        'color-interpolation-filters': 'sRGB',
      });
      el.appendChild(
        svgEl('feTurbulence', {
          type: 'fractalNoise',
          baseFrequency: freq,
          numOctaves: '2',
          seed,
          result: 'noise',
        })
      );
      el.appendChild(
        svgEl('feDisplacementMap', {
          in: 'SourceGraphic',
          in2: 'noise',
          scale,
          xChannelSelector: 'R',
          yChannelSelector: 'G',
        })
      );
      this.defs.appendChild(el);
    };

    // Strokes take more displacement than words: a wobbly line reads
    // as hand-drawn, wobbly lettering just reads as broken.
    filter('vid-ink-stroke', '0.021', '2.6', '4');
    filter('vid-ink-text', '0.014', '1.1', '11');
  }

  /* ---------------- Building ---------------- */

  /** Replace whatever is on stage with `scene`, drawn at time 0. */
  mount(scene) {
    this.clear();
    const group = svgEl('g');
    this.layer.appendChild(group);

    const units = [];
    scene.items.forEach((item, i) => {
      const seed = seedFrom(`${scene.id}:${i}:${item.text ?? item.type ?? ''}`);
      const built =
        item.text !== undefined
          ? this._buildText(item, seed)
          : item.type === 'photo'
            ? this._buildPhoto(item, seed)
            : item.type === 'tears'
              ? this._buildTears(item, seed)
              : item.type === 'logo'
                ? this._buildLogo(item, seed)
                : item.type === 'flames'
                  ? this._buildFlames(item, seed)
                  : item.type === 'worm'
                    ? this._buildWorm(item)
                    : item.type === 'confetti'
                      ? this._buildConfetti(item, seed)
                      : this._buildShape(item, seed);
      if (!built) return;
      group.appendChild(built.node);
      units.push(...built.units);
    });

    this.current = { scene, group, units };
    this.update(0);
  }

  clear() {
    while (this.layer.firstChild) this.layer.removeChild(this.layer.firstChild);
    this.current = null;
  }

  _buildShape(item, seed) {
    const make = SHAPES[item.type];
    if (!make) {
      console.warn(`[intro video] unknown shape type "${item.type}"`);
      return null;
    }

    const rng = makeRng(seed);
    const strokes = make(rng, item);
    // `raw` items skip the ink filter. Two reasons. A screen element --
    // a terminal panel, a progress bar, a scrollbar thumb -- is not
    // drawn with a pen and should not wobble. And the filter's region is
    // a percentage of the item's own bounding box, which is ~zero for a
    // flat line, so a thick stroke would be clipped down to a hairline.
    const node = svgEl('g', item.raw ? {} : { filter: 'url(#vid-ink-stroke)' });
    if (item.rotate) {
      node.setAttribute('transform', `rotate(${item.rotate} ${item.x ?? item.cx ?? 0} ${item.y ?? item.cy ?? 0})`);
    }

    const units = [];
    const n = strokes.length;
    strokes.forEach((s, i) => {
      // A filled area (the terminal panel, a progress bar) is not a pen
      // stroke and cannot be traced: it is simply there or not there.
      if (s.fill) {
        const area = svgEl('path', { d: s.d, class: `vid-shape vid-fill-${s.fill}` });
        node.appendChild(area);
        units.push({ kind: 'appear', el: area, start: item.at + (i * item.dur) / n });
        return;
      }

      const path = svgEl('path', {
        d: s.d,
        class: `vid-stroke vid-${s.color}`,
        'stroke-width': s.width,
      });
      node.appendChild(path);
      // Strokes inside one shape are traced one after another across
      // the item's duration, so a box draws edge by edge.
      const slice = item.dur / n;
      units.push({
        kind: 'stroke',
        el: path,
        len: 0,
        finalDash: s.dash ?? item.dash ?? null,
        start: item.at + i * slice,
        end: item.at + (i + 1) * slice,
      });
    });

    return { node, units: this._withExit(this._withDrift(units, item, node), item, node) };
  }

  /**
   * A photograph pinned to the page.
   *
   *   { type: 'photo', src, x, y, w, h, tilt }   x/y is the top-left corner
   *
   * The picture is self-hosted and arrives already toned to the paper
   * (see scripts/pypi-photo.sh). It is never run through the ink filter,
   * because displacing it would warp the face. It is revealed by a clip
   * that lowers down it, the way the text clip crosses a line, so nothing
   * fades here either. Only what surrounds it is ink: a wobbly border cut
   * from the same path that clips it, a faint edge where the print lifts
   * off the paper, and a pin.
   */
  _buildPhoto(item, seed) {
    const rng = makeRng(seed);
    const { x, y, w, h, at, dur } = item;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const baseTilt = item.tilt ?? tiltOf(rng, 2);
    const node = svgEl('g', { transform: `rotate(${baseTilt} ${cx} ${cy})` });
    const frame = roughFrame(rng, x, y, w, h);
    const id = (this.uid += 1);

    // Clip paths live inside the item's group, as in _buildText.
    const frameClip = svgEl('clipPath', { id: `vid-photo-${id}` });
    frameClip.appendChild(svgEl('path', { d: frame }));
    const wipeClip = svgEl('clipPath', { id: `vid-wipe-${id}` });
    const wipeRect = svgEl('rect', { x: x - 10, y: y - 10, width: w + 20, height: 0 });
    wipeClip.appendChild(wipeRect);
    node.append(frameClip, wipeClip);

    const ink = () => svgEl('g', { filter: 'url(#vid-ink-stroke)' });
    const pen = (d, color, base, extra = {}) =>
      svgEl('path', { d, class: `vid-stroke vid-${color}`, 'stroke-width': inkWidth(rng, base), ...extra });

    // Under the print: the lifted edge, offset down and right.
    const under = ink();
    const shadow = pen(frame, 'inkfaint', 2.2, { transform: 'translate(4 5)' });
    under.appendChild(shadow);
    node.appendChild(under);

    const cut = svgEl('g', { 'clip-path': `url(#vid-photo-${id})` });
    const wiped = svgEl('g', { 'clip-path': `url(#vid-wipe-${id})` });
    wiped.appendChild(
      svgEl('image', { href: item.src, x, y, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' })
    );
    cut.appendChild(wiped);
    node.appendChild(cut);

    // Over the print: the border, then the pin.
    const over = ink();
    const border = pen(frame, 'ink', 3);
    const pin = pen(roughEllipse(rng, cx, y + 3, 2.6, 2.6, 0.4), 'ink', 9);
    over.append(border, pin);
    node.appendChild(over);

    const stroke = (el, from, to) => ({
      kind: 'stroke',
      el,
      len: 0,
      finalDash: null,
      start: at + dur * from,
      end: at + dur * to,
    });
    const units = [
      stroke(border, 0, 0.55),
      { kind: 'wipe', el: wipeRect, h: h + 20, start: at + dur * 0.2, end: at + dur },
      stroke(shadow, 0.55, 0.8),
      stroke(pin, 0.85, 1),
    ];

    // A nudge on the paper: the whole pinned print swings about its pin.
    if (item.wiggle) {
      const { at: wAt, dur: wDur, turn = 5, bounce = 4, swings = 4 } = item.wiggle;
      units.push({
        kind: 'wiggle',
        el: node,
        at: wAt,
        dur: wDur,
        start: wAt,
        end: wAt + wDur,
        turn,
        bounce,
        swings,
        baseTilt,
        cx,
        cy,
        pin: [cx, y + 3],
      });
    }

    return { node, units: this._withExit(this._withDrift(units, item, node), item, node) };
  }

  /**
   * Cartoon tears over a photo: heavy streams that run down from the eyes,
   * keep flowing, fill a puddle, shed drops, and get pulled back up.
   *
   *   { type: 'tears', at, draw, width, x, y, rotate,
   *     streams: [{ from, via, to }],         // [x, y] each; `via` bends it
   *     puddle:  { x, y, rx, ry, at, dur },   // grows over [at, at + dur]
   *     drops:   [{ at, x }],                 // hang off the puddle, then fall
   *     retract: { at, dur } }                // streams pulled up, puddle dries
   *
   * `rotate` turns the whole item about (x, y), to match a tilted photo.
   * The geometry is rebuilt from the clock on every frame, so a stream's
   * leading end stays round while it runs and while it is pulled back,
   * and scrubbing works like everywhere else. Nothing fades.
   */
  _buildTears(item, seed) {
    const rng = makeRng(seed);
    const node = svgEl('g', { filter: 'url(#vid-ink-stroke)' });
    if (item.rotate) node.setAttribute('transform', `rotate(${item.rotate} ${item.x} ${item.y})`);
    const width = item.width ?? 10;

    // The puddle goes in first, so the streams run into it.
    const puddle = item.puddle
      ? svgEl('path', { d: roughBlob(rng, 0, 0, item.puddle.rx, item.puddle.ry), class: 'vid-tear' })
      : null;
    if (puddle) node.appendChild(puddle);

    const streams = item.streams.map(({ from, via, to }) => {
      const n = 28;
      const [ph1, ph2, ph3] = [rng(), rng(), rng()].map((r) => r * Math.PI * 2);
      const c = via ?? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const pts = [];
      const widths = [];
      const flow = [];
      for (let i = 0; i < n; i += 1) {
        const t = i / (n - 1);
        const mt = 1 - t;
        const y = mt * mt * from[1] + 2 * mt * t * c[1] + t * t * to[1];
        // A wrist, not a ruler: a slow sideways drift, held still at the eye.
        const x =
          mt * mt * from[0] +
          2 * mt * t * c[0] +
          t * t * to[0] +
          Math.min(1, t * 4) * (Math.sin(t * 7 + ph1) * 1.8 + Math.sin(t * 17 + ph2) * 0.6);
        // Thin where it leaves the eye, heavier as it goes, uneven all the
        // way, and swelling into a drip at the end.
        const w =
          width * (0.45 + 0.55 * Math.min(1, t / 0.22)) * (1 + 0.16 * Math.sin(t * 11 + ph3)) +
          width * 0.35 * Math.max(0, (t - 0.86) / 0.14);
        pts.push([x, y]);
        widths.push(w);
        flow.push([x - w * 0.18, y]);
      }
      const body = svgEl('path', { class: 'vid-tear' });
      const sheen = svgEl('path', { class: 'vid-tear-flow' });
      node.append(body, sheen);
      return { pts, widths, flow, body, sheen };
    });

    const drops = (item.drops ?? []).map((d) => {
      const el = svgEl('path', { d: DROP, class: 'vid-tear' });
      node.appendChild(el);
      return { ...d, el };
    });

    const unit = { kind: 'tears', item, streams, puddle, drops, start: item.at, end: item.at + (item.draw ?? 1) };
    return { node, units: this._withExit([unit], item, node) };
  }

  _updateTears(u, t) {
    const { item } = u;
    const rm = this.reducedMotion;
    const prog = (at, dur) => (rm ? (t >= at ? 1 : 0) : clamp01((t - at) / Math.max(0.0001, dur)));
    const ease = (k) => k * k * (3 - 2 * k);

    const back = item.retract ? ease(prog(item.retract.at, item.retract.dur)) : 0;
    const upTo = prog(item.at, item.draw ?? 1) * (1 - back);

    for (const s of u.streams) {
      const { p, w } = along(s.pts, s.widths, upTo);
      shown(s.body, p.length > 1);
      if (p.length > 1) s.body.setAttribute('d', ribbon(p, w));

      const f = along(s.flow, s.widths, upTo * 0.9).p;
      shown(s.sheen, f.length > 1);
      if (f.length > 1) {
        s.sheen.setAttribute('d', `M${f.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`);
        // It keeps flowing: the sheen slides down the stream for as long as it is there.
        s.sheen.setAttribute('stroke-dashoffset', rm ? 0 : (-t * 24).toFixed(1));
      }
    }

    const P = item.puddle;
    if (P) {
      const grow = prog(P.at, P.dur);
      const size = (1 - (1 - grow) * (1 - grow)) * (1 - back);
      shown(u.puddle, size > 0.001);
      u.puddle.setAttribute('transform', `translate(${P.x} ${P.y}) scale(${size.toFixed(3)})`);
    }

    // Each drop swells where it hangs off the puddle, lets go, and falls
    // off the bottom of the stage. None start once the retract has begun.
    const HANG = 0.35;
    const GRAVITY = 1400;
    for (const d of u.drops) {
      const s = t - d.at;
      if (rm || !P || s < 0 || (item.retract && d.at >= item.retract.at)) {
        shown(d.el, false);
        continue;
      }
      const k = s < HANG ? 1 - (1 - s / HANG) ** 2 : 1;
      const fall = Math.max(0, s - HANG);
      const y = P.y + P.ry * 0.6 + 0.5 * GRAVITY * fall * fall;
      shown(d.el, y < this.stage.height + 40);
      d.el.setAttribute('transform', `translate(${d.x} ${y.toFixed(1)}) scale(${k.toFixed(3)})`);
    }
  }

  /**
   * A real logo, self-hosted as an SVG file under public/assets/video/logos.
   *
   *   { type: 'logo', src, x, y, size, tilt }   x/y is the centre
   *
   * It lands with a small overshoot rather than being traced: a mark is
   * stamped onto the page, not written. Never run through the ink filter.
   */
  _buildLogo(item, seed) {
    const rng = makeRng(seed);
    const s = item.size ?? 60;
    const node = svgEl('g');
    const inner = svgEl('g');
    inner.appendChild(svgEl('image', { href: item.src, x: item.x - s / 2, y: item.y - s / 2, width: s, height: s }));
    node.appendChild(inner);
    const unit = {
      kind: 'pop',
      el: inner,
      x: item.x,
      y: item.y,
      rot: item.tilt ?? tiltOf(rng, 8),
      start: item.at,
      end: item.at + (item.dur ?? 0.18),
    };
    return { node, units: this._withExit(this._withDrift([unit], item, node), item, node) };
  }

  /**
   * Fire on something that has been broken into.
   *
   *   { type: 'flames', at, dur, x, y, size, out: { at, dur } }   x/y is the base
   *
   * Three tongues and a pale core, rebuilt from the clock every frame so
   * they keep flickering and scrub like everything else. `out` puts them out.
   * `drift` moves the fire with whatever is burning, so a burning thing can
   * fall out of the frame in one piece.
   */
  _buildFlames(item, seed) {
    const rng = makeRng(seed);
    const node = svgEl('g');
    const tongues = [
      { dx: -0.22, w: 0.2, h: 0.72 },
      { dx: 0.24, w: 0.2, h: 0.68 },
      { dx: 0, w: 0.28, h: 1.05 },
      { dx: 0, w: 0.12, h: 0.48, core: true },
    ].map((t) => {
      const el = svgEl('path', { class: t.core ? 'vid-fire-core' : 'vid-fire' });
      node.appendChild(el);
      return { ...t, el, ph: rng() * Math.PI * 2 };
    });
    const unit = { kind: 'flames', item, tongues, start: item.at, end: item.at + (item.dur ?? 0.4) };
    return { node, units: this._withExit(this._withDrift([unit], item, node), item, node) };
  }

  _updateFlames(u, t) {
    const { item } = u;
    const rm = this.reducedMotion;
    const prog = (at, dur) => (rm ? (t >= at ? 1 : 0) : clamp01((t - at) / Math.max(0.0001, dur)));
    const grow = prog(item.at, item.dur ?? 0.4);
    const k = (1 - (1 - grow) * (1 - grow)) * (1 - (item.out ? prog(item.out.at, item.out.dur) : 0));
    const s = item.size ?? 40;
    const tt = rm ? 0 : t;
    const f = (n) => n.toFixed(1);

    for (const g of u.tongues) {
      shown(g.el, k > 0.001);
      if (k <= 0.001) continue;
      const h = s * g.h * k * (1 + 0.16 * Math.sin(tt * 9 + g.ph) + 0.08 * Math.sin(tt * 23 + g.ph * 2));
      const w = s * g.w * (0.6 + 0.4 * k);
      const bx = item.x + s * g.dx;
      const by = item.y;
      const sway = s * 0.12 * Math.sin(tt * 6 + g.ph);
      g.el.setAttribute(
        'd',
        `M${f(bx - w)} ${f(by)} C${f(bx - w)} ${f(by - h * 0.45)} ${f(bx - w * 0.2 + sway * 0.5)} ${f(by - h * 0.6)} ${f(bx + sway)} ${f(by - h)}` +
          ` C${f(bx + w * 0.2 + sway * 0.5)} ${f(by - h * 0.6)} ${f(bx + w)} ${f(by - h * 0.45)} ${f(bx + w)} ${f(by)}` +
          ` Q${f(bx)} ${f(by + w * 0.5)} ${f(bx - w)} ${f(by)} Z`
      );
    }
  }

  /**
   * A small wriggling worm in dark glasses: the hacker in the PyPI scene.
   *
   *   { type: 'worm', at, dur, x, y, size, drift }   x/y is the head
   *
   * It grows out over `dur`, wriggles for as long as it is on the page,
   * and gets about by `drift`.
   */
  _buildWorm(item) {
    const node = svgEl('g');
    const body = svgEl('path', { class: 'vid-worm' });
    const shades = svgEl('path', { class: 'vid-worm-shades' });
    node.append(body, shades);
    const unit = { kind: 'worm', item, body, shades, start: item.at, end: item.at + (item.dur ?? 0.5) };
    return { node, units: this._withExit(this._withDrift([unit], item, node), item, node) };
  }

  _updateWorm(u, t) {
    const { item } = u;
    const rm = this.reducedMotion;
    const grow = rm ? (t >= item.at ? 1 : 0) : clamp01((t - item.at) / Math.max(0.0001, item.dur ?? 0.5));
    shown(u.body, grow > 0);
    shown(u.shades, grow > 0);
    if (grow <= 0) return;

    const s = item.size ?? 18;
    const len = s * 4.2 * (0.25 + 0.75 * grow);
    const tt = rm ? 0 : t;
    const n = 18;
    const pts = [];
    const widths = [];
    for (let i = 0; i < n; i += 1) {
      const k = i / (n - 1); // 0 at the tail, 1 at the head
      pts.push([item.x - len * (1 - k), item.y + Math.sin(k * 7 - tt * 10) * s * 0.28 * (0.3 + 0.7 * (1 - k))]);
      widths.push(s * (0.35 + 0.65 * Math.min(1, k * 2.2)));
    }
    u.body.setAttribute('d', ribbon(pts, widths));
    const [hx, hy] = pts[n - 1];
    const f = (v) => v.toFixed(1);
    u.shades.setAttribute(
      'd',
      `M${f(hx - s * 0.12)} ${f(hy - s * 0.16)} H${f(hx + s * 0.44)} V${f(hy + s * 0.02)} H${f(hx - s * 0.12)} Z`
    );
  }

  /**
   * A burst of confetti and stars, in the paper palette.
   *
   *   { type: 'confetti', at, x, y, count, speed, size, life }
   *
   * Every piece is placed from the clock alone: thrown out, slowed by
   * drag, pulled down, spinning. Gone after `life` seconds.
   */
  _buildConfetti(item, seed) {
    const rng = makeRng(seed);
    const node = svgEl('g');
    const tones = ['ink', 'soft', 'tan'];
    const bits = Array.from({ length: item.count ?? 36 }, (_, i) => {
      const el = svgEl('path', { d: i % 3 === 0 ? STAR : BIT, class: `vid-bit vid-bit-${tones[i % 3]}` });
      node.appendChild(el);
      return {
        el,
        size: (item.size ?? 7) * (0.7 + rng() * 0.6),
        a: rng() * Math.PI * 2,
        v: (item.speed ?? 200) * (0.45 + rng() * 0.75),
        spin: (rng() * 2 - 1) * 540,
        rot: rng() * 360,
      };
    });
    const unit = { kind: 'confetti', item, bits, start: item.at, end: item.at + (item.life ?? 1.6) };
    return { node, units: this._withExit([unit], item, node) };
  }

  _updateConfetti(u, t) {
    const { item } = u;
    const s = t - item.at;
    const on = s >= 0 && s <= (item.life ?? 1.6);
    // Under reduced motion the burst is shown already thrown, and holds.
    const k = this.reducedMotion ? 0.5 : s;
    for (const b of u.bits) {
      shown(b.el, on);
      if (!on) continue;
      const out = (b.v * (1 - Math.exp(-3 * k))) / 3;
      const x = item.x + Math.cos(b.a) * out;
      const y = item.y + Math.sin(b.a) * out + 60 * k * k;
      b.el.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(b.rot + b.spin * k).toFixed(0)}) scale(${b.size.toFixed(2)})`
      );
    }
  }

  _buildText(item, seed) {
    const rng = makeRng(seed);
    const node = svgEl('g', item.raw ? {} : { filter: 'url(#vid-ink-text)' });

    // The clipPath lives inside the item's own group rather than in
    // <defs>, so that clearing the scene takes it away with everything
    // else. A clipPath is never rendered, so it is harmless there, and
    // it means a long session cannot accumulate dead definitions.
    const clipId = `vid-clip-${(this.uid += 1)}`;
    const clip = svgEl('clipPath', { id: clipId });
    const clipRect = svgEl('rect', { x: 0, y: 0, width: 0, height: 0 });
    clip.appendChild(clipRect);
    node.appendChild(clip);

    const rotation = item.tilt ?? tiltOf(rng, 0.7);
    const inner = svgEl('g', {
      'clip-path': `url(#${clipId})`,
      transform: `rotate(${rotation} ${item.x} ${item.y})`,
    });

    const text = svgEl('text', {
      x: item.x,
      y: item.y,
      'font-size': item.size ?? 32,
      'text-anchor': item.align === 'start' ? 'start' : item.align === 'end' ? 'end' : 'middle',
      class: `vid-text vid-${item.color ?? 'ink'} vid-font-${item.font ?? 'display'}`,
    });
    text.textContent = item.text;
    inner.appendChild(text);
    node.appendChild(inner);

    const units = [];
    // Measured after the node is in the tree; see _measure().
    units.push({
      kind: 'text',
      el: clipRect,
      textEl: text,
      item,
      start: item.at,
      end: item.at + item.dur,
    });

    // A red line through a line of text. Its geometry also needs the
    // measured box, so it is filled in by _measure() too.
    if (item.strike !== undefined) {
      const strikePath = svgEl('path', {
        d: 'M0 0',
        class: 'vid-stroke vid-red',
        'stroke-width': 2.8,
      });
      node.appendChild(strikePath);
      units.push({
        kind: 'stroke',
        el: strikePath,
        len: 0,
        pendingStrike: { rng, item, textEl: text },
        start: item.strike,
        end: item.strike + 0.35,
      });
    }

    // A counter's digits are written by the clock, not by the data.
    if (item.roll) {
      text.textContent = rollText(item.roll, 0);
      units.push({
        kind: 'roll',
        el: text,
        spec: item.roll,
        start: item.roll.at,
        end: item.roll.at + item.roll.dur,
      });
    }

    return { node, units: this._withExit(this._withDrift(units, item, node), item, node) };
  }

  /**
   * Items that move. `drift: [{ at, dur, dx, dy }]` slides the whole
   * item, one step after another, each step's offset added to the last.
   * Like everything else here it is a pure function of the clock, so
   * scrubbing backwards puts it exactly where it was.
   */
  _withDrift(units, item, node) {
    if (!item.drift) return units;
    const base = node.getAttribute('transform') ?? '';
    units.push({ kind: 'drift', el: node, steps: item.drift, base, start: item.drift[0].at, end: item.drift[0].at });
    return units;
  }

  /**
   * `exit` hides an item for good. `blink: [[from, to], …]` shows it only
   * inside those windows, which is how a repository flickers red and
   * comes straight back.
   */
  _withExit(units, item, node) {
    if (item.exit !== undefined) units.forEach((u) => (u.exit = item.exit));
    if (item.blink) units.forEach((u) => (u.blink = item.blink));
    units.forEach((u) => (u.node = node));
    return units;
  }

  /**
   * Measure text and stroke lengths once the nodes are in the tree.
   * Called lazily on the first update after mount, because getBBox and
   * getTotalLength both need a laid-out document.
   */
  _measure() {
    if (!this.current || this.current.measured) return;

    for (const u of this.current.units) {
      if (u.kind === 'text') {
        let box = null;
        // Measure the widest value the counter will ever show, or the
        // clip would crop the digits as the number grows.
        const roll = u.item.roll;
        const shown = u.textEl.textContent;
        if (roll) u.textEl.textContent = widestRoll(roll);
        try {
          box = u.textEl.getBBox();
        } catch {
          box = null;
        }
        if (roll) u.textEl.textContent = shown;
        const w = box && box.width ? box.width : estimateWidth(roll ? widestRoll(roll) : u.item.text, u.item.size ?? 32);
        const h = box && box.height ? box.height : (u.item.size ?? 32) * 1.4;
        const x = box && box.width ? box.x : u.item.x - w / 2;
        const y = box && box.height ? box.y : u.item.y - h * 0.8;
        u.x0 = x - 6;
        u.w = w + 12;
        u.el.setAttribute('x', u.x0);
        u.el.setAttribute('y', y - 6);
        u.el.setAttribute('height', h + 12);
        u.box = { x, y, w, h };
      } else if (u.pendingStrike) {
        // Draw the strike across the text's own box, at a slight angle.
        const { rng, item } = u.pendingStrike;
        let box;
        try {
          box = u.pendingStrike.textEl.getBBox();
        } catch {
          box = null;
        }
        const w = box && box.width ? box.width : estimateWidth(item.text, item.size ?? 32);
        const x = box && box.width ? box.x : item.x - w / 2;
        const cy = box && box.height ? box.y + box.height * 0.58 : item.y - (item.size ?? 32) * 0.3;
        const jitter = () => (rng() * 2 - 1) * 3;
        u.el.setAttribute(
          'd',
          `M${(x - 7).toFixed(1)} ${(cy + jitter()).toFixed(1)} L${(x + w + 7).toFixed(1)} ${(cy + jitter()).toFixed(1)}`
        );
        u.pendingStrike = null;
      }

      if (u.kind === 'stroke') {
        let len = 0;
        try {
          len = u.el.getTotalLength();
        } catch {
          len = 0;
        }
        u.len = len || 1;
        u.el.setAttribute('stroke-dasharray', u.len);
        u.el.setAttribute('stroke-dashoffset', u.len);
      }
    }

    this.current.measured = true;
  }

  /* ---------------- Playing ---------------- */

  /** Move the mounted scene to `localT` seconds into itself. */
  update(localT) {
    if (!this.current) return;
    this._measure();

    for (const u of this.current.units) {
      // `exit` belongs to the item, and every unit of an item shares
      // it, so hiding the whole node here is safe.
      const gone =
        (u.exit !== undefined && localT >= u.exit) ||
        (u.blink && !u.blink.some(([from, to]) => localT >= from && localT < to));
      if (gone) {
        if (u.node.getAttribute('visibility') !== 'hidden') u.node.setAttribute('visibility', 'hidden');
        continue;
      }
      if (u.node.getAttribute('visibility') === 'hidden') u.node.removeAttribute('visibility');

      if (u.kind === 'tears') {
        this._updateTears(u, localT);
        continue;
      }
      if (u.kind === 'flames') {
        this._updateFlames(u, localT);
        continue;
      }
      if (u.kind === 'worm') {
        this._updateWorm(u, localT);
        continue;
      }
      if (u.kind === 'confetti') {
        this._updateConfetti(u, localT);
        continue;
      }

      // A unit that has not started is simply at progress 0, which
      // draws nothing: no separate hiding needed, and no fade anywhere.
      const span = Math.max(0.0001, u.end - u.start);
      const raw = clamp01((localT - u.start) / span);
      const p = this.reducedMotion ? (localT >= u.start ? 1 : 0) : raw;

      if (u.kind === 'appear') {
        // REMOVE the attribute to show it, never set visibility="visible".
        // `visibility` inherits, and a child set to visible overrides a
        // hidden parent -- so an explicit "visible" here would survive the
        // exit above hiding the whole item, and the panel would stay on
        // screen for the rest of the scene. Every other branch removes the
        // attribute for the same reason.
        if (localT >= u.start) u.el.removeAttribute('visibility');
        else u.el.setAttribute('visibility', 'hidden');
        continue;
      }

      if (u.kind === 'drift') {
        let dx = 0;
        let dy = 0;
        for (const step of u.steps) {
          const k = this.reducedMotion
            ? localT >= step.at
              ? 1
              : 0
            : clamp01((localT - step.at) / Math.max(0.0001, step.dur));
          // Ease out, so a shift arrives rather than stopping dead.
          const e = 1 - (1 - k) * (1 - k);
          dx += (step.dx ?? 0) * e;
          dy += (step.dy ?? 0) * e;
        }
        u.el.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) ${u.base}`.trim());
        continue;
      }

      if (u.kind === 'pop') {
        // Stamped on with a small overshoot.
        shown(u.el, p > 0);
        const c1 = 1.70158;
        const e = p >= 1 ? 1 : 1 + (c1 + 1) * (p - 1) ** 3 + c1 * (p - 1) ** 2;
        u.el.setAttribute(
          'transform',
          `translate(${u.x} ${u.y}) rotate(${u.rot}) scale(${e.toFixed(3)}) translate(${-u.x} ${-u.y})`
        );
        continue;
      }

      if (u.kind === 'wipe') {
        // A photo's reveal: the clip lowers down it rather than widening.
        u.el.setAttribute('height', (u.h * p).toFixed(2));
        continue;
      }

      if (u.kind === 'wiggle') {
        const k = this.reducedMotion ? 1 : clamp01((localT - u.at) / Math.max(0.0001, u.dur));
        // Largest swing first, decaying to rest; the square eases it out.
        const envelope = clamp01(k / 0.04) * (1 - k) ** 1.5;
        const swing = Math.sin(k * Math.PI * 2 * u.swings);
        const turn = swing * envelope * u.turn;
        // A small hop each time it swings out, so it reads as nudged, not slid.
        const lift = -Math.abs(swing) * envelope * u.bounce;
        const [px, py] = u.pin;
        u.el.setAttribute(
          'transform',
          `translate(0 ${lift.toFixed(2)}) rotate(${turn.toFixed(3)} ${px} ${py}) rotate(${u.baseTilt} ${u.cx} ${u.cy})`
        );
        continue;
      }

      if (u.kind === 'roll') {
        u.el.textContent = rollText(u.spec, p);
        continue;
      }

      if (u.kind === 'stroke') {
        // A stroke that has not started must be taken off the page
        // entirely. Leaving it at a full dash offset is not enough:
        // round caps render the resulting zero-length dash as a dot,
        // which litters the paper with specks.
        if (p <= 0) {
          u.el.setAttribute('visibility', 'hidden');
          continue;
        }
        u.el.removeAttribute('visibility');

        if (p >= 1 && u.finalDash) {
          u.el.setAttribute('stroke-dasharray', u.finalDash);
          u.el.setAttribute('stroke-dashoffset', 0);
        } else {
          u.el.setAttribute('stroke-dasharray', u.len);
          u.el.setAttribute('stroke-dashoffset', (u.len * (1 - p)).toFixed(2));
        }
      } else {
        u.el.setAttribute('width', (u.w * p).toFixed(2));
      }
    }
  }
}
