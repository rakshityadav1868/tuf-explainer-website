/* ---------------------------------------------------------------
   player.js — the fullscreen player.

   Owns the clock, the overlay, the controls and the keyboard. It
   holds no content: everything it shows comes from scenes.js, and
   everything it draws is handed to SceneRenderer.

   ── The clock ──────────────────────────────────────────────────
   The timeline follows `audio.currentTime` whenever the voiceover is
   available, so the drawing can never drift away from the recording.
   If the file is missing (or fails to play), the same timeline runs
   on an internal clock instead and the video is still correct.
   Nothing is timed with setTimeout.

   ── The voice ──────────────────────────────────────────────────
   With no recording, the script is read aloud by the same browser
   voice the storybook pages use.

   It is spoken as ONE continuous narration, not a line per beat. The
   script is a flat queue, and the next line starts the moment the last
   one finishes rather than waiting for its slot to come round: a voice
   that says a sentence, stops, waits, and says another is what makes
   narration sound broken.

   Two rules keep that queue tied to the picture:

     • LOOKAHEAD — a line may start at most this early. Without it a
       fast voice would run away from the drawing and say things before
       they are written.
     • HOLD — a line is NEVER cut off. If the voice is still speaking
       when its slot ends, the picture waits on the last frame of that
       slot until the sentence is finished, so the drawing and the words
       cannot drift apart. MAX_HOLD is only the watchdog for a voice
       that never reports finishing.
     • MAX_LAG — after a seek, a line the clock has left this far behind
       is skipped rather than read out late.

   In this cut every line is the narrator. Who says what is in the
   scene data; casting the actual voices is voices.js.

   A real `vo.mp3` takes over automatically and the synthesised voice
   is then never used. It is read faster than the browser voice, so
   voiceover.js maps its seconds onto the film's (see there).
   --------------------------------------------------------------- */

import { Narrator } from '../audio/narrator.js';
import { SceneRenderer } from './renderer.js';
import { svgEl } from './sketch.js';
import { voiceFor } from './voices.js';
import { filmTimeAt, voiceTimeAt } from './voiceover.js';
import {
  SCENES,
  STAGE,
  TOTAL_DURATION,
  VOICEOVER_SRC,
  SPEAK_CAPTIONS_WITHOUT_RECORDING,
  VOICES,
  PRONOUNCE,
  END_CARD_AT,
  END_CARD_LABEL,
} from './scenes.js';

