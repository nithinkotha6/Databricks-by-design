"use client";

import { useTransform } from "framer-motion";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim, useT } from "@/sim/context";
import type { BeaconState } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { GB, Mover, Pallet, ReferenceSheet, ResultTray, SortingHub, SpillPuddle, TB, usePassedEach, useStateAt, ZONES } from "../spark-floor";
import { ORDER_PALLETS, S, ShuffleRun } from "./choreo";
import { fmtSize, network, SIZE_CAP, TIMEOUT_S, WORKERS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BayLight, BoothLight, TrayFill, Window } from "./parts";
import { useJoins, type Fails, type JoinWith } from "./store";
import { beltX, copyPath, HUB_AT, ORDERS_R, SHEET_HOME, ST, TO_BOOTH, TRAY_C, bayCenter } from "./world";

/* Step 6 · Break it — force-broadcast a 5 GB table: the driver must collect it, build it, and copy it to every worker. */

const BIG = 2 * TB;
const SMALL = 5 * GB;
const T = { out: 700, warn: 1400, collected: 2300, copy: 3000, failCap: 3300, failMem: 3600, failTimeout: 9000, end: 10400 } as const;
const K_PLANNER = 0.8;
const PLANNER_LANDED = [0, 1, 2, 3].map((q) => (S.res0 + q * S.resGap + S.resDur) * K_PLANNER);
const failAt = (f: Fails) => (f === "memory" ? T.failMem : f === "cap" ? T.failCap : T.failTimeout);

function useChoice() {
  const joinWith = useJoins((s) => s.joinWith);
  const fails = useJoins((s) => s.fails);
  return { joinWith, fails, hint: joinWith === "hint" };
}

/** The forced broadcast: the driver collects 5 GB, strains, and one of three real limits stops it. */
function HintRun({ fails }: { fails: Fails }) {
  const fail = failAt(fails);
  const booth = useStateAt<BeaconState>(
    [
      [T.warn, "amber"],
      [fail, "crimson"],
    ],
    "green",
  );
  const bays = useStateAt<BeaconState>(
    [
      [T.copy + 1500, "amber"],
      [fail, "crimson"],
    ],
    "green",
  );
  return (
    <>
      <SortingHub />
      <ResultTray c={TRAY_C[0]} r={TRAY_C[1]} fill={0} state="filling" hover={false} />
      {Array.from({ length: ORDER_PALLETS }, (_, i) => (
        <Pallet key={i} c={beltX(i)} r={ORDERS_R} size="large" scale={0.6} state="queued" />
      ))}
      <Mover path={TO_BOOTH} t0={T.out} t1={T.collected} showBefore showAfter={false}>
        <Pallet c={0} r={0} size="huge" state="queued" scale={0.7} />
      </Mover>
      <Window from={T.collected}>
        <ReferenceSheet c={SHEET_HOME[0]} r={SHEET_HOME[1]} h={SHEET_HOME[2]} state="tooBig" scale={2} />
      </Window>
      <BoothLight state={booth} />
      {fails === "memory" && (
        <Window from={T.failMem}>
          <SpillPuddle c={(ZONES.booth.c0 + ZONES.booth.c1) / 2} r={ZONES.booth.r1 + 0.9} size="large" />
        </Window>
      )}
      {fails === "timeout" && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Mover key={i} path={copyPath(i, 0.45)} t0={T.copy + i * 200} t1={T.failTimeout} arc={40} showBefore={false}>
              <ReferenceSheet c={0} r={0} state="tooBig" scale={0.9} />
            </Mover>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <BayLight key={i} i={i} state={bays} />
          ))}
        </>
      )}
    </>
  );
}

