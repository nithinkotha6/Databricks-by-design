// Derived from docs/screens/01-01-factory-tour.md (S{n}.3 positions, S{n}.4 plates, A.8 stations) and
// docs/storyboards/01-01-factory-tour.md (panel copy). Frame coordinates are the 1440 × 900 reference frame.
// Do not edit by hand: change the docs, then regenerate.

import type { Footprint, Station } from "@/sim/iso";

export type SceneKey = "S1" | "S2" | "S3" | "S4" | "S5" | "S6" | "S7" | "S8" | "S9a" | "S9b";

export const STATIONS: Record<SceneKey, Station> = {
  "S1": { fc: 25.938, fr: 12.562, s: 0.25, cx: 487, cy: 438 },
  "S2": { fc: 15.75, fr: 18.679, s: 0.4375, cx: 487, cy: 438 },
  "S3": { fc: 13.531, fr: 12.719, s: 0.5, cx: 487, cy: 438 },
  "S4": { fc: 12.797, fr: 24.703, s: 1.0, cx: 487, cy: 438 },
  "S5": { fc: 23.094, fr: 20.656, s: 0.5, cx: 487, cy: 438 },
  "S6": { fc: 26.575, fr: 30.225, s: 0.625, cx: 487, cy: 438 },
  "S7": { fc: 37.479, fr: 21.521, s: 0.75, cx: 487, cy: 438 },
  "S8": { fc: 28.75, fr: 20.536, s: 0.4375, cx: 487, cy: 438 },
  "S9a": { fc: 40.391, fr: 10.709, s: 1.0, cx: 487, cy: 438 },
  "S9b": { fc: 22.812, fr: 18.688, s: 0.25, cx: 487, cy: 438 },
};

export interface WorldObject extends Footprint {
  label: string;
}

/** Every fixture and yard object in the lesson, at its fixed footprint (tiles; h in height units). */
export const WORLD: Record<string, WorldObject> = {
  "receiving-docks": { label: "07 RECEIVING DOCKS", c0: 1, c1: 6, r0: 2, r1: 5, h: 1.5 },
  "conveyor-hall": { label: "06 CONVEYOR HALL", c0: 2, c1: 10, r0: 11, r1: 14, h: 1.0 },
  "change-order-desk": { label: "08 CHANGE-ORDER DESK", c0: 3, c1: 8, r0: 15.5, r1: 18, h: 1.0 },
  "visitor-center": { label: "01 VISITOR CENTER", c0: 3, c1: 8, r0: 33, r1: 37, h: 1.5 },
  "dispatch-tower": { label: "10 DISPATCH TOWER", c0: 13, c1: 15, r0: 4, r1: 6, h: 4.0 },
  "planning-office": { label: "04 PLANNING OFFICE", c0: 17, c1: 23, r0: 8.5, r1: 11.5, h: 2.5 },
  "assembly-floor": { label: "03 ASSEMBLY FLOOR", c0: 11, c1: 27, r0: 12, r1: 20, h: 0.25 },
  "self-building-line": { label: "09 SELF-BUILDING LINE", c0: 28, c1: 33, r0: 11, r1: 15, h: 1.5 },
  "tuning-shop": { label: "11 TUNING SHOP", c0: 28, c1: 32, r0: 16, r1: 20, h: 1.5 },
  "security-office": { label: "05 SECURITY OFFICE", c0: 14, c1: 18, r0: 30, r1: 34, h: 2.0 },
  "ledger-room": { label: "02 LEDGER ROOM", c0: 22, c1: 27, r0: 31, r1: 35, h: 1.5 },
  "service-counter": { label: "12 SERVICE COUNTER", c0: 35, c1: 39, r0: 15, r1: 18, h: 2.0 },
  "showroom": { label: "SHOWROOM (floor)", c0: 39, c1: 43, r0: 11, r1: 19, h: 0.0 },
  "architects-office": { label: "13 ARCHITECT'S OFFICE", c0: 35, c1: 40, r0: 3, r1: 7, h: 2.0 },
  "repair-bay": { label: "14 REPAIR BAY", c0: 35, c1: 40, r0: 31, r1: 35, h: 1.5 },
  "head-office": { label: "HEAD OFFICE", c0: -8, c1: -5, r0: 1, r1: 4, h: 2.0 },
  "turnkey-hall": { label: "TURNKEY HALL", c0: -8, c1: -4, r0: 6, r1: 9, h: 2.0 },
  "depot-web": { label: "WEB STORE depot", c0: -7, c1: -5, r0: 16, r1: 18, h: 1.0 },
  "depot-ship": { label: "SHIPPING depot", c0: -7, c1: -5, r0: 23, r1: 25, h: 1.0 },
  "landing-lot": { label: "landing lot", c0: 1, c1: 9, r0: 19, r1: 25, h: 0.0 },
  "bay-orders-raw": { label: "bronze.orders_raw", c0: 12, c1: 16, r0: 24, r1: 27, h: 0.0 },
  "bay-shipments-raw": { label: "bronze.shipments_raw", c0: 12, c1: 16, r0: 20.5, r1: 23, h: 0.0 },
  "belt-1": { label: "belt 1", c0: 16.5, c1: 21, r0: 23.5, r1: 24.5, h: 0.1 },
  "merge-point": { label: "merge point", c0: 17.25, c1: 18.25, r0: 23.5, r1: 24.5, h: 0.6 },
  "qc-gate": { label: "QC gate", c0: 19.25, c1: 20.25, r0: 23.25, r1: 24.75, h: 1.5 },
  "quarantine-cage": { label: "quarantine", c0: 19.25, c1: 20.25, r0: 25.5, r1: 26.5, h: 1.0 },
  "bay-silver": { label: "silver.shipments", c0: 21, c1: 25, r0: 22, r1: 26, h: 0.0 },
  "belt-2": { label: "belt 2", c0: 25.5, c1: 30, r0: 23.5, r1: 24.5, h: 0.1 },
  "bay-gold-fact": { label: "gold.fact_shipments", c0: 30, c1: 35, r0: 22, r1: 26, h: 0.0 },
  "bay-gold-dim": { label: "gold.dim_region", c0: 30.5, c1: 32.5, r0: 27, r1: 28.5, h: 0.0 },
  "turnstile-bronze": { label: "gate B", c0: 13.5, c1: 14.5, r0: 27.5, r1: 28, h: 1.5 },
  "turnstile-silver": { label: "gate S", c0: 22.5, c1: 23.5, r0: 27, r1: 27.5, h: 1.5 },
  "turnstile-gold": { label: "gate G", c0: 33.5, c1: 34.5, r0: 27, r1: 27.5, h: 1.5 },
  "control-booth": { label: "booth", c0: 11.5, c1: 13.5, r0: 14, r1: 16, h: 2.0 },
  "ws-1": { label: "W1", c0: 15, c1: 17, r0: 14, r1: 16, h: 0.75 },
  "ws-2": { label: "W2", c0: 18, c1: 20, r0: 14, r1: 16, h: 0.75 },
  "ws-3": { label: "W3", c0: 21, c1: 23, r0: 14, r1: 16, h: 0.75 },
  "ws-4": { label: "W4", c0: 24, c1: 26, r0: 14, r1: 16, h: 0.75 },
  "standby-pad-wh": { label: "standby pad", c0: 33, c1: 35, r0: 15.5, r1: 17.5, h: 0.1 },
  "queue-lane": { label: "queue", c0: 40, c1: 42, r0: 16.75, r1: 17.25, h: 0.5 },
  "screen-cfo": { label: "CFO screen", c0: 40, c1: 41, r0: 12, r1: 12.2, h: 1.0 },
  "screen-b": { label: "screen B", c0: 41.75, c1: 42.75, r0: 12, r1: 12.2, h: 1.0 },
  "screen-c": { label: "screen C", c0: 40, c1: 41, r0: 14, r1: 14.2, h: 1.0 },
  "ledger-orders": { label: "ledger", c0: 12.15, c1: 12.9, r0: 26.1, r1: 26.85, h: 0.75 },
  "ip-slots": { label: "IP post", c0: 0.1, c1: 0.6, r0: 6.4, r1: 6.6, h: 1.0 },
  "slab-meter": { label: "power meter", c0: 11.45, c1: 11.75, r0: 18.65, r1: 18.95, h: 0.3 },
  "gate-sign": { label: "gate sign", c0: -0.2, c1: 0.2, r0: 18.9, r1: 19.3, h: 1.2 },
  "env-orders": { label: "×288 stack", c0: 3, c1: 8.5, r0: 20.6, r1: 21.4, h: 0.6 },
  "env-ship": { label: "×24 stack", c0: 3, c1: 4.5, r0: 22.6, r1: 23.4, h: 0.3 },
  "cart-order": { label: "order cart", c0: -1.4, c1: -0.6, r0: 20.6, r1: 21.4, h: 0.5 },
  "cart-ship": { label: "ship cart", c0: -1.4, c1: -0.6, r0: 22.6, r1: 23.4, h: 0.5 },
  "progress-ring": { label: "boot ring", c0: 18.5, c1: 19.5, r0: 15.5, r1: 16.5, h: 3.0 },
  "standby-turnkey": { label: "standby pad", c0: -7.5, c1: -5.5, r0: 6.5, r1: 8.5, h: 0.1 },
  "reader-bot": { label: "reader bot", c0: 11.2, c1: 11.6, r0: 26.15, r1: 26.55, h: 0.7 },
  "old-stack": { label: "×4,374 stack", c0: 12, c1: 16, r0: 24, r1: 25, h: 1.5 },
  "new-crates": { label: "6 new crates", c0: 13, c1: 16, r0: 25, r1: 27, h: 0.75 },
  "lane-in": { label: "lane in", c0: 11.2, c1: 11.8, r0: 20, r1: 25.5, h: 0.02 },
  "gold-stack": { label: "×410 stacks", c0: 30, c1: 35, r0: 22, r1: 24.9, h: 1.5 },
  "gold-new": { label: "2 new crates", c0: 33, c1: 35, r0: 25, r1: 26, h: 0.75 },
  "ledger-silver": { label: "ledger", c0: 21.15, c1: 21.9, r0: 25.1, r1: 25.85, h: 0.75 },
  "ledger-gold": { label: "ledger", c0: 30.15, c1: 30.9, r0: 25.1, r1: 25.85, h: 0.75 },
  "ledger-ship": { label: "ledger", c0: 12.15, c1: 12.9, r0: 22.1, r1: 22.85, h: 0.75 },
  "office-dir": { label: "directory", c0: 14.3, c1: 16.3, r0: 30.2, r1: 30.5, h: 1.5 },
  "badge-desk": { label: "badge desk", c0: 15.5, c1: 16.5, r0: 31.5, r1: 32.5, h: 0.6 },
  "audit-board": { label: "audit tape", c0: 17.5, c1: 17.8, r0: 30.5, r1: 32, h: 1.0 },
  "cfo-door": { label: "CFO puck", c0: 15.8, c1: 16.2, r0: 29.0, r1: 29.4, h: 0.1 },
  "windows": { label: "windows 1-3", c0: 38.9, c1: 39.1, r0: 15, r1: 18, h: 1.5 },
  "cfo-puck": { label: "CFO puck", c0: 40.3, c1: 40.7, r0: 12.6, r1: 13.0, h: 0.1 },
  "answer-rack": { label: "answer rack", c0: 35.5, c1: 36.5, r0: 15.3, r1: 15.8, h: 1.5 },
  "stockroom": { label: "stockroom", c0: 35.5, c1: 36.5, r0: 16.4, r1: 17.4, h: 1.5 },
};

