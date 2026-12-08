/* ---------------------------------------------------------------
   scenes.js — the content. This is the only file you need to touch
   to change what the video says or how long anything is on screen.

   ── How to read it ──────────────────────────────────────────────
   The video is a list of scenes, played back to back. Each scene is:

     {
       id:       a name, for you
       duration: how many seconds this scene lasts
       captions: [{ until, text, voice? }]   ← the narration, word for word
       items:    [ ... ]                     ← what gets drawn
     }

   ALL TIMES INSIDE A SCENE ARE COUNTED FROM THE START OF THAT SCENE.
   So `at: 2` means "two seconds after this scene begins", not two
   seconds into the video. That way you can retime or reorder a whole
   scene without touching any other scene's numbers. The video's total
   length is just the durations added up.

   ── Who this film is about ──────────────────────────────────────
   REPOSITORIES. The person typing `pip install` is the one being
   protected, never the one doing the work. And the problem is not that
   repositories use no security; it is that the basic things are nowhere
   near enough. Every line and every picture has to keep both straight.

   ── The through-line ────────────────────────────────────────────
     hackers break into a repository for every way of protecting a
     server; they burn, TUF flickers and holds
       → everyone gets hacked these days
         → protecting against it is harder than you think
           → super nerds have worked on it for seventeen years: TUF
             → TUF assumes you will be compromised
               → PyPI breached; TUF contains it; PyPI already prepared
                 → TUF is already all around you, and for PyPI
                   publishers it is invisible, with an option to do more.

   ── Captions ────────────────────────────────────────────────────
   `{ until, text }`: the line stays on screen until `until` seconds
   into the scene, then the next one takes over. Use `text: ''` for a
   deliberate silence.

   These are also the narration script. If you change the wording here,
   change the recording too, and vice versa. `npm run narration` prints
   the whole script with absolute timings and checks that no two lines
   overlap and that every line fits its window.

   ── Items ───────────────────────────────────────────────────────
   Every item has:
     at     when it starts drawing itself (seconds into the scene)
     dur    how long the pen takes to draw it
     exit   optional: when it disappears
     blink  optional: [[from, to], …] — only shown inside these windows
     drift  optional: [{ at, dur, dx, dy }] — slides the item

   Text items:
     { at, dur, text, x, y, size, align, color, font, tilt, strike }

   Drawn items: give a `type` from shapes.js —
     line, rect, circle, arrow, strike, ellipsis, package, tick, key,
     cloud, box, figure, face, button, panel, outline, check, caret,
     magnifier, scrollbar, repo, hacker

   Built by the renderer: photo, tears, logo, flames, worm, confetti.

   The canvas is 960 x 540. x runs left to right, y runs top to bottom.
   --------------------------------------------------------------- */

export const STAGE = { width: 960, height: 540 };

/**
 * Where the recorded voiceover lives. If this file is missing the
 * video still plays perfectly on its own internal clock, with the
 * captions carrying the narration.
 */
/* Each page sets <html data-root> to the way back to the site root, so these resolve from any page. */
const ROOT = (typeof document !== 'undefined' && document.documentElement.dataset.root) || './';
export const VOICEOVER_SRC = `${ROOT}assets/video/vo.mp3`;

/**
 * Until that recording exists, read the captions aloud with the same
 * browser voice the storybook pages use. The moment a real `vo.mp3` is
 * in place the recording takes over. Set to false for a silent film.
 */
export const SPEAK_CAPTIONS_WITHOUT_RECORDING = true;

/**
 * How the browser voice should say words it gets wrong. Captions keep
 * the written form; only the spoken line is rewritten. "TUF" is "tuff",
 * never spelled out.
 */
export const PRONOUNCE = [
  ['TUF', 'tuff'],
  ['PyPI', 'pie P I'],
  ['PEP 458', 'pep four-fifty-eight'],
  ['PEP 480', 'pep four-eighty'],
  ['PEPs', 'peps'],
  ['Shai-Hulud', 'shy hoo-lood'],
];

/**
 * Who is speaking. A caption with no `voice` is the narrator, and in
 * this cut every caption is the narrator. The other two stay cast so a
 * two-voice version needs no new plumbing.
 */
export const VOICES = {
  narrator: { voice: 'main', label: null, rate: 0.98, pitch: 1.0 },
  you: { voice: 'main', label: 'You', rate: 1.04, pitch: 1.06 },
  attacker: { voice: 'opponent', label: 'The attacker', rate: 1.12, pitch: 0.7 },
};

/* Shared layout numbers, so a nudge stays a one-line change. */
const MID = STAGE.width / 2;

/** A repeatable 0..1 scatter, so a pile of things never shimmers when scrubbed. */
const scatter = (i, k) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/* ---------------- PyPI, and the machines installing from it ---------------- */

/*
   TWO LAYERS, WITH REAL SPACE BETWEEN THEM.

   PyPI is one thing at the top of the frame, serving downward. Below it,
   and visibly separate from each other, sit several user machines: each
   its own small terminal, each running its own `pip install`, each
   pulling from PyPI independently. The connection between the two layers
   is drawn — downloads flowing down — never implied by a caption.

   THE COMMAND LIVES ON THE MACHINES. Nothing resembling a terminal is
   ever drawn inside the PyPI frame. An earlier cut put one large
   terminal where PyPI itself is, and it read as though PyPI were the one
   running `pip install` — the same confusion as suggesting the developer
   watching has to do the work.
*/

const MACHINE = { w: 250, h: 112 };
const MACHINE_TOP = 356;
/* Three of them, wide apart, so no two ever read as one screen. */
const MACHINES_X = [165, 480, 795];
const MACHINE_USER_Y = 510;

