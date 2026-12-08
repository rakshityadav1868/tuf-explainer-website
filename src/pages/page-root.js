/* ---------------------------------------------------------------
   Page: Root. Who is trusted at the very top, and how the
   repository recovers when a top-level key is lost or stolen.
   --------------------------------------------------------------- */

import { createScene4 } from '../animation/scenes/scene4.js';

export default {
  id: 'page-root',
  title: 'Without you: who is trusted at the top?',

  story: `
    <p>Every page so far started with someone already trusted. Joe signs the project's targets
       metadata, and everyone believes him. But who decided to trust Joe's key in the first
       place? That is <strong>Root</strong>'s job.</p>
    <p>Root is a small file, <code>root.json</code>, that names the keys for each top-level
       job: who signs Targets (Joe), who signs Snapshot and Timestamp, and how many of them
       must sign. Root itself is signed by a few root keyholders, and their keys are kept
       <strong>offline</strong>, locked away, and only used on the rare day Root changes.</p>
    <p>Root is how the repository recovers from the worst case. Say Joe's own key is stolen.
       Nobody above Joe can remove a delegation, because nobody delegated to him. So the root
       keyholders sign a new <code>root.json</code>, with a higher version number, that puts a
       new key in place of Joe's old one. Clients pick up the new Root on their next update,
       and the stolen key stops counting. Nobody has to reinstall anything.</p>
    <p>Sly cannot pull the same trick. A new <code>root.json</code> is only accepted if it is
       signed by enough of the keys the <em>old</em> Root already trusted. One stolen key, or
       even two, is not enough.</p>
  `,

  overview: `Who is trusted at the top: root.json, signed by keys kept offline.`,

  takeaway: `Root decides who is trusted at the very top, and lets the repository recover safely even if a top-level key is stolen.`,

  script: [
    { until: 1.4, text: 'Sly is back, and this time he has two stolen keys.' },
    { until: 2.2, text: 'One signature.' },
    { until: 3.5, text: 'And another. TUF counts: 2 of 3.' },
    { until: 4.8, text: 'Two is still not the threshold. Rejected.' },
    { until: 6.1, text: "Could he rewrite root.json? No. Root's keys are kept offline." },
    { until: 7.0, text: 'Sly gives up and goes home.' },
    { until: 8.1, text: 'Root is safe. Targets still answers to the real key.' },
    { until: 11.8, text: 'This is how TUF protects PyPI, Docker, even car updates.' },
  ],

  note: `<code>root.json</code> lists the keys and thresholds for the root, targets, snapshot
         and timestamp roles. Clients ship with a trusted copy and update it one version at a
         time. Each new version must be signed by a threshold of the previous version's root
         keys <em>and</em> of its own. This is how TUF recovers from the compromise of any
         top-level key, even a root key.`,

  terms: [
    { term: 'root', meaning: 'who is trusted at the top' },
    { term: 'offline key', meaning: 'kept off the internet, used rarely' },
  ],

  real: {
    label: 'Root, from a real root.json',
    code: `"signed": {
  "_type": "<b>root</b>",
  "spec_version": "1.0.31",
  "<b>version</b>": 4,
  "expires": "2027-11-01T00:00:00Z",
  "consistent_snapshot": true,
  "keys": { "7c91...": { ... }, "1f0a...": { ... }, ... },
  "roles": {
    "root":      { "keyids": [ "1f0a...", "6b2e...", "d47c...", "88c3...", "e5a0..." ], "<b>threshold</b>": 3 },
    "targets":   { "keyids": [ "<b>7c91...</b>" ], "threshold": 1 },
    "snapshot":  { "keyids": [ "4e8d..." ], "threshold": 1 },
    "timestamp": { "keyids": [ "9a13..." ], "threshold": 1 }
  }
}`,
    caption: `Joe's key <code>7c91...</code> is the one trusted to sign Targets. If it were
              stolen, three of the five root keyholders would sign version 5 with a new key id
              in its place, and clients would stop trusting <code>7c91...</code>.`,
  },

  alt: `Sly arrives with two stolen keys and stamps twice. The counter shows two, not enough,
        so it is refused. He reaches for the rule board, but it is padlocked, because Root's
        keys are kept offline. He gives up and leaves.`,

  audioSrc: null,
  videoSrc: null,

  createScene: createScene4,
};
