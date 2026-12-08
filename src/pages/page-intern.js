/* Page 4: Joe gets an intern. */

import { scenePageIntern } from '../animation/scenes/scene-joe.js';

export default {
  id: 'page-intern',
  title: 'Joe gets an intern',

  story: `
    <p>Alice, an intern, is helping with the Windows version of one of Joe's popular Linux
       projects. So Joe delegates signing rights for <em>just the Windows release</em>. Alice
       signs it with her own key and it ships.</p>
    <p>Alice <em>can</em> sign the Linux release too, but her signature would not be trusted,
       because her delegation does not cover it. A delegation can be as narrow as you want.</p>
  `,

  overview: `Joe lets Alice sign just the Windows release, and nothing else.`,

  takeaway: `A delegation can be narrow: only for part of the project.`,

  script: [
    { until: 2.0, text: 'The intern signs her part of the project.' },
    { until: 4.4, text: 'Her part ships, signed with her own key.' },
    { until: 8.0, text: 'She tries to sign the rest of the project. She can sign it, but her signature is not trusted.' },
    { until: 11.6, text: 'Outside her part, her signature is never trusted.' },
  ],

  note: `a delegation lists the <code>paths</code> its signers may sign, so Alice's
         signature means nothing outside the Windows release.`,

  terms: [
    { term: 'paths', meaning: 'which files a signer may sign' },
    { term: 'delegation', meaning: 'handing off who signs' },
  ],

  real: {
    label: 'Alice\'s delegation, from Joe\'s targets.json',
    code: `{ "<b>name</b>": "alice",
  "<b>keyids</b>": [ "b58f..." ],
  "<b>threshold</b>": 1,
  "terminating": false,
  "<b>paths</b>": [ "project/windows/*" ] }`,
    caption: `Alice signs with her own key <code>b58f...</code>, and <code>paths</code> keeps her
              to the Windows release. A Linux file signed by Alice is never trusted.`,
  },

  alt: `The intern stamps her part and it is released. She tries to stamp the rest of the project
        and her signature is not trusted.`,

  audioSrc: null,
  videoSrc: null,

  createScene: scenePageIntern,
};