/*
   One user's machine. Every developer watching has typed this and
   watched exactly this scroll past: it is the one place the viewer sees
   their own environment, and the only place the green appears. `blink`
   lets the PyPI scene swap these pale lines for red ones while the
   machines are being served poison.
*/
const machine = (cx, t0, { exit, blink } = {}) => {
  const x = cx - MACHINE.w / 2;
  const L = x + 18;
  const barEnd = x + MACHINE.w - 30;
  const row = (dy) => MACHINE_TOP + dy;
  const line = (at, dur, text, dy, extra = {}) => ({
    at: t0 + at,
    dur,
    text,
    x: extra.x ?? L,
    y: row(dy),
    size: extra.size ?? 15,
    align: 'start',
    font: 'mono',
    color: extra.color ?? 'term',
    tilt: 0,
    exit,
    blink,
  });
  return [
    { at: t0, dur: 0.2, type: 'panel', x, y: MACHINE_TOP, w: MACHINE.w, h: MACHINE.h, r: 10, raw: true, exit },
    line(0.15, 0.1, '$', 30, { color: 'termdim' }),
    line(0.25, 0.6, 'pip install requests', 30, { x: L + 16 }),
    line(0.9, 0.3, 'from pypi.org', 52, { size: 12, color: 'termdim' }),
    { at: t0 + 1.2, dur: 0.1, type: 'line', x1: L, y1: row(70), x2: barEnd, y2: row(70), base: 9, color: 'termdim', wobble: 0, raw: true, exit, blink },
    { at: t0 + 1.3, dur: 0.5, type: 'line', x1: L, y1: row(70), x2: barEnd, y2: row(70), base: 9, color: 'term', wobble: 0, raw: true, exit, blink },
    { at: t0 + 1.85, dur: 0.2, type: 'check', x: L + 8, y: row(90), size: 14, color: 'ok', exit, blink },
    line(1.95, 0.35, 'installed', 96, { x: L + 24, size: 13, color: 'ok' }),
  ];
};

/** The same machine's lines, in the attacker's red. */
const machineRed = (cx, at, { exit, blink } = {}) => {
  const x = cx - MACHINE.w / 2;
  const L = x + 18;
  const red = (i, text, dy, tx, size) => ({
    at: at + i * 0.1,
    dur: 0.18,
    text,
    x: tx,
    y: MACHINE_TOP + dy,
    size,
    align: 'start',
    font: 'mono',
    color: 'red',
    tilt: 0,
    exit,
    blink,
  });
  return [
    red(0, '$ pip install requests', 30, L, 15),
    red(1, 'from pypi.org', 52, L, 12),
    red(2, 'installed', 96, L + 24, 13),
  ];
};

/**
 * A small person, with fire on them from `burn` if it is given. `drift`
 * moves the person and their fire together, so a whole unit can fall
 * off the bottom of the frame as one thing.
 */
const user = (x, y, at, { size = 34, burn, burnOut, exit, drift } = {}) => [
  { at, dur: 0.3, type: 'figure', x, y, size, exit, ...(drift ? { drift } : {}) },
  ...(burn === undefined
    ? []
    : [
        {
          at: burn,
          dur: 0.35,
          type: 'flames',
          x,
          y: y + size * 0.55,
          size: size * 1.2,
          exit,
          ...(drift ? { drift } : {}),
          ...(burnOut ? { out: burnOut } : {}),
        },
      ]),
];

/* ---------------- 1 · Repositories: every way of protecting a server, and TUF ---------------- */

/*
   The film's first image, and the same animation the film always opened
   with: repositories, each with its users around it. Each one is now
   named for a way of protecting a server, and one of them is TUF.

   The visuals sit under the lines that describe them:

     "We all download software from community repositories"
        the four repositories are drawn, each hands a parcel to a user
     "They're protected by different things"
        a shield goes on each, and its name is written into it
     "But most security systems are designed so that if the
      repository is hacked, your users are all compromised"
        they fail ONE AT A TIME: each gets its own hacker, goes red,
        catches fire and falls out of the frame before the next is touched
     "So if you get hacked, you're going to have a really bad time"
        TUF, alone now, is attacked last and flickers red
     "Only one survives"
        a tick, and a burst of confetti. Its users are untouched, and
        the scene holds on TUF standing alone for a beat.

   No labels explaining why each one failed, and no line about any of
   them. The picture carries it. Keep it to three options plus TUF.

   THAT FLICKER IS THE MOST VALUABLE IMAGE IN THE FILM: an earlier
   four-second cut went by before it registered, so the failures still
   come one at a time and TUF still gets its own line.

   The film runs 1:1 with the recording here: every time below is also
   the second in vo.mp3 where it happens. There is never more than about
   half a second of dead air. If you retime anything here, run
   `npm run narration` and keep every gap small.
*/
const REPO_Y = 270;
const REPOS = [
  { name: 'HTTPS', x: 128 },
  { name: 'GPG key', x: 364 },
  { name: 'Sigstore', x: 600 },
  { name: 'TUF', x: 836, tuf: true },
];
/* Four across the frame, so everything is drawn a little smaller than a lone repository. */
const REPO_SIZE = { w: 76, h: 86 };
const USER_SIZE = 28;
/* Six users in a ring around a repository. */
const RING = [200, 160, 118, 62, 20, -20].map((deg) => [Math.cos((deg * Math.PI) / 180) * 95, Math.sin((deg * Math.PI) / 180) * 86]);

/*
   They fail ONE AT A TIME, never all at once. Each option gets its own
   hacker, goes red, catches fire and falls out of the frame before the
   next one is touched, so the viewer can follow each failure instead of
   watching a single flash. TUF is attacked last of all, and holds.

   An earlier cut broke into all four at the same moment and was over in
   four seconds; the maintainer's note was that the film's first image
   "goes by too fast". Keep them one at a time.
*/
const DRAW_STEP = 0.55; // each repository is drawn before the next

/* "We all download software": one parcel from each repository, in turn. */
const DELIVER_AT = 1.0;
const DELIVER_STEP = 0.55;
const DELIVERED = 3; // which user in the ring gets that parcel (lower right)

/* "They're protected by different things": a shield on each, then its name. */
const SHIELDS_AT = 2.7;
const NAMES_AT = 3.1;
const NAME_STEP = 0.3;
const TICKS_OUT = 4.7; // the parcel ticks clear before the first hacker

