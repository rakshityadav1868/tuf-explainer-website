/* ---------------------------------------------------------------
   PageView: turns a page config object into a live storybook page.

   Every page is the same shape:
     title -> story text -> the stage (with caption below) -> what it
     really means -> the real metadata -> Play.

   So adding the Targets / Snapshot / Timestamp roles later means
   writing a config + a scene module, and nothing else.

   ── How picture, voice and caption stay together ──
   A page carries one `script`: an ordered list of beats, each a
   { text, until }. `text` is BOTH the spoken line and the on-screen
   caption; `until` is the scene time the animation should reach while
   that line is being spoken. When the narrator reports that line i
   has started, we show caption i and tell the engine to animate up to
   `script[i].until` and then HOLD. The picture therefore moves in
   lock-step with the voice: it advances only when the story does, and
   waits in between. That is what stops the old problem of the
   animation finishing long before the narration.

   The stage has TWO renderers:
     • the live canvas scene (default), and
     • an optional <video> slot: set `videoSrc` and that page plays a
       pre-rendered mp4, its caption driven by the video's own clock.
   --------------------------------------------------------------- */

import { SceneEngine } from '../animation/engine.js';

const PLAY_ICON = `<svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>`;
const STOP_ICON = `<svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6" y="6" width="12" height="12" rx="3"/></svg>`;

// Icons for the in-stage (YouTube-style) play/pause control.
const CTRL_PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>`;
const CTRL_PAUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6" y="5" width="4" height="14" rx="1"/><rect fill="currentColor" x="14" y="5" width="4" height="14" rx="1"/></svg>`;

export class PageView {
  /**
   * @param {object} config  see src/pages/page1.js for the shape
   * @param {{ index: number, total: number, audio: import('../audio/index.js').AudioController }} deps
   */
  constructor(config, { index, total, audio }) {
    this.config = config;
    this.index = index;
    this.total = total;
    this.audio = audio;
    this.playing = false;
    this.paused = false;
    this.captionIndex = -1;

    this.script = config.script ?? [];

    this.element = this._build();
    this._wireStage();

    // Show the first caption as a "poster" label for the idle state.
    this._showCaption(0);

    // Idle = the big Play overlay is up, so the caption reads as a
    // teaser until there is actually something to watch.
    this.stage.classList.add('is-idle');
  }

  /* ---------------- DOM ---------------- */

