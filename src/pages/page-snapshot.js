/* ---------------------------------------------------------------
   Page: Snapshot. Ties the four roles into one thread; the
   "read the real thing" links live on the back page after it.
   --------------------------------------------------------------- */

import { createSceneSnapshot } from '../animation/scenes/scene-snapshot.js';

export default {
  id: 'page-snapshot',
  title: 'Without you: does this all belong together?',

  plate: 'snapshot',

  story: `
    <p>One series of questions is still open. How do you know that target files are not being
       replayed? Even if you did know the version numbers are greater than what you've seen,
       what about new clients who haven't seen any? How about an attacker that tries to make a
       mismatched pile, some new files put together with some old ones?</p>
    <p><strong>Snapshot</strong> answers that. It lists the exact versions of every Targets
       file that belong together, as one set.</p>
    <p>Sly's last trick: he swaps one file in the set for an older version, hoping it slips past
       unnoticed. The guard checking the set sees the mismatch straight away. Rejected.</p>
    <p>Joe's signatures said what is trusted. Mary's delegation said who may sign it.
       Timestamp said it is current. Root said whose keys count at the very top. Snapshot says
       it all belongs together. That is the whole check.</p>
  `,

  overview: `How you know the files belong together: a list of the exact version of each one.`,

  takeaway: `Every file can be real and still not belong together. Snapshot checks the set, not just each file.`,

  script: [
    { until: 1.0, text: 'Three files, all from the same set.' },
    { until: 2.4, text: 'Checked together. They match. This set is good.' },
    { until: 4.0, text: 'Here comes Sly, hoping to slip one past.' },
    { until: 5.8, text: 'He swaps one file for an older version.' },
    { until: 6.6, text: 'The mismatch is obvious. Rejected.' },
    { until: 9.0, text: 'Timestamp says it is fresh. Snapshot says it all belongs together. Nothing mismatched gets through.' },
  ],

  note: `Snapshot stops a <strong>rollback</strong> or mix-and-match attack, where an attacker
         combines an old, still validly-signed file with newer ones, hoping an outdated version
         with a known flaw slips back in. Snapshot pins the exact versions that belong together,
         so a client can tell a mismatched set apart from a real one.`,

  terms: [
    { term: 'rollback attack', meaning: 'sneaking back an old, flawed file' },
    { term: 'consistent set', meaning: 'versions that belong together' },
  ],

  real: {
    label: 'Snapshot, from a real snapshot.json',
    code: `"signed": {
  "_type": "<b>snapshot</b>",
  "version": 55,
  "meta": {
    "targets.json": { "<b>version</b>": 212 }
  }
}`,
    caption: `Snapshot names the exact <code>version</code> of <code>targets.json</code> that
              belongs with it. If Sly hands over an older <code>targets.json</code>, its version
              will not match what Snapshot expects, and the client stops right there.`,
  },

  alt: `Three files are checked together and match. Sly swaps one for an older version, and the
        mismatch is caught immediately. Timestamp and Snapshot stand together as the checks
        for fresh and consistent.`,

  audioSrc: null,
  videoSrc: null,

  createScene: createSceneSnapshot,
};