/** Objects present on each screen; focal objects carry full saturation (Visual Bible 2.11). */
export const SCENE_OBJECTS: Record<SceneKey, Array<{ id: string; focal: boolean }>> = {
  "S1": [{ id: "head-office", focal: false }, { id: "turnkey-hall", focal: false }, { id: "depot-web", focal: false }, { id: "depot-ship", focal: false }, { id: "receiving-docks", focal: true }, { id: "conveyor-hall", focal: true }, { id: "change-order-desk", focal: true }, { id: "visitor-center", focal: true }, { id: "dispatch-tower", focal: true }, { id: "planning-office", focal: true }, { id: "assembly-floor", focal: true }, { id: "self-building-line", focal: true }, { id: "tuning-shop", focal: true }, { id: "security-office", focal: true }, { id: "ledger-room", focal: true }, { id: "service-counter", focal: true }, { id: "showroom", focal: true }, { id: "architects-office", focal: true }, { id: "repair-bay", focal: true }, { id: "landing-lot", focal: true }, { id: "bay-shipments-raw", focal: true }, { id: "bay-orders-raw", focal: true }, { id: "bay-silver", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "screen-cfo", focal: true }, { id: "cfo-puck", focal: true }, { id: "bay-gold-dim", focal: true }, { id: "quarantine-cage", focal: true }],
  "S2": [{ id: "depot-web", focal: true }, { id: "depot-ship", focal: true }, { id: "cart-order", focal: true }, { id: "cart-ship", focal: true }, { id: "gate-sign", focal: true }, { id: "landing-lot", focal: true }, { id: "env-orders", focal: true }, { id: "env-ship", focal: true }, { id: "bay-shipments-raw", focal: true }, { id: "bay-orders-raw", focal: true }, { id: "bay-silver", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "assembly-floor", focal: true }, { id: "slab-meter", focal: true }, { id: "change-order-desk", focal: false }, { id: "head-office", focal: false }, { id: "turnkey-hall", focal: false }, { id: "security-office", focal: false }],
  "S3": [{ id: "head-office", focal: true }, { id: "turnkey-hall", focal: true }, { id: "standby-turnkey", focal: true }, { id: "ip-slots", focal: true }, { id: "dispatch-tower", focal: true }, { id: "planning-office", focal: false }, { id: "assembly-floor", focal: true }, { id: "control-booth", focal: true }, { id: "ws-1", focal: true }, { id: "ws-2", focal: true }, { id: "ws-3", focal: true }, { id: "ws-4", focal: true }, { id: "progress-ring", focal: true }, { id: "slab-meter", focal: true }, { id: "landing-lot", focal: true }, { id: "env-orders", focal: true }, { id: "bay-shipments-raw", focal: false }, { id: "bay-orders-raw", focal: false }, { id: "cluster-hall", focal: true }, { id: "env-ship", focal: true }, { id: "ws-5", focal: true }, { id: "ws-6", focal: true }, { id: "ws-7", focal: true }, { id: "ws-8", focal: true }],
  "S4": [{ id: "bay-orders-raw", focal: true }, { id: "old-stack", focal: true }, { id: "new-crates", focal: true }, { id: "ledger-orders", focal: true }, { id: "reader-bot", focal: true }, { id: "lane-in", focal: true }, { id: "bay-shipments-raw", focal: false }, { id: "ledger-ship", focal: false }, { id: "assembly-floor", focal: false }, { id: "belt-1", focal: false }, { id: "landing-lot", focal: false }, { id: "security-office", focal: false }, { id: "control-booth", focal: false }, { id: "ws-1", focal: false }],
  "S5": [{ id: "bay-shipments-raw", focal: true }, { id: "bay-orders-raw", focal: true }, { id: "belt-1", focal: true }, { id: "merge-point", focal: true }, { id: "qc-gate", focal: true }, { id: "quarantine-cage", focal: true }, { id: "bay-silver", focal: true }, { id: "ledger-silver", focal: true }, { id: "belt-2", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "gold-stack", focal: true }, { id: "gold-new", focal: true }, { id: "ledger-gold", focal: true }, { id: "bay-gold-dim", focal: true }, { id: "control-booth", focal: true }, { id: "ws-1", focal: true }, { id: "ws-2", focal: true }, { id: "ws-3", focal: true }, { id: "ws-4", focal: true }, { id: "slab-meter", focal: true }, { id: "ledger-room", focal: false }, { id: "cluster-hall", focal: true }],
  "S6": [{ id: "security-office", focal: true }, { id: "office-dir", focal: true }, { id: "badge-desk", focal: true }, { id: "audit-board", focal: true }, { id: "cfo-door", focal: true }, { id: "turnstile-bronze", focal: true }, { id: "turnstile-silver", focal: true }, { id: "turnstile-gold", focal: true }, { id: "bay-shipments-raw", focal: true }, { id: "bay-orders-raw", focal: true }, { id: "quarantine-cage", focal: true }, { id: "bay-silver", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "bay-gold-dim", focal: true }, { id: "ledger-room", focal: false }, { id: "card-fa", focal: true }, { id: "card-de", focal: true }, { id: "badge-loose", focal: true }, { id: "cctv-b", focal: true }, { id: "cctv-s", focal: true }, { id: "cctv-g", focal: true }],
  "S7": [{ id: "service-counter", focal: true }, { id: "windows", focal: true }, { id: "answer-rack", focal: true }, { id: "stockroom", focal: true }, { id: "standby-pad-wh", focal: true }, { id: "showroom", focal: true }, { id: "screen-cfo", focal: true }, { id: "screen-b", focal: true }, { id: "screen-c", focal: true }, { id: "cfo-puck", focal: true }, { id: "queue-lane", focal: true }, { id: "bay-gold-fact", focal: false }, { id: "bay-gold-dim", focal: false }, { id: "tuning-shop", focal: false }, { id: "self-building-line", focal: false }, { id: "counter-meter", focal: true }, { id: "w1-clerks", focal: true }, { id: "w1-manager", focal: true }, { id: "socket", focal: true }],
  "S8": [{ id: "security-office", focal: true }, { id: "badge-desk", focal: true }, { id: "turnstile-gold", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "gold-stack", focal: true }, { id: "gold-new", focal: true }, { id: "bay-gold-dim", focal: true }, { id: "service-counter", focal: true }, { id: "windows", focal: true }, { id: "answer-rack", focal: true }, { id: "showroom", focal: true }, { id: "screen-cfo", focal: true }, { id: "cfo-puck", focal: true }, { id: "queue-lane", focal: true }, { id: "bay-silver", focal: false }],
  "S9a": [{ id: "showroom", focal: true }, { id: "screen-cfo", focal: true }, { id: "screen-b", focal: true }, { id: "screen-c", focal: true }, { id: "cfo-puck", focal: true }, { id: "service-counter", focal: false }, { id: "queue-lane", focal: false }],
  "S9b": [{ id: "head-office", focal: true }, { id: "turnkey-hall", focal: true }, { id: "depot-web", focal: true }, { id: "depot-ship", focal: true }, { id: "receiving-docks", focal: true }, { id: "conveyor-hall", focal: true }, { id: "change-order-desk", focal: true }, { id: "visitor-center", focal: true }, { id: "dispatch-tower", focal: true }, { id: "planning-office", focal: true }, { id: "assembly-floor", focal: true }, { id: "self-building-line", focal: true }, { id: "tuning-shop", focal: true }, { id: "security-office", focal: true }, { id: "ledger-room", focal: true }, { id: "service-counter", focal: true }, { id: "showroom", focal: true }, { id: "architects-office", focal: true }, { id: "repair-bay", focal: true }, { id: "landing-lot", focal: true }, { id: "bay-shipments-raw", focal: true }, { id: "bay-orders-raw", focal: true }, { id: "bay-silver", focal: true }, { id: "bay-gold-fact", focal: true }, { id: "screen-cfo", focal: true }, { id: "cfo-puck", focal: true }, { id: "bay-gold-dim", focal: true }, { id: "quarantine-cage", focal: true }],
};

export interface PlateSpec {
  id: string;
  factory: string[];
  technical: string[];
  /** Alternate state described by the spec (shown by scene code when that state is on). */
  note: string;
  rect: [number, number, number, number];
  /** Leader: plate edge point → object point; absent where the plate touches its object. */
  from?: [number, number];
  to: [number, number];
}