  _build() {
    const { config, index, total } = this;

    const page = document.createElement('article');
    page.className = 'book__page';
    page.id = config.id;
    page.setAttribute('role', 'group');
    page.setAttribute('aria-roledescription', 'storybook page');
    page.setAttribute('aria-label', `Page ${index + 1} of ${total}: ${config.title}`);

    const terms = (config.terms ?? [])
      .map((t) => `<li class="terms__item"><b>${t.term}</b>: ${t.meaning}</li>`)
      .join('');

    // The bridge from the picture book to the actual metadata.
    const realBlocks = config.real
      ? (config.real.blocks ?? [{ code: config.real.code }])
          .map(
            (b) =>
              `${b.label ? `<p class="real__sublabel">${b.label}</p>` : ''}<pre class="real__code"><code>${b.code}</code></pre>`,
          )
          .join('')
      : '';
    const real = config.real
      ? `<section class="real">
           <p class="real__label">${config.real.label}</p>
           ${realBlocks}
           <p class="real__caption">${config.real.caption}</p>
         </section>`
      : '';

    page.innerHTML = `
      <header class="page__head">
        <h2 class="page__title">${config.title}</h2>
        <span class="page__number">Page ${index + 1} of ${total}</span>
      </header>

      <div class="page__body">
        <div class="page__story">${config.story}</div>

        <div class="page__media">
          <div class="stage">
            <canvas class="stage__canvas" role="img" aria-label="${escapeAttr(config.alt)}"></canvas>
            <video class="stage__video" hidden playsinline preload="metadata"></video>
            <button class="stage__overlay" type="button" aria-label="Play the picture for this page">
              <span class="stage__overlay-disc">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>
              </span>
              <span class="stage__overlay-label">Watch the story</span>
            </button>

            <!-- Big centre glyph shown only while paused (click to resume). -->
            <button class="stage__veil" type="button" aria-label="Resume" hidden>
              <span class="stage__veil-disc">${CTRL_PLAY}</span>
            </button>

            <!-- YouTube-style corner control, shown during playback. -->
            <button class="stage__control" type="button" aria-label="Pause" hidden>${CTRL_PAUSE}</button>
          </div>

          <p class="caption"><span class="caption__text"></span></p>

          <div class="controls">
            <button class="btn btn--play" type="button">${PLAY_ICON}<span class="btn__label">Play</span></button>
            <p class="visually-hidden" aria-live="polite"></p>
          </div>
        </div>
      </div>

      ${config.afterBody ?? ''}

      ${
        config.takeaway
          ? (Array.isArray(config.takeaway) ? config.takeaway : [config.takeaway])
              .map(
                (t) =>
                  `<p class="page__takeaway"><span class="page__takeaway-label">Takeaway</span> ${t}</p>`,
              )
              .join('')
          : ''
      }

      ${
        config.note
          ? `<aside class="realworld">
               <p class="realworld__text"><b>In real life:</b> ${config.note}</p>
               ${terms ? `<ul class="terms" role="list">${terms}</ul>` : ''}
             </aside>`
          : ''
      }

      ${real}
    `;

    // The animated pictures are off for now: every
    // page shows just its words, at full width.
    {
      page.querySelector('.page__media').hidden = true;
      page.querySelector('.page__body').classList.add('page__body--solo');
    }

    this.stage = page.querySelector('.stage');
    this.canvas = page.querySelector('.stage__canvas');
    this.video = page.querySelector('.stage__video');
    this.overlay = page.querySelector('.stage__overlay');
    this.control = page.querySelector('.stage__control');
    this.veil = page.querySelector('.stage__veil');
    this.caption = page.querySelector('.caption');
    this.captionText = page.querySelector('.caption__text');
    this.playBtn = page.querySelector('.btn--play');
    this.live = page.querySelector('[aria-live]');

    // Optional extra content a page can add below its text.
    if (config.extras) page.appendChild(config.extras({ audio: this.audio }));

    // Where to go and read the actual thing. Appended last so it sits
    // below everything else, as the closing note of the book.
    if (config.sources) {
      page.insertAdjacentHTML(
        'beforeend',
        `<section class="sources">
           ${config.sources.lead ? `<p class="real__caption">${config.sources.lead}</p>` : ''}
           <p class="sources__label">${config.sources.label}</p>
           <ul class="sources__list" role="list">
             ${config.sources.items
               .map(
                 (s) =>
                   `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.name}</a></li>`,
               )
               .join('')}
           </ul>
         </section>`,
      );
    }

    this.playBtn.addEventListener('click', () => this.toggle());
    this.overlay.addEventListener('click', () => this.toggle());

