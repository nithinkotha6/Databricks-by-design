"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, fileOf, slotAt, usePassedEach, type ChipTone } from "../receiving-docks";
import { seqOf, type Drop } from "./model";
import { Arrival, Parcel, RowBoard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl, type Order, type Rule } from "./store";

/* Step 7 · Trade-off — no ordering guarantee: a late file arrives after a newer one. Last arrival wins goes stale; newest timestamp wins does not. */

const ST = STATIONS.doors;
const END = 11200;
const BOARD = { c: 33.5, r: 21.2 };

interface Update {
  drop: Drop;
  status: string;
  ts: string;
}
/** 0004 holds the older update of order 1007, 0005 the newer one (illustrative scenario). */
const OLDER: Update = { drop: { file: fileOf("f5"), lane: 3, slot: 14 }, status: "PACKED", ts: "07:12" };
const NEWER: Update = { drop: { file: fileOf("f4"), lane: 3, slot: 16 }, status: "SHIPPED", ts: "07:44" };
const START = { status: "PLACED", ts: "06:58" };

const sequenceOf = (order: Order): Update[] => (order === "late" ? [NEWER, OLDER] : [OLDER, NEWER]);
const plan = (i: number) => {
  const land = 2000 + i * 3700;
  const roll = land + 800;
  return { drive: land - 1700, land, roll, done: roll + 2400 };
};

/** The row after `k` files have been applied under a rule. */
function rowAfter(seq: readonly Update[], rule: Rule, k: number): { status: string; ts: string; ignored: boolean } {
  let row = { ...START };
  let ignored = false;
  for (const u of seq.slice(0, k)) {
    ignored = rule === "newest" && u.ts < row.ts;
    if (!ignored) row = { status: u.status, ts: u.ts };
  }
  return { ...row, ignored };
}

function useRun() {
  const order = useAl((s) => s.order);
  const rule = useAl((s) => s.rule);
  const seq = sequenceOf(order);
  const applied = usePassedEach(seq.map((_, i) => plan(i).done)).filter(Boolean).length;
  const row = rowAfter(seq, rule, applied);
  const stale = applied === 2 && row.status !== NEWER.status;
  return { order, rule, seq, applied, row, stale };
}

function Scene() {
  const { order, seq, applied, row, stale } = useRun();
  const flags = usePassedEach(seq.flatMap((_, i) => [plan(i).land, plan(i).roll]));
  const items: PlateItem[] = [
    { id: "board", at: [BOARD.c, BOARD.r, 0.5], dx: -150, dy: -22, factory: ["TABLE ROW", "ORDER 1007 · ILLUSTRATIVE"], technical: ["contoso.bronze.orders", "illustrative scenario"] },
    ...seq.flatMap((u, i): PlateItem[] => {
      const [landed, left] = [flags[2 * i], flags[2 * i + 1]];
      if (!landed || left) return [];
      const [c, r] = slotAt(u.drop.lane, u.drop.slot);
      const late = order === "late" && u === OLDER;
      return [{ id: `f${i}`, at: [c, r, 0.9], dx: -30, dy: -46, ring: late ? "var(--warning-text)" : "var(--info-text)", factory: [late ? `${seqOf(u.drop.file)} · LATE` : seqOf(u.drop.file), `${u.status} · ${u.ts}`], technical: [late ? "arrived after 0005" : `sequence ${seqOf(u.drop.file)}`, `status ${u.status}, updated ${u.ts}`] }];
    }),
    ...(applied === 2 && row.ignored ? [{ id: "ignored", at: [BOARD.c, BOARD.r, 0.5] as const, dx: -150, dy: 54, ring: "var(--success-text)", factory: ["0004 IGNORED: OLDER"], technical: ["incoming ts 07:12 < row ts 07:44"] } satisfies PlateItem] : []),
    ...(stale ? [{ id: "stale", at: [BOARD.c, BOARD.r, 0.5] as const, dx: -150, dy: 54, ring: "var(--warning-text)", factory: ["STALE: OLD STATUS WON"], technical: ["the late file overwrote 07:44"] } satisfies PlateItem] : []),
  ];
  const tone: ChipTone = applied === 2 ? (stale ? "amber" : "success") : "paper";
  return (
    <>
      <World>
        <RowBoard c={BOARD.c} r={BOARD.r} title="ORDER 1007" value={`${row.status} · ${row.ts}`} tone={tone} />
        {seq.map((u, i) => {
          const p = plan(i);
          const late = order === "late" && u === OLDER;
          return (
            <g key={u.drop.file.id}>
              <Arrival drop={u.drop} from={i === 0 ? "A" : "B"} t0={p.drive} t1={p.land} keep={false} />
              <Parcel file={u.drop.file} lane={u.drop.lane} slot={u.drop.slot} at={p.land} t0={p.roll} t1={p.done} state={late ? "late" : "waiting"} rollState={late ? "late" : "waiting"} label />
            </g>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const set = useAl((s) => s.set);
  const { order, rule, row } = useRun();
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { order?: Order; rule?: Rule }) => {
    const s = useAl.getState();
    player.reset();
    set({ order: s.order, rule: s.rule, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ order: "late", rule: "arrival" });
    schedule(() => restart({ rule: "newest" }), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Order 1007 status" value={row.status} />
      <ControlsOverlay>
        <ControlSegmented<Order> label="Files arrive" value={order} onChange={(v) => restart({ order: v })} options={[{ value: "inorder", label: "In order" }, { value: "late", label: "0004 late" }]} />
        <ControlSegmented<Rule> label="Merge rule" value={rule} onChange={(v) => restart({ rule: v })} options={[{ value: "arrival", label: "Last arrival" }, { value: "newest", label: "Newest time" }]} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { order, rule, seq, applied, row, stale } = useRun();
  const facts: Fact[] = [
    { id: "row", label: "Order 1007 now", value: `${row.status} · ${row.ts}`, sub: applied === 2 ? (stale ? "stale: the older update won" : "correct: the newer update stands") : "starts as PLACED · 06:58", live: applied < 2 },
    { id: "applied", label: "Files applied", value: `${applied} of 2`, sub: order === "late" ? "0005 first, then 0004" : "0004 first, then 0005" },
    { id: "rule", label: "Merge rule", value: rule === "arrival" ? "Last arrival wins" : "Newest time wins", sub: rule === "arrival" ? "simple" : "needs a timestamp and a compare" },
    { id: "result", label: "Result", value: applied < 2 ? "…" : stale ? "Wrong" : "Right", sub: applied === 2 ? (stale ? "arrival order is not event order" : order === "late" ? "design for out-of-order" : "in-order files hide the problem") : "waiting for both files", better: stale ? "lower" : undefined },
  ];
  const log = useTimedLog("s7", [
    { at: plan(0).done, line: `● ${seqOf(seq[0].drop.file)} applied: ${seq[0].status} ${seq[0].ts}` },
    { at: order === "late" ? plan(1).land : undefined, line: "▲ 0004 arrives late (after 0005)" },
    { at: plan(1).done, line: rule === "arrival" ? (stale ? "✕ Last arrival wins: the row goes back to PACKED" : "✓ In order: the row ends SHIPPED") : order === "late" ? "✓ Newest timestamp wins: 0004 ignored, the row stays SHIPPED" : "✓ In order: the row ends SHIPPED" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Dock",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "first", label: "First file", at: plan(0).land },
      { id: "second", label: "Second file", at: plan(1).land },
      { id: "result", label: "The row", at: plan(1).done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "envelope", "record", "receiving-dock"]), context: [] },
  realNames: REAL_NAMES[7],
};