export const PLATES: Record<SceneKey, PlateSpec[]> = {
  "S1": [
    { id: "head-office", factory: ["HEAD OFFICE"], technical: ["Control plane", "(Databricks-managed)"], note: "", rect: [300, 212, 444, 246], from: [308, 246], to: [308, 252] },
    { id: "receiving-docks", factory: ["07 RECEIVING DOCKS"], technical: ["Auto Loader & Ingestion"], note: "", rect: [218, 302, 382, 322], to: [380, 300] },
    { id: "conveyor-hall", factory: ["06 CONVEYOR HALL"], technical: ["Structured Streaming"], note: "", rect: [290, 328, 434, 348], to: [328, 350] },
    { id: "change-order-desk", factory: ["08 CHANGE-ORDER DESK"], technical: ["Change Data Capture"], note: "", rect: [136, 335, 282, 355], from: [282, 355], to: [290, 365] },
    { id: "visitor-center", factory: ["01 VISITOR CENTER"], technical: ["Azure Databricks workspace · contoso-prod", "adb-5839201746381245.5.azuredatabricks.net"], note: "", rect: [63, 536, 353, 570], from: [144, 536], to: [144, 434] },
    { id: "dispatch-tower", factory: ["10 DISPATCH TOWER"], technical: ["Workflows (Lakeflow Jobs)"], note: "", rect: [331, 258, 509, 278], from: [452, 278], to: [452, 328] },
    { id: "planning-office", factory: ["04 PLANNING OFFICE"], technical: ["Query Execution,", "Catalyst & Photon"], note: "", rect: [474, 337, 608, 371], from: [474, 371], to: [460, 384] },
    { id: "assembly-floor", factory: ["03 ASSEMBLY FLOOR"], technical: ["Compute · none running"], note: "", rect: [213, 392, 371, 412], from: [371, 412], to: [404, 422] },
    { id: "self-building-line", factory: ["09 SELF-BUILDING LINE"], technical: ["DLT (Lakeflow Spark", "Declarative Pipelines)"], note: "", rect: [502, 379, 660, 413], from: [520, 413], to: [520, 446] },
    { id: "tuning-shop", factory: ["11 TUNING SHOP"], technical: ["Performance Optimization"], note: "", rect: [454, 556, 626, 576], from: [476, 556], to: [476, 464] },
    { id: "security-office", factory: ["05 SECURITY OFFICE"], technical: ["Unity Catalog"], note: "", rect: [105, 468, 239, 488], from: [239, 468], to: [252, 460] },
    { id: "ledger-room", factory: ["02 LEDGER ROOM"], technical: ["Delta Lake & the", "Transaction Log"], note: "", rect: [157, 492, 275, 526], from: [275, 502], to: [312, 502] },
    { id: "service-counter", factory: ["12 SERVICE COUNTER"], technical: ["SQL warehouse contoso-bi", "running (1 cluster)"], note: "", rect: [490, 512, 662, 546], from: [544, 512], to: [544, 482] },
    { id: "architects-office", factory: ["13 ARCHITECT'S OFFICE"], technical: ["Architecture Patterns"], note: "", rect: [494, 580, 648, 600], from: [640, 580], to: [640, 438] },
    { id: "repair-bay", factory: ["14 REPAIR BAY"], technical: ["Troubleshooting"], note: "", rect: [360, 528, 472, 548], from: [416, 548], to: [416, 554] },
    { id: "yard-point", factory: ["STORAGE YARD"], technical: ["ADLS Gen2 · contosolake"], note: "", rect: [322, 588, 486, 608], from: [340, 588], to: [340, 496] },
    { id: "bay-gold-fact", factory: ["×412"], technical: ["×412"], note: "count plate (`count-plate`)", rect: [396, 488, 436, 508], from: [436, 508], to: [448, 510] },
    { id: "fence-s", factory: [], technical: ["Contoso's Azure subscription"], note: "on the south fence", rect: [105, 580, 303, 600], from: [300, 580], to: [300, 564] },
  ],
  "S2": [
    { id: "depot-web", factory: ["WEB STORE"], technical: ["Source system: web store", "(writes JSON)"], note: "", rect: [63, 204, 253, 244], from: [206, 244], to: [206, 260] },
    { id: "depot-ship", factory: ["SHIPPING SYSTEM"], technical: ["Source system: shipping", "(writes CSV)"], note: "", rect: [65, 361, 247, 401], from: [108, 361], to: [108, 309] },
    { id: "gate-sign", factory: ["CONTOSOLAKE"], technical: ["Storage account contosolake", "ADLS Gen2 · Contoso's subscription"], note: "", rect: [194, 413, 456, 453], from: [261, 413], to: [261, 314] },
    { id: "landing-lot", factory: ["LANDING LOT"], technical: ["Container landing"], note: "", rect: [236, 283, 376, 307], from: [290, 307], to: [290, 386] },
    { id: "env-orders", factory: ["ORDERS · TUE"], technical: ["abfss://landing@contosolake.dfs.core.windows.net/", "orders/2026/12/01/"], note: "", rect: [257, 368, 627, 408], to: [315, 376] },
    { id: "env-ship", factory: ["SHIPMENTS · TUE"], technical: ["abfss://landing@contosolake.dfs.core.windows.net/", "shipments/2026/12/01/"], note: "", rect: [333, 458, 703, 498], from: [333, 458], to: [259, 380] },
    { id: "env-orders-new", factory: ["ENVELOPE · 10 MB"], technical: ["orders-20261201-0905.json · 10.1 MB"], note: "", rect: [238, 254, 506, 278], from: [324, 278], to: [324, 380] },
    { id: "env-ship-new", factory: ["ENVELOPE · 17 MB"], technical: ["shipments-20261201-09.csv · 17.2 MB"], note: "", rect: [63, 558, 331, 582], from: [261, 558], to: [261, 381] },
    { id: "bay-orders-raw", factory: ["BRONZE · ORDERS RAW"], technical: ["contoso.bronze.orders_raw"], note: "", rect: [365, 514, 561, 538], from: [367, 514], to: [367, 473] },
    { id: "bay-silver", factory: ["SILVER · SHIPMENTS"], technical: ["contoso.silver.shipments"], note: "", rect: [483, 562, 673, 586], from: [514, 562], to: [514, 526] },
    { id: "bay-gold-fact", factory: ["GOLD · SHIPMENTS"], technical: ["contoso.gold.fact_shipments"], note: "", rect: [474, 596, 686, 620], from: [647, 596], to: [647, 592] },
    { id: "assembly-floor", factory: ["ASSEMBLY FLOOR"], technical: ["No compute running · 0 DBUs"], note: "", rect: [464, 430, 676, 454], to: [570, 438] },
  ],
  "S3": [
    { id: "head-office", factory: ["HEAD OFFICE"], technical: ["Control plane", "Databricks-managed Azure subscription"], note: "", rect: [372, 184, 656, 224], from: [372, 184], to: [330, 164] },
    { id: "head-office", factory: [], technical: ["Workspace web app · Jobs scheduler", "Cluster manager · Unity Catalog"], note: "services list", rect: [375, 140, 637, 180], from: [375, 164], to: [330, 164] },
    { id: "relay-mid", factory: [], technical: ["Secure cluster connectivity"], note: "on the relay line", rect: [372, 328, 584, 352], to: [414, 346] },
    { id: "fence-w", factory: [], technical: ["Contoso's Azure subscription · VNet"], note: "on the west fence", rect: [132, 300, 400, 324], to: [282, 324] },
    { id: "turnkey-hall", factory: ["TURNKEY HALL"], technical: ["Serverless compute plane", "Databricks-managed"], note: "", rect: [67, 196, 257, 236], to: [258, 208] },
    { id: "ip-slots", factory: ["IP SLOTS"], technical: ["Subnet IPs · 10 used"], note: "", rect: [215, 271, 375, 295], from: [375, 271], to: [376, 267] },
    { id: "dispatch-tower", factory: ["CONTOSO-NIGHTLY"], technical: ["Lakeflow Job contoso-nightly", "schedule 02:00 daily"], note: "the dispatch ticket", rect: [612, 264, 830, 304], from: [618, 304], to: [618, 316] },
    { id: "control-booth", factory: ["CONTROL BOOTH"], technical: ["Driver node", "Standard_E8ds_v4"], note: "while the crew is landed", rect: [448, 358, 580, 398], from: [448, 398], to: [434, 416] },
    { id: "ws-2", factory: ["WORKSTATIONS 1–4"], technical: ["Worker 1–4 · Standard_E8ds_v4", "8 cores"], note: "while the crew is landed", rect: [665, 350, 891, 390], from: [665, 390], to: [538, 488] },
    { id: "cluster-hall", factory: ["NIGHT CREW"], technical: ["Job compute · contoso-nightly", "Databricks Runtime (LTS)"], note: "while the crew is landed", rect: [373, 592, 599, 632], from: [534, 592], to: [534, 498] },
    { id: "slab-meter", factory: ["METER"], technical: ["DBUs (job compute)"], note: "", rect: [262, 505, 408, 529], from: [359, 505], to: [359, 466] },
    { id: "landing-lot", factory: ["LANDING LOT · 312"], technical: ["Container landing · 312 files"], note: "", rect: [57, 348, 283, 372], from: [202, 372], to: [202, 444] },
  ],
  "S4": [
    { id: "bay-orders-raw", factory: ["BRONZE · ORDERS RAW"], technical: ["contoso.bronze.orders_raw", "Delta table · managed by Unity Catalog"], note: "what-if: BRONZE · ORDERS RAW · NO LEDGER / Plain Parquet folder (no _delta_log)", rect: [120, 370, 410, 410], from: [410, 410], to: [500, 470] },
    { id: "ledger-orders", factory: ["LEDGER · v731"], technical: ["_delta_log/ · v731"], note: "v730 before the seal", rect: [226, 454, 372, 478], from: [372, 454], to: [422, 438] },
    { id: "reader-bot", factory: ["TABLE v731 · 4,380 FILES"], technical: ["Snapshot · version 731 · 4,380 files"], note: "v730 · 4,374 before the seal", rect: [107, 419, 383, 443], from: [383, 420], to: [390, 420] },
    { id: "new-crates", factory: ["6 NEW CRATES", "COMMITTED IN v731"], technical: ["part-00000-3f9c…-c000.zstd.parquet", "102 MB each · 612 MB in total"], note: "before the seal, Factory line 2 reads NOT IN THE LEDGER YET", rect: [622, 422, 884, 462], from: [622, 462], to: [500, 462] },
    { id: "old-stack", factory: ["×4,374"], technical: ["×4,374"], note: "count plate (`count-plate`)", rect: [466, 308, 534, 332], from: [532, 332], to: [532, 406] },
    { id: "bay-shipments-raw", factory: ["BRONZE · SHIPMENTS RAW"], technical: ["contoso.bronze.shipments_raw"], note: "ambient, 50%", rect: [623, 388, 841, 412], from: [623, 410], to: [620, 410] },
  ],
  "S5": [
    { id: "bay-orders-raw", factory: ["BRONZE · ORDERS RAW"], technical: ["contoso.bronze.orders_raw", "Bronze: raw, as delivered"], note: "", rect: [70, 366, 266, 406], to: [264, 404] },
    { id: "bay-shipments-raw", factory: ["BRONZE · SHIPMENTS RAW"], technical: ["contoso.bronze.shipments_raw"], note: "", rect: [103, 338, 321, 362], from: [321, 362], to: [324, 374] },
    { id: "belt-1-mid", factory: ["BELT 1"], technical: ["Task build_silver", "dedupe + join orders + quality rule"], note: "", rect: [58, 508, 326, 548], from: [326, 508], to: [352, 422] },
    { id: "qc-gate", factory: ["QC GATE · DIVERT"], technical: ["Data-quality rule · ship_date IS NOT NULL", "failing rows → silver.shipments_quarantine"], note: "", rect: [444, 210, 764, 250], from: [444, 250], to: [380, 414] },
    { id: "quarantine-cage", factory: ["SILVER · QUARANTINE"], technical: ["contoso.silver.shipments_quarantine"], note: "", rect: [70, 454, 338, 478], from: [338, 454], to: [348, 438] },
    { id: "bay-silver", factory: ["SILVER · SHIPMENTS"], technical: ["contoso.silver.shipments", "Silver: cleaned and conformed"], note: "", rect: [143, 656, 369, 696], from: [369, 656], to: [432, 464] },
    { id: "belt-2-mid", factory: ["BELT 2"], technical: ["Task build_gold", "append to fact table"], note: "", rect: [286, 607, 446, 647], from: [446, 607], to: [504, 498] },
    { id: "bay-gold-fact", factory: ["GOLD · SHIPMENTS"], technical: ["contoso.gold.fact_shipments", "Gold: business-ready"], note: "", rect: [382, 688, 594, 728], from: [584, 688], to: [584, 540] },
    { id: "bay-gold-dim", factory: ["GOLD · REGIONS"], technical: ["contoso.gold.dim_region"], note: "", rect: [320, 574, 502, 598], from: [502, 574], to: [508, 562] },
    { id: "slab-meter", factory: ["ASSEMBLY FLOOR"], technical: ["Job cluster terminated · 0 DBUs"], note: "after 02:19 (while running: METER / DBUs (job compute))", rect: [94, 309, 334, 333], to: [333, 326] },
  ],
  "S6": [
    { id: "security-office", factory: ["SECURITY OFFICE"], technical: ["Unity Catalog"], note: "", rect: [105, 244, 247, 268], from: [240, 268], to: [240, 310] },
    { id: "turnstile-bronze", factory: ["BRONZE DOOR"], technical: ["Privilege check", "USE CATALOG → USE SCHEMA → SELECT"], note: "", rect: [278, 148, 532, 188], from: [285, 188], to: [285, 258] },
    { id: "turnstile-silver", factory: ["SILVER DOOR"], technical: ["Privilege check", "USE CATALOG → USE SCHEMA → SELECT"], note: "", rect: [492, 236, 746, 276], from: [492, 276], to: [475, 342] },
    { id: "turnstile-gold", factory: ["GOLD DOOR"], technical: ["Privilege check", "USE CATALOG → USE SCHEMA → SELECT"], note: "", rect: [392, 483, 646, 523], from: [646, 483], to: [695, 452] },
    { id: "badge-desk", factory: ["FINANCE-ANALYSTS · 12", "DATA-ENGINEERING", "READ GOLD BADGE"], technical: ["Group finance-analysts (Microsoft Entra ID)", "Group data-engineering", "Read gold: USE CATALOG contoso;", "USE SCHEMA, SELECT contoso.gold"], note: "the desk's three items, top to bottom", rect: [60, 396, 386, 468], from: [240, 396], to: [240, 338] },
  ],
  "S7": [
    { id: "counter-top", factory: ["SERVICE COUNTER"], technical: ["SQL warehouse contoso-bi", "Serverless · Small · Photon"], note: "", rect: [538, 136, 750, 176], from: [596, 176], to: [596, 324] },
    { id: "windows", factory: ["WINDOWS 1–3"], technical: ["Cluster 1, 2, 3 (max 3)", "Auto-stop after 10 min idle"], note: "", rect: [452, 494, 664, 534], from: [644, 494], to: [644, 360] },
    { id: "w1-clerks", factory: ["CLERKS · MANAGER"], technical: ["Workers (Photon) · Driver"], note: "once Window 1 opens", rect: [686, 306, 882, 330], from: [686, 330], to: [656, 361] },
    { id: "standby-pad-wh", factory: ["STANDBY PAD"], technical: ["Serverless warm capacity"], note: "", rect: [340, 459, 530, 483], from: [524, 459], to: [524, 334] },
    { id: "screen-cfo", factory: ["DELIVERY PERFORMANCE"], technical: ["Power BI · Delivery Performance", "DirectQuery"], note: "", rect: [585, 441, 825, 481], from: [786, 441], to: [786, 337] },
    { id: "queue-lane", factory: ["QUEUE"], technical: ["Queued queries"], note: "", rect: [685, 393, 803, 417], from: [685, 414], to: [680, 414] },
    { id: "bay-gold-fact", factory: ["GOLD · SHIPMENTS"], technical: ["contoso.gold.fact_shipments"], note: "", rect: [106, 390, 318, 414], to: [308, 408] },
    { id: "answer-rack", factory: ["ANSWER RACK"], technical: ["Query result cache"], note: "", rect: [629, 223, 775, 247], from: [629, 247], to: [595, 313] },
    { id: "stockroom", factory: ["STOCKROOM"], technical: ["Disk cache (local SSD)"], note: "", rect: [394, 425, 570, 449], from: [562, 425], to: [562, 329] },
    { id: "counter-meter", factory: ["METER"], technical: ["DBUs (serverless SQL)"], note: "", rect: [338, 392, 506, 416], from: [506, 392], to: [507, 353] },
    { id: "link-mid", factory: [], technical: ["Reads Delta tables in ADLS through Unity Catalog"], note: "on the dashed link", rect: [77, 359, 439, 383], to: [434, 375] },
  ],
  "S8": [
    { id: "security-office", factory: ["SECURITY OFFICE"], technical: ["Unity Catalog"], note: "", rect: [61, 339, 203, 363], from: [148, 363], to: [148, 401] },
    { id: "bay-gold-fact", factory: ["GOLD · SHIPMENTS"], technical: ["contoso.gold.fact_shipments"], note: "", rect: [241, 520, 453, 544], from: [453, 520], to: [491, 488] },
    { id: "service-counter", factory: ["SERVICE COUNTER"], technical: ["SQL warehouse contoso-bi"], note: "", rect: [574, 329, 764, 353], from: [659, 353], to: [659, 439] },
    { id: "screen-cfo", factory: ["DELIVERY PERFORMANCE"], technical: ["Power BI"], note: "", rect: [726, 481, 910, 505], from: [770, 481], to: [770, 447] },
    { id: "answer-rack", factory: ["ANSWER RACK"], technical: ["Query result cache"], note: "", rect: [620, 383, 766, 407], from: [658, 407], to: [658, 433] },
    { id: "windows", factory: [], technical: ["Warehouse driver", "parse → analyze → optimize → plan"], note: "stop ① label", rect: [559, 515, 813, 555], from: [687, 515], to: [687, 460] },
    { id: "gold-stack", factory: [], technical: ["Packing slip (an old crate)", "ship_date 2025-06-03 … 2025-06-05"], note: "from ④ Read", rect: [291, 334, 545, 374], from: [499, 374], to: [499, 464] },
    { id: "gold-new", factory: [], technical: ["Packing slips (the 2 new crates)", "ship_date 2026-12-01 … 2026-12-01"], note: "from ④ Read", rect: [508, 560, 762, 600], from: [508, 560], to: [491, 499] },
    { id: "q5-pt", factory: [], technical: ["region_id · ship_date · is_late", "3 of 22 columns"], note: "vector strips, from ⑤ Compute", rect: [220, 395, 460, 435], from: [460, 435], to: [484, 499] },
  ],
  "S9a": [
    { id: "screen-cfo", factory: ["DELIVERY PERFORMANCE"], technical: ["Power BI report"], note: "", rect: [313, 394, 497, 418], from: [446, 418], to: [446, 430] },
    { id: "service-counter", factory: ["SERVICE COUNTER"], technical: ["SQL warehouse contoso-bi"], note: "", rect: [242, 330, 432, 354], from: [242, 354], to: [193, 412] },
  ],
  "S9b": [
    { id: "head-office", factory: ["HEAD OFFICE"], technical: ["Control plane", "(Databricks-managed)"], note: "", rect: [246, 200, 390, 234], from: [382, 234], to: [382, 240] },
    { id: "receiving-docks", factory: ["07 RECEIVING DOCKS"], technical: ["Auto Loader & Ingestion", "3 lessons"], note: "", rect: [420, 236, 584, 270], from: [454, 270], to: [454, 288] },
    { id: "conveyor-hall", factory: ["06 CONVEYOR HALL"], technical: ["Structured Streaming", "3 lessons"], note: "", rect: [412, 197, 556, 231], from: [412, 231], to: [402, 338] },
    { id: "change-order-desk", factory: ["08 CHANGE-ORDER DESK"], technical: ["Change Data Capture", "4 lessons"], note: "", rect: [162, 260, 308, 294], from: [308, 294], to: [364, 353] },
    { id: "visitor-center", factory: ["01 VISITOR CENTER"], technical: ["Factory Orientation —", "The Lakehouse · 4 lessons"], note: "", rect: [65, 356, 243, 390], from: [218, 390], to: [218, 422] },
    { id: "dispatch-tower", factory: ["10 DISPATCH TOWER"], technical: ["Workflows (Lakeflow Jobs)", "4 lessons"], note: "", rect: [517, 280, 695, 314], to: [526, 316] },
    { id: "planning-office", factory: ["04 PLANNING OFFICE"], technical: ["Query Execution, Catalyst", "& Photon · 4 lessons"], note: "", rect: [548, 325, 726, 359], from: [548, 359], to: [534, 372] },
    { id: "assembly-floor", factory: ["03 ASSEMBLY FLOOR"], technical: ["Spark Execution", "5 lessons"], note: "", rect: [319, 564, 445, 598], from: [445, 564], to: [478, 410] },
    { id: "self-building-line", factory: ["09 SELF-BUILDING LINE"], technical: ["DLT (Lakeflow Spark", "Declarative Pipelines) · 4 lessons"], note: "", rect: [576, 367, 814, 401], from: [594, 401], to: [594, 434] },
    { id: "tuning-shop", factory: ["11 TUNING SHOP"], technical: ["Performance Optimization", "4 lessons"], note: "", rect: [560, 505, 732, 539], from: [560, 505], to: [550, 452] },
    { id: "security-office", factory: ["05 SECURITY OFFICE"], technical: ["Unity Catalog & Governance", "6 lessons"], note: "", rect: [154, 480, 338, 514], from: [326, 480], to: [326, 448] },
    { id: "ledger-room", factory: ["02 LEDGER ROOM"], technical: ["Delta Lake & the", "Transaction Log · 5 lessons"], note: "", rect: [210, 520, 402, 554], from: [386, 520], to: [386, 490] },
    { id: "service-counter", factory: ["12 SERVICE COUNTER"], technical: ["SQL Warehouses", "4 lessons"], note: "", rect: [528, 549, 662, 583], from: [618, 549], to: [618, 470] },
    { id: "architects-office", factory: ["13 ARCHITECT'S OFFICE"], technical: ["Architecture Patterns", "4 lessons"], note: "", rect: [744, 433, 898, 467], from: [744, 433], to: [714, 426] },
    { id: "repair-bay", factory: ["14 REPAIR BAY"], technical: ["Troubleshooting", "5 lessons"], note: "", rect: [450, 588, 562, 622], from: [490, 588], to: [490, 542] },
    { id: "yard-point", factory: ["STORAGE YARD"], technical: ["ADLS Gen2 · contosolake"], note: "", rect: [268, 378, 432, 398], from: [414, 398], to: [414, 484] },
    { id: "bay-gold-fact", factory: ["×412"], technical: ["×412"], note: "count plate (`count-plate`)", rect: [502, 500, 542, 520], to: [522, 498] },
  ],
};

