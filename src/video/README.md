# The intro film

A 1:34 hand-drawn film that answers one question: **why should a repository use
TUF rather than the other things it might reach for?** It opens fullscreen from
the **Watch: Why TUF exists** button above the tab bar, and its end card drops
the reader into the storybook.

It teaches **nothing** about how TUF works: no roles, no delegations, no client
workflow, no metadata. That is the storybook's job.

---

## The two things this cut gets right, and must keep right

1. **It is about repositories.** The person running `pip install` is the one
   being *protected*, never the one who has to do the work. No line or picture
   may suggest an everyday developer using a package manager has to set anything
   up.
2. **The picture carries the comparison.** Other defences fail and TUF holds,
   shown in one image with no per-option explanation. A line-by-line breakdown
   of why each defence fails is specialist detail and was cut; do not bring it
   back.

---

## The film, in order

| Scene | Runs | What it does |
| --- | --- | --- |
| `repositories` | 0:00 – 0:16.1 | The first image. Four repositories with users around them; on "We all download software" each hands a parcel to one of its users, who gets a tick. On "They're protected by different things" a shield goes on each and the names HTTPS, GPG key, Sigstore and TUF are written into them. On "But most security systems are designed so that if the repository is hacked…" they fail **one at a time**: each gets its own hacker, goes red, catches fire and falls out of the frame before the next is touched. On "So if you get hacked…" TUF, alone in the middle, is attacked and flickers red; on "Only one survives" it gets a tick and a burst of confetti, its users untouched, and the scene holds on it for a beat. No labels or lines explain why each one failed. |
| `everyone` | 0:16.1 – 0:20.5 | Straight in, no transition: 24 logos landing one at a time, then faster, into a clean 6 × 4 grid, while "everyone gets hacked these days" is spoken. |
| `many-more` | 0:20.5 – 0:37.7 | "Harder than you think" over a flood of attack names, then "super nerds… working on it for the last seventeen years. That's what TUF is." |
| `assumption` | 0:37.7 – 0:47.7 | Everyone else assumes you won't be compromised; TUF assumes you will, and makes sure you can **securely** recover. Secure recovery is the specific claim TUF makes: never let it drift back to "always". |
| `pypi` | 0:47.7 – 1:13.7 | Breach, contained, prepared — in that order. |
| `close` | 1:13.7 – 1:34.2 | TUF is already all around you, with more adopters than shown and the legal codes — D.C., Baltimore, Maryland — held longest. Then what changes for PyPI publishers. |

`npm run narration` prints the whole script with absolute timings, and checks it.

### Beats that carry the film — never cut these

1. **The flicker** at the end of `repositories`: the TUF repository goes red for
   a moment and returns, its users untouched, with a tick and confetti. The four
   are attacked **one at a time**, and the scene is slow on purpose — this is the
   image the whole argument rests on, and an earlier four-second cut went by
   before it registered. Do not speed it back up.
2. The **super nerds** punchline, with its seventeen years, and the room after it.
3. The **assumption** scene, including its slower pacing.
4. The **containment** in `pypi` beat 2 — the only place TUF is *shown* working.

If runtime has to come from somewhere, take it from the **close**.

### The opening

- **Three options plus TUF.** An earlier cut had six, which was too many.
- **One failure at a time.** Each option burns and falls on its own before the
  next is touched. They never go at once.
- **No explanation of each failure**, on screen or in the narration. Sigstore
  appears only as the third repository's name.
- **No terminal at the start.** The film opens on the repositories.
- **The picture sits under the line that describes it.** The names go on with
  "protected by different things", because they are what "different things"
  means; the hacks play under "if the repository is hacked, your users are all
  compromised". Don't add a line to restate either; an earlier cut had "These
  are the ways people try to stop that" and a "most technologies are not
  designed…" line, cut as saying the same thing twice.
- **The narration keeps pace with the picture.** Unhurried is not the same as silent —
  an earlier cut held one line over all three failures and left three seconds of
  dead air, which read as the film stalling. No gap between lines is longer than
  about half a second; the only real pause is the deliberate beat at the very end,
  holding on TUF. Re-run `npm run narration` after any retiming here.

### The PyPI beats

**The frame is in two layers, with real space between them.** PyPI is one thing
at the top, serving downward. Along the bottom sit three separate user machines,
visibly apart from each other, each its own small terminal running its own
`pip install requests`, each pulling from PyPI independently. The connection is
*drawn* — downloads flowing down — never implied by a caption.

**Never put a terminal inside the PyPI frame.** An earlier cut had one large
terminal where PyPI itself is, and it read as though PyPI were the one running
`pip install`, which is the same confusion as suggesting the developer watching
has to do the work.

1. **The breach** (0:47.7). A hacker breaks into PyPI, PyPI goes red, what it
   serves turns red on every machine, and the people at those machines catch
   fire. The photo sits small in the top-right corner and tears up.
