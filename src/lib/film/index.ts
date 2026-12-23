// The completion film: a deterministic, pure renderer. filmFrame(t) returns a self-contained 1920 x 1080 HTML string (an SVG world plus
// HTML text overlays); the host places it in a `position:relative;width:1920px;height:1080px` box and scales it with CSS.
// No React, DOM, Node APIs, Math.random or Date: the same t always gives the same string, in the browser and in Node.
import { DEFAULT_FACTS, DURATION, FILM_END, FPS, animFrame, overlayAt } from "./frame";
import type { FilmFacts } from "./types";

export { DEFAULT_FACTS, DURATION, FILM_END, FPS };
export type { FilmFacts };

/**
 * The hero still: the fully illuminated campus with the Learning Completion Record on the apron, fully settled.
 * 38.6 s = 32.6 s (the exhale: every window and beacon is lit and in step) + 6.0 s. By then the ignition's reaction has finished (it eases out over
 * 3.4 s, to 36.0 s), the record's last element (the seal) has landed (37.8 s) along with the 37.8 s flutter, no sigh is crossing the campus
 * (33.15 to 36.15 s, next 45.15 s), and it falls on a heartbeat peak (the afterglow beats every 1.2 s from 32.6 s: 32.6 + 5 x 1.2).
 */
export const STILL_T = 38.6;

/** Named times for a Skip / seek control, ascending. All are seconds on the film clock (0..DURATION). */
export const BEATS: { name: string; t: number }[] = [
  { name: "birth", t: 5.3 }, // the packet is born; the dive lands on it
  { name: "ledger", t: 9.0 }, // the Ledger Room: the page is written and sealed
  { name: "answer", t: 18.35 }, // the question opens into the answer on the Showroom board
  { name: "district", t: 22.3 }, // the answer is received in the business district
  { name: "realization", t: 25.1 }, // "You saw the answer before."
  { name: "campus", t: 28.15 }, // the quarter-turn has landed on the far-corner campus, before the ignition (the lamp hangs from 27.2 s and drops from 29.1 s)
  { name: "ignition", t: 29.6 }, // the lamp touches the ground and the ring wakes the yard
  { name: "illuminated", t: 32.6 }, // the exhale: the campus is fully lit and every beacon falls into step
  { name: "afterglow", t: FILM_END }, // the main film ends; the afterglow runs on to DURATION
  { name: "record", t: 34.3 }, // the Learning Completion Record starts to unroll on the apron (complete by 37.8 s)
];

/** One frame of the film at time t (seconds): the whole 1920 x 1080 HTML string. Facts only change the Completion Record's counts. */
export function filmFrame(t: number, facts: FilmFacts = DEFAULT_FACTS, opts?: { withOverlay?: boolean }): string {
  return animFrame(t, facts, opts);
}

/** The screen-space type and in-world clock only (the part of filmFrame that must stay sharp when the world is blurred). The overlay carries no learner data, so facts is optional and unused. */
export const filmOverlay: (t: number, facts?: FilmFacts) => string = (t) => overlayAt(t);
