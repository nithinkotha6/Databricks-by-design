"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DROP_MASK, FIRST_NAME, GROUP, MASK_FN, ROWS, SET_MASK, ssnHidden, type Who } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Analyst, analystPlates, Cabinets, CodeCard, Lanes, Run, runLog, SsnBar } from "./scene";
import { useRcs } from "./store";
import { CABINET, ssnColumn, ST_ONE } from "./world";

/* Step 3 · Mechanism — Column masks: a function applied to every value in a column. The redaction bar covers the ssn cells for readers outside hr-staff. */

const T = { run: 300, end: 3600 } as const;

function Scene() {
  const who = useRcs((s) => s.who3);
  const mask = useRcs((s) => s.maskOn);
  const lines = [...MASK_FN, "", ...(mask ? SET_MASK : DROP_MASK)];
  const items: PlateItem[] = [
    ...analystPlates([who]),
    mask
      ? { id: "bar", at: [ssnColumn.c0 + 0.85, ssnColumn.r1, 0.2], dx: -120, dy: 84, factory: ["REDACTION BAR", "COVERS THE SSN"], technical: ["column mask", "ALTER COLUMN ssn SET MASK"] }
      : { id: "dropped", at: [ssnColumn.c0 + 0.85, ssnColumn.r1, 0.2], dx: -120, dy: 84, factory: ["BAR REMOVED", "SSN SHOWS"], technical: ["DROP MASK", "real values returned"] },
    ...(mask ? [{ id: "cabinet", at: [CABINET.mask[0], CABINET.mask[1], 1.0], dx: -190, dy: -52, factory: ["FUNCTION CABINET", "THE MASK'S SQL"], technical: ["mask_ssn", "contoso.hr.mask_ssn"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Lanes who={[who]} />
        <Analyst who={who} />
        <Run key={`${who}${mask}`} who={who} t0={T.run} filter={false} mask={mask} />
        {mask && <SsnBar viewer={who} />}
        <Cabinets mask={mask} />
      </World>
      <AnchoredPlates station={ST_ONE} items={items} />
      <Screen>
        <CodeCard x={624} y={164} w={300} title={["THE MASK · A SQL FUNCTION", "SQL · contoso.hr.mask_ssn"]} lines={lines} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const who = useRcs((s) => s.who3);
  const mask = useRcs((s) => s.maskOn);
  const set = useRcs((s) => s.set);
  const restart = (patch: { who3?: Who; maskOn?: boolean }) => {
    const next = { who3: who, maskOn: mask, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ who3: "west", maskOn: true });
    schedule(() => restart({ who3: "hr", maskOn: true }), 3400);
    schedule(() => restart({ who3: "west", maskOn: false }), 6800);
  };
  return (
    <>
      <MiniOverlay label="ssn column" value={ssnHidden(who, mask) ? "masked" : "real values"} />
      <ControlsOverlay>
        <ControlSegmented<Who>
          label="Who runs the query"
          value={who}
          onChange={(v) => restart({ who3: v })}
          options={[
            { value: "west", label: "West sales" },
            { value: "hr", label: "HR" },
          ]}
        />
        <ControlSegmented<"on" | "off">
          label="Column mask on ssn"
          value={mask ? "on" : "off"}
          onChange={(v) => restart({ maskOn: v === "on" })}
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
  const who = useRcs((s) => s.who3);
  const mask = useRcs((s) => s.maskOn);
  const hidden = ssnHidden(who, mask);
  const log = useTimedLog("s3", [
    { at: 1, line: mask ? "● Column mask attached: mask_ssn on ssn" : "▲ Column mask dropped: no function is applied" },
    ...runLog(who, T.run, false, mask, true),
  ]);
  const facts: Fact[] = [
    { id: "who", label: "Reader", value: FIRST_NAME[who], sub: GROUP[who] },
    { id: "rows", label: "Rows returned", value: `${ROWS} of ${ROWS}`, sub: "no row filter in this step" },
    { id: "ssn", label: "ssn values", value: hidden ? "***-**-****" : "real values", sub: hidden ? "the function returned the stand-in" : mask ? "hr-staff gets the real value" : "no mask on the column" },
    { id: "mask", label: "Column mask", value: mask ? "Attached" : "Dropped", sub: mask ? "one per column" : "ALTER COLUMN ... DROP MASK" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST_ONE,
  zone: "Column mask",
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
  legend: { focal: legendFromDictionary(["redaction-bar", "function-cabinet", "id-card", "table-bay"]), context: [] },
  realNames: REAL_NAMES[3],
};