2. **TUF stops it** (0:52.7), in the order the line is spoken. "Put TUF in front
   of it": a wall with a TUF shield draws itself across the gap between PyPI and
   the machines, labelled PEP 458 and PEP 480. "And the same break-in": the hooded hacker
   walks back in and cracks PyPI red. "Stops right where it lands": poisoned red
   packages drop out of PyPI, one aimed at each machine, smash into the wall and
   bounce off. PyPI flickers back to normal, the hacker walks away, a tick
   appears, and no machine ever shows a red line. The tears are pulled back up.
   (An earlier invisible barrier with splaying arrows did not read, so TUF is
   drawn.)
3. **The credit** (0:59.4), always last, to PyPI and its security team. Three
   repositories side by side, only PyPI labelled; the others stay anonymous and
   are never named. Over "cutting-edge protections", the two real ones go up in
   the band above the boxes — **Mandatory MFA**, then **Trusted publishing** —
   shown, not read: the spoken line is unchanged, and both are controls PyPI
   actually ships. On "the Shai-Hulud worm", a small wormy hacker hits the two
   unlabelled repositories, which fall, then PyPI, which flickers and holds.
   On the word "team" the photo is nudged on the paper: it swings about its pin
   with a small hop, largest first, settling over about 1.5 seconds. Confetti bursts around the photo.

#### The photo

| | |
| --- | --- |
| File | `public/assets/video/pypi-maintainer.jpg`, served as `./assets/video/pypi-maintainer.jpg`. Self-hosted. |
| Name | **Never used.** Not in narration, captions, filenames, alt text, comments or docs. |
| Status | Pending sign-off with its subject. Do not push or deploy until that is done. |
| Treatment | `scripts/pypi-photo.sh <source.jpg>`: tone only. The tears are drawn on top; the face is never retouched, and nothing red is laid across it. |

### The close

- Opens on **"TUF is already used in systems all around you"** — not "this isn't a
  new idea".
- Says there are **more adopters than shown**. The legal codes come last, as a row
  — **D.C.**, **Baltimore**, **Maryland's laws** — under one rule, so they read as a
  category of legal repository rather than one curiosity. Maryland is still last and
  biggest, and the row is held longest: it needs to be read, not flashed past.
- The claim is **not** "you don't have to do anything". PyPI publishers won't
  notice the change, and they get the **option** to sign TUF metadata when they
  upload. Keep the word "option".
- Iceland is deliberately not mentioned.
- The spoken "Want to see how it works? Start here." was dropped for runtime; the
  end-card button now reads **See how it works**.

---

## The logos

The avalanche in `everyone` uses real logo files, stored in
`public/assets/video/logos/` and served from the same origin. No CDN, no external
fetch.

