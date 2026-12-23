// Which buildings hold their light at night (the packet's visits), and the nine afterimages that gather at the end of the rewind.
import { clamp, lerp, sstep } from "./math";
import { BLD } from "./world";
import type { Form, LitState } from "./types";

// which buildings the packet has visited (they hold their light at night: one place, then a chain, then a system)
const VISIT: Record<string, number> = { "07": 6.0, "06": 6.8, "02": 8.2, "05": 11.3, "03": 12.8, "09": 15.6 };
export function litAtTime(t: number): Record<string, LitState> {
  const lit: Record<string, LitState> = {};
  for (const b of BLD) {
    let w = 1, k = 1, bc = 1;
    if (t < 2.0) { w = 1; k = 1; bc = 1; }
    else if (t < 4.5) { const q = sstep((t - 3.0) / 1.5); w = 1 - sstep((t - 3.7) / 0.8); k = lerp(1, 0.42, q); bc = 1 - sstep((t - 3.0) / 0.8); }
    else if (t < 15.8) { const v = VISIT[b.id]; const on = v !== undefined && t >= v; w = on ? clamp((t - v) / 0.5) : 0; k = on ? 1 : 0.42; bc = 0; }
    else if (t < 17.0) { const q = sstep((t - 15.8) / 1.2), v = VISIT[b.id] !== undefined; w = v ? 1 : q; k = v ? 1 : lerp(0.42, 1, q); bc = q; }
    else if (t < 23.4) { w = 1; k = 1; bc = 1; }
    else { const q = sstep((t - 23.4) / 1.0); w = 1 - q; k = lerp(1, 0.42, q); bc = 1 - q; }
    lit[b.id] = { w, b: bc, k };
  }
  return lit;
}
export const NINE: [string, number, number, Form][] = [["depot-web", -6, 17, "cube"], ["07", 3.5, 3.5, "parcel"], ["06", 6, 12.5, "tray"], ["02", 24.5, 33, "gold"], ["05", 16, 32, "governed"], ["03", 19, 16, "cells"], ["09", 30.5, 13, "pallet"], ["12", 37, 16.5, "pallet"], ["showroom", 41, 15, "sheet"]];