    // In-stage play/pause: the corner control, the paused-veil, and a
    // click anywhere on the picture (like tapping a video) all toggle
    // pause/resume once the story is running.
    this.control.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseResume();
    });
    this.veil.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseResume();
    });
    const stageClick = () => {
      if (this.playing) this.pauseResume();
    };
    this.canvas.addEventListener('click', stageClick);
    this.video.addEventListener('click', stageClick);

    return page;
  }

  /* ---------------- Stage ---------------- */

  _wireStage() {
    const { videoSrc } = this.config;

    if (videoSrc) {
      // Pre-rendered mode: hide the canvas, drive the <video> instead.
      // The caption rides the video's own clock.
      this.mode = 'video';
      this.canvas.hidden = true;
      this.video.hidden = false;
      this.video.src = videoSrc;
      this.video.addEventListener('timeupdate', () =>
        this._showCaption(this._captionIndexForTime(this.video.currentTime)),
      );
      this.video.addEventListener('ended', () => this._onEnded());
      return;
    }

    this.mode = 'canvas';
    this.engine = new SceneEngine(this.canvas, {
      onCue: (id) => this.audio.cue(id),
    });
    this.engine.setScene(this.config.createScene());
  }

  /* ---------------- Captions ---------------- */

  /** Show beat `index`'s line (which is also its spoken line). */
  _showCaption(index) {
    if (!this.script.length) return;
    const i = Math.max(0, Math.min(index, this.script.length - 1));
    if (i === this.captionIndex) return;

    this.captionIndex = i;
    this.captionText.textContent = this.script[i].text;

    // Restart the little fade-up each time the line changes.
    this.caption.classList.remove('is-changing');
    void this.caption.offsetWidth;
    this.caption.classList.add('is-changing');
  }

  /**
   * Which beat is active at scene time `t`. Each beat runs up to its
   * `until`, so the active beat is the first whose `until` we have not
   * yet passed (the last beat once we are at the end).
   */
  _captionIndexForTime(t) {
    for (let i = 0; i < this.script.length; i += 1) {
      if (t < this.script[i].until) return i;
    }
    return this.script.length - 1;
  }

  /* ---------------- Playback ---------------- */

  toggle() {
    if (this.playing) this.stop();
    else this.play();
  }

  play() {
    this.audio.unlock();
    this.playing = true;
    this.paused = false;
    this.overlay.hidden = true;
    this.stage.classList.remove('is-idle', 'is-paused');
    this.playBtn.classList.add('is-playing');
    this.playBtn.innerHTML = `${STOP_ICON}<span class="btn__label">Stop</span>`;
    this.live.textContent = 'Playing this page.';
    this._updateStageControl();

    // Every run starts from the first beat.
    this.captionIndex = -1;
    this._showCaption(0);

    if (this.mode === 'video') {
      this.video.currentTime = 0;
      this.video.play().catch(() => this._onEnded());
      return;
    }

    this.engine.reset();

    const { audioSrc } = this.config;
    const lines = this.script.map((b) => b.text);

    this.audio.narrate(
      { lines, audioSrc },
      {
        // Synthesised voice: advance the picture to the beat whose
        // line has just started being spoken, then hold there.
        onLine: (i) => {
          this._showCaption(i);
          const beat = this.script[i];
          if (beat) this.engine.playTo(beat.until);
        },
        // Recorded voiceover: the file's own clock scrubs the picture.
        onTime: (t) => {
          this.engine.seekTo(t);
          this._showCaption(this._captionIndexForTime(t));
        },
        // Voice finished: let any trailing motion settle, then rest.
        onEnd: () => {
          if (this.mode === 'canvas' && !audioSrc && this.engine.scene) {
            this.engine.playTo(this.engine.scene.duration);
          }
          this._onEnded();
        },
      },
    );
  }

  /** Stop playback and rewind. Also called when the page is left. */
  stop() {
    this.playing = false;
    this.paused = false;
    this.playBtn.classList.remove('is-playing');
    this.playBtn.innerHTML = `${PLAY_ICON}<span class="btn__label">Play</span>`;
    this.overlay.hidden = false;
    this.stage.classList.add('is-idle');
    this.stage.classList.remove('is-paused');
    this._updateStageControl();
    this.audio.stopAll();

    if (this.mode === 'video') {
      this.video.pause();
      this.video.currentTime = 0;
    } else {
      this.engine.stop();
    }

    this.captionIndex = -1;
    this._showCaption(0);
  }

  /* ---------------- Pause / resume (in-stage) ---------------- */

  /** Toggle between paused and playing, keeping the current position. */
  pauseResume() {
    if (!this.playing) return;
    if (this.paused) this._resume();
    else this._pause();
  }

  _pause() {
    this.paused = true;
    this.audio.pauseNarration();
    if (this.mode === 'video') this.video.pause();
    else this.engine.pause();
    this.stage.classList.add('is-paused');
    this.live.textContent = 'Paused.';
    this._updateStageControl();
  }

  _resume() {
    this.paused = false;
    this.stage.classList.remove('is-paused');
    // Resume the picture first (any in-progress segment continues from
    // where it stopped), then the voice, so the two stay together.
    if (this.mode === 'video') this.video.play().catch(() => {});
    else this.engine.resume();
    this.audio.resumeNarration();
    this.live.textContent = 'Playing this page.';
    this._updateStageControl();
  }

  /** Reflect play/pause state on the in-stage control and the veil. */
  _updateStageControl() {
    const active = this.playing; // stays true while paused
    this.control.hidden = !active;
    if (active) {
      this.control.innerHTML = this.paused ? CTRL_PLAY : CTRL_PAUSE;
      this.control.setAttribute('aria-label', this.paused ? 'Resume' : 'Pause');
    }
    this.veil.hidden = !(active && this.paused);
  }

  _onEnded() {
    this.playing = false;
    this.paused = false;
    this.stage.classList.remove('is-paused');
    this._updateStageControl();
    this.playBtn.classList.remove('is-playing');
    this.playBtn.innerHTML = `${PLAY_ICON}<span class="btn__label">Play again</span>`;
    this.live.textContent = 'Finished.';
  }

  /** Release the RAF loop and any audio when the page is discarded. */
  destroy() {
    this.stop();
    if (this.engine) this.engine.destroy();
  }
}

function escapeAttr(str = '') {
  return String(str).replace(/"/g, '&quot;');
}