| | |
| --- | --- |
| Marks | Linux, Debian, Fedora, Ruby, PHP, Apache, GitHub, Gentoo, Matrix, RubyGems, Homebrew, Drupal, WordPress, Linux Mint, FreeBSD, Codecov, Notepad++, Jenkins |
| Source | Path data from [simple-icons](https://simpleicons.org) (CC0-1.0), copied from a local package. Each file is a single path, recoloured to the film's ink (`#2a251f`) so the frame stays ink on paper. |
| Layout | One clean 6 × 4 grid: every mark once, the same size, level, never overlapping. An earlier cut used ~150 tilted, overlapping marks and read as noise. |
| Lettered instead | **SolarWinds, Adobe, CCleaner, Windows, ASUS, Kaseya.** These are commercial marks whose trademark guidelines restrict use of the logo, so they appear as words in the film's display face. |

Logo files are trademarks of their owners and appear only to say that breaches
happen to everybody. To add one, drop a single-colour SVG in that folder and add
its basename to `LOGOS` in `scenes.js`.

---

## The narration

Until a recording exists, the script is read aloud with **the same browser voice
the storybook pages use** (`src/audio/narrator.js`). Every line is the narrator.

It is spoken as **one continuous narration**. The script is a flat queue: the
next line starts the moment the last one finishes. **A sentence is never cut
off.** If the voice is still speaking when its slot ends, the picture waits on
that slot's last frame until the sentence is done, so words and drawing cannot
drift apart. Constants in `player.js`:

| | |
| --- | --- |
| `LOOKAHEAD` (1.0s) | how early a line may start, so a fast voice cannot run ahead of the drawing |
| `MAX_HOLD` (4.0s) | the longest the picture waits for one line; the watchdog for a voice that never reports finishing |
| `MAX_LAG` (2.0s) | after a seek, a line left this far behind is skipped rather than read out late |

**Caption windows are measured, not guessed.** Each is the line's length when
spoken by a real synthesised voice (macOS Samantha, via `say -o` and `afinfo`)
plus about 0.35s. An earlier cut guessed at a word rate, and 11 of 20 lines ran
past their slots, so the voice drifted behind the picture and was cut off
mid-sentence. If you change a line, re-measure it.

### Checking the script

```bash
npm run narration                  # print the script, with absolute timings
npm run narration > narration.txt  # refresh the recording script
```

It reads `scenes.js` directly and checks, across the whole film:

- **no two caption ranges overlap** (fails the run),
- **every caption sits inside its own scene** (fails the run),
- **every line fits its window** at roughly three words a second (flagged with
  ⚠, does not fail).

Three words a second is an unhurried human pace; the windows are fitted closer to
a synthesised voice (about four). A person recording `vo.mp3` should read the ⚠
lines briskly, or widen those windows and accept a slightly longer film.

### Pronunciation

"TUF" is **"tuff"**, never spelled out. Captions keep the written form; the
browser voice gets a respelling from `PRONOUNCE` in `scenes.js` (TUF, PyPI,
PEP 458, PEP 480, PEPs, Shai-Hulud). A human narrator should read it the same way.

To have the film play silently, set `SPEAK_CAPTIONS_WITHOUT_RECORDING = false`.
**A real `vo.mp3` takes over automatically.**

---

## Where the voiceover goes

```
public/assets/video/vo.mp3      →  served as ./assets/video/vo.mp3
```

One file for the whole film. The timeline follows `audio.currentTime` whenever it
is playing, so the drawing cannot drift from the recording. If the file is
missing, the same timeline runs on an internal clock.

The recording is read faster than the browser voice, so it leaves no silence
after each line. `voiceover.js` maps its seconds onto the film's seconds, one
pair per caption, and the picture speeds up or slows down a little to match.
Re-cut the recording → regenerate that table with it.

The current file is a splice: four lines are later re-records ("Only one
survives", "securely recover", and the first halves of the "everyone gets
hacked" and "protecting against this" lines), denoised, tone- and
loudness-matched to the rest, and cut in only at pauses. The opening scene runs
1:1 with the recording.

---

## Changing the words or the timings

Everything is in **`scenes.js`**. The video is a list of scenes played back to
back:

```js
{
  id:       'repositories',
  duration: 4.3,                                // seconds
  captions: [{ until: 3.2, text: '…' }],         // the narration, word for word
  items:    [ … ],                               // what gets drawn
}
```

**All times inside a scene count from the start of that scene.** The runtime is
the durations added up (`TOTAL_DURATION`). The length on the Watch button, the
scrub bar and the end card all follow it automatically.

Every item has `at`, `dur`, and optionally:

| | |
| --- | --- |
| `exit` | when it disappears |
| `blink: [[from, to], …]` | only shown inside these windows — how things flicker red and come back |
| `drift: [{ at, dur, dx, dy }]` | slides it, each step added to the last |
| `raw: true` | skips the ink filter (screen elements, thick flat strokes) |

Text items take `text`, `x`, `y`, `size`, `align`, `color`, `font`, `tilt`,
`strike` and `roll`. Drawn items take a `type`:

```
line   rect   circle   arrow   strike   ellipsis   package   tick   key
cloud   box   figure   face   button   panel   outline   check   caret
magnifier   scrollbar   repo   hacker   shield
```

Built by the renderer and rebuilt from the clock every frame:

| | |
| --- | --- |
| `photo` | `src, x, y, w, h, tilt` — a pinned print, revealed by a lowering clip |
| `tears` | `streams, puddle, drops, retract` — drawn over a photo |
| `logo` | `src, x, y, size, tilt` — a local SVG, stamped on with a small overshoot |
| `flames` | `x, y, size, out` plus `drift` — flickering fire on something broken into, which moves with whatever is burning |
| `worm` | `x, y, size` plus `drift` — the wormy hacker |
| `confetti` | `x, y, count, speed, size, life` — stars and scraps in the paper palette |

The canvas is 960 × 540.

---

## Palette

- **Ink on warm white** everywhere.
- **Red** only for attackers and breakage: hackers, the worm, fire, a breached
  repository or terminal.
- **Blue** only for the tears.
- The terminal keeps its own dark panel, pale text and install green.
- Confetti uses only paper-palette tones (ink, soft ink, tan).

---

## How it is put together

```
scenes.js     the content: every word, timing, position and pronunciation
voices.js     casting: which real browser voice plays which part
shapes.js     the vocabulary: what "repo", "hacker", "figure" mean as strokes
sketch.js     the pen: seeded wobble, rough lines, ellipses, arrows
renderer.js   the drawing engine: builds a scene as SVG and moves it to a time
player.js     the fullscreen player: clock, controls, captions, keyboard
index.js      mounts the button and hands it a player
```

Nothing is stateful: every frame is computed from the time alone, so scrubbing
backwards is the same as playing forwards.

### Constraints

- **No dependencies.** Plain ES modules and CSS.
- **No inline scripts, no inline styles, no `onclick`, no `eval`.** The only
  values written from JS are CSS custom properties and SVG attributes.
- **No external fetches.** The photo and the logos are local files under
  `public/assets/video/`.

### Accessibility

Captions carry every line and are on by default. The overlay is a modal dialog
with focus trapped inside. Escape closes it and focus returns to the button.
Space toggles playback, and the scrub bar is a real `<input type="range">`.
Under `prefers-reduced-motion`, each stroke appears finished at the moment it
would have started, flames and the worm hold still, and confetti is shown
already thrown.