export interface LineSpec {
  name: string;
  pts: Array<[number, number]>;
  style: string;
}
export const LINES: Record<SceneKey, LineSpec[]> = {
  "S1": [{ name: "`campus-fence` corners (NW, NE, SE, SW)", pts: [[0, 0], [44, 0], [44, 40], [0, 40]], style: "1.25 px machine-edge fence; gaps at both gates" }, { name: "`relay-line` (dim)", pts: [[-5, 3.5], [0, 6.5], [11, 12]], style: "1.5 px `navy-300`, dashed 4/3, 50% opacity" }, { name: "Route preview (① → west gate → ②…⑧)", pts: [[5.5, 32.3], [0, 21], [5, 22], [19, 17.5], [12.5, 27.6], [23, 24], [16, 29.4], [37, 18.6], [41, 16]], style: "2 px ink, dashed 4/3" }, { name: "Ambient cart path (WEB STORE → west gate → landing lot)", pts: [[-6, 17], [0, 21], [5, 21]], style: "unpainted; carts at 50%" }],
  "S2": [{ name: "`relay-line` (dim)", pts: [[-5, 3.5], [0, 6.5], [11, 12]], style: "1.5 px `navy-300`, dashed 4/3, 50% opacity" }, { name: "Order-cart path", pts: [[-6, 17], [-1, 21], [0, 21], [5, 21]], style: "carts travel; no line drawn" }, { name: "Shipment-cart path", pts: [[-6, 24], [-1, 23], [0, 22], [3.5, 23]], style: "carts travel; no line drawn" }, { name: "Dashed slab outline (where a cluster could land)", pts: [[11.25, 13.75], [26.25, 13.75], [26.25, 16.25], [11.25, 16.25]], style: "`dashed-outline`, `navy-300`" }],
  "S3": [{ name: "`relay-line` (active)", pts: [[-5, 3.5], [0, 6.5], [11, 12]], style: "1.5 px `navy-300`, dashed 4/3, dots travel" }, { name: "West `campus-fence` (north of the gate)", pts: [[0, 0], [0, 19.5]], style: "fence, with the IP post at r 6.4–6.6" }, { name: "Serverless secure link (Serverless only)", pts: [[-4, 7.5], [1, 19]], style: "1.5 px dashed ink, draws on 600 ms" }, { name: "`cluster-hall` outline", pts: [[11.25, 13.75], [26.25, 13.75], [26.25, 16.25], [11.25, 16.25]], style: "dashed 4/3 while starting, solid when ready; grows to r 19.25 with 5–8 workers" }],
  "S4": [{ name: "Write lane (`yard-lane`)", pts: [[11.5, 20], [11.5, 25.5], [12.5, 25.5]], style: "1 t painted dashed lane" }, { name: "Bot path (lane → bay)", pts: [[11.5, 20.2], [11.5, 25.5], [13.5, 26]], style: "`dur-travel`" }],
  "S5": [{ name: "`cluster-hall` outline (until 02:19)", pts: [[11.25, 13.75], [26.25, 13.75], [26.25, 16.25], [11.25, 16.25]], style: "solid; erases at 02:19" }, { name: "Belt 1 center line (records ride here)", pts: [[16.5, 24], [21, 24]], style: "belt surface, r 24" }, { name: "Belt 2 center line", pts: [[25.5, 24], [30, 24]], style: "belt surface, r 24" }, { name: "QC divert path (gate → cage)", pts: [[19.75, 24.75], [19.75, 25.5]], style: "arm swing, 240 ms" }],
  "S6": [{ name: "`lineage-thread` gold → silver (02:19)", pts: [[32.5, 24], [23, 24]], style: "`gov/thread`, arc 1 t high" }, { name: "`lineage-thread` silver → bronze.orders_raw (02:11)", pts: [[23, 24], [14, 25.5]], style: "`gov/thread`, arc 1 t" }, { name: "`lineage-thread` silver → bronze.shipments_raw (02:11)", pts: [[23, 24], [14, 21.75]], style: "`gov/thread`, arc 1 t" }, { name: "CFO walk to the gold door", pts: [[16, 29.2], [16, 28.6], [34, 28.6], [34, 27.6]], style: "walkway, `dur-travel`" }, { name: "CFO walk to the bronze door", pts: [[16, 29.2], [14, 28.6], [14, 28.1]], style: "walkway, `dur-travel`" }, { name: "CFO walk to the silver door", pts: [[16, 29.2], [16, 28.6], [23, 28.6], [23, 27.6]], style: "walkway" }],
  "S7": [{ name: "Dashed link counter → gold bay", pts: [[35, 18], [32.5, 22]], style: "1.5 px ink, dashed 4/3" }, { name: "Power BI plug cable (after connecting)", pts: [[40.5, 12.1], [39.5, 13.5], [39, 15.25]], style: "1.5 px machine-edge cable" }],
  "S8": [{ name: "Query route: screen → ① → ② → ③ → ④ → ⑤, then back via ③ to ⑥", pts: [[40.5, 12.6], [39.6, 15.5], [16, 32], [37, 15.2], [30, 22], [33.5, 25.5], [37, 15.2], [40.5, 12.6]], style: "2 px ink dashed 4/3 (planned); 3 px lava trail where traveled" }, { name: "Dashed link counter → gold bay", pts: [[35, 18], [32.5, 22]], style: "1.5 px ink, dashed 4/3" }],
  "S9a": [],
  "S9b": [{ name: "`campus-fence` corners (NW, NE, SE, SW)", pts: [[0, 0], [44, 0], [44, 40], [0, 40]], style: "as Screen 1" }, { name: "`relay-line` (dim)", pts: [[-5, 3.5], [0, 6.5], [11, 12]], style: "as Screen 1" }, { name: "Route trail (① → west gate → ②…⑧)", pts: [[5.5, 32.3], [0, 21], [5, 22], [19, 17.5], [12.5, 27.6], [23, 24], [16, 29.4], [37, 18.6], [41, 16]], style: "3 px `lava-500` solid trail" }],
};

