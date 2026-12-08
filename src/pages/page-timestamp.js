/* ---------------------------------------------------------------
   Page: Timestamp. Comes after Root, since freshness only matters
   once the reader already knows who is trusted to sign.
   --------------------------------------------------------------- */

import { createSceneTimestamp } from '../animation/scenes/scene-timestamp.js';

export default {
  id: 'page-timestamp',
  title: 'Without you: is this still fresh?',

  plate: 'timestamp',

  story: `
    <p>Everything so far, Joe's signatures, Mary's delegation, the intern's part, was
       about <em>you</em> deciding what to trust. But there is also work that happens without
       you. Nothing in it tells you whether you are looking at today's list or last year's.</p>
    <p>That is <strong>Timestamp</strong>'s job. It is a tiny file, re-signed again and again,
       often every few hours, saying nothing more than "still current, as of now". In practice
       the freshness windows are often about 10 minutes, 1 hour, or 1 day.</p>
    <p>Sly's trick this time is simple: he hands over an old copy and hopes nobody checks the
       date. A guard checks it anyway. It is not fresh, at least, not for long. Rejected.</p>
  `,

  overview: `How you know it's current: a small file that expires fast and is checked often.`,

  takeaway: `A real, correctly-signed file can still be rejected for one reason: it's old.`,

  script: [
    { until: 1.2, text: 'This is Timestamp, a note that gets checked again and again.' },
    { until: 3.2, text: 'Still current, as of right now.' },
    { until: 4.6, text: 'Checked again a little later. Still current.' },
    { until: 6.2, text: 'Here comes Sly, with an old copy from a while back.' },
    { until: 7.2, text: 'Not fresh. Rejected.' },
    { until: 9.0, text: 'A stale copy never gets to hide that something changed.' },
  ],

  note: `Timestamp's whole job is freshness, not trust. It stops a <strong>freeze attack</strong>,
         where an attacker serves an old, genuinely-signed set of files and hopes nobody notices
         newer ones exist. Because it is re-signed so often and expires so soon, an old copy
         stands out immediately.`,

  terms: [
    { term: 'freshness', meaning: 'proof this is current, not trust' },
    { term: 'freeze attack', meaning: 'hiding that an update exists' },
  ],

  real: {
    label: 'Timestamp, from a real timestamp.json',
    code: `"signed": {
  "_type": "<b>timestamp</b>",
  "<b>version</b>": 812,
  "<b>expires</b>": "2026-10-28T00:00:00Z",
  "meta": { "snapshot.json": { "version": 55 } }
}`,
    caption: `A short <code>expires</code> window, and a pointer to the Snapshot version that is
              current right now. A client that sees an expired Timestamp stops there and
              refuses to trust anything else, even if every other file is perfectly signed.`,
  },

  alt: `A guard checks a small note again and again, each time confirming it is current. Sly
        arrives with an old copy from a while back. The guard checks the date and refuses it.`,

  audioSrc: null,
  videoSrc: null,

  createScene: createSceneTimestamp,
};
