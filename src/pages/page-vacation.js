/* Page 3: Joe goes on vacation. */

import { scenePageVacation } from '../animation/scenes/scene-joe.js';

export default {
  id: 'page-vacation',
  title: 'Joe goes on vacation',

  story: `
    <p>Joe goes on vacation, but releases still need to be signed. In other systems, Joe might
       hand Mary his key and hope Mary doesn't copy it or lose it. Once a key has been shared,
       you can never be sure what happens to it.</p>
    <p>TUF's way is different: Joe <strong>delegates</strong> the right to sign to Mary. Mary
       signs with her <em>own</em> key, and never needs to see Joe's. When Joe is back, he
       <strong>revokes</strong> the delegation and Mary's signatures stop counting for releases.
       You never need to share a key in TUF. There is never a reason to.</p>
  `,

  overview: `Joe delegates to Mary while he is away, then removes the delegation.`,

  takeaway: `You never need to share keys in TUF, there's never a reason to.`,

  script: [
    { until: 1.4, text: 'Joe tells the project that Mary may sign while he is away.' },
    { until: 3.8, text: 'Joe goes on holiday. He keeps his own key.' },
    { until: 6.0, text: 'Mary signs the release, with her own key.' },
    { until: 8.6, text: 'Joe comes back, and revokes the delegation.' },
    { until: 11.6, text: 'Mary tries to sign again. It no longer counts.' },
  ],

  note: `a <strong>delegation</strong> says who may sign, and for which files.
         There is no timer: Joe simply removes Mary's entry when he is back, and that is the revocation. Joe's own key never
         moved, so it never has to be replaced.`,

  terms: [
    { term: 'delegation', meaning: 'handing off who signs' },
    { term: 'revoke', meaning: 'take trust back' },
  ],

  real: {
    label: 'A delegation to Mary, from Joe\'s targets.json',
    code: `"delegations": {
  "keys": {
    "a3d2...": { "keytype": "ed25519", "scheme": "ed25519", "keyval": { "public": "..." } }
  },
  "roles": [
    { "<b>name</b>": "mary",
      "<b>keyids</b>": [ "a3d2..." ],
      "<b>threshold</b>": 1,
      "terminating": false,
      "<b>paths</b>": [ "project/*" ] }
  ]
}`,
    caption: `The delegation names Mary's own key <code>a3d2...</code>, not Joe's. When Joe is
              back, he takes the <code>mary</code> entry out, bumps the <code>version</code> and
              re-signs his targets file. That is how he <strong>revokes</strong> it.`,
  },

  alt: `Joe tells Mary she may sign while he is away and walks off with his key. Mary signs a release.
        Joe returns and her note is crossed out, so her next stamp is refused.`,

  audioSrc: null,
  videoSrc: null,

  createScene: scenePageVacation,
};
