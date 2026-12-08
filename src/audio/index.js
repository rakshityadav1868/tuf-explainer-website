/* ---------------------------------------------------------------
   One object the rest of the app talks to for anything audible.

   narrate() is the main entry point. It takes the page's spoken
   lines (and an optional recorded file) plus a set of callbacks the
   page uses to keep its animation in step with the voice:

     • onLine(i, text) : line i has just started being spoken
     • onTime(seconds) : playback position of a recorded file
     • onEnd()         : the whole narration has finished

   With the synthesised voice, onLine fires at real speech boundaries.
   With a recorded file, onTime reports the file's clock. Either way
   the page never has to guess when a line lands.
   --------------------------------------------------------------- */

import { Narrator } from './narrator.js';
import { Sfx } from './sfx.js';

export class AudioController {
  constructor() {
    this.sfx = new Sfx();
    this.narrator = new Narrator();
    this.muted = false;
  }

  /** Must be called from inside a user gesture (the Play button). */
  unlock() {
    this.sfx.unlock();
  }

  setMuted(muted) {
    this.muted = muted;
    this.sfx.setMuted(muted);
    this.narrator.setMuted(muted);
  }

  /** Play a scene cue ('tick' | 'stamp' | 'buzz' | 'chime' | 'pop'). */
  cue(id) {
    this.sfx.cue(id);
  }

  /**
   * Start narration for a page.
   *
   * @param {{ lines?: string[], audioSrc?: string|null }} narration
   * @param {{
   *   onLine?: (index: number, text: string) => void,
   *   onTime?: (seconds: number) => void,
   *   onEnd?: () => void,
   * }} [handlers]
   */
  narrate(narration, handlers = {}) {
    if (!narration) return;

    if (narration.audioSrc) {
      this.narrator.playFile(narration.audioSrc, {
        onTime: handlers.onTime,
        onEnd: handlers.onEnd,
      });
      return;
    }

    this.narrator.speakLines(narration.lines ?? [], {
      onLine: handlers.onLine,
      onEnd: handlers.onEnd,
    });
  }

  /** Suspend the narration in place (paired with resumeNarration). */
  pauseNarration() {
    this.narrator.pause();
  }

  /** Continue the narration from exactly where it was paused. */
  resumeNarration() {
    this.narrator.resume();
  }

  /** Called on every page change so nothing ever overlaps. */
  stopAll() {
    this.narrator.stop();
  }
}
