/**
 * Motion tokens — Visual Bible section 7.
 * Durations in milliseconds; Framer Motion takes seconds, so use `sec()`.
 */

export const DUR = {
  instant: 80,
  quick: 160,
  stamp: 180,
  base: 240,
  count: 400,
  sweep: 480,
  step: 600,
  camera: 900,
  roll: 1200,
  trace: 1600,
} as const;

export const STAGGER = {
  item: 40,
  bar: 80,
  machine: 120,
} as const;

/** Cause → effect: an effect starts 120 ms after its cause finishes (7.4). */
export const CAUSE_EFFECT_DELAY = 120;

/** Reduced-motion substitutes (7.6). */
export const REDUCED = {
  sweepCrossfade: 120,
  cameraCrossfade: 200,
  travelCrossfade: 120,
} as const;

/** `dur-travel`: 200 ms + 1.2 ms per px, capped at 1600 ms. */
export const travelDuration = (px: number) => Math.min(1600, 200 + 1.2 * Math.abs(px));

export const EASE = {
  standard: [0.2, 0.7, 0.2, 1],
  enter: [0.2, 0.8, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  settle: [0.34, 1.56, 0.64, 1],
  mechanical: "linear",
} as const;

/** Playback speeds (7.5). Each step offers the subset that suits it, always including 1×. */
export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

export const sec = (ms: number) => ms / 1000;

/** Common Framer Motion transitions built from the tokens. */
export const TRANSITION = {
  quick: { duration: sec(DUR.quick), ease: EASE.standard },
  base: { duration: sec(DUR.base), ease: EASE.standard },
  enter: { duration: sec(DUR.base), ease: EASE.enter },
  exit: { duration: sec(DUR.quick), ease: EASE.exit },
  stamp: { duration: sec(DUR.stamp), ease: EASE.settle },
  count: { duration: sec(DUR.count), ease: EASE.standard },
  sweep: { duration: sec(DUR.sweep), ease: EASE.standard },
} as const;
