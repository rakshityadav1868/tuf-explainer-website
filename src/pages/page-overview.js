/* ---------------------------------------------------------------
   Page: Overview. Opens the book. "How do I know who to trust?"

   The overview's own wording (Joe, Mary and the intern by name),
   as plain paragraphs under the usual page: one still of the
   meadow for the stage, one narrated line, the takeaway, and the
   real-metadata note.
   --------------------------------------------------------------- */

import { drawGuard, drawThief, drawVault } from '../animation/cast.js';
import { LAYOUT, drawWorld } from '../animation/world.js';

/* ---------------- The points, each with a button to its page ---------------- */

const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m9 5 7 7-7 7"/></svg>`;

const points = [
  {
    page: 2,
    title: 'Joe signs a release, but can still unsign it.',
    text: `He signs a release, then a vulnerability is discovered in it. A normal signature
      can't be undone once it's made, but TUF's signatures are a special type called
      detached-combined signatures: Joe keeps a file that lists everything he's signed, so he
      can just remove that one file's line and sign the list again, without having to change
      his key or anyone having to revoke trust in Joe himself.`,
  },
  {
    page: 3,
    title: 'Joe goes on vacation.',
    text: `Releases still need to be signed. In other systems, Joe might hand Mary his key and
      hope Mary doesn't copy or lose it. TUF's way: Joe delegates signing rights to Mary and
      her signatures are trusted as though they were made by Joe. Joe simply removes the
      delegation to Mary the moment he's back. Mary never needs to see Joe's private key.
      You never need to share keys in TUF.`,
  },
  {
    page: 4,
    title: 'Joe gets an intern.',
    text: `Alice is helping with the Windows version of one of Joe's popular Linux projects.
      Joe delegates signing rights for just the Windows release. Alice is now trusted to
      release the Windows build, but wouldn't be trusted to push a Linux release, or anything
      else.`,
  },
  {
    page: 5,
    title: 'Sam leaves, or Sam\'s private key gets compromised.',
    text: `Either way, Joe (who delegated signing rights to Sam in the first place) removes
      Sam from the signer list and can trivially re-sign the last valid copy of Sam's metadata.
      Nothing Sam signed before stops working, but nothing new from Sam will ever be trusted
      again.`,
  },
  {
    page: 6,
    title: 'A security-critical project needs Joe and Mary.',
    text: `Out of the box, TUF is essentially transparent to developers and just requires one
      command to sign their metadata. However, a security conscious project has an array of
      tools they can use. This includes threshold signatures, hardware key support, and other
      advanced features that can be added and removed dynamically by developers themselves.
      E.g., Joe and Mary must both sign, and one stolen key is never enough. And as people
      prove themselves, trust can grow: Joe can widen what someone may sign, or relax how many
      approvals are needed.`,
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
    <p class="overview__invisible">And behind the scenes the repository quietly does more that
      you never see, like keeping files fresh, recovering securely from catastrophic attacks,
      and making sure developer signatures aren't replayed. While this is invisible to
      developers, three later pages show how, starting with
      <a href="#page-7">How the repository works</a>.</p>
  </div>`;

/* ---------------- The stage: a still of the meadow ---------------- */

function createSceneOverview() {
  return {
    id: 'page-overview',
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
  id: 'page-overview',
  title: 'Overview of the Storybook',

  story: `
    <p>Every update you install was approved by someone before it shipped, a signature
       that says "I checked this." <strong>TUF</strong> automatically checks the package
       signature and ensures the repository isn't attacking you without you needing to do
       anything. Using TUF is also easy for developers and leads to good security practices.
       There is never a reason to share a private key in TUF.
       If a key ever leaks or is compromised, it can be fixed securely instead
       of racing to push an update with a new key before an attacker does.
       And if a vulnerability is discovered in one file, you can revoke trust in the
       signature on just that file, without revoking the key itself. Here is the same project,
       five ways it can go, told with Joe, Sam, and Mary. Press the button on any one to see how
       it works.</p>
  `,

  overview: `Every update was signed by someone. Who, and what if that goes wrong?`,

  takeaway: [
    `You never need to share keys in TUF, there's never a reason to.`,
    `It's easy to revoke trust in a single bad file, without ever having to revoke a key.`,
    `TUF is designed so you can always recover safely whenever something bad happens.`,
  ],

  script: [{ until: 1, text: 'Every update you install was signed by someone. TUF makes sure you can trust who.' }],

  afterBody: body,




  alt: `The meadow, the vault, the five guards in a row, and Sly waiting at the edge.`,

  noStage: true,

  audioSrc: null,
  videoSrc: null,

  createScene: createSceneOverview,
};