/* The shield each repository is protected by, and its name. */
const SHIELD = { y: 432, size: 110 };
const shieldOf = (x, r, extra) => ({ at: SHIELDS_AT + r * 0.25, dur: 0.5, type: 'shield', x, y: SHIELD.y, size: SHIELD.size, ...extra });
const nameOf = (name, x, r, extra) => ({ at: NAMES_AT + r * NAME_STEP, dur: 0.4, text: name, x, y: SHIELD.y + 2, size: 19, tilt: 0, ...extra });

const FAIL_AT = 4.95; // the first hacker arrives on "But most security systems"
const FAIL_STEP = 1.5; // ...then the next, and the next, across that whole line
const TUF_ALONE = 10.0; // the last one gone, TUF slides into the middle
const TUF_HACK = 11.3; // "if you get hacked": a hacker climbs over TUF
const TUF_BREAK = 12.1; // ...and TUF flickers red, on "a really bad time"
const TUF_SAFE = 13.8; // the tick, and a burst of joy, on "Only one survives"
const REPOS_END = 16.11; // a beat holding on TUF, standing alone

/* Where TUF ends up once it is the only one left: the middle of the frame. */
const TUF_X = MID;

const hackerOver = (x, at, exit) => [
  { at, dur: 0.4, type: 'hacker', x, y: 96, size: 56, exit },
  { at: at + 0.4, dur: 0.25, type: 'arrow', x1: x, y1: 130, x2: x, y2: REPO_Y - 54, color: 'red', exit },
];

const repos = REPOS.flatMap(({ name, x, tuf }, r) => {
  const born = r * DRAW_STEP;
  if (tuf) {
    /*
       Once the last of the others has fallen, TUF walks into the middle
       of the empty frame. Everything that happens to it after that is
       positioned at TUF_X, where it has arrived.
    */
    const move = [{ at: TUF_ALONE, dur: 0.9, dx: TUF_X - x }];
    return [
      { at: born, dur: 0.5, type: 'repo', x, y: REPO_Y, ...REPO_SIZE, drift: move },
      ...RING.flatMap(([dx, dy], j) => user(x + dx, REPO_Y + dy, born + 0.25 + j * 0.05, { size: USER_SIZE, drift: move })),
      shieldOf(x, r, { drift: move }),
      nameOf(name, x, r, { drift: move }),
      ...hackerOver(TUF_X, TUF_HACK, TUF_SAFE + 0.1),
      // Red for a moment, then back. Nothing else happens to it.
      {
        at: TUF_BREAK,
        dur: 0.05,
        type: 'repo',
        x: TUF_X,
        y: REPO_Y,
        ...REPO_SIZE,
        color: 'red',
        blink: [[TUF_BREAK, TUF_BREAK + 0.28], [TUF_BREAK + 0.4, TUF_BREAK + 0.52], [TUF_BREAK + 0.64, TUF_BREAK + 0.72]],
      },
      { at: TUF_SAFE, dur: 0.3, type: 'check', x: TUF_X + 52, y: REPO_Y - 60, size: 22 },
      { at: TUF_SAFE + 0.1, type: 'confetti', x: TUF_X, y: REPO_Y, count: 42, speed: 240, size: 6, life: 1.4 },
    ];
  }

  /* This option's own failure, on its own clock. */
  const fa = FAIL_AT + r * FAIL_STEP;
  const broke = fa + 0.55;
  const lit = fa + 0.8;
  const gone = fa + 1.7;
  // Repository, name, people and fire all slide down together and leave.
  const fall = [{ at: fa + 0.95, dur: 0.7, dy: 380 }];

  return [
    { at: born, dur: 0.5, type: 'repo', x, y: REPO_Y, ...REPO_SIZE, exit: broke },
    ...RING.flatMap(([dx, dy], j) =>
      user(x + dx, REPO_Y + dy, born + 0.25 + j * 0.05, { size: USER_SIZE, burn: lit + 0.1 + j * 0.06, exit: gone, drift: fall })
    ),
    shieldOf(x, r, { exit: gone, drift: fall }),
    nameOf(name, x, r, { exit: gone, drift: fall }),
    ...hackerOver(x, fa, fa + 1.5),
    { at: broke, dur: 0.45, type: 'repo', x, y: REPO_Y, ...REPO_SIZE, color: 'red', exit: gone, drift: fall },
    { at: lit, dur: 0.4, type: 'flames', x, y: REPO_Y - REPO_SIZE.h / 2, size: 70, exit: gone, drift: fall },
  ];
});

/*
   Everything working. Each repository in turn hands one parcel to a
   user, who gets a tick. The ticks clear before the first hacker.
*/
const tickOver = (ux, uy, at) => ({ at, dur: 0.25, type: 'check', x: ux, y: uy - USER_SIZE / 2 - 12, size: 12, exit: TICKS_OUT });

const deliveries = REPOS.flatMap(({ x }, r) => {
  const at = DELIVER_AT + r * DELIVER_STEP;
  const [dx, dy] = RING[DELIVERED];
  const [ux, uy] = [x + dx, REPO_Y + dy];
  // Drawn in the clear space under the repository, then slid to the user's feet.
  const from = [x, REPO_Y + 62];
  const to = [ux, uy + USER_SIZE / 2 + 14];
  return [
    {
      at,
      dur: 0.3,
      type: 'package',
      x: from[0],
      y: from[1],
      size: 32,
      exit: at + 1.3,
      drift: [{ at: at + 0.4, dur: 0.55, dx: to[0] - from[0], dy: to[1] - from[1] }],
    },
    tickOver(ux, uy, at + 1.0),
  ];
});

const opening = {
  id: 'repositories',
  duration: REPOS_END,
  captions: [
    { until: 4.6, text: "We all download software from community repositories. They're protected by different things." },
    { until: 10.35, text: 'But most security systems are designed so that if the repository is hacked, your users are all compromised.' },
    { until: 13.55, text: "So if you get hacked, you're going to have a really bad time." },
    { until: 14.95, text: 'Only one survives.' },
    { until: REPOS_END, text: '' },
  ],
  items: [...repos, ...deliveries],
};

