"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DRIFT_FILES, LANDING, MAIN_R, STATIONS, usePassedEach, type SourceChange } from "../receiving-docks";
import { useRestart } from "./hooks";
import { gateAt, ODD, STOP_AT, TO_GATE, typesOf, leaveAt } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Line, Normals, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 1 · Setup — sources change without warning: the third parcel does not match the template, so the line holds it at the scan gate. */

const ST = STATIONS.line;
const END = STOP_AT + 2600;
const TYPED = typesOf("json", "hints");
const ODD_FILE = DRIFT_FILES[3];
const TAG: Record<SourceChange, string> = { newColumn: "+ discount_code", wrongType: 'price: "12,50"' };
const WHAT: Record<SourceChange, string> = { newColumn: "A new column: discount_code", wrongType: "A wrong type: price as text" };

function Scene() {
  const change = useDrift((s) => s.change);
  const [held] = usePassedEach([STOP_AT]);
  const items: PlateItem[] = [
    { id: "scenario", at: [43.4, MAIN_R, 0.3], dx: -150, dy: -86, factory: ["QLIK REPLICATE FILES", "ILLUSTRATIVE SCENARIO"], technical: [`${LANDING.feed} change files`, "a SQL Server column changed"] },
    ...(held
      ? [
          {
            id: "held",
            at: [52.5, 5.75, 2.6] as const,
            dx: 70,
            dy: -40,
            ring: "var(--warning-text)",
            factory: ["DOES NOT MATCH THE TEMPLATE"],
            technical: [change === "newColumn" ? "discount_code is not in the schema" : "price is text, the schema says DECIMAL(10,2)"],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <Line belt={!held} tpl={{ fields: TYPED, state: held ? "mismatch" : "matching", flag: held && change === "wrongType" ? "price" : undefined }} />
        <Normals />
        <Ride path={TO_GATE} t0={leaveAt(ODD)} t1={STOP_AT} name={ODD_FILE.name} tag={TAG[change]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const change = useDrift((s) => s.change);
  const restart = useRestart();
  const [held] = usePassedEach([STOP_AT]);
  const other: SourceChange = change === "newColumn" ? "wrongType" : "newColumn";
  return (
    <>
      <MiniOverlay label="Parcel 3" value={held ? "held at the gate" : "on the belt"} />
      <ControlsOverlay>
        <ControlSegmented<SourceChange>
          label="What-if · The source changes"
          value={change}
          onChange={(v) => restart({ change: v })}
          options={[
            { value: "newColumn", label: "New column" },
            { value: "wrongType", label: "Wrong type" },
          ]}
        />
        <ShowMeLink onClick={() => restart({ change: other })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const change = useDrift((s) => s.change);
  const [first, second, held] = usePassedEach([gateAt(0), gateAt(1), STOP_AT]);
  const checked = (first ? 1 : 0) + (second ? 1 : 0);
  const facts: Fact[] = [
    { id: "template", label: "Template", value: "v0", sub: `${TYPED.length} fields: ${TYPED.map((c) => c.name).join(", ")}` },
    { id: "checked", label: "Parcels that matched", value: checked, unit: "of 2", live: !held },
    { id: "change", label: "What changed", value: WHAT[change], sub: "illustrative: the source changed without notice" },
    { id: "line", label: "The line", value: held ? "Held at the gate" : "Running", sub: held ? "a decision is needed: the next steps give the choices" : "scanning each parcel" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: `● Template v0: ${TYPED.map((c) => c.name).join(", ")}` },
    { at: gateAt(0), line: "✓ Parcel 1 matches the template" },
    { at: gateAt(1), line: "✓ Parcel 2 matches the template" },
    { at: STOP_AT, line: change === "newColumn" ? "▲ Parcel 3 has a field the template does not: discount_code" : '▲ Parcel 3: price arrived as text, "12,50"' },
    { at: STOP_AT + 400, line: "⏸ The line holds the parcel at the scan gate" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Line",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "roll", label: "Parcels roll in", at: 0 },
      { id: "scan", label: "Scan", at: gateAt(0) },
      { id: "held", label: "Mismatch", at: STOP_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[1],
};
