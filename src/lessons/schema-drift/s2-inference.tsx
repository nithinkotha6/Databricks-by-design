"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DRIFT_FILES, LOCATIONS, MAIN_R, SCHEMA_CARD_AT, STATIONS, usePassedEach, schemaLocationFile } from "../receiving-docks";
import { useRestart } from "./hooks";
import { CARD_AT, FULL, FULL_MS, gateAt, leaveAt, SAMPLE_END, SAMPLE_LIMIT, sampled, fmtN, typesOf, WAITING_LABEL, type Waiting } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Line, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 2 · Mechanism — inference: Auto Loader samples the first deliveries, merges what it sees into one schema, and files it as _schemas/0. */

const ST = STATIONS.template;
const STRINGS = typesOf("json", "default");
const UNKNOWN = STRINGS.map((c) => ({ name: c.name, type: "?" }));
const OPTIONS: Array<{ value: Waiting; label: string }> = (Object.keys(WAITING_LABEL) as Waiting[]).map((w) => ({ value: w, label: WAITING_LABEL[w] }));

function Scene() {
  const waiting = useDrift((s) => s.waiting);
  const [filed] = usePassedEach([CARD_AT]);
  const n = sampled(waiting);
  const items: PlateItem[] = [
    { id: "sample", at: [46.5, MAIN_R, 0.3], dx: -20, dy: -92, factory: [`SAMPLING ${fmtN(n)} OF ${fmtN(Number(waiting))} FILES`], technical: [`first ${SAMPLE_LIMIT.gb} GB or ${fmtN(SAMPLE_LIMIT.files)} files`, "whichever limit is crossed first"] },
    ...(filed
      ? [{ id: "card", at: [...SCHEMA_CARD_AT(0), 0.9] as const, dx: 34, dy: -52, ring: "var(--info-text)", factory: ["SCHEMA CARD v0", "FILED IN _schemas"], technical: ["_schemas/0", "in cloudFiles.schemaLocation"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <Line tpl={{ fields: filed ? STRINGS : UNKNOWN, cards: filed ? 1 : 0 }} />
        {[0, 1, 2].map((k) => (
          <Ride key={k} path={FULL} t0={leaveAt(k)} t1={leaveAt(k) + FULL_MS} name={DRIFT_FILES[k].name} showAfter={false} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const waiting = useDrift((s) => s.waiting);
  const set = useDrift((s) => s.set);
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ waiting: "3" });
    schedule(() => set({ waiting: "1000" }), 1800);
    schedule(() => set({ waiting: "5000" }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Sampled" value={`${fmtN(sampled(waiting))} of ${fmtN(Number(waiting))} files`} />
      <ControlsOverlay>
        <ControlSegmented<Waiting> label="What-if · Files waiting" value={waiting} onChange={(v) => set({ waiting: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const waiting = useDrift((s) => s.waiting);
  const [filed] = usePassedEach([CARD_AT]);
  const n = sampled(waiting);
  const left = Number(waiting) - n;
  const facts: Fact[] = [
    { id: "waiting", label: "Files waiting", value: fmtN(Number(waiting)), sub: "illustrative: the folder at the first run" },
    { id: "sampled", label: "Sampled", value: fmtN(n), unit: n === 1 ? "file" : "files", sub: left > 0 ? `${fmtN(left)} not sampled: a later difference is handled by evolution` : "every waiting file", live: !filed },
    { id: "schema", label: "Schema file", value: filed ? "_schemas/0" : "none yet", sub: filed ? "under cloudFiles.schemaLocation" : "the sample is still being read" },
    { id: "types", label: "Types after inference", value: filed ? "all STRING" : "unknown", sub: "JSON infers every column as a string by default" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: `● cloudFiles.schemaLocation: ${LOCATIONS.schema}` },
    { at: gateAt(0), line: "● Sampling the first deliveries" },
    { at: CARD_AT, line: `✓ Schema v0 written to ${schemaLocationFile(0).split("/").slice(-2).join("/")}` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: SAMPLE_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "sample", label: "Sample", at: 0 },
      { id: "file", label: "File the card", at: CARD_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "schema-card"]), context: [] },
  realNames: REAL_NAMES[2],
};
