// Number and colour helpers shared by every layer of the film.

const hx = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tohx = (a: number[]): string => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

/** Linear mix of two #rrggbb colours. */
export const mix = (a: string, b: string, t: number): string => {
  const A = hx(a), B = hx(b);
  return tohx(A.map((v, i) => v + (B[i] - v) * t));
};
export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const sstep = (x: number): number => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const bump = (x: number): number => Math.exp(-x * x);
export const easeOut = (x: number): number => 1 - Math.pow(1 - clamp(x), 3);
