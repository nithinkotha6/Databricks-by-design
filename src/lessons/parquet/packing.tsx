"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { usePassed, useT } from "@/sim/context";
import { project, W, type Station } from "@/sim/iso";
import { Bot } from "@/sim/primitives/objects";
import { Plate, type Rect } from "@/sim/primitives/plates";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Screen } from "@/sim/Stage";
import { fmtInt, fmtMB, ROWS_PER_GROUP } from "../ledger-room/artifacts";
import { DAY_LABEL } from "./data";
import { LidCrate, RecordBatch } from "./crate";
import { DOCK, carryPath, crateBox, slotAt } from "./world";

/*
 * The packing sequence shared by steps 1 and 7: batches of twelve records ride the belt to the
 * writer, who packs them into the open crate; the lid closes and the packing slip lands; the
 * writer then slides the finished crate through the gate into its slot in the yard. Every moving
 * part is a function of the playhead, so the sequence scrubs and replays exactly.
 */

export interface PackPlan {
  /** When each batch reaches the writer (ms). */
  arrive: readonly [number, number, number];
  /** When the lid is shut and the slip lands (ms). */
  seal: number;
  /** The carry to the yard (ms), if the sequence ends with one. */
  carry?: { start: number; end: number };
  /** The yard slot the crate ends in. */
  slot: number;
  /** The writer starts this many tiles west of the post and walks up to it, arriving by this time (ms). */
  walkIn?: { by: number; from: number };
  /** Belt speed in tiles per second (records ride at the belt's own speed). */
  speed: number;
}

export type PackPhase = "fill" | "sealed" | "carry" | "stored";

/** How long one batch takes to hop from the belt into the crate (ms). */
export const HOP = 600;
const BELT_TRAVEL = 6;
const BATCH_LEN = 1.2;
const POST = DOCK.post;
const PAD_CRATE = crateBox(DOCK.crate);

/** A world point as a screen translation of an object drawn at the origin (the projection is linear). */
const at = (c: number, r: number, h = 0) => W(c, r, h);

/** Slot where a crate stands (its footprint). */
export const slotBox = (k: number) => crateBox(slotAt(k));

/** Times (ms) at which a carry reaches each waypoint, spread by leg length. */
function legTimes(path: ReadonlyArray<readonly [number, number]>, start: number, end: number) {
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  return [start, ...lens.map((l) => start + ((acc += l) / total) * (end - start))];
}

function Batch({ plan, k }: { plan: PackPlan; k: number }) {
  const t = useT();
  const arrive = plan.arrive[k];
  const ride = (BELT_TRAVEL / plan.speed) * 1000;
  const rBelt = DOCK.belt.r - 0.45;
  const cEnd = DOCK.belt.c1 - BATCH_LEN;
  const start = at(cEnd - BELT_TRAVEL, rBelt, 0.1);
  const end = at(cEnd, rBelt, 0.1);
  const over = at(DOCK.crate[0] + 0.3, DOCK.crate[1] + 0.3, PAD_CRATE.h + 0.25);
  const times = [arrive - ride, arrive, arrive + HOP / 2, arrive + HOP, arrive + HOP + 120];
  const x = useTransform(t, times, [start[0], end[0], (end[0] + over[0]) / 2, over[0], over[0]], { clamp: true });
  const y = useTransform(t, times, [start[1], end[1], (end[1] + over[1]) / 2 - 26, over[1], over[1]], { clamp: true });
  const opacity = useTransform(t, [arrive + HOP - 100, arrive + HOP + 100], [1, 0], { clamp: true });
  const scale = useTransform(t, [arrive, arrive + HOP], [1, 0.7], { clamp: true });
  return (
    <motion.g style={{ x, y, opacity, scale }}>
      <Hoverable info={{ objectId: "record", factory: "RECORDS ×12", real: `A row group: ${fmtInt(ROWS_PER_GROUP)} rows`, description: "Twelve cubes stand for the rows of one row group" }}>
        <RecordBatch c={0} r={0} />
      </Hoverable>
    </motion.g>
  );
}

