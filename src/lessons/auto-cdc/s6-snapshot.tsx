"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BINDER_A_AT, binderPath, BINDER_B_AT, DIFF_F, DiffMachine, Mover, SILVER_ROWS, SnapshotBinder, STATIONS, TARGET_N1, usePassedEach, useStateAt } from "../change-desk";
import { fmtMB } from "../ledger-room/artifacts";
import { deskPlate } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { ClauseCard, RunCards, RunDesk, RunSlips, type Clause } from "./parts";
import { cdcCost, derivedSlips, FAST, FEED_WAVES, layout, RULES, snapshotStart, type Timing } from "./run";
import { useAuto, type Rate, type Source6 } from "./store";

/* Step 6 · AUTO CDC FROM SNAPSHOT — two snapshots in, the diff machine derives the slips (net change only), the desk applies them. */

const DIFF_AT = { binder: [500, 2000], compare: 2300, slips: 4300 } as const;
const ST = STATIONS.beltDesk;
const SNAP_TM: Timing = { ...FAST, start: DIFF_AT.slips };
const SNAP_RULES = { ...RULES.auto, sort: false };
const RATE: Record<Rate, number> = { "0.1": 0.001, "1": 0.01, "10": 0.1 };
const feed = () => layout(TARGET_N1, FEED_WAVES, RULES.auto, FAST);
const snap = () => layout(snapshotStart(TARGET_N1), [derivedSlips()], SNAP_RULES, SNAP_TM);
const END = Math.max(feed().end, snap().end);
const REF = snap();

function useRun() {
  const src = useAuto((s) => s.src6);
  const rate = useAuto((s) => s.rate6);
  const lay = src === "feed" ? feed() : snap();
  return { src, rate, lay };
}

const clauses = (src: Source6): Clause[] =>
  src === "feed"
    ? [
        { text: "CREATE FLOW orders_cdc AS" },
        { text: "AUTO CDC INTO contoso.silver.orders" },
        { text: "FROM STREAM(contoso.bronze.orders)" },
        { text: "KEYS (order_id)" },
        { text: "SEQUENCE BY seq", on: true },
        { text: "STORED AS SCD TYPE 1;" },
      ]
    : [
        { text: "CREATE FLOW orders_snap AS" },
        { text: "AUTO CDC INTO contoso.silver.orders" },
        { text: "FROM SNAPSHOT (<snapshot query>)", on: true },
        { text: "WITH VERSION (<next version>)", on: true },
        { text: "KEYS (order_id)" },
        { text: "STORED AS SCD TYPE 1;" },
      ];