/** The caption as the browser voice should say it: "TUF" as "tuff", and so on. */
const RESPELL = PRONOUNCE.map(([written, spoken]) => [
  new RegExp(`\\b${written.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'),
  spoken,
]);
const sayAloud = (text) => RESPELL.reduce((out, [pattern, spoken]) => out.replace(pattern, spoken), text);

const ICONS = {
  play: 'M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z',
  pause: 'M7 5h3.4v14H7zM13.6 5H17v14h-3.4z',
  close: 'M6 6l12 12M18 6L6 18',
  sound: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4',
  muted: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM16 9.8l5 4.4M21 9.8l-5 4.4',
};

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

const fmt = (s) => {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** Absolute start time of every scene, so seeking is a lookup. */
const SCENE_STARTS = (() => {
  let acc = 0;
  return SCENES.map((scene) => {
    const start = acc;
    acc += scene.duration;
    return start;
  });
})();

/**
 * The whole script as one flat queue, with absolute times. The scene
 * data keeps its times scene-relative because that is what makes it
 * editable; playback wants one continuous list.
 *
 * A line with empty text is a rest: the queue holds there rather than
 * running on, which is how the two deliberate silences survive.
 */
const SCRIPT = SCENES.flatMap((scene, i) => {
  let from = 0;
  return scene.captions.map((line) => {
    const entry = {
      start: SCENE_STARTS[i] + from,
      end: SCENE_STARTS[i] + line.until,
      text: line.text ?? '',
      role: line.voice ?? 'narrator',
    };
    from = line.until;
    return entry;
  });
});

/** How early a line may start, to close the gap after a short one. */
const LOOKAHEAD = 1.0;

/** After a seek, how far behind a line may be before it is skipped. */
const MAX_LAG = 2.0;

/** Longest the picture waits for a line that runs past its slot. */
const MAX_HOLD = 4.0;

/** Index of the script line that the clock is inside at time `t`. */
function lineIndexAt(t) {
  let index = 0;
  for (let i = 0; i < SCRIPT.length; i += 1) {
    if (SCRIPT[i].start <= t) index = i;
  }
  return index;
}

export class IntroVideoPlayer {
  constructor({ onOpenStorybook, endCardLabel = END_CARD_LABEL } = {}) {
    this.onOpenStorybook = onOpenStorybook;
    this.endCardLabel = endCardLabel;
    this.duration = TOTAL_DURATION;
    this.time = 0;
    this.playing = false;
    this.open = false;
    this.captionsOn = true;
    this.muted = false;
    this.sceneIndex = -1;
    this.captionShown = null;
    this.captionWho = null;
    // Where the narration has got to, independently of the clock.
    this.speechCursor = -1;
    this.speechBusy = false;
    this.holdSince = null;
    this.scrubbing = false;
    this.audioFailed = false;
    this.lastFrame = 0;
    this.idleSince = 0;
    this.returnFocusTo = null;
    this.rafId = 0;

    this.element = this._build();
    this.renderer = new SceneRenderer(this.stage, STAGE);
    // The storybook's narrator, reused as-is: same voice, same rate,
    // same muting, so the film sounds like the rest of the prototype.
    this.narrator = new Narrator();
    this._wire();
    this._prepareAudio();
  }

  /* ---------------- DOM ---------------- */

  _build() {
    const overlay = document.createElement('div');
    overlay.className = 'vid-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Why TUF exists');
    overlay.hidden = true;

    const icon = (name, cls) =>
      `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

    overlay.innerHTML = `
      <div class="vid-shell">
        <div class="vid-frame">
          <div class="vid-paper"></div>
          <button class="vid-endcard" type="button" hidden>${this.endCardLabel}</button>
        </div>

        <p class="vid-caption" aria-live="polite"><span class="vid-caption__who"></span><span class="vid-caption__text"></span></p>

        <div class="vid-controls">
          <button class="vid-btn vid-playpause" type="button" aria-label="Play">
            ${icon('play', 'vid-icon vid-icon--play')}${icon('pause', 'vid-icon vid-icon--pause')}
          </button>
          <span class="vid-time vid-time--now">0:00</span>
          <input class="vid-scrub" type="range" min="0" max="${this.duration}" step="0.05" value="0"
                 aria-label="Position in the video" />
          <span class="vid-time vid-time--total">${fmt(this.duration)}</span>
          <button class="vid-btn vid-cc" type="button" aria-pressed="true" aria-label="Captions">
            <span class="vid-cc__mark" aria-hidden="true">CC</span>
          </button>
          <button class="vid-btn vid-mute" type="button" aria-pressed="false" aria-label="Mute">
            ${icon('sound', 'vid-icon vid-icon--sound')}${icon('muted', 'vid-icon vid-icon--muted')}
          </button>
          <button class="vid-btn vid-closebtn" type="button" aria-label="Close">
            ${icon('close', 'vid-icon')}
          </button>
        </div>
      </div>
    `;

    // The stage is real SVG, so it is built with the SVG API rather
    // than parsed out of a string.
    this.stage = svgEl('svg', {
      class: 'vid-stage',
      viewBox: `0 0 ${STAGE.width} ${STAGE.height}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label':
        'A hand-drawn explainer about why The Update Framework exists. The narration is shown as captions below.',
    });
    overlay.querySelector('.vid-paper').appendChild(this.stage);

    this.frameEl = overlay.querySelector('.vid-frame');
    this.captionEl = overlay.querySelector('.vid-caption');
    this.captionTextEl = overlay.querySelector('.vid-caption__text');
    this.captionWhoEl = overlay.querySelector('.vid-caption__who');
    this.playBtn = overlay.querySelector('.vid-playpause');
    this.scrubEl = overlay.querySelector('.vid-scrub');
    this.nowEl = overlay.querySelector('.vid-time--now');
    this.totalEl = overlay.querySelector('.vid-time--total');
    this.ccBtn = overlay.querySelector('.vid-cc');
    this.muteBtn = overlay.querySelector('.vid-mute');
    this.closeBtn = overlay.querySelector('.vid-closebtn');
    this.endCardBtn = overlay.querySelector('.vid-endcard');

    this._placeEndCard();
    return overlay;
  }

  /**
   * Put the real end-card button exactly over its hand-drawn outline,
   * by reading that outline's coordinates out of the scene data. Move
   * the drawing and the button follows.
   */
  _placeEndCard() {
    const last = SCENES[SCENES.length - 1];
    const box = last.items.find((item) => item.type === 'button');
    if (!box) return;
    const pct = (n, of) => `${((n / of) * 100).toFixed(3)}%`;
    const s = this.endCardBtn.style;
    s.setProperty('--vid-end-x', pct(box.x, STAGE.width));
    s.setProperty('--vid-end-y', pct(box.y, STAGE.height));
    s.setProperty('--vid-end-w', pct(box.w, STAGE.width));
    s.setProperty('--vid-end-h', pct(box.h, STAGE.height));
  }

  /* ---------------- Audio ---------------- */

  _prepareAudio() {
    this.audio = new Audio();
    this.audio.preload = 'auto';

    // The file usually finishes loading after the reader has already
    // pressed play, so the recording has to be able to join in late:
    // it starts from wherever the internal clock has reached, and from
    // that moment on it is the one driving the timeline.
    this.audio.addEventListener('canplay', () => {
      if (this.playing && this.audio.paused) this._startAudio();
    });
    this.audio.addEventListener('error', () => {
      this.audioFailed = true;
      this._resetNarrationTo(this.time);
    });
    this.audio.addEventListener('ended', () => {
      this.time = this.duration;
    });
    this.audio.src = VOICEOVER_SRC;
  }

  /** True while the recording is the thing the timeline is following. */
  get audioDriving() {
    return !this.audioFailed && !this.audio.paused;
  }

  _startAudio() {
    if (this.audioFailed) return;
    // The browser voice may have started while the recording was loading.
    // Stop it before the real track takes over, otherwise the same caption
    // can be heard twice at the handoff.
    if (this.speechBusy) this._resetNarrationTo(this.time);
    try {
      this.audio.currentTime = voiceTimeAt(Math.min(this.time, this.duration));
    } catch {
      /* metadata not in yet; the canplay handler will try again */
    }
    this.audio.muted = this.muted;
    this.audio.play().catch(() => {
      // No file, or autoplay refused. The internal clock takes over.
      // `audio.paused` went false the moment play() was called, so the
      // line on screen was skipped as "the recording is saying it";
      // clearing it here hands that line to the voice instead.
      this.audioFailed = true;
      this._resetNarrationTo(this.time);
    });
  }

  /* ---------------- Wiring ---------------- */

  _wire() {
    this.playBtn.addEventListener('click', () => this.toggle());
    this.closeBtn.addEventListener('click', () => this.close());

    this.ccBtn.addEventListener('click', () => {
      this.captionsOn = !this.captionsOn;
      this.ccBtn.setAttribute('aria-pressed', String(this.captionsOn));
      this._syncCaption(true);
    });

    this.muteBtn.addEventListener('click', () => {
      this.muted = !this.muted;
      this.audio.muted = this.muted;
      this.narrator.setMuted(this.muted);
      // Unmuting picks the narration back up on whatever the picture
      // is showing, rather than waiting for the next line.
      this._resetNarrationTo(this.time);
      this.muteBtn.setAttribute('aria-pressed', String(this.muted));
      this.muteBtn.setAttribute('aria-label', this.muted ? 'Unmute' : 'Mute');
    });

    this.scrubEl.addEventListener('pointerdown', () => {
      this.scrubbing = true;
    });
    const endScrub = () => {
      this.scrubbing = false;
      // Pick the voice back up on whatever line we landed on.
      this._resetNarrationTo(this.time);
    };
    this.scrubEl.addEventListener('pointerup', endScrub);
    this.scrubEl.addEventListener('pointercancel', endScrub);
    this.scrubEl.addEventListener('input', () => this.seek(Number(this.scrubEl.value)));

    this.endCardBtn.addEventListener('click', () => {
      this.close();
      this.onOpenStorybook?.();
    });

    this.element.addEventListener('keydown', (event) => this._onKeyDown(event));

    // Controls go quiet while the video plays and come back the moment
    // you move, touch or tab.
    const wake = () => this._wake();
    ['pointermove', 'pointerdown', 'focusin'].forEach((type) =>
      this.element.addEventListener(type, wake)
    );

    // Clicking the paper toggles playback, like any other player.
    this.frameEl.addEventListener('click', (event) => {
      if (event.target.closest('.vid-endcard')) return;
      this.toggle();
    });
  }

  _onKeyDown(event) {
    this._wake();

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === 'Tab') {
      const items = [...this.element.querySelectorAll(FOCUSABLE)].filter(
        (el) => !el.hidden && el.offsetParent !== null
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    // Space and k toggle, but never while a control is focused: there
    // the key belongs to the control.
    const onControl = event.target.closest('button, input');
    if ((event.key === ' ' || event.key === 'k') && !onControl) {
      event.preventDefault();
      this.toggle();
    }
  }

  /* ---------------- Transport ---------------- */

  show(returnFocusTo) {
    if (this.open) return;
    this.open = true;
    this.returnFocusTo = returnFocusTo ?? null;
    this.element.hidden = false;
    document.body.classList.add('has-intro-video');
    if (this.time >= this.duration) this.time = 0;
    this._resetNarrationTo(this.time);
    this.sceneIndex = -1;
    this._render();
    this.closeBtn.focus();
    this.play();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.pause();
    this.narrator.stop();
    this.speechBusy = false;
    this.element.hidden = true;
    document.body.classList.remove('has-intro-video');
    this.renderer.clear();
    this.sceneIndex = -1;
    this.returnFocusTo?.focus();
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    this._syncPlayButton();
    this._startAudio();
    // A line interrupted mid-sentence carries on from where it was.
    // Anything else is left to the queue, which will pick up on the
    // next frame.
    this.narrator.resume();
    this.lastFrame = performance.now();
    this._wake();
    this._loop();
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    this._syncPlayButton();
    if (!this.audio.paused) this.audio.pause();
    this.narrator.pause();
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.element.classList.remove('is-quiet');
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  seek(seconds) {
    this.time = Math.max(0, Math.min(seconds, this.duration));
    this._resetNarrationTo(this.time);
    if (!this.audioFailed) {
      try {
        this.audio.currentTime = voiceTimeAt(this.time);
      } catch {
        /* ignore a seek made before the metadata is in */
      }
    }
    this._render();
  }

  /* ---------------- Frame loop ---------------- */

  _loop() {
    this.rafId = requestAnimationFrame((now) => {
      const dt = Math.min((now - this.lastFrame) / 1000, 0.25);
      this.lastFrame = now;

      if (this.playing) {
        // The recording is the source of truth whenever there is one.
        if (this.audioDriving) this.time = filmTimeAt(this.audio.currentTime);
        else this.time = this._advanceClock(dt, now);
      }

      if (this.time >= this.duration) {
        this.time = this.duration;
        this._render();
        this.pause();
        return;
      }

      this._render();
      if (now - this.idleSince > 2600 && this.playing) this.element.classList.add('is-quiet');
      this._loop();
    });
  }

  _render() {
    const t = this.time;

    let index = SCENE_STARTS.length - 1;
    for (let i = 0; i < SCENE_STARTS.length; i += 1) {
      if (t >= SCENE_STARTS[i]) index = i;
    }

    if (index !== this.sceneIndex) {
      this.sceneIndex = index;
      this.renderer.mount(SCENES[index]);
    }
    this.renderer.update(t - SCENE_STARTS[index]);

    this._syncNarration(t);
    this._syncCaption();
    this._syncEndCard(t);

    // With the recording, the clock shows the recording's own seconds.
    const shown = this.audioFailed ? t : voiceTimeAt(t);
    const total = this.audioFailed ? this.duration : voiceTimeAt(this.duration);
    this.nowEl.textContent = fmt(shown);
    this.totalEl.textContent = fmt(total);
    if (!this.scrubbing) {
      this.scrubEl.value = String(t);
      this.scrubEl.setAttribute('aria-valuetext', `${fmt(shown)} of ${fmt(total)}`);
    }
    this.element.style.setProperty('--vid-progress', (t / this.duration).toFixed(4));
  }

  /* ---------------- Narration ---------------- */

  /** True while the browser voice is the thing doing the talking. */
  get speechActive() {
    return (
      SPEAK_CAPTIONS_WITHOUT_RECORDING &&
      !this.audioDriving &&
      !this.muted &&
      this.narrator.supportsSpeech
    );
  }

  /**
   * Move the internal clock on by `dt`, unless the voice is still saying
   * a line whose slot is over: then the picture waits just short of the
   * slot's end, so it never moves on to a drawing the words haven't
   * reached yet.
   */
  _advanceClock(dt, now) {
    const next = this.time + dt;
    const line = this.speechActive && this.speechBusy && !this.scrubbing ? SCRIPT[this.speechCursor] : null;
    const edge = line ? line.end - 0.02 : Infinity;
    if (next < edge) {
      this.holdSince = null;
      return next;
    }
    if (this.holdSince === null) this.holdSince = now;
    if (now - this.holdSince < MAX_HOLD * 1000) return Math.max(this.time, edge);
    // A voice that never reports finishing: give up on it and carry on.
    this.holdSince = null;
    this._resetNarrationTo(this.time);
    return next;
  }

  /** Put the narration queue back on whatever the picture is showing. */
  _resetNarrationTo(t) {
    try {
      this.narrator.stop();
    } catch {
      /* a voice that will not stop is not worth failing over */
    }
    this.speechBusy = false;
    this.speechCursor = lineIndexAt(t) - 1;
  }

  /**
   * Keep one continuous narration running.
   *
   * The queue, not the clock, decides when the next line starts: as
   * soon as the last one is done. The clock only bounds it, so the
   * voice can neither run ahead of the drawing nor fall far behind it.
   */
  _syncNarration(t) {
    if (!this.speechActive || !this.playing || this.scrubbing) return;

    // A line being spoken is never interrupted: the clock waits for it
    // instead (see _advanceClock).
    if (this.speechBusy) return;

    let next = this.speechCursor + 1;
    if (next >= SCRIPT.length) return;

    // If the clock has left a line far behind — after a seek, or a
    // string of overruns — give up on it and rejoin the picture. Small
    // amounts of lag are left alone: skipping a sentence to catch up
    // is worse than saying it a moment late.
    const onScreen = lineIndexAt(t);
    if (onScreen > next && t > SCRIPT[next].end + MAX_LAG) next = onScreen;

    const line = SCRIPT[next];
    if (line.start > t + LOOKAHEAD) return;

    this.speechCursor = next;
    if (!line.text) return; // a rest: hold here, say nothing

    this._speakLine(line);
  }

  _speakLine(line) {
    const part = VOICES[line.role] ?? VOICES.narrator;
    this.speechBusy = true;
    // Speech synthesis is the flakiest thing on this page and it is
    // called from inside the frame loop, so it is never allowed to
    // throw the playback over: a voice that fails just means a silent
    // film with captions.
    try {
      this.narrator.speakLines(
        [sayAloud(line.text)],
        {
          onEnd: () => {
            this.speechBusy = false;
          },
        },
        { voice: voiceFor(part.voice), rate: part.rate, pitch: part.pitch }
      );
    } catch {
      this.speechBusy = false;
    }
  }

  /* ---------------- Captions ---------------- */

  /**
   * The caption always shows the line that is being spoken, so the two
   * can never disagree. With a recording, or muted, or with no voice at
   * all, there is nothing being spoken and the clock decides instead.
   */
  _syncCaption(force) {
    // While a line is actually being spoken the caption follows the
    // voice, because that is the whole point of a caption. The rest of
    // the time — paused, muted, scrubbed, or playing a recording —
    // there is no voice to follow and the clock decides.
    const index =
      this.speechActive && this.speechBusy && this.speechCursor >= 0
        ? this.speechCursor
        : lineIndexAt(this.time);
    const line = SCRIPT[index];

    const spoken = line?.text ?? '';
    const role = line?.role ?? 'narrator';
    const shown = this.captionsOn ? spoken : '';
    const who = shown ? (VOICES[role]?.label ?? null) : null;

    if (shown === this.captionShown && who === this.captionWho && !force) return;

    this.captionShown = shown;
    this.captionWho = who;
    this.captionTextEl.textContent = shown;
    // Who is talking, so a two-sided exchange reads as a transcript
    // rather than a run of disconnected lines.
    this.captionWhoEl.textContent = who ?? '';
    this.captionWhoEl.hidden = !who;
    this.captionEl.dataset.voice = role;
    // Kept in the layout even when empty, so a silent beat does not
    // make the controls jump up the page.
    this.captionEl.classList.toggle('is-empty', shown === '');
  }

  _syncEndCard(t) {
    const lastStart = SCENE_STARTS[SCENE_STARTS.length - 1];
    const due = t >= lastStart + END_CARD_AT;
    if (due === !this.endCardBtn.hidden) return;
    this.endCardBtn.hidden = !due;
  }

  _syncPlayButton() {
    this.element.classList.toggle('is-playing', this.playing);
    this.playBtn.setAttribute('aria-label', this.playing ? 'Pause' : 'Play');
  }

  _wake() {
    this.idleSince = performance.now();
    this.element.classList.remove('is-quiet');
  }
}
