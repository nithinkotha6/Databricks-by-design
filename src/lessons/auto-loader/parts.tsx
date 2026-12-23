"use client";

import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon } from "@/sim/primitives/objects";
import { Box } from "@/sim/primitives/shapes";
import {
  Chip,
  DOORBELL_AT,
  DOORS,
  DeliveryCart,
  Doorbell,
  FileEnvelope,
  Hovered,
  ListingClerk,
  Mover,
  Stamp,
  WALL,
  cartBack,
  cartPath,
  checkInPath,
  info,
  slotAt,
  useMark,
  usePassedEach,
  useStateAt,
  type ChipTone,
  type FeedFile,
  type FileState,
  type LanePath,
} from "../receiving-docks";
import { callsAfter, HISTORY, type Drop, type Walk } from "./model";

/*
 * Local parts of lesson 07.02, built from the kit's parts (../receiving-docks): the files already loaded (History), a delivery that drives in and unloads
 * (Arrival), a file that rolls to the dock (Parcel), the listing clerk's walk with its running counter (Clerk), a ring around a found file (FoundRing), a
 * shutter and lamp for a dock door drawn by a step's scene (Shutter, DoorLamp), a DRAINED stamp (Drained) and a table-row board for the out-of-order step
 * (RowBoard). All of them are pure functions of the playhead, so replay and scrubbing work.
 */

const NS = { vectorEffect: "non-scaling-stroke" } as const;

/** Files loaded in earlier runs, lying in slots 0 to 11 of every lane (the yard's history). `checked` marks every one with a green tick. */
export function History({ checked = false, hover = true }: { checked?: boolean; hover?: boolean }) {
  return (
    <>
      {HISTORY.map((f) => {
        const [c, r] = slotAt(f.lane, f.slot);
        return <FileEnvelope key={f.id} c={c} r={r} name={f.name} bytes={f.bytes} state={checked ? "checked" : "waiting"} hover={hover ? { description: "Loaded in an earlier run (illustrative)" } : false} />;
      })}
    </>
  );
}

/** A cart that drives in from its depot, unloads one file at a lane slot at time `t1` (kept there unless `keep` is false: a Parcel then draws it), and drives home. */
export function Arrival({ drop, from = "A", t0, t1, state = "waiting", label = false, keep = true }: { drop: Drop; from?: "A" | "B"; t0: number; t1: number; state?: FileState; label?: boolean; keep?: boolean }) {
  const [landed] = usePassedEach([t1]);
  const [c, r] = slotAt(drop.lane, drop.slot);
  return (
    <>
      <Mover path={cartPath(from, drop.lane, drop.slot)} t0={t0} t1={t1} showAfter={false}>
        <DeliveryCart state="arriving" load={1} hover={false} />
      </Mover>
      <Mover path={cartBack(from, drop.lane, drop.slot)} t0={t1 + 200} t1={t1 + 2400} showAfter={false}>
        <DeliveryCart state="unloaded" hover={false} />
      </Mover>
      {keep && landed && <FileEnvelope c={c} r={r} name={drop.file.name} bytes={drop.file.bytes} state={state} label={label} />}
    </>
  );
}

/**
 * A file that lies in its slot (from `at`, or from the start) and, at `t0`, rolls along `path` (default: through its lane's door) to `t1`, where it vanishes
 * into the dock. `state` is the file's mark while it lies there, `rollState` while it rolls.
 */
export function Parcel({
  file,
  lane,
  slot,
  at = -1,
  t0,
  t1,
  path,
  state = "waiting",
  rollState = "waiting",
  label = false,
}: {
  file: FeedFile;
  lane: number;
  slot: number;
  at?: number;
  t0: number;
  t1: number;
  path?: LanePath;
  state?: FileState;
  rollState?: FileState;
  label?: boolean;
}) {
  const [shown, left] = usePassedEach([at, t0]);
  const [c, r] = slotAt(lane, slot);
  return (
    <>
      {shown && !left && <FileEnvelope c={c} r={r} name={file.name} bytes={file.bytes} state={state} label={label} />}
      <Mover path={path ?? checkInPath(lane, slot)} t0={t0} t1={t1} showAfter={false}>
        <FileEnvelope name={file.name} bytes={file.bytes} state={rollState} hover={false} />
      </Mover>
    </>
  );
}

/** The listing clerk walking `walk` between t0 and t1 with its list-call counter: `total` is the whole batch's count, reached on the last lane. */
export function Clerk({ walk, total, t0, t1 }: { walk: Walk; total: number; t0: number; t1: number }) {
  const passed = usePassedEach(walk.ends);
  const done = passed.filter(Boolean).length;
  return (
    <Mover path={walk.path} t0={t0} t1={t1} ease={false}>
      <ListingClerk calls={callsAfter(total, walk.ends.length, done)} state={total > walk.ends.length ? "counting" : "walking"} />
    </Mover>
  );
}

/** A blue ring on the ground around a file: it was found (and will be checked in). */
export function FoundRing({ c, r }: { c: number; r: number }) {
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.45, c1: c + 0.45, r0: r - 0.45, r1: r + 0.45, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke="var(--info-fill)" strokeWidth={2} style={NS} />;
}

/** A shutter across a dock door's gap (the kit draws it from the door's `shut` prop; a scene that changes it over time draws it here). */
export function Shutter({ k }: { k: number }) {
  return <Box f={{ c0: WALL.c0 + 0.35, c1: WALL.c0 + 0.85, r0: DOORS[k].gap[0], r1: DOORS[k].gap[1], h: 1.7 }} mat="belt" shadow={false} />;
}

/** A door's lamp lit green over the kit's unlit one: the door is checking files in. */
export function DoorLamp({ k }: { k: number }) {
  const { s } = useMark();
  return <Beacon c={WALL.c1 - 0.2} r={DOORS[k].gap[1] - 0.3} h={WALL.h} state="green" scale={Math.max(1, 0.5 / s)} />;
}

/** The doorbell of door `k`: it rings from `ring` until `until` (a file event) and is silent otherwise. */
export function Bell({ k, ring, until }: { k: number; ring: number; until: number }) {
  const [c, r, h] = DOORBELL_AT(k);
  const state = useStateAt([[ring, "ringing"], [until, "silent"]] as const, "silent");
  return <Doorbell c={c} r={r} h={h} state={state} />;
}

/** A DRAINED stamp at a world point: availableNow ran until the queue was empty and shut the dock. */
export function Drained({ c, r, h }: { c: number; r: number; h: number }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  return <Stamp x={x} y={y} text="DRAINED" size={px(7)} tilt={-6} />;
}

/** A small board standing in the lot that shows one table row: the order and its status with the timestamp it carries (illustrative). */
export function RowBoard({ c, r, title, value, tone }: { c: number; r: number; title: string; value: string; tone: ChipTone }) {
  const { px } = useMark();
  const f: Footprint = { c0: c - 1.3, c1: c + 1.3, r0: r - 0.7, r1: r + 0.7, h: 0.45 };
  const [x, y] = W(c, r, f.h);
  return (
    <Hovered i={info("record", "TABLE ROW", "contoso.bronze.orders", "The row the files update: it shows the last status the dock applied (illustrative)")}>
      <g>
        <Box f={f} mat="paper" />
        <Chip x={x} y={y - px(22)} text={title} size={px(6.5)} />
        <Chip x={x} y={y - px(9)} text={value} size={px(7)} tone={tone} />
      </g>
    </Hovered>
  );
}