/** The writer: hops once as each batch goes in, then trails the crate to the gate. */
function Writer({ plan }: { plan: PackPlan }) {
  const t = useT();
  const path = carryPath(plan.slot);
  const gate = DOCK.yard.c0 + (DOCK.yard.c1 - DOCK.yard.c0) * ((DOCK.gate[0] + DOCK.gate[1]) / 2);
  const route: ReadonlyArray<readonly [number, number]> = [POST, [path[1][0] - 1, POST[1]], [gate, path[2][1] + 1.45], [gate, path[2][1] + 1.45]];
  const home = at(POST[0], POST[1]);
  const times = plan.carry ? legTimes(path, plan.carry.start, plan.carry.end) : [0, 1, 2, 3];
  const trailX = useTransform(t, times, route.map((p) => at(p[0], p[1])[0] - home[0]), { clamp: true });
  const trailY = useTransform(t, times, route.map((p) => at(p[0], p[1])[1] - home[1]), { clamp: true });
  const walk = plan.walkIn;
  const walkT = walk ? [0, walk.by] : [0, 1];
  const walkX = useTransform(t, walkT, walk ? [-walk.from * 32, 0] : [0, 0], { clamp: true });
  const walkY = useTransform(t, walkT, walk ? [-walk.from * 16, 0] : [0, 0], { clamp: true });
  const hopY = useTransform(t, plan.arrive.flatMap((a) => [a, a + HOP / 2, a + HOP]), plan.arrive.flatMap(() => [0, -8, 0]), { clamp: true });
  return (
    <motion.g style={{ x: walkX, y: walkY }}>
      <motion.g style={{ x: trailX, y: trailY }}>
        <motion.g style={{ y: hopY }}>
          <Hoverable info={{ objectId: "worker-bot", factory: "WRITER", real: "A Spark task writing the file", description: "Packs the rows into the crate, then seals it" }}>
            <Bot c={POST[0]} r={POST[1]} kind="worker" light="green" bob={false} />
          </Hoverable>
        </motion.g>
      </motion.g>
    </motion.g>
  );
}

/** The crate being packed: lid off and filling, then shut with its slip, then carried to its slot. */
function NewCrate({ plan }: { plan: PackPlan }) {
  const t = useT();
  const { arrive, seal, carry, slot } = plan;
  const layers = useTransform(t, [0, ...arrive.flatMap((a) => [a + HOP - 100, a + HOP + 200])], [0, ...arrive.flatMap((_, i) => [i, i + 1])], { clamp: true });
  const lid = useTransform(t, [seal - 500, seal - 100], [1, 0], { clamp: true });
  const slip = useTransform(t, [seal, seal + 360], [0, 1], { clamp: true });
  const path = carryPath(slot);
  const times = carry ? legTimes(path, carry.start, carry.end) : [0, 1, 2, 3];
  const origin = at(path[0][0], path[0][1]);
  const slideX = useTransform(t, times, path.map((p) => at(p[0], p[1])[0] - origin[0]), { clamp: true });
  const slideY = useTransform(t, times, path.map((p) => at(p[0], p[1])[1] - origin[1]), { clamp: true });
  const settle = useTransform(t, carry ? [carry.end - 260, carry.end - 120, carry.end] : [0, 1, 2], [0, -7, 0], { clamp: true });
  return (
    <motion.g style={{ x: slideX, y: slideY }}>
      <motion.g style={{ y: settle }}>
        <Hoverable info={{ objectId: "crate", factory: "CRATE", real: "A Parquet file", description: "One day of orders, sealed with its packing slip on the lid" }}>
          <LidCrate f={PAD_CRATE} lid={lid} layers={layers} slip={slip} />
        </Hoverable>
      </motion.g>
    </motion.g>
  );
}

export interface StoredCrate {
  slot: number;
  day: number;
  bytes: number;
  ghost?: boolean;
}

/** Crates already stored in the yard. */
export function StoredCrates({ crates }: { crates: readonly StoredCrate[] }) {
  return (
    <>
      {crates.map((s) => (
        <Hoverable
          key={s.slot}
          info={{
            objectId: "crate",
            factory: `CRATE · ${DAY_LABEL(s.day)}`,
            real: "A Parquet file in contoso.silver.orders",
            description: s.ghost ? "Set aside: its rows were rewritten into a new crate" : "Sealed and stored in the yard",
            metrics: [fmtMB(s.bytes)],
          }}
        >
          <LidCrate f={slotBox(s.slot)} ghost={s.ghost} />
        </Hoverable>
      ))}
    </>
  );
}

/** Everything that moves in the packing sequence, in world space. */
export function PackingWorld({ plan, stored }: { plan: PackPlan; stored: readonly StoredCrate[] }) {
  // Back to front: the batches and the writer at the dock, the crate being packed, then the crates in the yard (which stand in front of its slot).
  return (
    <>
      {[0, 1, 2].map((k) => (
        <Batch key={k} plan={plan} k={k} />
      ))}
      <Writer plan={plan} />
      <NewCrate plan={plan} />
      <StoredCrates crates={stored} />
    </>
  );
}

