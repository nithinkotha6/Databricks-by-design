"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ResultTray } from "../spark-floor";
import { EscortPass, FilterScreen, KEY_BOX_AT, OFFICE, QueryToken, UserPuck } from "../security-office";
import { CHRIS, MODE_OPTIONS, MODES, PASS, TABLE_PATH, type Mode, type TableKind } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { StandingBot, useFollow, Walker } from "./parts";
import { useAccess } from "./store";
import { EXECUTORS, FILTER_AT, SERVERLESS_FILTER, SERVERLESS_PAD, USER_AT, WIDE_UP } from "./world";

/* Step 8 · Mechanism — where enforcement runs. The office checks the same way in every mode; the access mode decides where a row filter can run: inside the isolated
 * compute (standard, serverless) or on serverless compute that dedicated compute hands the query to. The scenes are modelled from the compute docs. */

const ST = WIDE_UP;
const T = { pass: 700, arrive: 2300, read: 2900, hop: 3500, filtered: 5400, back: 6200, end: 8000 } as const;
const [KC, KR] = [KEY_BOX_AT[0], KEY_BOX_AT[1]];
const PASS_KEYS = [
  [T.pass, KC + 0.9, KR, 1.0],
  [T.pass + 300, KC + 0.9, KR, 1.0],
  [T.arrive, 37.4, 3.5, 0.95],
] as const;
const FENCE_C = 37.15;
const ROWS = [true, false, true, false, false, true];
const HOP = [
  [0, USER_AT[0], USER_AT[1], 0.55],
  [T.hop, USER_AT[0], USER_AT[1], 0.55],
  [T.hop + 900, 34.6, 2.0, 0.55],
  [T.hop + 1700, SERVERLESS_FILTER.c + 0.9, 1.8, 0.55],
  [T.filtered, SERVERLESS_FILTER.c + 0.9, 1.8, 0.55],
  [T.back - 200, 34.6, 2.0, 0.55],
  [T.back + 600, USER_AT[0], USER_AT[1], 0.55],
] as const;

function useMode() {
  const mode = useAccess((s) => s.mode);
  const table = useAccess((s) => s.table);
  const info = MODES[mode];
  const filtered = table === "filtered";
  const handedOff = filtered && info.filterAt === "serverless";
  return { mode, table, info, filtered, handedOff };
}

