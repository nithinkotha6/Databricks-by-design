"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DROP_FILTER, FILTER_FN, FIRST_NAME, GROUP, passIndices, ROWS, SET_FILTER, type Who } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Analyst, analystPlates, Cabinets, CodeCard, FilterRule, Lanes, Run, runLog } from "./scene";
import { useRcs } from "./store";
import { CABINET, SCREEN, ST_ONE } from "./world";

/* Step 2 · Mechanism — Row filters: a SQL function injected as a predicate. The filter screen passes the rows the function keeps. */

const T = { run: 300, end: 3200 } as const;

function Scene() {
  const who = useRcs((s) => s.who2);
  const filter = useRcs((s) => s.filterOn);
  const lines = [...FILTER_FN, "", ...(filter ? SET_FILTER : DROP_FILTER)];
  const items: PlateItem[] = [
    ...analystPlates([who]),
    filter
      ? { id: "screen", at: [SCREEN.c, SCREEN.r1, 0.5], dx: -150, dy: 78, factory: ["FILTER SCREEN", "ONE SLOT PER ROW"], technical: ["row filter", "ON (region)"] }
      : { id: "dropped", at: [SCREEN.c, SCREEN.r1, 0.2], dx: -150, dy: 78, factory: ["SCREEN REMOVED", "EVERY ROW LEAVES"], technical: ["DROP ROW FILTER", "no predicate added"] },
    ...(filter ? [{ id: "cabinet", at: [CABINET.filter[0], CABINET.filter[1], 1.0], dx: -170, dy: -36, factory: ["FUNCTION CABINET", "THE FILTER'S SQL"], technical: ["region_filter", "contoso.hr.region_filter"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Lanes who={[who]} />
        <Analyst who={who} />
        <Run key={`${who}${filter}`} who={who} t0={T.run} filter={filter} mask={false} />
        {filter && <FilterRule viewer={who} />}
        <Cabinets filter={filter} />
      </World>
      <AnchoredPlates station={ST_ONE} items={items} />
      <Screen>
        <CodeCard x={624} y={164} w={300} title={["THE FILTER RULE · A SQL FUNCTION", "SQL · contoso.hr.region_filter"]} lines={lines} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const who = useRcs((s) => s.who2);
  const filter = useRcs((s) => s.filterOn);
  const set = useRcs((s) => s.set);
  const restart = (patch: { who2?: Who; filterOn?: boolean }) => {
    const next = { who2: who, filterOn: filter, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ who2: "west", filterOn: true });
    schedule(() => restart({ who2: "hr", filterOn: true }), 3000);
    schedule(() => restart({ who2: "west", filterOn: false }), 6000);
  };
  const n = passIndices(who, filter).length;
  return (
    <>
      <MiniOverlay label="Rows returned" value={`${n} of ${ROWS}`} />
      <ControlsOverlay>
        <ControlSegmented<Who>
          label="Who runs the query"
          value={who}
          onChange={(v) => restart({ who2: v })}
          options={[
            { value: "west", label: "West sales" },
            { value: "hr", label: "HR" },
          ]}
        />
        <ControlSegmented<"on" | "off">
          label="Row filter on the table"
          value={filter ? "on" : "off"}
          onChange={(v) => restart({ filterOn: v === "on" })}
          options={[
            { value: "on", label: "Attached" },
            { value: "off", label: "Dropped" },
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const who = useRcs((s) => s.who2);
  const filter = useRcs((s) => s.filterOn);
  const n = passIndices(who, filter).length;
  const log = useTimedLog("s2", [
    { at: 1, line: filter ? "● Row filter attached: region_filter ON (region)" : "▲ Row filter dropped: no predicate is added" },
    ...runLog(who, T.run, filter, false, false),
  ]);
  const facts: Fact[] = [
    { id: "who", label: "Reader", value: FIRST_NAME[who], sub: GROUP[who] },
    { id: "kept", label: "Rows returned", value: `${n} of ${ROWS}`, sub: filter ? "the function returned true for them" : "no filter: every row" },
    { id: "held", label: "Rows kept back", value: ROWS - n, sub: n < ROWS ? "the function returned false" : "none" },
    { id: "filter", label: "Row filter", value: filter ? "Attached" : "Dropped", sub: filter ? "one per table" : "ALTER TABLE ... DROP ROW FILTER" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST_ONE,
  zone: "Row filter",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "query", label: "Query", at: 0 },
      { id: "rows", label: "Rows out", at: 1100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["filter-screen", "function-cabinet", "id-card", "query-token"]), context: [] },
  realNames: REAL_NAMES[2],
};
