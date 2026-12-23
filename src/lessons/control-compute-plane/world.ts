import type { Footprint, Station } from "@/sim/iso";

/*
 * Lesson 01.03 geometry. A split Azure map along the c axis: Databricks' account on the west
 * (the head office with its five services, and the turnkey hall of serverless compute), your
 * subscription on the east behind a fence (the VNet with its two subnet racks, the managed
 * resource group where the cluster's VMs land, the workspace storage account, and your ADLS).
 */

const CX = 487;
const CY = 438;

export const STATIONS = {
  overview: { fc: 15.5, fr: 6.2, s: 0.6, cx: CX, cy: CY },
  control: { fc: 4, fr: 3.5, s: 1.4, cx: CX, cy: CY },
  subscription: { fc: 23, fr: 6, s: 0.88, cx: CX, cy: CY },
} satisfies Record<string, Station>;

/** The same framing raised and shrunk so the Inspect drawer (bottom 40% of the scene) never covers it. */
export const raised = (st: Station): Station => ({ ...st, s: st.s * 0.7, cy: 290 });

/* ── Databricks' side ─────────────────────────────────────────────────────────────────────── */

export const DATABRICKS: Footprint = { c0: 0, c1: 13, r0: 0, r1: 12, h: 0 };
export const HEAD: Footprint = { c0: 1, c1: 4.2, r0: 1.2, r1: 4.4, h: 2.2 };

/** The head office's five services, shown as cabinets in front of it (the dictionary has one object: the building). */
export const SERVICES = [
  { id: "web", factory: "WEB APP", real: "Web application", does: "The pages you click in" },
  { id: "api", factory: "APIS", real: "REST APIs", does: "Take requests from tools and scripts" },
  { id: "sched", factory: "SCHEDULER", real: "Job scheduler", does: "Starts jobs on their schedule" },
  { id: "mgr", factory: "CLUSTER MANAGER", real: "Cluster manager", does: "Asks for compute and stops it" },
  { id: "uc", factory: "UNITY CATALOG", real: "Unity Catalog", does: "Knows every table and who may read it" },
] as const;
export type ServiceId = (typeof SERVICES)[number]["id"];

export const cabinet = (i: number): Footprint => ({ c0: 0.8 + i * 1.4, c1: 1.8 + i * 1.4, r0: 5.6, r1: 6.6, h: 0.9 });
export const cabinetOf = (id: ServiceId): Footprint => cabinet(SERVICES.findIndex((s) => s.id === id));

export const HALL: Footprint = { c0: 8.4, c1: 12.4, r0: 4.8, r1: 8.8, h: 2 };
export const PAD: Footprint = { c0: 8.8, c1: 12, r0: 5.2, r1: 7, h: 0.3 };
/** Eight standby bots wait on the pad (4 × 2); dispatched bots step out to the lane in front of it. */
export const standbySpot = (i: number): [number, number] => [9.2 + (i % 4) * 0.75, 5.7 + Math.floor(i / 4) * 0.8];
export const workSpot = (i: number): [number, number] => [9.2 + (i % 4) * 0.75, 7.7];

/* ── Your subscription ────────────────────────────────────────────────────────────────────── */

export const FENCE: Footprint = { c0: 14.5, c1: 31.5, r0: 0, r1: 11.8, h: 0 };
/** Gaps in the fence's west edge, as r ranges: the control-plane relay comes in at the first, the serverless link at the second. */
export const GAPS: ReadonlyArray<readonly [number, number]> = [
  [2.2, 3.4],
  [10.7, 11.7],
];
export const VNET: Footprint = { c0: 15.1, c1: 25.4, r0: 0.7, r1: 8.1, h: 0 };
export const MANAGED: Footprint = { c0: 15.5, c1: 24.6, r0: 1.6, r1: 6.9, h: 0 };
export const HALL_OUTLINE: Footprint = { c0: 15.8, c1: 24, r0: 1.85, r1: 6.55, h: 0 };

export const HOST_RACK: Footprint = { c0: 15.6, c1: 24.9, r0: 1, r1: 1.4, h: 0.5 };
export const CONTAINER_RACK: Footprint = { c0: 15.6, c1: 24.9, r0: 7.4, r1: 7.8, h: 0.5 };
/** A rack draws at most this many slots; the plates carry the real counts. */
export const RACK_SLOTS = 16;

export const BOOTH: Footprint = { c0: 16, c1: 18, r0: 3.2, r1: 5.2, h: 2 };
export const WORKERS: Footprint[] = [
  { c0: 19.2, c1: 21.2, r0: 2, r1: 4, h: 0.75 },
  { c0: 21.7, c1: 23.7, r0: 2, r1: 4, h: 0.75 },
  { c0: 19.2, c1: 21.2, r0: 4.4, r1: 6.4, h: 0.75 },
  { c0: 21.7, c1: 23.7, r0: 4.4, r1: 6.4, h: 0.75 },
];
/** The scene draws at most this many workstations; a bigger cluster is shown as 4 plus a count. */
export const SHOWN = WORKERS.length;
export const VMS: Footprint[] = [BOOTH, ...WORKERS];

export const WS_STORAGE: Footprint = { c0: 26.2, c1: 30.8, r0: 0.9, r1: 4.9, h: 0 };
export const ADLS: Footprint = { c0: 26.2, c1: 30.8, r0: 6, r1: 10.4, h: 0 };
export const GAUGE: Footprint = { c0: 13.2, c1: 14.2, r0: 3.4, r1: 3.9, h: 0.9 };

/** Paths (c, r) for dots and dashed lines. */
export const RELAY: Array<[number, number]> = [
  [4.2, 2.8],
  [14.5, 2.8],
  [16, 4.2],
];
export const TO_HALL: Array<[number, number]> = [
  [4.2, 2.8],
  [10.4, 2.8],
  [10.4, 4.8],
];
export const HALL_TO_ADLS: Array<[number, number]> = [
  [12.4, 8],
  [12.4, 11.2],
  [28.5, 11.2],
  [28.5, 10.4],
];

export const centre = (f: Footprint): [number, number] => [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];