/* ---------------- 2 · Everyone gets hacked ---------------- */

/*
   Straight after the repositories, no transition. The line is spoken AS the
   logos land: one at a time, then faster, until a clean grid fills the
   frame. Open source projects are real logos from
   public/assets/video/logos (simple-icons path data, recoloured to ink).
   Commercial marks whose trademark guidelines do not allow this use are
   lettered as words instead; see src/video/README.md.
*/
const FLOOD_OUT = 4.4;

const LOGOS = [
  'linux', 'debian', 'fedora', 'ruby', 'php', 'apache', 'github', 'gentoo', 'matrix',
  'rubygems', 'homebrew', 'drupal', 'wordpress', 'linuxmint', 'freebsd', 'codecov',
  'notepadplusplus', 'jenkins',
];
const WORDMARKS = ['SolarWinds', 'Adobe', 'CCleaner', 'Windows', 'ASUS', 'Kaseya'];

/*
   One clean 6 × 4 grid, every mark once, the same size, level, never
   overlapping. They land in a scattered order, one at a time at first
   and then faster, so the page fills up without turning into a mess.
   An earlier cut threw ~150 tilted, overlapping marks at the frame and
   read as noise.
*/
const GRID_COLS = 6;
const GRID_ROWS = 4;
const MARKS = Array.from({ length: GRID_COLS * GRID_ROWS }, (_, n) =>
  // every fourth cell is a lettered name, the rest are logos
  n % 4 === 3 ? { text: WORDMARKS[(n - 3) / 4] } : { logo: LOGOS[n - Math.floor((n + 1) / 4)] }
);
const ORDER = MARKS.map((_, i) => i).sort((a, b) => scatter(a, 1) - scatter(b, 1));

const flood = ORDER.map((cell, n) => {
  const mark = MARKS[cell];
  const x = 130 + (cell % GRID_COLS) * 140;
  const y = 95 + Math.floor(cell / GRID_COLS) * 117;
  // Gaps shrink as it goes: one, then another, then the rest.
  const at = 0.1 + 3.4 * (n / (MARKS.length - 1)) ** 0.6;
  return mark.text
    ? { at, dur: 0.2, text: mark.text, x, y: y + 9, size: 26, tilt: 0, exit: FLOOD_OUT }
    : { at, dur: 0.22, type: 'logo', src: `${ROOT}assets/video/logos/${mark.logo}.svg`, x, y, size: 62, tilt: 0, exit: FLOOD_OUT };
});

const everyone = {
  id: 'everyone',
  duration: FLOOD_OUT,
  captions: [{ until: FLOOD_OUT, text: 'And everyone gets hacked these days. This happens all the time.' }],
  items: flood,
};

/* ---------------- 3 · Harder than you think ---------------- */

/*
   A list too long to read, streaming upward too fast to read, under
   "harder than you think". THE SCROLLBAR IS THE WHOLE TRICK: its thumb
   is tiny and barely moves.

   Then the punchline, with its seventeen years. Do not take runtime from it.
*/
const ATTACKS = [
  'arbitrary software installation', 'rollback', 'indefinite freeze', 'endless data',
  'slow retrieval', 'extraneous dependencies', 'mix-and-match', 'wrong software installation',
  'malicious mirrors', 'vulnerability to key compromise', 'fast-forward', 'partial bundle',
  'replay', 'metadata expiry', 'unsigned metadata', 'stolen signing key',
  'compromised build system', 'dependency confusion', 'typosquatting', 'account takeover',
  'stolen publishing token', 'man-in-the-middle', 'downgrade', 'mirror desynchronisation',
  'package substitution', 'index poisoning', 'signature stripping', 'expired root',
  'threshold evasion', 'delegation hijack', 'snapshot rollback', 'timestamp replay',
  'malicious maintainer', 'abandoned namespace', 'install-time script', 'shadowed release',
  'yanked-version serving', 'partial mirror', 'trust-on-first-use', 'unbounded redirect',
];

const SCROLL_TOP = 300;
const SCROLL_GAP = 46;
const SCROLL_RUN = 6.2;
/* The last attack name stops near the bottom of the frame, so the list is still up when the scroll ends. */
const SCROLL_BY = 480 - (SCROLL_TOP + SCROLL_GAP * (ATTACKS.length - 1));
const STREAM_OUT = 7.0;
/* The punchline, timed from the end of the stream. */
const NERDS = STREAM_OUT;
const CLEAR_NERDS = NERDS + 8.0;

const manyMore = {
  id: 'many-more',
  duration: CLEAR_NERDS + 2.2,
  captions: [
    { until: STREAM_OUT, text: "And protecting against this is harder than you think — there's all kinds of things you have to worry about." },
    { until: CLEAR_NERDS, text: 'But fortunately, a bunch of super nerds who care deeply about this problem have been working on it for the last seventeen years.' },
    { until: CLEAR_NERDS + 2.2, text: "That's what TUF is." },
  ],
  items: [
    ...ATTACKS.map((text, i) => ({
      at: 0.02,
      dur: 0.01,
      text,
      x: 430,
      y: SCROLL_TOP + i * SCROLL_GAP,
      size: 26,
      font: 'body',
      color: 'red',
      tilt: 0,
      exit: STREAM_OUT,
      drift: [{ at: 0.05, dur: SCROLL_RUN, dy: SCROLL_BY }],
    })),
    { at: 0.05, dur: 0.3, type: 'line', x1: 926, y1: 70, x2: 926, y2: 490, base: 1.3, wobble: 0.6, exit: STREAM_OUT },
    { at: 0.15, dur: 0.2, type: 'line', x1: 926, y1: 74, x2: 926, y2: 92, base: 12, wobble: 0, raw: true, exit: STREAM_OUT, drift: [{ at: 0.2, dur: SCROLL_RUN, dy: 16 }] },

    { at: NERDS + 0.4, dur: 0.7, type: 'figure', x: 360, y: 240, size: 120, glasses: true, exit: CLEAR_NERDS },
    { at: NERDS + 0.7, dur: 0.7, type: 'figure', x: 480, y: 234, size: 128, glasses: true, exit: CLEAR_NERDS },
    { at: NERDS + 1.0, dur: 0.7, type: 'figure', x: 600, y: 240, size: 120, glasses: true, exit: CLEAR_NERDS },
    { at: NERDS + 1.7, dur: 0.9, text: 'super nerds', x: MID, y: 390, size: 46, tilt: -1, exit: CLEAR_NERDS },
    { at: NERDS + 6.0, dur: 0.8, text: '17 years', x: MID, y: 456, size: 36, font: 'body', tilt: 0.8, exit: CLEAR_NERDS },

    { at: CLEAR_NERDS + 0.1, dur: 1.0, text: "That's what TUF is.", x: MID, y: 290, size: 64, tilt: -0.5 },
    { at: CLEAR_NERDS + 1.2, dur: 0.5, type: 'line', x1: 230, y1: 318, x2: 730, y2: 314, base: 3 },
  ],
};

