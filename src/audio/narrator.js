/* ---------------------------------------------------------------
   Narration.

   Two interchangeable backends:
     1. a recorded file, if the page sets `audioSrc` (drop an mp3 in
        /public/audio and point at it), or
     2. the browser's SpeechSynthesis voice as a placeholder.

   The synthesised voice speaks ONE short line at a time, each as its
   own utterance. That is what lets the picture stay in step with the
   voice: `speakLines()` reports the exact moment a line starts being
   spoken (`onLine`), and the page advances its animation to that
   line's beat right then. No guessed timers, so the two can never
   drift apart.

   When there is no voice (muted, or the browser has no speech), the
   same `onLine` callbacks are fired on estimated timers instead, so
   the captions and the animation still play through silently and in
   step.

   Only one narration is ever in flight: every entry point calls
   `stop()` first, and `stop()` runs on every page change.
   --------------------------------------------------------------- */

/** Roughly how long a line of `n` words takes to read aloud, seconds. */
function estimateSeconds(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.4, words * 0.36 + 0.5);
}

export class Narrator {
  constructor() {
    this.muted = false;
    /** @type {HTMLAudioElement|null} */
    this.audio = null;
    /** @type {ReturnType<typeof setTimeout>|null} */
    this.timer = null;
    this.supportsSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    this.voice = null;

    // Which backend is currently running, so pause()/resume() know
    // what to suspend: 'speech', 'timer' (silent), 'file', or null.
    this._mode = null;
    this.paused = false;
    // For the silent timer path: the pending "next line" callback and
    // when it is due, so we can pause and later reschedule the exact
    // remaining time instead of restarting the line.
    this._advance = null;
    this._timerDueAt = 0;
    this._timerRemaining = 0;

    // Bumped on every stop()/new call so a stale utterance's onend,
    // arriving after we have moved on, cannot fire callbacks for a
    // line the page has already left.
    this._session = 0;

    if (this.supportsSpeech) {
      const pick = () => {
        this.voice = pickFriendlyVoice(window.speechSynthesis.getVoices());
      };
      pick();
      window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stop();
    if (this.audio) this.audio.muted = muted;
  }

  /**
   * Speak an array of short lines, one at a time. `onLine(i, text)`
   * fires the instant line i starts (a real speech boundary when the
   * voice is on, an estimated timer when it is off), and `onEnd()`
   * fires once after the last line.
   *
   * `delivery` optionally overrides who is speaking and how. The
   * storybook never passes it and gets the usual voice; the intro
   * video uses it to give the attacker a voice of his own.
   *
   * @param {string[]} lines
   * @param {{ onLine?: (index: number, text: string) => void, onEnd?: () => void }} [handlers]
   * @param {{ voice?: SpeechSynthesisVoice|null, rate?: number, pitch?: number }} [delivery]
   */
  speakLines(lines, handlers = {}, delivery = {}) {
    this.stop();
    const onLine = handlers.onLine ?? (() => {});
    const onEnd = handlers.onEnd ?? (() => {});

    if (!lines?.length) {
      queueMicrotask(onEnd);
      return;
    }

    const session = ++this._session;
    const canSpeak = this.supportsSpeech && !this.muted;
    this._mode = canSpeak ? 'speech' : 'timer';
    let index = -1;

    const advance = () => {
      if (session !== this._session) return; // superseded by stop() or a newer call
      index += 1;
      if (index >= lines.length) {
        this._mode = null;
        onEnd();
        return;
      }

      const line = lines[index];
      onLine(index, line);

      if (canSpeak) {
        const utterance = new SpeechSynthesisUtterance(line);
        utterance.rate = delivery.rate ?? 0.95; // a touch slow, for clarity
        utterance.pitch = delivery.pitch ?? 1.0;
        utterance.volume = 1.0;
        const voice = delivery.voice ?? this.voice;
        if (voice) utterance.voice = voice;
        // Move on when the line finishes, or if it errors, so one bad
        // line never stalls the whole book.
        utterance.onend = advance;
        utterance.onerror = advance;
        window.speechSynthesis.speak(utterance);
      } else {
        // Silent: hold each caption/beat for an estimated read time.
        this._scheduleTimer(estimateSeconds(line) * 1000);
      }
    };

    // Keep a reference so resume() can reschedule the pending line.
    this._advance = advance;
    advance();
  }

  /** Silent path: arm the "next line" timer, remembering when it is due. */
  _scheduleTimer(ms) {
    this._timerDueAt = performance.now() + ms;
    this.timer = setTimeout(this._advance, ms);
  }

  /** Suspend narration in place; resume() picks up from here. */
  pause() {
    if (this.paused || !this._mode) return;
    this.paused = true;
    if (this._mode === 'speech') {
      window.speechSynthesis.pause();
    } else if (this._mode === 'timer') {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this._timerRemaining = Math.max(0, this._timerDueAt - performance.now());
    } else if (this._mode === 'file' && this.audio) {
      this.audio.pause();
    }
  }

  /** Continue narration from exactly where pause() left it. */
  resume() {
    if (!this.paused || !this._mode) return;
    this.paused = false;
    if (this._mode === 'speech') {
      window.speechSynthesis.resume();
    } else if (this._mode === 'timer') {
      this._scheduleTimer(this._timerRemaining);
    } else if (this._mode === 'file' && this.audio) {
      this.audio.play().catch(() => {});
    }
  }

  /**
   * Play a single pre-recorded file for the whole page. `onTime(t)`
   * reports the file's playback position so the page can scrub its
   * animation and captions to match; `onEnd()` fires when it finishes.
   *
   * @param {string} src
   * @param {{ onTime?: (seconds: number) => void, onEnd?: () => void }} [handlers]
   */
  playFile(src, handlers = {}) {
    this.stop();
    const onTime = handlers.onTime ?? (() => {});
    const onEnd = handlers.onEnd ?? (() => {});

    if (this.muted) {
      queueMicrotask(onEnd);
      return;
    }

    const session = ++this._session;
    this._mode = 'file';
    this.audio = new Audio(src);
    this.audio.addEventListener('timeupdate', () => {
      if (session === this._session) onTime(this.audio.currentTime);
    });
    this.audio.addEventListener('ended', () => {
      if (session === this._session) onEnd();
    });
    this.audio.play().catch(() => {
      this.audio = null;
      if (session === this._session) onEnd();
    });
  }

  stop() {
    this._session += 1; // invalidates any in-flight callbacks above
    this._mode = null;
    this.paused = false;
    this._advance = null;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    if (this.supportsSpeech) window.speechSynthesis.cancel();
  }
}

/**
 * Prefer a natural-sounding English voice when the platform has one,
 * steering away from the small on-device "compact" voices that read
 * noticeably more robotically than the fuller ones.
 */
export function pickFriendlyVoice(voices) {
  if (!voices || !voices.length) return null;
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  const base = english.length ? english : voices;
  const pool = base.filter((v) => !/compact/i.test(v.name));
  const searchIn = pool.length ? pool : base;

  const preferred = [
    'Google US English',
    'Google UK English Female',
    'Samantha',
    'Ava',
    'Karen',
    'Moira',
    'Zira',
  ];
  for (const name of preferred) {
    const hit = searchIn.find((v) => v.name.includes(name));
    if (hit) return hit;
  }
  return searchIn[0];
}
