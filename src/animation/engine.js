/* ---------------------------------------------------------------
   SceneEngine: the little 2D "video player".

   Scenes are plain objects, so adding a new TUF role later means
   writing one more scene module and nothing else:

     {
       duration: 9,                       // seconds
       draw(ctx, t, stage) { ... },       // t = 0..duration
       cues: [{ at: 2.1, id: 'buzz' }],   // fired once each, in order
     }

   Playback is driven a BEAT AT A TIME by the narration, not on one
   fixed clock. `playTo(target)` animates from the current time up to
   `target` and then HOLDS there; the page calls it again, with a
   later target, when the next spoken line begins. That is what keeps
   the picture in step with the voice: the animation only moves
   forward when the story does, and it waits in between.

   `seekTo(t)` jumps straight to a time (used when a recorded
   voiceover's own clock is driving the scrub).

   The engine owns: device-pixel-ratio sizing, the RAF loop, the
   fixed virtual coordinate space, cue dispatch, and hold semantics.
   --------------------------------------------------------------- */

/** Every scene is authored against this fixed 16:9 stage. */
export const STAGE = { w: 800, h: 450 };

export class SceneEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onCue?: (id: string) => void }} [handlers]
   */
  constructor(canvas, handlers = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onCue = handlers.onCue ?? (() => {});

    this.scene = null;
    this.time = 0;
    this.target = 0; // the time we are currently animating toward
    this.playing = false;
    this.rafId = 0;
    this.lastFrame = 0;
    this.firedCues = new Set();

    this._tick = this._tick.bind(this);

    // Keep the backing store in sync with the CSS box.
    // We use the ResizeObserver's `contentRect` because it gives the
    // UNTRANSFORMED content-box size, whereas getBoundingClientRect()
    // returns the visually transformed rect.  During the page-flip
    // animation (rotateY ~84°) the visual rect is nearly 0px wide,
    // and sizing the backing store to that produces a blurry canvas.
    this.observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width >= 2 && cr.height >= 2) {
          this._applySize(cr.width, cr.height);
        }
      }
    });
    this.observer.observe(canvas);

    // Fallback for the case where the element already has a layout
    // before the observer fires (e.g. engine created after append).
    this._resizeFallback();
  }

  /** Swap in a new scene and render its first frame as a poster. */
  setScene(scene) {
    this.pause();
    this.scene = scene;
    this.time = 0;
    this.target = 0;
    this.firedCues.clear();
    this.render();
  }

  /**
   * Animate forward to `target` seconds, then hold there. Cues and
   * the drawing scrub through every frame in between, so nothing is
   * skipped. Calling again with a later target simply resumes.
   */
  playTo(target) {
    if (!this.scene) return;
    this.target = Math.min(Math.max(target, 0), this.scene.duration);
    if (this.time >= this.target) {
      // Already there (or past it): settle exactly on the mark.
      this.time = this.target;
      this._flushCues();
      this.render();
      return;
    }
    if (!this.playing) {
      this.playing = true;
      this.lastFrame = performance.now();
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  /** Jump straight to a time (recorded-audio scrubbing). */
  seekTo(t) {
    if (!this.scene) return;
    this.time = Math.min(Math.max(t, 0), this.scene.duration);
    this.target = this.time;
    this._flushCues();
    this.render();
  }

  /** Stop and rewind, used when leaving a page. */
  stop() {
    this.pause();
    this.reset();
  }

  pause() {
    this.playing = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  /**
   * Resume an in-progress segment after pause(), continuing toward the
   * same target from the current time. No-op when we are holding
   * between beats (nothing left to animate until the next line).
   */
  resume() {
    if (!this.scene || this.playing) return;
    if (this.time >= this.target) return;
    this.playing = true;
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  reset() {
    this.time = 0;
    this.target = 0;
    this.firedCues.clear();
    this.render();
  }

  destroy() {
    this.pause();
    this.observer.disconnect();
  }

  _tick(now) {
    if (!this.playing) return;

    // Cap dt so a backgrounded tab doesn't fast-forward the story.
    const dt = Math.min((now - this.lastFrame) / 1000, 1 / 20);
    this.lastFrame = now;
    this.time = Math.min(this.time + dt, this.target);

    this._flushCues();
    this.render();

    if (this.time >= this.target) {
      // Reached this beat's mark. Hold here until the next spoken
      // line asks us to move on.
      this.playing = false;
      this.rafId = 0;
      return;
    }
    this.rafId = requestAnimationFrame(this._tick);
  }

  /** Fire every cue whose timestamp we have just passed, exactly once. */
  _flushCues() {
    const cues = this.scene.cues ?? [];
    for (let i = 0; i < cues.length; i += 1) {
      const cue = cues[i];
      if (cue.at <= this.time && !this.firedCues.has(i)) {
        this.firedCues.add(i);
        this.onCue(cue.id);
      }
    }
  }

  /** Draw the current frame. Safe to call at any time. */
  render() {
    const { ctx, scene } = this;
    if (!scene || !this.size) return;

    const { cssW, cssH, dpr } = this.size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Fit the fixed 800x450 stage into whatever box CSS gave us,
    // centred, preserving aspect ratio.
    const scale = Math.min(cssW / STAGE.w, cssH / STAGE.h);
    const offsetX = (cssW - STAGE.w * scale) / 2;
    const offsetY = (cssH - STAGE.h * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, STAGE.w, STAGE.h);
    ctx.clip();
    scene.draw(ctx, this.time, STAGE);
    ctx.restore();
  }

  /**
   * Set the canvas backing-store to match the given CSS dimensions.
   * Called by the ResizeObserver (with untransformed contentRect) and
   * by the manual fallback below.
   */
  _applySize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = { cssW, cssH, dpr };
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.render();
  }

  /**
   * One-shot fallback used when the engine is created after the
   * element is already in the DOM.  Uses offsetWidth/offsetHeight
   * (layout size, not affected by CSS transforms) instead of
   * getBoundingClientRect() which IS affected by rotateY.
   */
  _resizeFallback() {
    const w = this.canvas.offsetWidth;
    const h = this.canvas.offsetHeight;
    if (w >= 2 && h >= 2) this._applySize(w, h);
  }
}