/* ---------------- 4 · Why TUF is different ---------------- */

/*
   Unchanged. The one calm moment in the film, with more slack than any
   other scene. Do not take runtime from here.
*/
const assumption = {
  id: 'assumption',
  duration: 10.0,
  captions: [
    { until: 3.1, text: "Every other system assumes you won't be compromised." },
    { until: 10.0, text: 'TUF assumes you will be — and makes sure you can securely recover.' },
  ],
  items: [
    { at: 0.2, dur: 1.2, text: 'Every other system assumes', x: MID, y: 170, size: 34, font: 'body' },
    { at: 1.2, dur: 1.2, text: "you won't be compromised.", x: MID, y: 218, size: 34, font: 'body' },
    { at: 3.3, dur: 1.2, text: 'TUF assumes you will be.', x: MID, y: 324, size: 50 },
    { at: 4.6, dur: 0.6, type: 'line', x1: 290, y1: 348, x2: 670, y2: 351, base: 2.6 },
    { at: 6.4, dur: 1.1, text: 'And makes sure you can securely recover.', x: MID, y: 420, size: 36 },
  ],
};

/* ---------------- 5 · PyPI: breach, contained, prepared ---------------- */

/*
   Three beats, in this order, and the credit always last.

   THE FRAME IS IN TWO LAYERS: PyPI alone at the top, serving downward,
   and several separate user machines along the bottom, each with its own
   small terminal running its own `pip install`. Never put a terminal
   inside the PyPI frame — see the note above `machine`.

   1 · THE BREACH. A hacker breaks into PyPI, PyPI goes red, what it
   serves turns red on every machine, and the people at those machines
   catch fire — the same treatment as the repositories in the opening.
   The photo sits small in the top-right corner and tears up as it spreads.

   2 · TUF STOPS IT, in the order the line says it. "Put TUF in front of
   it": a wall with a TUF shield draws itself across the gap between PyPI
   and the machines, labelled PEP 458 and PEP 480. "And the same break-in": the hacker
   walks back in and cracks PyPI. "Stops right where it lands": poisoned
   red packages drop out of PyPI towards the machines, smash into the wall
   and bounce off. PyPI flickers back to normal, as the TUF repository did
   in the opening, the hacker walks away, and the machines never show a
   red line. The only place TUF is SHOWN working rather than described, so
   it has to be visible: an earlier invisible barrier with splaying arrows
   did not read.

   3 · THE CREDIT, to PyPI and its security team. Three repositories side
   by side; only PyPI is labelled. The others stay anonymous: NEVER name
   one of them. A small wormy hacker arrives on "the Shai-Hulud worm",
   hits the two unlabelled repositories, which fall, then hits PyPI,
   which flickers and holds. Confetti bursts around the photo; the tears
   are long gone.

   The photo is self-hosted (public/assets/video/pypi-maintainer.jpg) and
   toned by scripts/pypi-photo.sh. The subject is NEVER NAMED: not in
   narration, captions, filenames, alt text, comments or docs. The
   tears are drawn ink on top; the face itself is never retouched, and
   nothing red is ever laid across it.
*/
const B2 = 5.0;
const B3 = 11.7;

const PHOTO_SRC = `${ROOT}assets/video/pypi-maintainer.jpg`;
const PHOTO = { x: 800, y: 20, w: 128, h: 128, tilt: -2.2 };
const onPhoto = (fx, fy) => [PHOTO.x + fx * PHOTO.w, PHOTO.y + fy * PHOTO.h];
const EYES = [onPhoto(0.458, 0.347), onPhoto(0.621, 0.342)];
const INNER = [
  [EYES[0][0] + 4, EYES[0][1] + 2],
  [EYES[1][0] - 4, EYES[1][1] + 2],
];
const TEAR_TIP = PHOTO.y + PHOTO.h + 20;
const PHOTO_MID = [PHOTO.x + PHOTO.w / 2, PHOTO.y + PHOTO.h / 2];

/* — the top layer: PyPI itself, one thing, serving downward — */
const PYPI_REPO = { x: 480, y: 86, w: 124, h: 104 };
const PYPI_FRAME = { x: PYPI_REPO.x - 76, y: PYPI_REPO.y - 60, w: 152, h: 120 };
const PYPI_LABEL_Y = 186;
/* Where a download leaves PyPI, and where it reaches a machine. */
const SERVE_Y = 206;
const ARRIVE_Y = MACHINE_TOP - 10;
const SERVE_X = [438, 480, 522];

const RED1 = 2.45; // breach one: the machines are served poison