function Scene() {
  const { src, lay } = useRun();
  const lastOut = lay.items.length ? Math.max(...lay.items.map((i) => i.depart)) : DIFF_AT.slips;
  const diff = useStateAt<"idle" | "comparing">([[DIFF_AT.compare, "comparing"], [lastOut + 400, "idle"]], "idle");
  const [binderB, compared, derived] = usePassedEach([DIFF_AT.binder[1], DIFF_AT.compare, DIFF_AT.slips]);
  const items: PlateItem[] =
    src === "snapshots"
      ? [
          { id: "n1", at: [BINDER_A_AT[0], BINDER_A_AT[1], 0.9], dx: -170, dy: -30, factory: ["SNAPSHOT N-1", "THE WHOLE TABLE, VERSION 1"], technical: ["full snapshot, version 1", "10 rows (illustrative)"] },
          ...(binderB ? [{ id: "n", at: [BINDER_B_AT[0], BINDER_B_AT[1], 0.9], dx: -170, dy: 14, factory: ["SNAPSHOT N", "THE WHOLE TABLE, VERSION 2"], technical: ["full snapshot, version 2", "11 rows (illustrative)"] } satisfies PlateItem] : []),
          ...(compared ? [{ id: "diff", at: [(DIFF_F.c0 + DIFF_F.c1) / 2, DIFF_F.r1, 1.3], dx: 30, dy: -66, factory: ["DIFF MACHINE", "COMPARES BY KEY"], technical: ["AUTO CDC … FROM SNAPSHOT", "derives inserts, updates, deletes"] } satisfies PlateItem] : []),
          ...(derived ? [{ id: "net", at: [15.2, 5.9, 0.7], dx: 70, dy: 30, ring: "var(--warning-text)", factory: ["NET CHANGE ONLY", "#3 CHANGED TWICE: ONE SLIP"], technical: ["interim changes are not seen", "all slips carry version 2"] } satisfies PlateItem] : []),
        ]
      : [deskPlate("auto")];
  return (
    <>
      <World>
        {src === "snapshots" && (
          <>
            <DiffMachine state={diff} />
            <SnapshotBinder c={BINDER_A_AT[0]} r={BINDER_A_AT[1]} label="N-1" />
            <Mover path={binderPath("b")} t0={DIFF_AT.binder[0]} t1={DIFF_AT.binder[1]}>
              <SnapshotBinder label="N" />
            </Mover>
          </>
        )}
        <RunDesk lay={lay} desk="auto" />
        <RunCards lay={lay} />
        <RunSlips lay={lay} desk="auto" lane={src === "snapshots" ? "diff" : "belt"} from={10.6} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { src, rate, lay } = useRun();
  const set = useAuto((s) => s.set);
  const filed = usePassedEach(lay.items.map((i) => i.done)).filter(Boolean).length;
  const restart = (s: Source6) => {
    player.reset();
    set({ src6: s, rate6: rate });
    player.play();
  };
  return (
    <>
      <ClauseCard
        bottom
        title={src === "feed" ? "The flow · change feed" : "The flow · snapshots · illustrative scenario"}
        lines={clauses(src)}
        note={src === "feed" ? "Needs a SEQUENCE BY column." : "No SEQUENCE BY: the version orders the snapshots. The queries are placeholders."}
      />
      <MiniOverlay label={src === "feed" ? "Change records" : "Slips derived"} value={`${filed} of ${lay.items.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Source6>
          label="Source"
          value={src}
          onChange={restart}
          options={[
            { value: "feed", label: "Change feed" },
            { value: "snapshots", label: "2 snapshots" },
          ]}
        />
        <ControlSegmented<Rate>
          label="Rows changed per run (modelled)"
          value={rate}
          onChange={(v) => set({ rate6: v })}
          options={(["0.1", "1", "10"] as const).map((v) => ({ value: v, label: `${v}%` }))}
        />
        <ControlButton onClick={() => restart(src)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { src, rate, lay } = useRun();
  const [done] = usePassedEach([lay.end - 1500]);
  const cost = cdcCost(RATE[rate]);
  const mine = src === "feed" ? cost.logReadBytes : cost.snapshotReadBytes;
  const other = src === "feed" ? cost.snapshotReadBytes : cost.logReadBytes;
  const facts: Fact[] = [
    { id: "slips", label: src === "feed" ? "Change records the desk got" : "Slips the diff derived", value: lay.items.length, sub: src === "feed" ? "ten records for seven changed orders" : "net change: #3 and #11 each show once", better: "lower" },
    { id: "read", label: "Read per run (modelled)", value: fmtMB(mine), sub: src === "feed" ? `${cost.changedRows.toLocaleString("en-US")} changed rows of ${SILVER_ROWS.toLocaleString("en-US")}` : "both snapshots read in full", better: "lower" },
    { id: "other", label: src === "feed" ? "From snapshots instead (modelled)" : "From a change feed instead (modelled)", value: fmtMB(other), sub: `${RATE[rate] * 100}% of rows change; real silver.orders size` },
    { id: "end", label: "Cards at the end", value: done ? lay.table.length : "—", sub: "the same table either way" },
  ];
  const log = useTimedLog("s6", [
    ...(src === "snapshots"
      ? [
          { at: DIFF_AT.binder[0], line: "● Snapshot N-1 is on the shelf; snapshot N arrives" },
          { at: DIFF_AT.compare, line: "● The diff machine compares them by key" },
          { at: DIFF_AT.slips, line: "● It prints seven slips: the net change" },
        ]
      : [{ at: lay.items[0].depart, line: "● Ten change records leave the source" }]),
    { at: lay.waves[0].applyStart, line: "● The desk files the slips" },
    { at: lay.waves[lay.waves.length - 1].applyEnd, line: "✓ The same table as the change feed gives" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Snapshots",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "snapshots", label: "Snapshot N arrives", at: DIFF_AT.binder[0] },
      { id: "compare", label: "Compare", at: DIFF_AT.compare },
      { id: "file", label: "Filing", at: REF.waves[0].applyStart },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["snapshot-binder", "diff-machine", "auto-change-desk", "change-slip"]), context: [] },
  realNames: REAL_NAMES[6],
};
