/* ---------------------------------------------------------------
   Sound effects, generated with the Web Audio API.

   No audio files ship with the app, so it works offline and adds
   nothing to the bundle. Every effect is a short envelope on one or
   two oscillators, soft and rounded, never harsh.
   --------------------------------------------------------------- */

export class Sfx {
  constructor() {
    /** @type {AudioContext|null} */
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /**
   * Browsers only allow audio after a gesture, so this is called from
   * the Play button rather than at start-up.
   */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  /** One shaped oscillator note. */
  _note({ freq, type = 'sine', start = 0, dur = 0.2, gain = 0.3, glideTo = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Soft wooden click, a footstep, a page beat, a small success. */
  tick() {
    this._note({ freq: 660, type: 'triangle', dur: 0.09, gain: 0.16 });
  }

  /** A stamp landing: a thud with a bright top. */
  stamp() {
    this._note({ freq: 180, type: 'sine', dur: 0.16, gain: 0.34, glideTo: 90 });
    this._note({ freq: 940, type: 'triangle', start: 0.01, dur: 0.1, gain: 0.14 });
  }

  /** Gentle "nope" wobble, low, round, never scary. */
  buzz() {
    this._note({ freq: 200, type: 'sine', dur: 0.22, gain: 0.28, glideTo: 130 });
    this._note({ freq: 150, type: 'sine', start: 0.2, dur: 0.26, gain: 0.24, glideTo: 96 });
  }

  /** Happy three-note chime for the vault opening / a right answer. */
  chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this._note({ freq: f, type: 'sine', start: i * 0.09, dur: 0.5, gain: 0.22 }),
    );
  }

  /** A small "pop" as a character appears. */
  pop() {
    this._note({ freq: 420, type: 'sine', dur: 0.1, gain: 0.2, glideTo: 760 });
  }

  /** Paper turning, played on every page flip. */
  flip() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const dur = 0.22;

    // White noise through a sweeping band-pass = a decent paper swish.
    const frames = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t0);
    filter.frequency.exponentialRampToValueAtTime(2600, t0 + dur);
    filter.Q.value = 0.9;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.18, t0);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  /** Dispatch a scene cue by name. Unknown ids are ignored. */
  cue(id) {
    if (typeof this[id] === 'function') this[id]();
  }
}