export interface FixedSpec {
  rect: [number, number, number, number];
  views: "both" | "technical" | "factory";
  desc: string;
}
export const FIXED: Record<SceneKey, Record<string, FixedSpec>> = {
  "S1": {"question-card": { rect: [520, 180, 904, 320], views: "both", desc: "`question-card` callout, leader to the CFO puck (later the held token)" }, "inspect-lens": { rect: [678, 324, 918, 564], views: "both", desc: "docked `inspect-lens` (240 px) showing the dashboard" }, "lens-caption": { rect: [718, 572, 878, 612], views: "both", desc: "label plate for the screen in the lens (two lines)" }, "coach-mark": { rect: [415, 140, 559, 172], views: "both", desc: "coach mark \"Flip me anytime.\" (first run only)" }},
  "S2": {},
  "S3": {"check-caption": { rect: [64, 508, 248, 532], views: "both", desc: "`check-ring` caption \"312 files · untouched\" (after Stop)" }},
  "S4": {"delta-log-listing": { rect: [72, 236, 377, 360], views: "technical", desc: "`_delta_log/` listing callout, leader to the ledger" }, "commit-json": { rect: [56, 504, 462, 676], views: "technical", desc: "commit JSON code overlay (after the seal)" }},
  "S5": {"run-strip": { rect: [184, 146, 552, 202], views: "both", desc: "`run-strip` (header row + 3 segments of 120 × 36)" }, "check-caption": { rect: [686, 450, 870, 474], views: "both", desc: "`check-ring` caption \"6 tables · all here\" (at 02:19)" }, "held-rows": { rect: [56, 480, 236, 572], views: "both", desc: "held-rows card beside the quarantine cage (Show held rows on)" }},
  "S6": {"directory": { rect: [56, 480, 256, 688], views: "both", desc: "`campus-directory` callout, leader to the board" }, "audit-row": { rect: [272, 528, 555, 600], views: "technical", desc: "`system.access.audit` row callout" }, "grant-sql": { rect: [272, 612, 634, 720], views: "technical", desc: "GRANT code overlay (after the drop)" }, "column-lineage": { rect: [560, 160, 894, 232], views: "technical", desc: "column-lineage callout (Column lineage on)" }},
  "S7": {"size-plate": { rect: [474, 252, 718, 276], views: "both", desc: "`size-plate` on the counter's roof line (244 × 24)" }, "connection": { rect: [228, 640, 662, 680], views: "technical", desc: "connection plate, after the plug connects; leader to the socket" }},
  "S8": {"plan-cards": { rect: [650, 160, 910, 322], views: "both", desc: "plan-card tree, 4 cards stacked bottom-up" }, "stop2-callout": { rect: [56, 200, 439, 288], views: "technical", desc: "stop ② Unity Catalog callout, leader to the badge desk" }, "sql-bubble": { rect: [56, 560, 440, 700], views: "technical", desc: "the held question card (asked) showing its SQL, leader to the token" }},
  "S9a": {"inspect-lens": { rect: [560, 260, 840, 540], views: "both", desc: "docked `inspect-lens` (280 px) showing the dashboard" }},
  "S9b": {},
};

