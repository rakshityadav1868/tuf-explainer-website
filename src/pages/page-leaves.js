/* Page 5: Someone leaves, or an account is compromised. */

import { scenePageLeaves } from '../animation/scenes/scene-joe.js';

export default {
  id: 'page-leaves',
  title: 'Someone leaves, or an account is compromised',

  story: `
    <p>Sam has been signing for the project. Then he leaves, or his account is compromised.
       Either way the answer is the same: whoever delegated to Sam, here Joe, stops delegating
       to Sam, and <strong>signs the last good targets file from Sam</strong>.</p>
    <p>Joe <strong>looks at Sam's metadata</strong>, the last good list of everything Sam
       signed, and <strong>signs it himself</strong>, with his own key. Joe is trusted to do this
       because he is the one who delegated to Sam. Nothing in Sam's list changes, only who signed it,
       and nobody else has to be involved.</p>
    <p>Sly turns up with Sam's old key. Joe doesn't delegate to Sam anymore, so nothing new Sam
       (or Sly) signs will ever be trusted. And everything Sam signed before still works,
       because Joe has signed it now.</p>
  `,

  overview: `Sam leaves. Joe takes his key off the list and signs again.`,

  takeaway: `The delegator looks at the old signer's list of signed files and signs it themselves. Nothing new from the old key is trusted, and old work stays good.`,

  script: [
    { until: 2.6, text: 'Sam leaves the project, and his key is still out there.' },
    { until: 4.4, text: 'Joe takes Sam off the list of people who may sign.' },
    { until: 6.0, text: 'Joe signs his own metadata again, since he is the one who delegated to Sam.' },
    { until: 8.6, text: 'Sly turns up with Sam\'s old key. It is not on the list. Refused.' },
    { until: 11.6, text: 'Everything Sam signed before still works.' },
  ],

  note: `this is <strong>revoking a key</strong>. The delegation to Sam is removed by Joe
         (the role that listed the person) and the last valid targets file from Sam is signed
         by Joe. Whoever delegated to the person can simply sign a new delegation. Only if the
         top-level keys themselves are lost is something heavier needed. One way to do this is
         for Joe to add Sam's delegations and targets to his own targets file. In this example,
         Sam has signed a few releases, and Joe just copies them over to his file.`,

  terms: [
    { term: 'key', meaning: 'what a signer signs with' },
    { term: 'revoke', meaning: 'take trust back' },
  ],

  real: {
    label: 'Joe copies what Sam signed into his own targets.json',
    blocks: [
      {
        label: 'Before: Joe\'s targets.json, version 8, delegates to Sam',
        code: `"signed": {
  "_type": "targets",
  "<b>version</b>": 8,
  "targets": {
    "project/release-1.0.tar.gz": { "length": 48213, "hashes": { "sha256": "9f2c..." } }
  },
  "delegations": {
    "keys": { "e0b4...": { "keytype": "ed25519", "scheme": "ed25519", "keyval": { "public": "..." } } },
    "roles": [
      { "<b>name</b>": "sam",
        "<b>keyids</b>": [ "e0b4..." ],
        "threshold": 1,
        "terminating": false,
        "paths": [ "project/plugins/*" ] }
    ]
  }
}`,
      },
      {
        label: 'Before: Sam\'s sam.json, version 3, signed by Sam',
        code: `"signed": {
  "_type": "targets",
  "version": 3,
  "targets": {
    "project/plugins/csv-1.0.tar.gz": { "length": 9120, "hashes": { "sha256": "41bd..." } },
    "project/plugins/csv-1.1.tar.gz": { "length": 9384, "hashes": { "sha256": "7e05..." } }
  }
}`,
      },
      {
        label: 'After: Joe\'s targets.json, version 9, signed by Joe',
        code: `"signed": {
  "_type": "targets",
  "<b>version</b>": 9,
  "targets": {
    "project/release-1.0.tar.gz": { "length": 48213, "hashes": { "sha256": "9f2c..." } },
    <b>"project/plugins/csv-1.0.tar.gz": { "length": 9120, "hashes": { "sha256": "41bd..." } },
    "project/plugins/csv-1.1.tar.gz": { "length": 9384, "hashes": { "sha256": "7e05..." } }</b>
  },
  "delegations": {
    "keys": {},
    "roles": []
  }
}`,
      },
    ],
    caption: `Before, Joe's file lets Sam's key <code>e0b4...</code> sign
              <code>project/plugins/*</code>, and Sam's own file lists the two plugin releases he
              signed. After, Joe copies Sam's two entries into his own file, removes the
              delegation and Sam's key, bumps the <code>version</code> to 9 and signs it. Sam's
              plugins keep working, and nothing signed with Sam's key is ever trusted again.`,
  },

  alt: `Sam walks away. Joe removes his name from the signer list and stamps the list again.
        Sly arrives with Sam's old key and is refused, while an old signed release keeps
        its stamp.`,

  audioSrc: null,
  videoSrc: null,

  createScene: scenePageLeaves,
};
