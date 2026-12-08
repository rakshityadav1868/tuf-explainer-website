/* Page 6: A security-critical project needs both Joe and Mary. */

import { scenePageThreshold } from '../animation/scenes/scene-joe.js';

export default {
  id: 'page-threshold',
  title: 'A critical project needs both Joe and Mary',

  story: `
    <p>Some projects need improved security. TUF supports a wide array of advanced security
       features, including being one of the first post-quantum crypto algorithm deployments,
       back in 2019. This example will focus on two features. First, many projects cannot
       afford one person making a mistake, or one stolen key. For a
       security-critical release Joe and Mary agree to a higher <strong>threshold</strong>:
       <em>two</em> of them must sign before anything ships, and their keys live on hardware.</p>
    <p>Sly gets hold of one key. One signature is real, but it is one of two. Refused. Only
       when Joe <em>and</em> Mary have each signed, with their own keys, does the release go
       out.</p>
    <p>Who gets added or removed does not have to be one person's call either: a group of
       signers can collectively decide how to add or remove participants.</p>
    <p>The second, and final feature, we will discuss is <strong>hardware signing</strong>:
       Joe and Mary each keep their private key on a hardware security key, a small USB device
       like a YubiKey or something like a HSM (Hardware Security Module). The key is created on the device and never leaves it, so even if
       malware takes over Joe's laptop, it cannot copy his key. Signing only works while the
       device is plugged in and Joe touches it.</p>
    <p>Trust in any of these can also change over time. As someone proves themselves, Joe can
       widen what they are allowed to sign, or relax how many approvals a release needs, as his
       decision. Mary can switch to using a YubiKey and then later switch again as she desires
       to use a HSM. TUF supports flexibility in how it is used.</p>
  `,

  overview: `Joe and Mary both have to sign before it ships.`,

  takeaway: `A threshold counts separate, whole signatures. One stolen key is never enough.`,

  script: [
    { until: 2.2, text: 'This release needs two signers. Sly shows up with one stolen key.' },
    { until: 3.6, text: 'One signature, one of two. Not enough, refused.' },
    { until: 5.6, text: 'Sly gives up and leaves.' },
    { until: 7.0, text: 'Joe checks the release and signs it with his key.' },
    { until: 8.4, text: 'Mary checks it too, and signs with hers. Two of two.' },
    { until: 10.8, text: 'Now it ships.' },
  ],

  note: `a <strong>threshold</strong> is a minimum number of valid, <em>separate</em>
         signatures. Nobody joins keys together, each person signs on their own. Higher
         thresholds and <strong>hardware keys</strong>, where the private key never leaves
         the device, are how security-critical projects use TUF.`,

  terms: [
    { term: 'threshold', meaning: 'how many signers must agree' },
    { term: 'hardware key', meaning: 'a key that never leaves a device' },
  ],

  real: {
    label: 'Two of the listed keys must sign, from Joe\'s targets.json',
    code: `{ "<b>name</b>": "critical",
  "<b>keyids</b>": [ "7c91...", "a3d2...", "f26a..." ],
  "<b>threshold</b>": 2,
  "terminating": true,
  "<b>paths</b>": [ "critical/*" ] }`,
    caption: `Three keys may sign, and any <code>2</code> of them must. A client counts at most
              one valid signature per <code>keyid</code>, so signing twice with one key gets
              you nothing.`,
  },

  alt: `Sly stamps a critical release with one stolen key and the counter reads one of two,
        so it is refused. Joe stamps, then Mary stamps, the counter reads two of two, and the
        release ships.`,

  audioSrc: null,
  videoSrc: null,

  createScene: scenePageThreshold,
};