/* Beat 2, in the order the narration says it. */
const SHIELD_AT = B2 + 0.1; // "Put TUF in front of it"
const HACK2_AT = B2 + 1.8; // "and the same break-in"
const RED2 = B2 + 2.5; // PyPI goes red again
const SEND_AT = B2 + 3.2; // poisoned packages head for the machines
const HIT_AT = B2 + 3.7; // ...and hit TUF
const RED2_OUT = B2 + 4.4; // PyPI flickers back
const FLICK2 = [B2 + 4.5, B2 + 4.62];

/* When PyPI is drawn in ink, and when it is drawn in red. */
const PYPI_INK = [[0, RED1], [B2, RED2], [RED2_OUT, FLICK2[0]], [FLICK2[1], B3]];
const PYPI_RED = [[RED1, B2], [RED2, RED2_OUT], FLICK2];

/*
   The wall TUF puts between PyPI and the machines, and its shield. It
   sits in the empty band between the two layers, so what it separates is
   readable without a caption.
*/
const WALL = { x: 70, y: 288, w: 820, h: 32 };
const PACKAGE = { w: 40, h: 30 };
const WALL_Y = WALL.y + WALL.h / 2;
const SHIELD_X = WALL.x + 44;

/** The hacker walks in from off the left edge, up level with PyPI. */
const pypiHacker = (at, { leave, exit }) => ({
  at,
  dur: 0.3,
  type: 'hacker',
  x: -80,
  y: 106,
  size: 104,
  exit,
  drift: [{ at, dur: 0.7, dx: 430 }, ...(leave === undefined ? [] : [{ at: leave, dur: 0.6, dx: -470 }])],
});

/** Where he hits PyPI: red cracks across the frame. */
const crack = (at, extra) =>
  [
    [428, 56, 470, 78],
    [470, 78, 452, 106],
    [452, 106, 506, 126],
    [430, 102, 448, 138],
  ].map(([x1, y1, x2, y2], i) => ({ at: at + i * 0.06, dur: 0.12, type: 'line', x1, y1, x2, y2, base: 2.6, color: 'red', wobble: 0.4, ...extra }));

/** An impact: short red strokes flying off the point where something hit. */
const burst = (x, y, at) =>
  [-160, -120, -60, -20].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    return { at: at + i * 0.02, dur: 0.15, type: 'line', x1: x + Math.cos(a) * 14, y1: y + Math.sin(a) * 14, x2: x + Math.cos(a) * 32, y2: y + Math.sin(a) * 32, base: 2.6, color: 'red', wobble: 0.3, exit: at + 0.9 };
  });

/* Where the two named PyPI controls go up, inside the security-team line. */
const SECURITY_AT = B3 + 3.7;
const SECURITY_OUT = B3 + 7.9;

/*
   The photo is nudged on the word "team" (59.65s into vo.mp3, where the
   "t" lands), largest first and settling over about 1.5 seconds of the
   recording. Both numbers are in film seconds: re-cut the recording →
   re-measure the word and recompute with filmTimeAt.
*/
const WIGGLE = { at: B3 + 4.75, dur: 1.45, turn: 6, bounce: 4, swings: 4 };

/* Beat 3. The worm comes in with its own line, which starts at WORM_LINE. */
const WORM_LINE = B3 + 7.5;
const WORM_AT = WORM_LINE + 0.1;
const BOX = { y: 240, w: 180, h: 120 };
const OTHERS_X = [120, 360]; // unlabelled, and they fall
const PYPI_BOX = { x: 600, ...BOX };
const OTHER_HITS = [WORM_AT + 1.35, WORM_AT + 2.55];
const PYPI_HIT = WORM_AT + 3.75;
const PYPI_FLICKER = [[PYPI_HIT, PYPI_HIT + 0.26], [PYPI_HIT + 0.36, PYPI_HIT + 0.46]];