export const MARKERS: Record<SceneKey, Array<{ id: string; x: number; y: number; label: string }>> = {
  "S1": [{ id: "west-gate", x: 211.99, y: 368.0, label: "West gate (waypoint)" }, { id: "main-gate", x: 103.99, y: 466.0, label: "Main gate" }, { id: "m1-you-are-here", x: 165.59, y: 435.2, label: "`route-marker` ①" }, { id: "m2-storage", x: 243.99, y: 392.0, label: "`route-marker` ②" }, { id: "m3-assembly", x: 391.99, y: 430.0, label: "`route-marker` ③" }, { id: "m4-ledger", x: 259.19, y: 444.4, label: "`route-marker` ④" }, { id: "m5-refinery", x: 371.99, y: 472.0, label: "`route-marker` ⑤" }, { id: "m6-security", x: 272.79, y: 465.6, label: "`route-marker` ⑥" }, { id: "m7-counter", x: 527.19, y: 506.4, label: "`route-marker` ⑦" }, { id: "m8-showroom", x: 579.99, y: 512.0, label: "`route-marker` ⑧" }],
  "S2": [{ id: "west-gate", x: 234.01, y: 344.0, label: "West gate (waypoint)" }],
  "S3": [],
  "S4": [],
  "S5": [],
  "S6": [],
  "S7": [],
  "S8": [{ id: "q1-counter", x: 709.4, y: 478.7, label: "`route-marker` ① Counter" }, { id: "q2-badge", x: 148.0, y: 429.0, label: "`route-marker` ② Badge" }, { id: "q3-plan", x: 677.2, y: 458.4, label: "`route-marker` ③ Plan" }, { id: "q4-read", x: 484.0, y: 457.0, label: "`route-marker` ④ Read" }, { id: "q5-compute", x: 484.0, y: 506.0, label: "`route-marker` ⑤ Compute" }, { id: "q6-return", x: 762.6, y: 464.7, label: "`route-marker` ⑥ Return" }],
  "S9a": [],
  "S9b": [{ id: "west-gate", x: 286.01, y: 356.0, label: "West gate (waypoint)" }, { id: "main-gate", x: 178.01, y: 454.0, label: "Main gate" }, { id: "m1-you-are-here", x: 239.61, y: 423.2, label: "`route-marker` ①" }, { id: "m2-storage", x: 318.01, y: 380.0, label: "`route-marker` ②" }, { id: "m3-assembly", x: 466.01, y: 418.0, label: "`route-marker` ③" }, { id: "m4-ledger", x: 333.21, y: 432.4, label: "`route-marker` ④" }, { id: "m5-refinery", x: 446.01, y: 460.0, label: "`route-marker` ⑤" }, { id: "m6-security", x: 346.81, y: 453.6, label: "`route-marker` ⑥" }, { id: "m7-counter", x: 601.21, y: 494.4, label: "`route-marker` ⑦" }, { id: "m8-showroom", x: 654.01, y: 500.0, label: "`route-marker` ⑧" }],
};

export const POINTS: Record<string, [number, number]> = {"west-gate": [0, 21], "main-gate": [5.5, 40], "m1-you-are-here": [5.5, 32.3], "m2-storage": [5, 22], "m3-assembly": [19, 17.5], "m4-ledger": [12.5, 27.6], "m5-refinery": [23, 24], "m6-security": [16, 29.4], "m7-counter": [37, 18.6], "m8-showroom": [41, 16], "q1-counter": [39.6, 15.5], "q2-badge": [16, 32], "q3-plan": [37, 15.2], "q4-read": [30, 22], "q5-compute": [33.5, 25.5], "q6-return": [40.5, 12.6]};
export const ROUTE = ["m1-you-are-here", "west-gate", "m2-storage", "m3-assembly", "m4-ledger", "m5-refinery", "m6-security", "m7-counter", "m8-showroom"];
export const QUERY_ROUTE = ["q6-return", "q1-counter", "q2-badge", "q3-plan", "q4-read", "q5-compute", "q3-plan", "q6-return"];
export const RELAY: Array<[number, number]> = [[-5, 3.5], [0, 6.5], [11, 12]];
/** Technical-only real-name tags beside route markers ②–⑧ (side, text). */
export const ROUTE_TAGS: Record<string, ["left" | "right", string]> = {"m2-storage": ["right", "ADLS Gen2"], "m3-assembly": ["right", "Job compute"], "m4-ledger": ["right", "Delta Lake"], "m5-refinery": ["right", "Lakeflow Job"], "m6-security": ["right", "Unity Catalog"], "m7-counter": ["left", "SQL warehouse"], "m8-showroom": ["right", "Power BI"]};

