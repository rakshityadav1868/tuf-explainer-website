/* ---------------------------------------------------------------
   index.js — the one thing the rest of the app talks to.

   Adds the "Watch" button above the tab bar and hands it a player.
   The player is built once, on first use, so nothing is measured or
   drawn until somebody actually asks for the video.
   --------------------------------------------------------------- */

import { IntroVideoPlayer } from './player.js';
import { TOTAL_DURATION } from './scenes.js';

const LABEL = 'Watch: Why TUF exists';

/**
 * @param {HTMLElement} mount  the app root; the button goes at the top of it
 * @param {{ onOpen?: () => void, onOpenStorybook?: () => void }} [hooks]
 *        onOpen fires just before the overlay appears; onOpenStorybook
 *        is what the end card calls.
 */
export function mountIntroVideo(mount, { onOpen, onOpenStorybook } = {}) {
  const bar = document.createElement('div');
  bar.className = 'intro-cta';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'intro-cta__btn';
  button.innerHTML = `
    <svg class="intro-cta__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z"/>
    </svg>
    <span class="intro-cta__label"></span>
    <span class="intro-cta__len"></span>
  `;
  button.querySelector('.intro-cta__label').textContent = LABEL;
  // Read off the scene data rather than typed here, so retiming a scene
  // can never leave the button advertising a length the film isn't.
  // Rounded once, up front, so 59.6 seconds reads 1:00 and never 0:60.
  const seconds = Math.round(TOTAL_DURATION);
  button.querySelector('.intro-cta__len').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  bar.appendChild(button);
  mount.insertBefore(bar, mount.firstChild);

  let player = null;

  button.addEventListener('click', () => {
    if (!player) {
      player = new IntroVideoPlayer({ onOpenStorybook });
      document.body.appendChild(player.element);
    }
    // The film and the book must never talk over each other: they
    // share one SpeechSynthesis queue.
    onOpen?.();
    player.show(button);
  });

  return { button, get player() { return player; } };
}
