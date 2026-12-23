"use client";

import { Fragment } from "react";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Mover, NODES, PUCK_H, SERVICE_PRINCIPAL } from "../security-office";
import { lineageLine, SOURCE_NOTE, TABLE_ROWS } from "./data";
import { centerOf, Draw, Ring, RunToken, segPoints, SEGMENTS, ST, useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage, type Ran } from "./store";
import { TapeBoard } from "./tape";

/* Step 2 · Mechanism — lineage is captured at runtime, not declared: the job runs, and every read and write draws one thread and prints one row. */

const T = { job: 600, end: 7800 } as const;
/** When each thread of the orders path draws in (the token walks it), keyed by segment. */
const WINDOW: Record<string, readonly [number, number]> = { "0a": [1100, 1800], "0b": [1800, 2500], "1a": [3000, 3700], "1b": [3700, 4400], "2": [4900, 5600], "3": [6100, 6800] };
/** When each link's row prints on the board (index = edge). */
const ROW_AT = [2500, 4400, 5600, 6800] as const;
const SEGS = SEGMENTS.filter((s) => s.edge <= 3);

const lastEdge = (ran: Ran) => (ran === "notebook" ? 0 : 3);

function useRun() {
  const ran = useLineage((s) => s.ran);
  const times = ROW_AT.slice(0, lastEdge(ran) + 1);
  const links = usePassed(times);
  return { ran, times, links, total: times.length };
}

function Scene() {
  const { ran, links } = useRun();
  const segs = SEGS.filter((s) => s.edge <= lastEdge(ran));
  const started = usePassed([T.job]) > 0;
  const rows = TABLE_ROWS.slice(0, links)
    .reverse()
    .map((r) => ({ id: r.id, text: lineageLine(r) }));
  const items: PlateItem[] = [
    { id: "job", at: centerOf("job_nightly_etl"), dx: -100, dy: -30, factory: ["NIGHTLY JOB"], technical: ["job: nightly_etl"] },
    { id: "row", at: centerOf("t_bronze_orders"), dx: -10, dy: -44, factory: ["NOBODY DRAWS THIS"], technical: ["recorded at runtime"] },
  ];
  return (
    <>
      <World>
        {started && <Ring f={NODES.job_nightly_etl.f} at={T.job} />}
        {segs.map((s) => {
          const [t0, t1] = WINDOW[s.key];
          const path = segPoints(s).map(([c, r]) => [c, r, PUCK_H] as [number, number, number]);
          return (
            <Fragment key={s.key}>
              <Draw points={segPoints(s)} t0={t0} t1={t1} state="drawn" />
              <Ring f={NODES[s.to].f} at={t1} />
              <Mover path={path} t0={t0} t1={t1} showAfter={false}>
                <RunToken />
              </Mover>
            </Fragment>
          );
        })}
        <TapeBoard rows={rows} title="system.access.table_lineage" caption="shape from the docs; values are placeholders" max={4} width={360} dx={-120} dy={-145} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "job" ? started : links > 0)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useLineage((s) => s.set);
  const schedule = useSchedule();
  const { ran, times } = useRun();
  const text = useCountText(times, (n) => `${n} links · 0 by hand`);
  // Reset wipes the step's slice, so set the choice after it.
  const run = (v: Ran) => {
    player.reset();
    set({ ran: v });
    player.play();
  };
  const showMe = () => {
    run("notebook");
    schedule(() => run("all"), 4200);
  };
  return (
    <>
      <MiniOverlay label="Links captured" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Ran>
          label="The job runs"
          value={ran}
          onChange={run}
          options={[
            { value: "notebook", label: "Notebook only" },
            { value: "all", label: "Whole job" },
          ]}
        />
        <ControlButton onClick={() => run(ran)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { ran, links, total } = useRun();
  const l = PANELS[2].log;
  const facts: Fact[] = [
    { id: "links", label: "Links captured", value: links, sub: `of ${total} from this run`, live: links < total },
    { id: "hand", label: "Registered by hand", value: 0, sub: "nothing is declared" },
    { id: "rows", label: "system.access.table_lineage rows", value: links, sub: SOURCE_NOTE },
    { id: "job", label: "Job", value: "nightly_etl", sub: `runs as ${SERVICE_PRINCIPAL.name} (illustrative)` },
  ];
  const all = ran === "all";
  const log = useTimedLog("s2", [
    { at: T.job, line: l[0] },
    { at: ROW_AT[0], line: l[1] },
    { at: all ? ROW_AT[1] : undefined, line: l[2] },
    { at: all ? ROW_AT[2] : undefined, line: l[3] },
    { at: all ? ROW_AT[3] : undefined, line: l[4] },
    { at: all ? undefined : ROW_AT[0] + 600, line: "✓ 1 link captured. The rest of the job did not run, so no thread" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Job starts", at: 0 },
      { id: "notebook", label: "Notebook", at: WINDOW["0a"][0] },
      { id: "pipeline", label: "Pipeline", at: WINDOW["1a"][0] },
      { id: "view", label: "View", at: WINDOW["2"][0] },
      { id: "dashboard", label: "Dashboard", at: WINDOW["3"][0] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["lineage-thread", "query-token", "dispatch-ticket", "spec-sheet", "records-board"]), context: [] },
  realNames: REAL_NAMES[2],
};
