"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { useStateAt } from "../security-office";
import { FIRST_NAME, GROUP, passIndices, ROWS, type Who } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Analyst, analystPlates, FilterRule, Lanes, Run, RUN, runEnd, runLog, SsnBar } from "./scene";
import { useRcs } from "./store";
import { BAY, SCREEN, ssnColumn, ST } from "./world";

/* Step 1 · Setup — Sam (west-sales) and Dana (hr-staff) run the same query on the same table and get different results. */

const T = { sam: 300, dana: 3000, end: 6200 } as const;

type Runs = ReadonlyArray<readonly [Who, number]>;

function useRuns(): Runs {
  const runs = useRcs((s) => s.runs);
  return runs === "both"
    ? [
        ["west", T.sam],
        ["hr", T.dana],
      ]
    : [[runs, T.sam]];
}

function Scene() {
  const list = useRuns();
  const who = list.map(([w]) => w);
  // The one screen and bar serve whoever's token has just reached the table.
  const viewer = useStateAt<Who>(
    list.slice(1).map(([w, t]) => [t + RUN.token, w] as const),
    list[0][0],
  );
  const items: PlateItem[] = [
    ...analystPlates(who),
    { id: "screen", at: [SCREEN.c, SCREEN.r0, 1.0], dx: 14, dy: -58, factory: ["FILTER SCREEN", "KEEPS ROWS BACK"], technical: ["row filter", "region_filter"] },
    { id: "bar", at: [ssnColumn.c0 + 0.85, ssnColumn.r0, 0.2], dx: -60, dy: -72, factory: ["REDACTION BAR", "COVERS THE SSN"], technical: ["column mask", "mask_ssn"] },
    { id: "bay", at: [BAY.c0 + 0.3, BAY.r0 + 3.8, 0.2], dx: -150, dy: -30, factory: ["8 ROWS", "ILLUSTRATIVE"], technical: ["contoso.hr.employees", "8 rows · illustrative"] },
  ];
  return (
    <>
      <World>
        <Lanes who={who} />
        {who.map((w) => (
          <Analyst key={w} who={w} />
        ))}
        {list.map(([w, t]) => (
          <Run key={w} who={w} t0={t} filter mask />
        ))}
        <FilterRule viewer={viewer} />
        <SsnBar viewer={viewer} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const runs = useRcs((s) => s.runs);
  const set = useRcs((s) => s.set);
  const restart = (next: "both" | Who) => {
    player.reset();
    set({ runs: next });
    player.play();
  };
  const showMe = () => {
    restart("west");
    schedule(() => restart("hr"), 3000);
    schedule(() => restart("both"), 6200);
  };
  const west = passIndices("west", true).length;
  const hr = passIndices("hr", true).length;
  const value = runs === "both" ? `Sam ${west} · Dana ${hr}` : runs === "west" ? `Sam ${west} of ${ROWS}` : `Dana ${hr} of ${ROWS}`;
  return (
    <>
      <MiniOverlay label="Rows returned" value={value} />
      <ControlsOverlay>
        <ControlSegmented<"both" | Who>
          label="Who runs the query"
          value={runs}
          onChange={restart}
          options={[
            { value: "both", label: "Both" },
            { value: "west", label: "West sales" },
            { value: "hr", label: "HR" },
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const list = useRuns();
  const rows = list.flatMap(([w, t]) => runLog(w, t, true, true, true));
  const log = useTimedLog("s1", rows);
  const facts: Fact[] = [
    { id: "west", label: `${FIRST_NAME.west} · ${GROUP.west}`, value: `${passIndices("west", true).length} of ${ROWS} rows`, sub: "ssn masked" },
    { id: "hr", label: `${FIRST_NAME.hr} · ${GROUP.hr}`, value: `${passIndices("hr", true).length} of ${ROWS} rows`, sub: "ssn visible" },
    { id: "query", label: "The query both ran", value: "SELECT *", sub: "FROM contoso.hr.employees" },
    { id: "rules", label: "Rules on the table", value: 2, sub: "a row filter and a column mask" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Employees",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "query", label: "Query", at: 0 },
      { id: "rows", label: "Rows out", at: runEnd(T.sam, 3) - 800 },
      { id: "dana", label: "HR runs it", at: T.dana },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["id-card", "table-bay", "filter-screen", "redaction-bar", "query-token"]), context: [] },
  realNames: REAL_NAMES[1],
};