/* ── Plates ───────────────────────────────────────────────────────────────────────────────── */

/** The count plate (`×2,000,000`; in Technical View, the row group's name) that rides each batch along the belt. */
function BatchPlate({ plan, k, station }: { plan: PackPlan; k: number; station: Station }) {
  const t = useT();
  const arrive = plan.arrive[k];
  const ride = (BELT_TRAVEL / plan.speed) * 1000;
  const cEnd = DOCK.belt.c1 - BATCH_LEN;
  const rBelt = DOCK.belt.r - 0.45;
  const [x1, y1] = project(station, cEnd + 0.6, rBelt + 0.3, 0.55);
  const [x0, y0] = project(station, cEnd + 0.6 - BELT_TRAVEL, rBelt + 0.3, 0.55);
  const dx: MotionValue<number> = useTransform(t, [arrive - ride, arrive, arrive + 180], [x0 - x1, 0, 0], { clamp: true });
  const dy: MotionValue<number> = useTransform(t, [arrive - ride, arrive, arrive + 180], [y0 - y1, 0, 0], { clamp: true });
  const opacity = useTransform(t, [arrive + 120, arrive + 300], [1, 0], { clamp: true });
  const w = 98;
  // Consecutive batches ride about two tiles apart, a little under a plate's height on screen, so each plate stands a notch higher than the one before.
  const lift = 8 * k;
  const rect: Rect = [x1 - w / 2, y1 - 54 - lift, x1 - w / 2 + 210, y1 - 30 - lift];
  const props = { rect, from: [x1, y1 - 30 - lift] as const, to: [x1, y1 - 10] as const, factory: ["×2,000,000"], technical: ["row group · 2,000,000 rows"] };
  return (
    <motion.g style={{ x: dx, y: dy, opacity }} pointerEvents="none">
      <Plate part="leader" {...props} />
      <Plate part="plate" {...props} />
    </motion.g>
  );
}

/** Plates of the packing scene (valid at the dock station): batches, the crate's fill tag then its size, the yard. */
export function PackingPlates({ plan, station, bytes, packed, phase }: { plan: PackPlan; station: Station; bytes: number; packed: number; phase: PackPhase }) {
  const crate = phase === "stored" ? slotBox(plan.slot) : PAD_CRATE;
  const top = project(station, (crate.c0 + crate.c1) / 2, (crate.r0 + crate.r1) / 2, crate.h);
  const yard = project(station, (DOCK.yard.c0 + DOCK.yard.c1) / 2, DOCK.yard.r0, 0);
  const size = fmtMB(bytes);
  // A batch's plate goes with the batch: it is only drawn until the batch is packed.
  const gone = usePassed(plan.arrive.map((a) => a + 320));
  const crateText =
    phase === "carry" || (phase === "fill" && packed === 0)
      ? null
      : phase === "fill"
        ? { factory: [`ROW GROUP ${packed} OF 3`], technical: ["Parquet file", `row group ${packed} of 3`] }
        : { factory: [size], technical: ["Parquet file", `ZSTD · ${size}`] };
  const lines = crateText ? Math.max(crateText.factory.length, crateText.technical.length) : 1;
  // A stored crate (slot 1 in step 7) stands close under the yard's plate, so its plate leans left.
  const crateRect: Rect = [top[0] - (phase === "stored" ? 70 : 36), top[1] - 34 - (24 + 16 * (lines - 1)), top[0] - (phase === "stored" ? 70 : 36) + 320, top[1] - 34];
  const yardRect: Rect = [yard[0] + 14, yard[1] - 30, yard[0] + 334, yard[1] - 6];
  return (
    <Screen>
      {[0, 1, 2].map((k) => k >= gone && <BatchPlate key={k} plan={plan} k={k} station={station} />)}
      {crateText && (
        <g key={`${phase}-${packed}`}>
          <Plate part="leader" rect={crateRect} from={[top[0], crateRect[3]]} to={[top[0], top[1] - 2]} {...crateText} />
          <Plate part="plate" rect={crateRect} from={[top[0], crateRect[3]]} to={[top[0], top[1] - 2]} {...crateText} />
        </g>
      )}
      <Plate part="leader" rect={yardRect} from={[yardRect[0], yardRect[3]]} to={[yard[0], yard[1]]} factory={["SILVER · ORDERS"]} technical={["contoso.silver.orders"]} />
      <Plate part="plate" rect={yardRect} from={[yardRect[0], yardRect[3]]} to={[yard[0], yard[1]]} factory={["SILVER · ORDERS"]} technical={["contoso.silver.orders"]} />
    </Screen>
  );
}
