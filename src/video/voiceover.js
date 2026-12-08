/* ---------------------------------------------------------------
   voiceover.js — how the recorded voiceover lines up with the film.

   The source file is a splice of two recording sessions. Four lines are
   the maintainer's later re-records, cleaned and level-matched to the
   rest: "Only one survives.", "TUF assumes you will be — and makes sure
   you can securely recover.", and the first halves of "And everyone gets
   hacked these days." and "And protecting against this is harder than
   you think." Everything else is the original narration, untouched, cut
   only in the pauses. Each pair is [seconds into vo.mp3, seconds into
   the film], one pair at the start and one at the end of every caption.
   The opening scene runs 1:1 with the recording.
   --------------------------------------------------------------- */

export const VOICEOVER_MAP = [
  [0.000, 0.000],
  [4.600, 4.600],
  [10.350, 10.350],
  [13.550, 13.550],
  [14.950, 14.950],
  [16.110, 16.110],
  [19.840, 20.510],
  [25.719, 27.510],
  [33.519, 35.510],
  [35.179, 37.710],
  [38.349, 40.810],
  [42.875, 47.710],
  [47.525, 52.710],
  [54.905, 59.410],
  [58.045, 62.610],
  [62.485, 66.910],
  [68.365, 73.710],
  [73.035, 80.710],
  [76.995, 85.110],
  [85.415, 93.410],
  [86.623, 94.210],
];

const lerp = (t, from, to) => {
  const pairs = VOICEOVER_MAP;
  if (t <= pairs[0][from]) return pairs[0][to];
  for (let i = 1; i < pairs.length; i += 1) {
    const [a, b] = [pairs[i - 1], pairs[i]];
    if (t <= b[from]) return a[to] + ((t - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
  }
  return pairs[pairs.length - 1][to];
};

/** Where the film is when the recording is at `seconds`. */
export const filmTimeAt = (seconds) => lerp(seconds, 0, 1);

/** Where the recording is when the film is at `seconds`. */
export const voiceTimeAt = (seconds) => lerp(seconds, 1, 0);
