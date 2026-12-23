import type { LegendItem } from "@/components/lesson/SceneOverlays";
import { LEGEND, LEGEND_NAMES, type SceneKey } from "./spec";

/** The screen each step rests on (Step 9 has two: the answer, then the whole factory). */
export const SCENE_OF: Record<number, SceneKey> = { 1: "S1", 2: "S2", 3: "S3", 4: "S4", 5: "S5", 6: "S6", 7: "S7", 8: "S8", 9: "S9a" };

/** Level of detail per screen (Visual Bible 5.4). */
export const LOD: Record<SceneKey, 0 | 1 | 2> = { S1: 0, S2: 1, S3: 1, S4: 2, S5: 1, S6: 1, S7: 1, S8: 1, S9a: 2, S9b: 0 };

export const legendOf = (key: SceneKey): { focal: LegendItem[]; context: LegendItem[] } => {
  const item = (id: string): LegendItem => ({ objectId: id, factoryName: LEGEND_NAMES[id]?.[0] ?? id, realName: LEGEND_NAMES[id]?.[1] ?? "" });
  return { focal: LEGEND[key].focal.map(item), context: LEGEND[key].context.map(item) };
};

/** Track number → the building's world ID in the spec. */
export const TRACK_WORLD_ID: Record<string, string> = {
  "01": "visitor-center",
  "02": "ledger-room",
  "03": "assembly-floor",
  "04": "planning-office",
  "05": "security-office",
  "06": "conveyor-hall",
  "07": "receiving-docks",
  "08": "change-order-desk",
  "09": "self-building-line",
  "10": "dispatch-tower",
  "11": "tuning-shop",
  "12": "service-counter",
  "13": "architects-office",
  "14": "repair-bay",
};

/** Sim clocks: a sim time in seconds since TUE 00:00. */
export const TUE = 0;
export const WED = 24 * 3600;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** "WED 02:04:30", "TUE 23:59", "08:15:01.200" … */
export function clock(seconds: number, opts: { day?: boolean; secs?: boolean; ms?: boolean } = {}) {
  const { day = true, secs = false, ms = false } = opts;
  const d = seconds >= WED ? "WED" : "TUE";
  const s = seconds % (24 * 3600);
  const hh = pad(s / 3600);
  const mm = pad((s % 3600) / 60);
  const ss = pad(s % 60);
  const frac = ms ? `.${String(Math.round((s % 1) * 1000)).padStart(3, "0")}` : "";
  return `${day ? `${d} ` : ""}${hh}:${mm}${secs || ms ? `:${ss}` : ""}${frac}`;
}

export const at = (day: "TUE" | "WED", hh: number, mm = 0, ss = 0) => (day === "WED" ? WED : TUE) + hh * 3600 + mm * 60 + ss;
