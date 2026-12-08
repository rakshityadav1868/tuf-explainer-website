/* ---------------------------------------------------------------
   Page: How the repository works. Laid out like the overview, a
   short intro then one button per behind-the-scenes job (Timestamp,
   Root, Snapshot), each opening its own page.
   --------------------------------------------------------------- */

import { drawGuard, drawThief, drawVault } from '../animation/cast.js';
import { LAYOUT, drawWorld } from '../animation/world.js';

const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m9 5 7 7-7 7"/></svg>`;

const points = [
  {
    page: 8,
    title: 'Keeping files fresh.',
    text: `A tiny file called Timestamp is re-signed every few hours to say "this is still
      current." If an attacker tries to keep you stuck on an old version and hide that an
      update exists, your computer notices the old date and refuses it.`,
  },
  {
    page: 9,
    title: 'Recovering securely from catastrophic attacks.',
    text: `A file called Root, signed by keys kept offline, names whose keys are trusted at the
      very top, including Joe's. If even one of those top-level keys is lost or stolen, Root
      swaps in a new one, and the repository recovers without anyone reinstalling anything.`,
  },
  {
    page: 10,
    title: 'Making sure developer signatures aren\'t replayed.',
    text: `A file called Snapshot lists the exact version of every signed file that belongs in
      the current set. An attacker can't replay an old targets file that Joe really did sign once,
      like his targets file from before he un-signed release 2.0, because the version number
      won't match.`,
  },
];

const body = `
  <div class="overview__body">
    <ol class="overview__scenarios overview__scenarios--go">
      ${points
        .map(
          (pt) => `<li class="overview__point">
        <a class="overview__go" href="#page-${pt.page}" aria-label="How does this work? ${pt.title}">
          <span class="overview__go-label">How does this work?</span>${ARROW}
        </a>
        <div class="overview__point-text"><strong>${pt.title}</strong> ${pt.text}</div>
      </li>`,
        )
        .join('')}
    </ol>
  </div>`;

function createSceneHowItWorks() {
  return {
    id: 'page-howitworks',
    duration: 1,
    cues: [],
    draw(ctx, t, stage) {
      drawWorld(ctx, 0, stage);
      drawVault(ctx, { ...LAYOUT.vault });
      LAYOUT.guardLine.forEach((x, i) => drawGuard(ctx, i, { x, baseY: LAYOUT.groundY }));
      drawThief(ctx, { x: 740, baseY: LAYOUT.groundY });
    },
  };
}

export default {
  id: 'page-howitworks',
  title: 'How the repository works',

  story: `
    <p>Everything so far was about developers: Joe, Sam, Mary and Alice deciding who signs
       what. Behind the scenes, the repository does three more jobs on its own. Developers
       never have to think about them, and every client automatically checks these every time
       it updates. Press the button on any one to see how it works.</p>
  `,

  overview: `What the repository does on its own: fresh files, safe recovery, no replays.`,

  script: [{ until: 1, text: 'Behind the scenes, the repository keeps three more promises on its own.' }],

  afterBody: body,

  alt: `The meadow, the vault, the five guards in a row, and Sly waiting at the edge.`,

  noStage: true,

  audioSrc: null,
  videoSrc: null,

  createScene: createSceneHowItWorks,
};