export const LEGEND: Record<SceneKey, { focal: string[]; context: string[] }> = {"S1": {"focal": ["head-office", "turnkey-hall", "source-depot", "track-building", "workspace-office", "dispatch-tower", "security-office", "service-counter", "landing-lot", "table-bay", "report-screen", "id-card", "quarantine-cage", "storage-yard", "question-card", "query-token", "route-marker", "relay-line", "campus-fence", "delivery-cart"], "context": []}, "S2": {"focal": ["source-depot", "delivery-cart", "storage-yard", "landing-lot", "envelope", "table-bay", "track-building", "power-meter", "yard-lane", "relay-line", "campus-fence"], "context": ["head-office", "turnkey-hall", "security-office", "workspace-office", "dispatch-tower", "service-counter", "quarantine-cage", "conveyor-belt", "merge-point", "qc-gate", "turnstile-gate", "report-screen", "queue-lane", "standby-pad"]}, "S3": {"focal": ["head-office", "turnkey-hall", "standby-pad", "ip-slots", "dispatch-tower", "track-building", "control-booth", "manager-bot", "workstation", "cluster-hall", "power-meter", "landing-lot", "envelope", "relay-line", "campus-fence", "clock-tower", "dispatch-ticket", "worker-bot", "check-ring"], "context": ["table-bay", "workspace-office", "security-office", "service-counter", "source-depot", "quarantine-cage", "conveyor-belt", "merge-point", "qc-gate", "turnstile-gate", "report-screen", "queue-lane"]}, "S4": {"focal": ["table-bay", "crate", "ledger", "reader-bot", "yard-lane", "ledger-page", "checkpoint-sheet", "bookmark-ribbon", "packing-slip", "worker-bot"], "context": ["track-building", "conveyor-belt", "landing-lot", "security-office", "control-booth", "manager-bot", "workstation", "workspace-office", "quarantine-cage", "merge-point", "qc-gate", "turnstile-gate"]}, "S5": {"focal": ["table-bay", "conveyor-belt", "merge-point", "qc-gate", "quarantine-cage", "ledger", "crate", "control-booth", "manager-bot", "workstation", "power-meter", "cluster-hall", "record", "run-strip", "worker-bot", "ledger-page", "check-ring"], "context": ["track-building", "workspace-office", "dispatch-tower", "security-office", "service-counter", "turnkey-hall", "source-depot", "landing-lot", "turnstile-gate", "report-screen", "queue-lane", "standby-pad"]}, "S6": {"focal": ["security-office", "campus-directory", "badge-desk", "records-board", "id-card", "turnstile-gate", "table-bay", "quarantine-cage", "group-stack", "grant-badge", "cctv", "lineage-thread"], "context": ["track-building", "workspace-office", "service-counter", "landing-lot", "conveyor-belt", "merge-point", "qc-gate", "standby-pad"]}, "S7": {"focal": ["service-counter", "counter-window", "shutter", "answer-rack", "stockroom", "standby-pad", "report-screen", "id-card", "queue-lane", "power-meter", "photon-bot", "manager-bot", "size-plate", "query-token", "result-tray"], "context": ["table-bay", "track-building", "conveyor-belt", "qc-gate", "turnstile-gate"]}, "S8": {"focal": ["security-office", "badge-desk", "turnstile-gate", "table-bay", "crate", "service-counter", "counter-window", "shutter", "answer-rack", "report-screen", "id-card", "queue-lane", "query-token", "route-marker", "question-card", "escort-pass", "plan-card", "reference-sheet", "vector-strip", "result-tray", "photon-bot", "manager-bot", "packing-slip"], "context": ["track-building", "dispatch-tower", "head-office", "turnkey-hall", "source-depot", "landing-lot", "quarantine-cage", "conveyor-belt", "merge-point", "qc-gate", "standby-pad"]}, "S9a": {"focal": ["report-screen", "id-card", "result-tray"], "context": ["service-counter", "queue-lane", "track-building", "standby-pad"]}, "S9b": {"focal": ["head-office", "turnkey-hall", "source-depot", "track-building", "workspace-office", "dispatch-tower", "security-office", "service-counter", "landing-lot", "table-bay", "report-screen", "id-card", "quarantine-cage", "storage-yard", "route-marker", "relay-line", "campus-fence"], "context": []}};
/** Legend names: [factory name, real name]. */
export const LEGEND_NAMES: Record<string, [string, string]> = {"track-building": ["Track building", "Course track (one per track)"], "workspace-office": ["Visitor Center", "Workspace"], "security-office": ["Security office", "Unity Catalog"], "service-counter": ["Service counter", "SQL warehouse"], "dispatch-tower": ["Dispatch tower", "Lakeflow Jobs"], "head-office": ["Head office", "Control plane"], "turnkey-hall": ["Turnkey hall", "Serverless compute plane"], "source-depot": ["Source depot", "Source system"], "storage-yard": ["Storage yard", "ADLS Gen2 storage account"], "landing-lot": ["Landing lot", "Landing container"], "table-bay": ["Table bay", "Delta table"], "quarantine-cage": ["Quarantine cage", "Quarantine table"], "report-screen": ["Report screen", "Power BI report"], "id-card": ["ID puck", "Microsoft Entra ID user"], "question-card": ["Question card", "SQL query"], "query-token": ["Query token", "Query"], "route-marker": ["Route marker", "Tour stop"], "relay-line": ["Relay line", "Secure cluster connectivity"], "campus-fence": ["Fence", "Azure subscription and VNet"], "delivery-cart": ["Delivery cart", "File delivery"], "envelope": ["Envelope", "Small file (< 32 MB)"], "yard-lane": ["Lane", "Folder path"], "power-meter": ["Meter", "DBU usage"], "conveyor-belt": ["Belt", "Job task"], "merge-point": ["Merge point", "Deduplication"], "qc-gate": ["QC gate", "Data-quality rule"], "turnstile-gate": ["Turnstile", "Privilege check"], "queue-lane": ["Queue", "Queued queries"], "standby-pad": ["Standby pad", "Serverless warm capacity"], "ledger": ["Ledger", "Delta log (_delta_log)"], "crate": ["Crate", "Parquet data file"], "reader-bot": ["Reader", "Query reading a snapshot"], "ledger-page": ["Ledger page", "Commit"], "checkpoint-sheet": ["Summary sheet", "Delta checkpoint"], "bookmark-ribbon": ["Ribbon", "_last_checkpoint"], "packing-slip": ["Packing slip", "File statistics"], "ip-slots": ["IP slots", "Subnet IP addresses"], "cluster-hall": ["Cluster hall", "Cluster"], "control-booth": ["Control booth", "Driver node"], "manager-bot": ["Manager bot", "Driver"], "workstation": ["Workstation", "Worker node"], "worker-bot": ["Worker bot", "Core (task slot)"], "clock-tower": ["Clock", "Job schedule"], "dispatch-ticket": ["Dispatch ticket", "Job"], "check-ring": ["Check ring", "Verified outcome"], "record": ["Part", "Row"], "run-strip": ["Run strip", "Job run"], "campus-directory": ["Directory", "Metastore"], "badge-desk": ["Badge desk", "Permission check"], "group-stack": ["Group cards", "Entra ID group"], "grant-badge": ["Badge", "Privilege grant"], "cctv": ["Camera", "Audit logging"], "records-board": ["Audit tape", "Audit log (system table)"], "lineage-thread": ["Thread", "Lineage"], "counter-window": ["Window", "Warehouse cluster"], "shutter": ["Shutter", "Stopped cluster"], "size-plate": ["Size plate", "Warehouse size"], "photon-bot": ["Photon clerk", "Photon worker"], "answer-rack": ["Answer rack", "Query result cache"], "stockroom": ["Stockroom", "Disk cache"], "result-tray": ["Result tray", "Query result"], "escort-pass": ["Escort pass", "Short-lived storage credential"], "plan-card": ["Plan card", "Plan operator"], "reference-sheet": ["Reference sheet", "Broadcast table"], "vector-strip": ["Vector strip", "Column batch"]};

export type PanelBlock =
  | ["para", string]
  | ["note", string, string]
  | ["list", string[]]
  | ["predict", string, string[]]
  | ["reveal", string]
  | ["recap", string];
