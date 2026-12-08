/* Page 2: Joe signs a release, then un-signs it. */

import { scenePageSign } from '../animation/scenes/scene-joe.js';

export default {
  id: 'page-sign',
  title: 'Joe signs a release, then un-signs it',

  story: `
    <p>Joe maintains a project. When he is happy with a release, he <strong>signs</strong> it.
       This adds a line in Joe's targets metadata with the hash of the release, along with the
       hashes of all of the other releases Joe has signed and still thinks are valid. Now
       everyone can check what Joe has signed.</p>
    <p>Then somebody finds a security flaw in release 2.0. Normally a signature cannot be
       taken back once it is made. But TUF's signatures are <em>detached-combined</em>
       signatures: the signature is not baked into the file, it lives in signed targets metadata
       that lists the file. So Joe can remove that file from the targets file and sign it again.
       Clients will use the latest version of Joe's targets file and will not know he ever signed
       the old version. Release 2.0 is no longer trusted. Everything else he ever signed keeps
       working.</p>
  `,

  overview: `Joe signs a release, finds a flaw, and takes his signature back.`,

  takeaway: `A signature can be revoked for one file without touching anything else Joe has signed.`,

  script: [
    { until: 1.2, text: 'Joe checks release 2.0 and signs it.' },
    { until: 3.4, text: 'Then somebody finds a security flaw in it.' },
    { until: 5.0, text: 'Joe takes his signature off that one release.' },
    { until: 6.2, text: 'Release 2.0 is no longer trusted.' },
    { until: 8.4, text: 'Release 1.0, signed long ago, is untouched and still good.' },
  ],

  note: `this <strong>revokes a signature</strong>: the targets metadata simply stops
         listing that file as signed. It is different from revoking a <em>key</em> (page 5):
         revoking a signature undoes one signed file without revoking the key that signed it.`,

  terms: [
    { term: 'signature', meaning: 'proof of who approved it' },
    { term: 'revoke', meaning: 'take trust back' },
  ],

  real: {
    label: 'Joe un-signs release 2.0 by removing it from his targets.json',
    blocks: [
      {
        label: 'Before: version 7, release 2.0 is signed',
        code: `"signed": {
  "_type": "targets",
  "spec_version": "1.0.31",
  "<b>version</b>": 7,
  "expires": "2027-06-01T00:00:00Z",
  "targets": {
    "release-1.0.tar.gz": { "length": 48213, "hashes": { "sha256": "9f2c..." } },
    "release-1.1.tar.gz": { "length": 48790, "hashes": { "sha256": "a5d3..." } },
    <b>"release-2.0.tar.gz": { "length": 51034, "hashes": { "sha256": "c81e..." } }</b>
  }
}`,
      },
      {
        label: 'After: version 8, release 2.0 is gone',
        code: `"signed": {
  "_type": "targets",
  "spec_version": "1.0.31",
  "<b>version</b>": 8,
  "expires": "2027-06-01T00:00:00Z",
  "targets": {
    "release-1.0.tar.gz": { "length": 48213, "hashes": { "sha256": "9f2c..." } },
    "release-1.1.tar.gz": { "length": 48790, "hashes": { "sha256": "a5d3..." } }
  }
}`,
      },
    ],
    caption: `Joe deletes the release 2.0 line, bumps the <code>version</code> from 7 to 8 and
              signs the file again. Clients always use the newest version, so they no longer
              trust release 2.0. Releases 1.0 and 1.1 are still listed, so they keep working.`,
  },

  alt: `Joe stamps release 2.0 with his signature. A bubble says a security flaw was found.
        Joe removes the stamp and a cross appears. Release 1.0, signed earlier, keeps its stamp.`,

  audioSrc: null,
  videoSrc: null,

  createScene: scenePageSign,
};
