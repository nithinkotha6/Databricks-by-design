"use client";

import { useMemo } from "react";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { EscortPass, TurnstileGate, useStateAt, usePassedEach, type LampState } from "../security-office";
import { PASS, TABLE, TABLE_PATH, TABLE_TAIL, type By } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Actor, Check, route, useFollow } from "./parts";
import { useAccess } from "./store";
import { GOLD_CRATES, LAKESIDE, LOT_GAP, STOP, USER_AT } from "./world";

/* Step 7 · Break it — a notebook reads the table's raw abfss:// path: no pass, so the path check refuses. By table name the office issues a pass and the same notebook gets through. */

const ST = LAKESIDE;
const SPEED = 4.5;
const GO = 600;
const FRONT = LOT_GAP[0] + 0.75;
const COMMON: ReadonlyArray<readonly [number, number]> = [USER_AT, [USER_AT[0], 6.9], STOP.corner, STOP.yardGate, STOP.j1, [FRONT, LOT_GAP[1]]];
const NOTEBOOK = { objectId: "reader-bot", factory: "NOTEBOOK", real: "A notebook cell running on the compute", description: "Reads data with whatever it was given" } as const;

function useRun() {
  const by = useAccess((s) => s.by);
  return useMemo(() => {
    const toGate = route(GO, SPEED, COMMON, 0);
    const spot: readonly [number, number] = [GOLD_CRATES[0][0], GOLD_CRATES[0][1] - 1.05];
    const inside = route(toGate.end + 900, SPEED, [[FRONT, LOT_GAP[1]], [LOT_GAP[0] - 1.6, LOT_GAP[1] + 0.1], spot], 0);
    const keys = by === "path" ? toGate.keys : [...toGate.keys, ...inside.keys];
    const verdictAt = toGate.end + 300;
    return { by, keys, verdictAt, readAt: inside.end + 200, end: (by === "path" ? verdictAt : inside.end + 200) + 2600 };
  }, [by]);
}

function Scene() {
  const { by, keys, verdictAt, readAt } = useRun();
  const live = useFollow((t) => 0.9 - t / PASS.life);
  const lamp = useStateAt<LampState>([[verdictAt, by === "path" ? "denied" : "open"]], "off");
  const [verdict, read] = usePassedEach([verdictAt, readAt]);
  const lights = [[verdictAt, by === "path" ? "crimson" : "green"]] as const;
  const items: PlateItem[] = [
    { id: "cell", at: [USER_AT[0], USER_AT[1], 0.9], dx: -190, dy: -30, factory: ["NOTEBOOK CELL", by === "path" ? "READS THE RAW PATH" : "READS BY TABLE NAME"], technical: [by === "path" ? "spark.read.load(\"abfss://uc-managed@…\")" : `spark.table("${TABLE}")`, by === "path" ? "illustrative path" : "the office issues a pass"] },
    ...(verdict
      ? [
          by === "path"
            ? ({ id: "v", at: [LOT_GAP[0], LOT_GAP[1], 2.0] as const, dx: 30, dy: -64, ring: "var(--danger-text)", factory: ["NO PASS: DENIED"], technical: ["direct storage access is not", "supported for managed tables"] } satisfies PlateItem)
            : ({ id: "v", at: [LOT_GAP[0], LOT_GAP[1], 2.0] as const, dx: 30, dy: -64, ring: "var(--success-text)", factory: ["PASS HELD: ALLOWED"], technical: ["short-lived, one folder"] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <g key={by}>
          <TurnstileGate c={LOT_GAP[0]} r={LOT_GAP[1]} lamp={lamp} label="PATH CHECK" hover={{ factory: "PATH CHECK", real: "Unity Catalog path check", description: lamp === "denied" ? "No pass and no external-location grant: the arm stays down" : "A pass for this folder: the arm lifts" }} />
          {by === "name" && read && <Check c={GOLD_CRATES[0][0]} r={GOLD_CRATES[0][1]} h={1.2} at={readAt} />}
          <Actor keys={keys} lights={lights} hover={NOTEBOOK}>
            {by === "name" && <EscortPass h={1.05} progress={live} path={TABLE_PATH} mode="READ" />}
          </Actor>
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { by, verdictAt, end } = useRun();
  const set = useAccess((s) => s.set);
  const [verdict] = usePassedEach([verdictAt]);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: By) => {
    player.reset();
    set({ by: next });
    player.play();
  };
  const showMe = () => {
    restart("path");
    schedule(() => restart("name"), end + 500);
  };
  return (
    <>
      <MiniOverlay label="Read" value={verdict ? (by === "path" ? "denied" : "through") : "on the way"} />
      <ControlsOverlay>
        <ControlSegmented<By> label="Read by" value={by} onChange={restart} options={[{ value: "path", label: "Raw path" }, { value: "name", label: "Table name" }]} />
        <ControlButton onClick={() => restart(by)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { by, verdictAt, readAt } = useRun();
  const [verdict, read] = usePassedEach([verdictAt, readAt]);
  const facts: Fact[] = [
    { id: "by", label: "Read by", value: by === "path" ? "Raw abfss:// path" : "Table name", sub: by === "path" ? "illustrative path" : TABLE },
    { id: "pass", label: "Pass in hand", value: by === "path" ? "None" : "1 folder", sub: by === "path" ? "the notebook was given no key" : TABLE_TAIL },
    { id: "result", label: "Result", value: verdict ? (by === "path" ? "Denied" : read ? "Read" : "Through the path check") : "—", sub: verdict ? (by === "path" ? "path check refuses" : "the pass opens the folder") : "walking…", live: !verdict, better: "none" },
    { id: "keys", label: "Storage keys on compute", value: 0, sub: "nothing to find in a notebook" },
  ];
  const l = PANELS[7].log;
  const log = useTimedLog("s7", [
    { at: 300, line: by === "path" ? l[0] : "● Notebook reads by table name" },
    { at: by === "path" ? verdictAt : undefined, line: l[1] },
    { at: by === "name" ? verdictAt : undefined, line: l[2] },
    { at: by === "name" ? readAt : undefined, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: 10000,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "go", label: "Notebook goes", at: GO },
      { id: "gate", label: "Path check", at: 4400 },
      { id: "end", label: "Outcome", at: 5300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "turnstile-gate", "escort-pass", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[7],
};
