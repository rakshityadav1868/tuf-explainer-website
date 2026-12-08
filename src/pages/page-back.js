/* ---------------------------------------------------------------
   Back page: what TUF actually is, and where to read the real thing.
   --------------------------------------------------------------- */

import { LAYOUT, drawWorld } from '../animation/world.js';
import { drawVault } from '../animation/cast.js';

function createSceneBack() {
  return {
    id: 'page-back',
    duration: 1,
    cues: [],
    draw(ctx, t, stage) {
      drawWorld(ctx, 0, stage);
      drawVault(ctx, { ...LAYOUT.vault });
    },
  };
}

export default {
  id: 'page-back',
  title: 'Read the real thing',

  story: `
    <p>TUF is not an app you install. It is a <strong>specification</strong>, plus reference
       implementations that follow it. This book has now met the roles that keep an update
       honest: <b>Targets</b> (which files are trusted), <b>Timestamp</b> (is it current),
       <b>Root</b> (who is trusted at the top) and <b>Snapshot</b> (does it all belong
       together). A real client checks them in roughly this order: Root, then Timestamp, then
       Snapshot, then Targets, a detail for the implementations below, not for this book.</p>
  `,

  overview: `What TUF really is, and where to read the specification and code.`,

  script: [{ until: 1, text: 'TUF is a specification, plus implementations that follow it.' }],

  sources: {
    label: 'Read the real thing',
    items: [
      { name: 'The specification', url: 'https://github.com/theupdateframework/specification' },
      { name: 'python-tuf', url: 'https://github.com/theupdateframework/python-tuf' },
      { name: 'go-tuf', url: 'https://github.com/theupdateframework/go-tuf' },
      { name: 'tuf-js', url: 'https://github.com/theupdateframework/tuf-js' },
      { name: 'theupdateframework.io', url: 'https://theupdateframework.io/' },
    ],
  },

  alt: `The meadow and the vault, at the end of the book.`,

  noStage: true,

  audioSrc: null,
  videoSrc: null,

  createScene: createSceneBack,
};