export interface PanelSpec {
  kind: string;
  title: string;
  chips: string[];
  blocks: PanelBlock[];
  /** Facts tiles as written in the storyboard: [label, value]. */
  facts: Array<[string, string]>;
  factsMini: string;
  log: string[];
}
export const PANELS: Record<number, PanelSpec> = {
  1: { kind: "Setup", title: "One question, one factory", chips: ["Azure Databricks", "workspace", "SQL query", "Power BI"], blocks: [["para", "It's 08:14 on Wednesday. Contoso's CFO opens a report and asks a simple question: how many orders shipped late yesterday, in each region?"], ["para", "The answer will take about a second. Behind that second is a whole factory: data delivered overnight, stored, refined, checked, and served. That factory is Azure Databricks."], ["para", "Drop the question onto the report screen, then rewind the clock to see how the answer gets made."], ["note", "Tip", "Flip **Factory / Technical** at any time. Factory shows what happens; Technical shows the real Azure Databricks names."]], facts: [["Question", "Late shipments yesterday, by region"], ["Data in the yard", "6 tables · 52 GB in gold"], ["Compute running", "SQL warehouse · 1 cluster"], ["Answer", "— (pending)"]], factsMini: "Compute running: 1 cluster", log: ["WED 08:14:02 ● CFO opened Delivery Performance", "08:14:05 ● Query requested: late shipments by region", "08:14:06 ⏸ Query held — rewinding to TUE 00:00"] },
  2: { kind: "Mechanism", title: "Everything lands in the yard", chips: ["ADLS Gen2", "storage account", "container", "abfss:// path", "JSON", "CSV"], blocks: [["para", "All day Tuesday, deliveries arrive: order events from the web store every five minutes and shipment files from the shipping system every hour. They land in the storage yard: Azure Data Lake Storage (ADLS), in Contoso's own Azure subscription."], ["para", "The yard is cheap, durable, and open. Files are just files, in formats any tool can read. And notice what's missing: no machines are running, and no compute is being billed. Storing data doesn't need compute."], ["note", "Watch for", "The yard never moves, and it never empties when machines stop. Keep an eye on it in the next step."]], facts: [["Files landed today", "0 → **312**"], ["Data landed", "0 → **3.3 GB**"], ["Formats", "JSON · CSV"], ["Compute running", "**None · 0 DBUs**"]], factsMini: "Files landed: 312", log: ["TUE 00:05 ● orders-20261201-0005.json landed (10.1 MB)", "TUE 01:00 ● shipments-20261201-01.csv landed (17.2 MB)", "TUE 23:59 ● 312 files landed today · no compute used"] },
  3: { kind: "Predict", title: "Machines come and go; the yard stays", chips: ["control plane", "classic compute", "serverless", "driver", "worker", "core", "DBU", "Lakeflow Jobs"], blocks: [["para", "At 02:00 the nightly job wakes up, and Databricks sends a crew: **compute**. The control booth, called the **driver**, plans the work. The workstations, called **workers**, do it, with one robot per CPU core."], ["para", "Databricks runs the head office, called the **control plane**, outside Contoso's fence. With classic compute, the crew's machines are virtual machines inside Contoso's Azure subscription. With serverless compute, Databricks keeps a crew warm and puts it to work in seconds."], ["predict", "If we stop the crew now, what happens to Tuesday's files?", ["They're deleted along with the machines", "They're locked until compute comes back", "Nothing — they stay in the yard"]], ["reveal", "Nothing happens to them. Compute and storage are separate: machines start, scale, and stop on their own, you pay for them only while they run, and the data stays in your storage."], ["note", "Note", "Storage and compute scale and bill separately. That's the first big idea of the lakehouse."]], facts: [["Compute running", "Job cluster · 1 driver + 4 workers → **None** after Stop"], ["Task slots", "**32 cores** (follows the slider)"], ["Startup", "Classic: about 4 min · Serverless: seconds (simulated)"], ["Files in the yard", "**312 · unchanged**"]], factsMini: "Files in yard: 312 (unchanged)", log: ["WED 02:00:00 ● contoso-nightly triggered (schedule)", "02:00:01 ● Control plane requested 5 VMs in Contoso's subscription", "02:04:10 ✓ Cluster ready · 32 task slots", "02:04:30 ● Compute stopped · 312 files untouched"] },
  4: { kind: "Mechanism", title: "A ledger turns files into a table", chips: ["Delta Lake", "Parquet", "_delta_log", "commit", "version", "checkpoint"], blocks: [["para", "The crew's first job is turning Tuesday's raw orders into a table: **bronze.orders_raw**. It writes six new files, but they don't count yet. The table only changes when they're recorded on the next numbered page of its ledger."], ["para", "That ledger is **Delta Lake**: data files in Parquet format, plus a transaction log that lists exactly which files make up each version of the table. A commit is all-or-nothing, so readers always see a complete version, never half a write. Earlier versions stay readable for a while, too."], ["para", "Try it: write the files, then seal the commit."], ["note", "Real name", "The ledger is the `_delta_log` folder inside the table. Each page is a numbered JSON commit file."]], facts: [["Table version", "**v730 → v731**"], ["Live files", "**4,374 → 4,380**"], ["Uncommitted files", "**6 → 0**"], ["Reader sees", "v730, then v731 — never in between"]], factsMini: "Version: v731", log: ["02:04:12 ● 6 files written to bronze.orders_raw (not committed)", "02:04:19 ✓ v731 committed · 6 files added", "02:04:20 ✓ bronze.shipments_raw v731 committed · 1 file added"] },
  5: { kind: "Mechanism", title: "Raw → refined → finished", chips: ["medallion", "bronze", "silver", "gold", "job task", "data-quality rule", "quarantine table"], blocks: [["para", "Now the crew refines the data in three stages. **Bronze** keeps deliveries exactly as they arrived. **Silver** cleans them: 1,520 duplicate shipments are removed, and 340 rows with no ship date are held at the quality gate. **Gold** shapes the result for the business: a table of shipments ready for reporting."], ["para", "Every stage is a Delta table, so every stage ends with a sealed commit."], ["para", "At 02:19 the job is done and the crew leaves. Every table stays in the yard, ready for the morning."], ["note", "Note", "This bronze → silver → gold pattern is called the **medallion architecture**."]], facts: [["Shipments in (bronze)", "**352,960**"], ["Duplicates removed", "**1,520**"], ["Quarantined", "**340**"], ["New rows in silver and gold", "**351,100**"]], factsMini: "Commits tonight: 5", log: ["02:06:30 ● build_silver started", "02:11:02 ✓ silver.shipments v731 · 351,100 rows", "02:11:03 ▲ 340 rows quarantined (ship_date missing)", "02:19:20 ✓ gold.fact_shipments v731 · 2 files added", "02:19:41 ● Job cluster terminated · all tables intact"] },
  6: { kind: "Mechanism", title: "The security office saw everything", chips: ["Unity Catalog", "metastore", "catalog.schema.table", "Entra ID group", "GRANT", "lineage", "audit log"], blocks: [["para", "Every table you've seen is registered in **Unity Catalog**, the security office for the whole factory. Its directory names each table in three parts — catalog, schema, table — like `contoso.gold.fact_shipments`."], ["para", "Unity Catalog decides who can read what, and it was watching all night. It recorded which tables were built from which, automatically. That record is called **lineage**."], ["para", "The CFO's team, finance-analysts, can't read gold yet. Drag the **Read gold** badge onto their card, then try the bronze door."], ["note", "Note", "Grant access to groups, at the highest sensible level. Finance analysts never need raw bronze data."]], facts: [["Securables", "1 catalog · 3 schemas · 6 tables"], ["Lineage captured automatically", "3 table links · 1 column link"], ["Access checks", "Allowed 1 · Denied 2 (live counters)"], ["Audit events", "3 (live counter)"]], factsMini: "finance-analysts: gold ✓ · bronze ✕", log: ["07:30:05 ✕ finance-analysts denied: SELECT on contoso.gold.fact_shipments", "07:30:20 ✓ Granted read on contoso.gold to finance-analysts", "07:30:31 ✕ finance-analysts denied: SELECT on contoso.bronze.shipments_raw"] },
  7: { kind: "Mechanism", title: "A counter opens for the business", chips: ["SQL warehouse", "serverless", "Photon", "cluster", "auto-stop", "DirectQuery", "result cache"], blocks: [["para", "It's 08:00 and the business day begins. Analysts don't run pipelines; they ask questions. For that, Databricks has **SQL warehouses**: compute built for SQL and for BI tools like Power BI."], ["para", "This warehouse is serverless, so its counter opens within seconds of the first request, and every clerk runs **Photon**, Databricks' fast query engine. More people asking? More windows open. Quiet for a while? The shutters come down and billing stops."], ["para", "Notice that the warehouse brings no data of its own. It reads the same gold tables the night crew built."], ["note", "Watch for", "A SQL warehouse is compute, not storage. The data never moves into it."]], facts: [["Warehouse", "Serverless · Small · Photon"], ["Clusters running", "**1 → 3** (max 3), following the slider"], ["Queued queries", "0 (peak shown)"], ["Startup", "**About 5 s**"]], factsMini: "Running: 1 cluster", log: ["08:00:00 ● First query · contoso-bi starting", "08:00:05 ✓ contoso-bi running (1 cluster)", "08:03:40 ● 38 users · scaled to 3 clusters", "08:12:00 ● Load dropped · scaling down to 1 cluster"] },
  8: { kind: "Inspect", title: "The life of a query", chips: ["query profile", "credential vending", "file statistics", "data skipping", "Photon"], blocks: [["para", "08:15. The CFO's report sends one SQL query to the warehouse. Follow the token:"], ["list", ["The counter receives the SQL and plans it.", "Unity Catalog checks the badge: finance-analysts may read gold. It hands over a short-lived pass to exactly that table's files.", "Photon clerks read the crate labels and open only the crates that can contain yesterday's shipments.", "The answer, just four rows, travels back to the screen."]], ["predict", "The gold table holds 412 crates. How many will the warehouse open?", ["All 412", "About 200", "Just a few"]], ["reveal", "Two. Each crate's label lists the earliest and latest ship date inside it, so 410 crates are skipped without being opened. Open the receipt to see where the 1.2 seconds went."], ["note", "Real name", "The receipt is the **query profile**. The crate labels are **file statistics** kept in the Delta log."]], facts: [["Crates (files)", "412 → **2 opened · 410 skipped**"], ["Data read", "**4.2 MB** of 52 GB (3 of 22 columns)"], ["Rows scanned", "**351,100**"], ["Time", "**1.2 s** (about 6 s with random packing; 0.1 s on rerun)"]], factsMini: "Skipped: 410 of 412 crates", log: ["08:15:00.000 ● Query received by contoso-bi", "08:15:00.120 ✓ Unity Catalog: finance-analysts may SELECT contoso.gold.fact_shipments", "08:15:00.200 ● Plan ready · Photon", "08:15:00.230 ⦸ 410 files skipped by file statistics", "08:15:01.200 ✓ 4 rows returned in 1.2 s"] },
  9: { kind: "Recap", title: "From delivery to decision", chips: ["lakehouse", "ADLS Gen2", "job compute", "Delta Lake", "Unity Catalog", "SQL warehouse", "Power BI"], blocks: [["para", "4,182 orders shipped late yesterday, 1,640 of them in the West. The CFO had the answer in just over a second."], ["para", "Here's the journey you followed. Files landed in Contoso's storage. Compute started when there was work. Delta Lake turned files into reliable tables. The nightly job refined them from bronze to gold. Unity Catalog governed and traced every step. A SQL warehouse served the gold table, and Power BI showed the answer."], ["para", "That's a **lakehouse**: open files in your own storage, a log that makes them tables, compute you start and stop, one governance layer over everything, and many ways to use the same data."], ["recap", "Drop each part onto its building."], ["note", "Note", "Every building on this campus is a track in this course. Its lights come on as you finish its lessons."]], facts: [["Answer", "**4,182** late shipments (West: 1,640)"], ["Time to answer", "**1.2 s**"], ["The journey", "312 files → 6 tables → 4 rows"], ["Your recap", "**0/6 → 6/6** placed"]], factsMini: "Answered in 1.2 s", log: ["08:15:01 ✓ Dashboard updated · 4 rows", "● Tour complete · 9 of 9 steps"] },
};

export type ControlRow = ["button" | "large" | "switch" | "segmented" | "slider" | "tray" | "link", string, string];
export const CONTROLS: Record<number, ControlRow[]> = {"1": [["button", "Ask the question", "Plays the task: the card drops onto the screen (same as Show me)"]], "2": [["switch", "Show yesterday's tables", "Off (default): the bays stay dimmed at 40% saturation; On: full saturation"], ["button", "Skip to 23:59", "Jumps the day to its end state; counters roll once"]], "3": [["segmented", "WHERE DOES THE CREW COME FROM? · Classic | Serverless", "Classic (default)"], ["large", "Stop compute ⇄ Start compute", "Big switch; disabled until the Predict answer is locked in"], ["slider", "Workers · 2–8 · readout \"4 workers · 32 slots\"", "Default 4; steps of 1"], ["link", "▷ Show me", "Plays the Stop for the learner"]], "4": [["button", "Write files", "Step 1 of the two-step commit"], ["large", "Seal the commit", "Step 2; wax-seal glyph; disabled until the files are written"], ["button", "Read now", "The reader reads at that moment"], ["segmented", "WHAT-IF · LEDGER · On | Off", "On (default, real world)"], ["link", "▷ Show me", "Plays write + seal"]], "5": [["button", "Run the refinery", "Plays the step (same as ▶)"], ["link", "Skip to 02:19", "Jumps to the end state"], ["switch", "Show held rows", "Off (default); On opens the quarantine cage"], ["tray", "BAD DELIVERY · 2 items: malformed record (empty date) · duplicate record (key 7)", "Drag sources for the two explorations"]], "6": [["segmented", "TRY A DOOR · Bronze | Silver | Gold", "No default; choosing walks the CFO"], ["segmented", "IDENTITY · Finance analysts | Data engineering", "Finance analysts (default)"], ["switch", "Show lineage", "On (default)"], ["switch", "Column lineage", "Off (default)"], ["link", "▷ Show me", "Plays the grant drag"]], "7": [["button", "Open the counter", "Starts the warehouse (it also starts at the first query)"], ["button", "Send 20 analysts", "Preset: slider to 20"], ["slider", "Concurrent users · 0–40 · readout \"5 users\"", "Timeline-driven 1 → 38 → 5 unless grabbed"], ["switch", "Auto-stop", "On (default)"], ["link", "▷ Show me", "Plays the plug connection"]], "8": [["button", "Send the query", "Becomes \"Run it again\" after the first answer"], ["segmented", "WHAT-IF · PACKING · Clustered by date | Random", "Clustered by date (default)"]], "9": [["button", "See the whole factory", "View control: camera pulls back to L0 (becomes \"Back to the answer\")"], ["button", "Replay the route", "Redraws the lava trail (L0 only)"], ["button", "Replay the answer", "Replays bars and headline"], ["link", "▷ Show me", "Plays the six recap drops"]]};

export const STEPPER = {"labels": ["Arrival", "Storage", "Compute", "Delta", "Transform", "Govern", "Serve", "Query", "Insights"], "times": ["WED 08:14", "TUE", "02:00", "02:04", "02:06", "07:30", "08:00", "08:15", "08:15:01"]};