/* Each window is the line's measured length in macOS Samantha plus a breath. */
const pypi = {
  id: 'pypi',
  duration: B3 + 14.3,
  captions: [
    { until: B2, text: 'If PyPI were breached today, an attacker could reach every project it serves.' },
    { until: B3, text: 'Put TUF in front of it — already standardized through two PEPs — and the same break-in stops right where it lands.' },
    { until: B3 + 3.2, text: 'PyPI is already a leader in securing you.' },
    { until: WORM_LINE, text: 'They have a skilled security team that put in some cutting-edge protections.' },
    { until: B3 + 14.3, text: "So when the Shai-Hulud worm came along, PyPI was saved — while other repositories didn't do as well." },
  ],
  items: [
    /* — beats 1 and 2, top layer: PyPI, alone, with nothing typed inside it — */
    { at: 0.05, dur: 0.6, type: 'repo', ...PYPI_REPO, exit: B3, blink: PYPI_INK },
    { at: RED1, dur: 0.05, type: 'repo', ...PYPI_REPO, color: 'red', exit: B3, blink: PYPI_RED },
    { at: 0.5, dur: 0.4, text: 'PyPI', x: PYPI_REPO.x, y: PYPI_LABEL_Y, size: 40, font: 'body', tilt: 0, exit: B3 },

    /* — beats 1 and 2, bottom layer: separate machines, each running its own install — */
    ...MACHINES_X.flatMap((x, m) => machine(x, 0.3 + m * 0.35, { exit: B3, blink: [[0, RED1], [B2, B3]] })),
    ...MACHINES_X.flatMap((x, m) => user(x, MACHINE_USER_Y, 0.8 + m * 0.35, { size: 38, exit: B3 })),

    /* — the downloads: PyPI serving each machine, separately — */
    ...MACHINES_X.map((x, m) => ({
      at: 2.0 + m * 0.12,
      dur: 0.35,
      type: 'arrow',
      x1: SERVE_X[m],
      y1: SERVE_Y,
      x2: x,
      y2: ARRIVE_Y,
      exit: RED1,
    })),

    /* — beat 1: the breach. Nothing stands between PyPI and the machines — */
    pypiHacker(0.9, { exit: B2 }),
    ...crack(1.6, { exit: B2 }),
    { at: 1.8, dur: 0.5, type: 'outline', ...PYPI_FRAME, r: 12, color: 'red', base: 3, exit: B2 },
    ...MACHINES_X.flatMap((x) => machineRed(x, RED1, { exit: B2 })),
    ...MACHINES_X.map((x, m) => ({ at: 2.9 + m * 0.1, dur: 0.3, type: 'arrow', x1: SERVE_X[m], y1: SERVE_Y, x2: x, y2: ARRIVE_Y, color: 'red', exit: B2 })),
    ...MACHINES_X.map((x, m) => ({ at: 3.35 + m * 0.1, dur: 0.35, type: 'flames', x, y: MACHINE_USER_Y + 22, size: 46, exit: B2 })),

    /* — beat 2: "Put TUF in front of it" — a wall with a shield, in the gap between the layers — */
    { at: SHIELD_AT, dur: 0.6, type: 'outline', ...WALL, r: 15, base: 3, exit: B3 },
    { at: SHIELD_AT + 0.5, dur: 0.6, type: 'shield', x: SHIELD_X, y: WALL_Y - 2, size: 74, exit: B3 },
    { at: SHIELD_AT + 1.0, dur: 0.35, text: 'TUF', x: SHIELD_X, y: WALL_Y + 2, size: 20, tilt: 0, exit: B3 },
    { at: SHIELD_AT + 1.5, dur: 0.5, text: 'PEP 458', x: WALL.x + WALL.w - 110, y: WALL_Y + 6, size: 18, font: 'body', align: 'end', tilt: 0, exit: B3 },
    { at: SHIELD_AT + 1.8, dur: 0.5, text: 'PEP 480', x: WALL.x + WALL.w - 24, y: WALL_Y + 6, size: 18, font: 'body', align: 'end', tilt: 0, exit: B3 },

    /* — "and the same break-in" — */
    pypiHacker(HACK2_AT, { leave: RED2_OUT, exit: RED2_OUT + 0.7 }),
    ...crack(RED2 - 0.2, { exit: B3, blink: [[RED2 - 0.2, RED2_OUT], FLICK2] }),
    { at: RED2, dur: 0.4, type: 'outline', ...PYPI_FRAME, r: 12, color: 'red', base: 3, exit: B3, blink: [[RED2, RED2_OUT], FLICK2] },

    /* — "stops right where it lands": solid red poisoned packages drop out of
         PyPI towards the machines, hit the wall and bounce off — */
    ...SERVE_X.flatMap((sx, k) => {
      const at = SEND_AT + k * 0.08;
      const hit = HIT_AT + k * 0.08;
      const y = SERVE_Y + 6 + PACKAGE.h / 2;
      const fall = WALL.y - 2 - PACKAGE.h / 2 - y;
      // Each one is aimed at its own machine, and gets part of the way across.
      const across = (MACHINES_X[k] - sx) * 0.45;
      const move = {
        exit: hit + 0.55,
        drift: [
          { at, dur: hit - at, dx: across, dy: fall },
          { at: hit, dur: 0.45, dx: across * 0.3, dy: -fall * 0.9 },
        ],
      };
      return [
        { at, dur: 0.05, type: 'panel', x: sx - PACKAGE.w / 2, y: y - PACKAGE.h / 2, w: PACKAGE.w, h: PACKAGE.h, r: 4, fill: 'red', raw: true, ...move },
        { at: at + 0.02, dur: 0.18, type: 'package', x: sx, y, size: PACKAGE.w, ...move },
        ...burst(sx + across, WALL.y - 2, hit),
      ];
    }),
    { at: HIT_AT + 0.6, dur: 0.3, type: 'check', x: WALL.x + WALL.w - 26, y: WALL.y - 32, size: 26, exit: B3 },

    /* — beat 3: other repositories and PyPI, and the worm — */
    ...OTHERS_X.flatMap((x, k) => {
      const hit = OTHER_HITS[k];
      const fall = [{ at: hit + 0.55, dur: 0.9, dy: 330 }];
      return [
        { at: B3 + 0.1 + k * 0.15, dur: 0.5, type: 'outline', x, ...BOX, r: 10, exit: hit + 0.05 },
        { at: hit, dur: 0.2, type: 'outline', x, ...BOX, r: 10, color: 'red', base: 3, drift: fall },
      ];
    }),

    { at: B3 + 0.4, dur: 0.5, type: 'outline', ...PYPI_BOX, r: 10 },
    { at: B3 + 0.6, dur: 0.3, text: 'PyPI', x: PYPI_BOX.x + PYPI_BOX.w / 2, y: PYPI_BOX.y + 76, size: 44, font: 'body', tilt: 0 },
    { at: PYPI_HIT, dur: 0.05, type: 'outline', ...PYPI_BOX, r: 10, color: 'red', base: 3, blink: PYPI_FLICKER },
    { at: PYPI_HIT + 0.55, dur: 0.3, type: 'check', x: PYPI_BOX.x + PYPI_BOX.w + 22, y: PYPI_BOX.y - 6, size: 26 },

    /* — the credit, named. While the narration says "cutting-edge
         protections", the two real ones go up in the empty band above the
         boxes, one after the other. Shown, not read: the spoken line does
         not change. — */
    { at: SECURITY_AT, dur: 0.55, text: 'Mandatory MFA', x: MID, y: 116, size: 40, tilt: -0.6, exit: SECURITY_OUT },
    { at: SECURITY_AT + 1.3, dur: 0.6, text: 'Trusted publishing', x: MID, y: 176, size: 40, tilt: 0.5, exit: SECURITY_OUT },

    /* The worm's head runs under each box's centre (210, 450, 690) and hops up into it. */
    {
      at: WORM_AT,
      dur: 0.4,
      type: 'worm',
      x: 60,
      y: 432,
      size: 18,
      exit: PYPI_HIT + 0.65,
      drift: [
        { at: WORM_AT + 0.4, dur: 0.7, dx: 150 },
        { at: OTHER_HITS[0] - 0.25, dur: 0.25, dy: -62 },
        { at: OTHER_HITS[0] + 0.05, dur: 0.25, dy: 62 },
        { at: OTHER_HITS[0] + 0.35, dur: 0.6, dx: 240 },
        { at: OTHER_HITS[1] - 0.25, dur: 0.25, dy: -62 },
        { at: OTHER_HITS[1] + 0.05, dur: 0.25, dy: 62 },
        { at: OTHER_HITS[1] + 0.35, dur: 0.6, dx: 240 },
        { at: PYPI_HIT - 0.25, dur: 0.25, dy: -62 },
        { at: PYPI_HIT + 0.05, dur: 0.5, dx: -30, dy: 170 },
      ],
    },

    /* — the photo, small, top-right, for the whole scene — */
    { at: 0.2, dur: 0.9, type: 'photo', src: PHOTO_SRC, ...PHOTO, wiggle: WIGGLE },
    {
      at: 2.5,
      draw: 0.8,
      type: 'tears',
      x: PHOTO_MID[0],
      y: PHOTO_MID[1],
      rotate: PHOTO.tilt,
      width: 6,
      streams: [
        { from: INNER[0], via: [INNER[0][0] - 6, PHOTO.y + PHOTO.h * 0.8], to: [INNER[0][0] - 20, TEAR_TIP] },
        { from: INNER[1], via: [INNER[1][0] + 6, PHOTO.y + PHOTO.h * 0.8], to: [INNER[1][0] + 20, TEAR_TIP] },
      ],
      puddle: { x: (INNER[0][0] + INNER[1][0]) / 2, y: TEAR_TIP + 2, rx: 36, ry: 5, at: 3.0, dur: B2 - 3.0 },
      drops: [
        { at: 3.5, x: INNER[0][0] - 18 },
        { at: 4.1, x: INNER[1][0] + 18 },
      ],
      retract: { at: B2, dur: 0.5 },
      exit: B2 + 1.1,
    },
    { at: PYPI_HIT + 0.75, type: 'confetti', x: PHOTO_MID[0], y: PHOTO_MID[1], count: 42, speed: 240, size: 6, life: 1.4 },
  ],
};