function Scene() {
  const { hint, fails } = useChoice();
  const fail = failAt(fails);
  const [collected, failed, planning] = usePassedEach([T.collected, fail, S.write * K_PLANNER]);
  const [bc, br] = bayCenter(2);
  const items: PlateItem[] = [
    { id: "orders", at: [5.2, ORDERS_R, 0.2], dx: -30, dy: -34, factory: ["ORDERS LINE", "2 TB · ILLUSTRATIVE"], technical: ["orders (illustrative)", "2 TB"] },
    hint
      ? { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: -34, ring: "var(--warning-text)", factory: ["PRODUCTS · 5 GB", "FORCED TO BROADCAST"], technical: ["products · illustrative · 5 GB", "/*+ BROADCAST(products) */"] }
      : { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: -34, factory: ["PRODUCTS LINE", "5 GB · ILLUSTRATIVE"], technical: ["products", "5 GB · illustrative"] },
    ...(hint && collected && !failed ? [{ id: "strain", at: SHEET_HOME, dx: 26, dy: -20, ring: "var(--warning-text)", factory: ["DRIVER HOLDS 5 GB"], technical: ["driver collects and builds", "the whole table"] } satisfies PlateItem] : []),
    ...(hint && failed
      ? [
          (fails === "memory"
            ? { id: "fail", at: SHEET_HOME, dx: 26, dy: -20, ring: "var(--danger-text)", factory: ["DRIVER OUT OF MEMORY"], technical: ["driver out of memory", "while building the table"] }
            : fails === "cap"
              ? { id: "fail", at: SHEET_HOME, dx: 26, dy: -20, ring: "var(--danger-text)", factory: ["OVER THE 8 GB LIMIT", "REFUSED"], technical: ["maxBroadcastTableSize", `built table over ${fmtSize(SIZE_CAP)}`] }
              : { id: "fail", at: SHEET_HOME, dx: 26, dy: -20, ring: "var(--danger-text)", factory: [`TIMED OUT AFTER ${TIMEOUT_S} s`], technical: ["spark.sql.broadcastTimeout", `${TIMEOUT_S} s`] }) satisfies PlateItem,
        ]
      : []),
    ...(hint && fails === "timeout" && collected ? [{ id: "bays", at: [bc, br, 1.1], dx: 60, dy: 30, factory: ["EVERY WORKSTATION", "FILLS WITH 5 GB"], technical: ["each executor", "holds a 5 GB copy"] } satisfies PlateItem] : []),
    ...(!hint && planning ? [{ id: "hub", at: HUB_AT, dx: 60, dy: 60, ring: "var(--success-text)", factory: ["SORT-MERGE JOIN", "SLOWER, BUT IT FINISHES"], technical: ["SortMergeJoin", "no broadcast"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {hint ? (
          <HintRun key={fails} fails={fails} />
        ) : (
          <>
            <TrayFill times={PLANNER_LANDED} />
            <ShuffleRun k={K_PLANNER} kind="merge" productsSize="huge" />
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function useMini() {
  const t = useT();
  const { hint, fails } = useChoice();
  return useTransform(t, (v) => {
    if (!hint) return v < S.write * K_PLANNER ? "no broadcast" : v < PLANNER_LANDED[3] ? "both sides shuffle" : "finished";
    if (v < T.collected) return "driver collects 5 GB";
    if (fails === "memory") return v < T.failMem ? "driver holds 5 GB" : "FAILED: driver memory";
    if (fails === "cap") return v < T.failCap ? "building the table" : "FAILED: over the limit";
    if (v < T.copy) return "driver holds 5 GB";
    if (v < T.failTimeout) return `${Math.round(((v - T.copy) / (T.failTimeout - T.copy)) * TIMEOUT_S)} s of ${TIMEOUT_S} s`;
    return `FAILED: ${TIMEOUT_S} s timeout`;
  });
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { joinWith, fails } = useChoice();
  const set = useJoins((s) => s.set);
  const text = useMini();
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { joinWith?: JoinWith; fails?: Fails } = {}) => {
    const next = { joinWith, fails, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ joinWith: "hint", fails: "timeout" });
    schedule(() => restart({ joinWith: "planner" }), T.end + 600);
  };
  return (
    <>
      <MiniOverlay label="Broadcast" value={text} />
      <ControlsOverlay>
        <ControlSegmented<JoinWith>
          label="Join with"
          value={joinWith}
          onChange={(v) => restart({ joinWith: v })}
          options={[
            { value: "hint", label: "BROADCAST hint" },
            { value: "planner", label: "Planner picks" },
          ]}
        />
        <ControlSegmented<Fails>
          label="It fails on"
          value={fails}
          onChange={(v) => restart({ fails: v })}
          options={[
            { value: "memory", label: "Memory" },
            { value: "timeout", label: "Timeout" },
            { value: "cap", label: "Size cap" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

const ERROR: Record<Fails, string> = {
  memory: "✕ Not enough memory to build and broadcast the table to all worker nodes",
  cap: "✕ Cannot broadcast the table that is larger than 8.0 GiB",
  timeout: `✕ Could not execute broadcast in ${TIMEOUT_S} secs`,
};

function Panel() {
  const { hint, fails } = useChoice();
  const fail = failAt(fails);
  const facts: Fact[] = [
    { id: "mem", label: "Memory the broadcast needs", value: fmtSize(SMALL * (1 + WORKERS)), sub: `5 GB on the driver and on each of ${WORKERS} workers (modelled)`, better: "lower" },
    { id: "limits", label: "Limits in the way", value: `${TIMEOUT_S} s · ${fmtSize(SIZE_CAP)}`, sub: "broadcast timeout · broadcast size limit" },
    { id: "net", label: "Network if it worked", value: fmtSize(network("broadcast", BIG, SMALL)), sub: `sort-merge would send ${fmtSize(network("sort-merge", BIG, SMALL))} (modelled)` },
    { id: "out", label: "Outcome", value: hint ? "Query fails" : "Query finishes", sub: hint ? { memory: "driver out of memory", cap: "over the size limit", timeout: "broadcast timed out" }[fails] : "sort-merge, no broadcast", better: hint ? "lower" : "higher" },
  ];
  const log = useTimedLog(
    "s6",
    hint
      ? [
          { at: 1, line: "● Hint: BROADCAST(products), a 5 GB table" },
          { at: T.out, line: "● Driver collects the whole table" },
          { at: T.warn, line: "▲ Driver memory is filling: 5 GB held, lookup table being built" },
          { at: fails === "timeout" ? T.copy : undefined, line: `● Copies start: ${WORKERS} workers` },
          { at: fails === "timeout" ? T.copy + 1500 : undefined, line: "▲ Each worker is filling with a 5 GB copy" },
          { at: fail, line: ERROR[fails] },
        ]
      : [
          { at: 1, line: "● No hint: Spark sees 5 GB > 10 MB and plans SortMergeJoin" },
          { at: S.write * K_PLANNER, line: "● Both sides shuffle through the hub" },
          { at: PLANNER_LANDED[3], line: "✓ Join finished: slower than a small broadcast, and it fits" },
        ],
  );
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Break it",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "hint", label: "Hint", at: 0 },
      { id: "collect", label: "Collect", at: T.out },
      { id: "copy", label: "Copy", at: T.copy },
      { id: "fail", label: "Fail", at: T.failTimeout },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "reference-sheet", "spill-puddle", "workstation", "pallet"]), context: [] },
  realNames: REAL_NAMES[6],
};
