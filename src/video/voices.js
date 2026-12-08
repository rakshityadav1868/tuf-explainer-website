/* ---------------------------------------------------------------
   voices.js — casting.

   The film has two speakers: you (which is also the narrator, because
   the narrator is you) and the attacker. This picks a real, distinct
   browser voice for each.

   `main` is deliberately the same voice the storybook pages use, so
   the film sounds like the rest of the prototype. `opponent` is the
   most clearly different English voice the platform offers, preferring
   the lower, blunter ones.

   Platforms disagree wildly about which voices they ship, and some
   ship only one. That is why the roles in scenes.js also carry their
   own rate and pitch: even when both parts end up on the same voice,
   the attacker still reads faster and lower, and the two sides of the
   duel are still told apart by ear.
   --------------------------------------------------------------- */

import { pickFriendlyVoice } from '../audio/narrator.js';

/**
 * Voices that read as a different person from the friendly narrator
 * one: lower, flatter, less warm. First match wins.
 */
const OPPONENT_PREFERRED = [
  'Google UK English Male',
  'Daniel',
  'Alex',
  'Oliver',
  'Arthur',
  'Rishi',
  'Fred',
  'Microsoft David',
  'Google UK English',
];

let cache = null;
let cachedCount = -1;

/**
 * The two cast voices. Re-resolved whenever the browser's voice list
 * changes size, because on Chrome it arrives asynchronously and is
 * usually still empty on the first call.
 *
 * @returns {{ main: SpeechSynthesisVoice|null, opponent: SpeechSynthesisVoice|null }}
 */
export function cast() {
  const list = window.speechSynthesis?.getVoices?.() ?? [];
  if (!cache || list.length !== cachedCount) {
    cachedCount = list.length;
    const main = pickFriendlyVoice(list);
    cache = { main, opponent: pickOpponent(list, main) };
  }
  return cache;
}

/** The voice for one of the roles named in scenes.js. */
export function voiceFor(role) {
  const picked = cast();
  return (role === 'opponent' ? picked.opponent : picked.main) ?? picked.main;
}

function pickOpponent(voices, main) {
  if (!voices?.length) return null;

  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  const base = english.length ? english : voices;
  const usable = base.filter((v) => !/compact/i.test(v.name));
  const pool = (usable.length ? usable : base).filter((v) => v !== main && v.name !== main?.name);

  // Nothing else installed: the caller falls back to the main voice,
  // and the role's own pitch and rate carry the difference.
  if (!pool.length) return null;

  for (const name of OPPONENT_PREFERRED) {
    const hit = pool.find((v) => v.name.includes(name));
    if (hit) return hit;
  }
  return pool[0];
}