/* ---------------- 6 · Close ---------------- */

/*
   TUF is already all around you — and these are only some of the places.
   Where it runs is shown, not read, and held: breadth of deployment is
   what lands, and the legal codes most of all. D.C., Baltimore and
   Maryland are named together so they read as a category of legal
   repository rather than one curiosity; Maryland still comes last and
   biggest, and the row gets the longest hold on the page. Iceland is
   deliberately left out — too early to name.

   Then the claim, in the maintainer's own framing. It is NOT "you don't
   have to do anything": publishers on PyPI won't notice the change, and
   they get the OPTION to sign TUF metadata when they upload. Keep the
   word "option".

   If the film ever has to lose runtime, it comes from here.
*/
const ADOPTERS = [
  ['millions of cars', 180, 110], ['medical devices', 420, 116], ['factory controls', 660, 108], ['drones', 862, 114],
  ['AWS', 180, 210], ['Google', 420, 204], ['Azure', 660, 212], ['IBM', 862, 206],
  ['Docker', 180, 310], ['Cloudflare', 420, 316], ['Datadog', 660, 308], ['and more', 862, 314],
];
const CLEAR_ADOPTERS = 7.0;

/**
 * When the end-card button becomes clickable, in seconds from the
 * start of the LAST scene. It stays up until the video is closed.
 */
export const END_CARD_AT = 18.7;

const close = {
  id: 'close',
  duration: 20.5,
  captions: [
    { until: CLEAR_ADOPTERS, text: 'TUF is already used in systems all around you — and there are more adopters than these.' },
    { until: 11.4, text: "If you distribute packages on PyPI, you won't notice the change." },
    { until: 19.7, text: "And if you want to protect your projects even further, you'll have the option to sign some TUF metadata when you upload. That's the only difference." },
    { until: 20.5, text: '' },
  ],
  items: [
    ...ADOPTERS.map(([text, x, y], i) => ({
      at: 0.3 + i * 0.16,
      dur: 0.25,
      text,
      x,
      y,
      size: 28,
      font: 'body',
      color: 'ink',
      tilt: (i % 2 ? 1 : -1) * 0.8,
      exit: CLEAR_ADOPTERS,
    })),
    /* The legal codes, as a row: three places, one noun, one rule under
       all three. They arrive one at a time and then hold. */
    { at: 2.4, dur: 0.5, text: 'D.C.', x: 138, y: 436, size: 42, tilt: 0.7, exit: CLEAR_ADOPTERS },
    { at: 2.9, dur: 0.6, text: 'Baltimore', x: 330, y: 440, size: 42, tilt: -0.5, exit: CLEAR_ADOPTERS },
    { at: 3.6, dur: 0.8, text: "Maryland's laws", x: 668, y: 440, size: 50, tilt: -0.8, exit: CLEAR_ADOPTERS },
    { at: 4.6, dur: 0.6, type: 'line', x1: 86, y1: 464, x2: 858, y2: 459, base: 3, exit: CLEAR_ADOPTERS },

    { at: 7.2, dur: 1.0, text: "You won't notice the change.", x: MID, y: 190, size: 42, tilt: -0.4 },
    { at: 12.6, dur: 1.0, text: 'Want more? The option to sign', x: MID, y: 272, size: 30, font: 'body', tilt: 0.3 },
    { at: 14.0, dur: 0.9, text: 'TUF metadata when you upload.', x: MID, y: 314, size: 30, font: 'body', tilt: -0.3 },

    // End card. The real, focusable button sits over this outline.
    { at: END_CARD_AT, dur: 0.8, type: 'button', x: MID, y: 420, w: 320, h: 62 },
  ],
};

/* ---------------- The video ---------------- */

export const SCENES = [opening, everyone, manyMore, assumption, pypi, close];

/** Label on that button. */
export const END_CARD_LABEL = 'See how it works';

/** Total runtime, derived. Do not hand-edit; change a duration instead. */
export const TOTAL_DURATION = SCENES.reduce((sum, s) => sum + s.duration, 0);
