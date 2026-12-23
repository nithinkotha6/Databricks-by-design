"use client";

import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { ResultTray } from "../parquet/crate";
import { Mover, ORDERS_FILES, QUEUE_C, QUEUE_R0, QueryToken, ServiceCounter, STATIONS, fmtBytes, type LanePath } from "../service-counter";
import { PANELS, REAL_NAMES } from "./panels";
import { useWa } from "./store";
import { YARD_CRATES, useRestart } from "./stage";

/* Step 1 · Setup: a warehouse is not a database server. Questions go in, answers come out, files are read from the yard; stop the warehouse and every file is still there. */

const ST = STATIONS.duel;
const ASK = [500, 2900, 5300] as const;
const T = { end: 8600 } as const;
const FILES = ORDERS_FILES.length;
const FROM_YARD = [3, 5, 9] as const;

const arrive = (): LanePath => [[QUEUE_C, 13.4, 0.5], [QUEUE_C, QUEUE_R0 + 0.3, 0.5], [QUEUE_C, 6.7, 0.5]];
const answer = (): LanePath => [[20.7, 6.6, 0.4], [20.7, 13.4, 0.4]];
const fetchFile = (k: number): LanePath => {
  const [c, r] = YARD_CRATES[k];
  return [[c, r, 0.1], [5.3, 8.5, 0.1], [13.4, 8.5, 0.1], [13.4, 5, 0.1], [14.7, 5, 0.1]];
};

function Scene() {
  const running = useWa((s) => s.running);
  const items: PlateItem[] = [
    { id: "counter", at: [19, 4.4, 2.3], dx: -40, dy: -64, factory: ["SQL WAREHOUSE", "COMPUTE ONLY"], technical: ["SQL warehouse", "holds no tables"] },
    { id: "yard", at: [5.2, 5, 0.9], dx: -30, dy: -70, factory: ["THE DATA STAYS HERE", `${FILES} FILES`], technical: ["contoso.silver.orders", `${FILES} Delta files in contosolake`] },
  ];
  return (
    <>
      <World>
        <ServiceCounter state={running ? "running" : "stopped"} windows={3} />
        {running &&
          ASK.map((a, i) => (
            <g key={a}>
              <Mover path={arrive()} t0={a} t1={a + 1400} showAfter={false}>
                <QueryToken />
              </Mover>
              <Mover path={fetchFile(FROM_YARD[i])} t0={a + 1400} t1={a + 2500} showAfter={false}>
                <Crate c={0} r={0} layer="silver" size={0.45} />
              </Mover>
              <Mover path={answer()} t0={a + 2500} t1={a + 3500} showAfter={false}>
                <ResultTray c={0} r={0} />
              </Mover>
            </g>
          ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const running = useWa((s) => s.running);
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ running: true });
    schedule(() => restart({ running: false }), 6500);
  };
  return (
    <>
      <MiniOverlay label="Files in the yard" value={`${FILES} of ${FILES}`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Warehouse"
          value={running ? "on" : "off"}
          onChange={(v) => restart({ running: v === "on" })}
          options={[
            { value: "on", label: "Running" },
            { value: "off", label: "Stopped" },
          ]}
        />
        <ControlButton onClick={() => restart({ running: true })}>Ask a question</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const running = useWa((s) => s.running);
  const facts: Fact[] = [
    { id: "state", label: "Warehouse", value: running ? "Running" : "Stopped", sub: running ? "windows open, queries served" : "shutters down" },
    { id: "held", label: "Data held by the warehouse", value: "None", sub: "it reads files, it does not keep them" },
    { id: "files", label: "Files in the yard", value: `${FILES} of ${FILES}`, sub: `contoso.silver.orders, about ${fmtBytes(ORDERS_FILES[0].bytes)} each` },
    { id: "where", label: "Where the table lives", value: "contosolake", sub: "ADLS Gen2, Delta format" },
  ];
  const l = PANELS[1].log;
  const log = useTimedLog("s1", running ? [{ at: ASK[0], line: l[0] }, { at: ASK[0] + 1400, line: l[1] }, { at: ASK[0] + 2500, line: l[2] }, { at: T.end - 100, line: l[3] }] : [{ at: 1, line: "▲ The warehouse is stopped: the shutters are down" }, { at: 2, line: l[3] }]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Counter",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "Question", at: ASK[0] },
      { id: "read", label: "Files read", at: ASK[0] + 1400 },
      { id: "answer", label: "Answer", at: ASK[0] + 2500 },
      { id: "end", label: "Done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "storage-yard", "crate", "query-token", "result-tray"]), context: [] },
  realNames: REAL_NAMES[1],
};
