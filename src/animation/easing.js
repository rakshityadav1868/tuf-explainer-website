/* ---------------------------------------------------------------
   Tiny math / timing helpers shared by every scene.
   Everything here is pure: no canvas, no state.
   --------------------------------------------------------------- */

export const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);

export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Map an absolute scene time to a local 0..1 progress for a beat that
 * runs from `start` to `end` seconds. Clamped at both ends, so a beat
 * "holds" its final pose once it has finished, which is exactly what
 * we want for a storybook scene that keeps building up.
 */
export const beat = (t, start, end) => clamp((t - start) / (end - start));

/** True only while t is inside the window (used for transient effects). */
export const during = (t, start, end) => t >= start && t < end;

export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeIn = (t) => t * t * t;

/** Overshoots slightly then settles, good for things that "pop" in. */
export const easeBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

/** 0 -> 1 -> 0, for a one-shot pulse. */
export const pulse = (t) => Math.sin(clamp(t) * Math.PI);

/** Decaying wobble, used for the vault "nope" shake. */
export const shake = (t, freq = 14, decay = 6) =>
  t <= 0 || t >= 1 ? 0 : Math.sin(t * freq * Math.PI) * Math.exp(-t * decay);
