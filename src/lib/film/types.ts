// Shared shapes for the film renderer. All of them are plain data: the renderer is a set of pure functions from time to markup.

/** A point on the ground plane (c, r) or on the screen (x, y). */
export type Vec2 = [number, number];

/** A ground footprint (tile units) and its height. */
export interface Footprint {
  c0: number;
  c1: number;
  r0: number;
  r1: number;
  h: number;
}

/** One material: the four colours a prism needs. */
export interface Mat {
  top: string;
  base: string;
  right: string;
  edge: string;
}

/** A grade: the campus palette as lit at one moment (the film's colour script). */
export interface Grade extends Mat {
  belt: string;
  paper: string;
  off: string;
  ground: string;
  grid: string;
  ok: string;
  lane: string;
  winOn: string;
  dark: number;
}

/** The isometric camera: projects tile coordinates to screen pixels, with an optional yaw. */
export interface Cam {
  fc: number;
  fr: number;
  s: number;
  cx: number;
  cy: number;
  yaw: number;
  P: (c: number, r: number, h?: number) => Vec2;
  depth: (c: number, r: number) => number;
  inv: (x: number, y: number) => Vec2;
  rot: (u: number, v: number) => Vec2;
}

/** The shapes the packet takes on its way through the campus. */
export type Form = "cube" | "parcel" | "tray" | "bronze" | "silver" | "gold" | "governed" | "cells" | "pallet" | "sheet";

/** Light on one building: windows, beacon, brightness (and the X-ray opacity while the packet is inside it). */
export interface LitState {
  w: number;
  b: number;
  k: number;
  o?: number;
}

/** The state of the Showroom's big board. */
export interface BoardState {
  vis: number;
  q: number;
  dot: number;
  o: number;
  w: number;
  num: number;
  text: boolean;
  pulse: number;
  rim: number;
  pulse2?: number;
}

/** Draws the board's face onto its wall. */
export type BoardFace = (cam: Cam, f: Footprint) => string;

/** The sun's shadow cast: offset (tiles per unit of height) and opacity. */
export interface Sun {
  dc: number;
  dr: number;
  a: number;
}

/** The only learner-specific numbers in the film (the Learning Completion Record's counts). */
export interface FilmFacts {
  tracks: number;
  lessons: number;
  steps: number;
}
