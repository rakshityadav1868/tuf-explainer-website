/* ---------------------------------------------------------------
   narration.mjs — print the intro film's narration script, and check it.

     npm run narration                  print to the terminal
     npm run narration > narration.txt  refresh the recording script

   Reads src/video/scenes.js directly, so the printout can never
   disagree with the film. Times are absolute, from the start.

   Two checks, both over the whole film rather than scene by scene:

     • overlap  no two caption ranges may share any moment. This fails
                the run (exit code 1).
     • fit      a line reads at roughly three words a second, divided by
                its speaker's rate. A line that will not fit its window
                spills into the next one on a recording, so it is
                flagged, but does not fail the run.
   --------------------------------------------------------------- */

import { SCENES, TOTAL_DURATION, VOICES } from '../src/video/scenes.js';
import { voiceTimeAt } from '../src/video/voiceover.js';

const WORDS_PER_SECOND = 3;

const clock = (s) => {
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
};
const wordsIn = (text) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const lines = [];
const problems = [];
let sceneStart = 0;

for (const scene of SCENES) {
  let from = 0;
  for (const caption of scene.captions) {
    if (caption.until <= from) problems.push(`${scene.id}: "${caption.text}" ends at or before it starts`);
    if (caption.until > scene.duration + 1e-9) problems.push(`${scene.id}: "${caption.text}" runs past the end of its scene`);
    const role = caption.voice ?? 'narrator';
    const window = caption.until - from;
    const needs = caption.text ? wordsIn(caption.text) / (WORDS_PER_SECOND * (VOICES[role]?.rate ?? 1)) : 0;
    lines.push({
      scene: scene.id,
      start: sceneStart + from,
      end: sceneStart + caption.until,
      text: caption.text,
      label: VOICES[role]?.label,
      slack: window - needs,
    });
    from = caption.until;
  }
  sceneStart += scene.duration;
}

const overlaps = [];
for (let i = 0; i < lines.length; i += 1) {
  for (let j = i + 1; j < lines.length; j += 1) {
    const a = lines[i];
    const b = lines[j];
    if (a.start < b.end - 1e-9 && b.start < a.end - 1e-9) overlaps.push([a, b]);
  }
}

const out = [];
out.push('THE INTRO FILM — NARRATION SCRIPT');
// Rounded the same way as the length on the Watch button, so the two agree.
const rounded = Math.round(TOTAL_DURATION);
out.push(`Total runtime ${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}  (${TOTAL_DURATION.toFixed(1)}s)`);
out.push('Times are absolute, from the start of the film. Each line must be finished by the time shown.');
out.push('"TUF" is pronounced "tuff", never spelled out. "PyPI" is "pie-P-I".');
out.push(`⚠ marks a line that is tight at an unhurried human pace (~${WORDS_PER_SECOND} words/second): read it briskly.`);

let current = null;
for (const line of lines) {
  if (line.scene !== current) {
    current = line.scene;
    const scene = lines.filter((l) => l.scene === current);
    out.push('', `── ${current}   ${clock(scene[0].start)} – ${clock(scene[scene.length - 1].end)} ──`);
  }
  const who = line.label ? `[${line.label}] ` : '';
  const said = line.text ? `${who}${line.text}` : '(silence)';
  const tight = line.text && line.slack < 0 ? `   ⚠ ~${(-line.slack).toFixed(1)}s over` : '';
  out.push(`   ${clock(line.start).padStart(6)} → ${clock(line.end).padStart(6)}   ${said}${tight}`);
}

// Where each line actually sits in the recorded vo.mp3, which is what a
// viewer hears and what the player's clock shows.
out.push('', `── as recorded in vo.mp3 (${clock(voiceTimeAt(TOTAL_DURATION))}) ──`);
for (const line of lines) {
  if (!line.text) continue;
  const who = line.label ? `[${line.label}] ` : '';
  out.push(`   ${clock(voiceTimeAt(line.start)).padStart(6)} → ${clock(voiceTimeAt(line.end)).padStart(6)}   ${who}${line.text}`);
}

out.push('', '── checks ──');
out.push(
  overlaps.length
    ? `✗ ${overlaps.length} overlapping caption range(s):\n` +
        overlaps.map(([a, b]) => `    ${clock(a.start)}–${clock(a.end)} "${a.text}"\n    ${clock(b.start)}–${clock(b.end)} "${b.text}"`).join('\n')
    : `✓ no overlapping caption ranges (${lines.length} lines checked pairwise)`
);
const over = lines.filter((l) => l.text && l.slack < 0);
out.push(
  over.length
    ? `⚠ ${over.length} line(s) tight at ~${WORDS_PER_SECOND} words/second (marked above); fine for the browser voice, brisk for a person`
    : `✓ every line fits its window at ~${WORDS_PER_SECOND} words/second`
);
out.push(problems.length ? `✗ ${problems.join('\n✗ ')}` : '✓ every caption sits inside its own scene');

console.log(out.join('\n'));
if (overlaps.length || problems.length) process.exitCode = 1;