function Scene() {
  const { mode, table, info, filtered, handedOff } = useMode();
  const progress = useFollow((t) => Math.min(1, Math.max(0.35, 1 - (t - T.pass) / PASS.life)));
  const [arrived, back] = [usePassed([T.arrive]) > 0, usePassed([T.back + 600]) > 0];
  const items: PlateItem[] = [
    { id: "office", at: [(OFFICE.c0 + OFFICE.c1) / 2, (OFFICE.r0 + OFFICE.r1) / 2, OFFICE.h], dx: -40, dy: -34, factory: ["SAME CHECK, EVERY MODE"], technical: ["Unity Catalog privilege check"] },
    { id: "pad", at: [36.0, 1.2, 0.1], dx: 10, dy: -30, factory: [info.label], technical: [mode === "serverless" ? "serverless compute" : `access mode: ${mode}`] },
    { id: "user", at: [USER_AT[0], USER_AT[1], 0.9], dx: -150, dy: 28, factory: ["USER CODE"], technical: ["notebook or job code"] },
    {
      id: "iso",
      at: [FENCE_C, 6.2, 0.1],
      dx: -70,
      dy: 54,
      ring: info.isolated ? "var(--gov-base)" : undefined,
      factory: info.isolated ? ["ISOLATED FROM THE ENGINE"] : ["SHARES THE ENGINE"],
      technical: info.isolated ? ["Lakeguard isolates user code", "from the Spark engine"] : ["classic Spark: user code", "and engine share a JVM"],
    },
    ...(filtered && !handedOff && arrived ? [{ id: "filter", at: [FILTER_AT.c, FILTER_AT.r0, 1.1] as const, dx: 30, dy: -34, ring: "var(--gov-base)", factory: ["ROW FILTER RUNS HERE"], technical: ["row filter applied in the", "isolated compute"] } satisfies PlateItem] : []),
    ...(handedOff
      ? [{ id: "sl", at: [SERVERLESS_FILTER.c, SERVERLESS_FILTER.r0, 1.1] as const, dx: -60, dy: -40, ring: "var(--gov-base)", factory: ["SERVERLESS FILTERS", "FOR THE DEDICATED COMPUTE"], technical: ["data filtering on serverless compute", "(Runtime 15.4 LTS or above)"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <g key={`${mode}-${table}`}>
          {handedOff && (
            <Hoverable info={{ objectId: "workspace-office", factory: "SERVERLESS COMPUTE", real: "Serverless compute of the workspace", description: "Isolated by Lakeguard; filters on behalf of the dedicated compute" }}>
              <Floor f={SERVERLESS_PAD} fill="color-mix(in srgb, var(--mat-machine-base) 22%, transparent)" stroke="var(--scene-lane)" dash="4 3" />
            </Hoverable>
          )}
          {info.isolated && <WorldLine points={[[FENCE_C, 1.0], [FENCE_C, 6.2]]} stroke="var(--gov-base)" width={2} dash="6 4" />}
          <StandingBot c={USER_AT[0]} r={USER_AT[1]} kind="worker" hover={{ objectId: "worker-bot", factory: "USER CODE", real: "Your notebook or job code", description: info.isolated ? "Isolated from the engine and from other users" : "Runs in the same JVM as the engine" }} />
          {EXECUTORS.map(([c, r], i) => (
            <StandingBot key={i} c={c} r={r} hover={{ objectId: "reader-bot", factory: `EXECUTOR ${i + 1}`, real: "Executor on the compute", description: "Reads the files with the pass" }} />
          ))}
          {filtered && !handedOff && <FilterScreen c={FILTER_AT.c} r0={FILTER_AT.r0} r1={FILTER_AT.r1} slots={ROWS.length} open={ROWS} />}
          {handedOff && <FilterScreen c={SERVERLESS_FILTER.c} r0={SERVERLESS_FILTER.r0} r1={SERVERLESS_FILTER.r1} slots={4} open={ROWS.slice(0, 4)} />}
          <Walker keys={PASS_KEYS}>
            <EscortPass progress={progress} path={TABLE_PATH} mode="READ" />
          </Walker>
          {handedOff && (
            <Walker keys={HOP}>
              <QueryToken />
              <UserPuck c={-0.85} r={0} h={0.55} initials={CHRIS.initials} name={CHRIS.name} email={CHRIS.email} scale={0.8} />
            </Walker>
          )}
          {back && <ResultTray c={USER_AT[0] + 0.2} r={5.3} fill={filtered ? 0.4 : 1} />}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { mode, table, filtered, info } = useMode();
  const set = useAccess((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { mode?: Mode; table?: TableKind } = {}) => {
    const next = { mode, table, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ mode: "dedicated", table: "filtered" });
    schedule(() => restart({ mode: "standard", table: "filtered" }), T.end + 600);
  };
  return (
    <>
      <MiniOverlay label="Filter runs on" value={filtered ? (info.filterAt === "compute" ? "the compute" : "serverless") : "not needed"} />
      <ControlsOverlay>
        <ControlSegmented<Mode> label="Access mode" value={mode} onChange={(v) => restart({ mode: v })} options={MODE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
        <ControlSegmented<TableKind> label="The table" value={table} onChange={(v) => restart({ table: v })} options={[{ value: "plain", label: "Plain" }, { value: "filtered", label: "Row filter" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, info, filtered, handedOff } = useMode();
  const back = usePassed([T.back + 600]) > 0;
  const facts: Fact[] = [
    { id: "mode", label: "Compute", value: mode === "standard" ? "Standard" : mode === "dedicated" ? "Dedicated" : "Serverless", sub: mode === "dedicated" ? "one user or group" : mode === "standard" ? "shared by many users" : "managed by Databricks" },
    { id: "code", label: "User code", value: info.isolated ? "Isolated" : "Shares the engine", sub: info.isolated ? "Lakeguard keeps it apart" : "classic Spark architecture" },
    { id: "filter", label: "Row filter runs", value: !filtered ? "Not needed" : handedOff ? "On serverless" : "In the compute", sub: !filtered ? "a plain table is read where the query runs" : handedOff ? "dedicated hands the query over" : "inside the isolated compute" },
    { id: "check", label: "Privilege check", value: "Unity Catalog", sub: "the same in every mode", live: !back },
  ];
  const l = PANELS[8].log;
  const log = useTimedLog("s8", [
    { at: 300, line: l[0] },
    { at: T.pass, line: l[1] },
    { at: handedOff ? T.hop : filtered ? T.filtered - 800 : undefined, line: handedOff ? "● Dedicated compute hands the query to serverless to filter" : "● Row filter applied inside the isolated compute" },
    { at: T.back + 600, line: filtered ? "✓ Filtered rows returned" : l[2] },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Compute",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "check", label: "Office checks", at: 0 },
      { id: "pass", label: "Pass out", at: T.pass },
      { id: "read", label: "Read", at: T.read },
      { id: "result", label: "Result", at: T.back },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["security-office", "filter-screen", "reader-bot", "worker-bot", "escort-pass"]), context: [] },
  realNames: REAL_NAMES[8],
};
