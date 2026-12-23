"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import type { AlertState, IncidentId } from "../repair-bay";
import { ErrorLayer, slotFront } from "./common";
import { errorOf, incident, ORDER, QUEUE_ST, SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow } from "./replays";
import { useErr } from "./store";

/* Step 1 · Setup: every error message names a mechanism. Four alerts; the error card shows the real text of the selected one (PERMISSION_DENIED has none to quote). */

const ST = QUEUE_ST;
const ALL: AlertState[] = ["alert", "alert", "alert", "alert"];
const T = { end: 2400 } as const;
const LESSON: Record<IncidentId, string> = { "concurrent-append": "02.03 Delta Concurrency", "schema-mismatch": "07.03 Schema Drift", "stream-update": "06.02 Streaming Checkpoints", "permission-denied": "05.03 Privileges" };
const OPTIONS: Array<{ value: IncidentId; label: string }> = [
  { value: "concurrent-append", label: "Commit" },
  { value: "schema-mismatch", label: "Schema" },
  { value: "stream-update", label: "Stream" },
  { value: "permission-denied", label: "Access" },
];

function Scene() {
  const sel = useErr((s) => s.sel);
  const items: PlateItem[] = ORDER.map((id, i) => ({
    id,
    at: slotFront(i),
    dx: -62,
    dy: 38,
    ring: id === sel ? "var(--focus-ring)" : undefined,
    factory: [SHORT[id].factory],
    technical: [SHORT[id].code],
  }));
  const e = errorOf(sel);
  return (
    <>
      <World>
        <AlertRow states={ALL} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <ErrorLayer
        title={`REAL ERROR · ${SHORT[sel].real}`}
        text={e.text}
        classes={e.classes}
        says={SHORT[sel].mech}
        empty="PERMISSION_DENIED could not be captured here and no message wording is quoted. Read the real text in your own run output."
        footer={e.text ? undefined : "illustrative alert: job, time and table names are invented"}
      />
    </>
  );
}

function Overlays() {
  const sel = useErr((s) => s.sel);
  const set = useErr((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => ORDER.forEach((id, k) => schedule(() => set({ sel: id }), 300 + k * 1500));
  return (
    <>
      <MiniOverlay label="Alerts firing" value="4" />
      <ControlsOverlay>
        <ControlSegmented<IncidentId> label="Read the alert" value={sel} onChange={(v) => set({ sel: v })} options={OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const sel = useErr((s) => s.sel);
  const inc = incident(sel);
  const facts: Fact[] = [
    { id: "alert", label: "Alert", value: `${ORDER.indexOf(sel) + 1} of 4`, sub: `${inc.title} · ${inc.clock} (illustrative)` },
    { id: "class", label: "Error class", value: SHORT[sel].code, sub: inc.job },
    { id: "mech", label: "Mechanism", value: SHORT[sel].factory.toLowerCase(), sub: SHORT[sel].mech },
    { id: "lesson", label: "Explained in", value: LESSON[sel].slice(0, 5), sub: LESSON[sel].slice(6) },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● Four alerts in the incident queue" },
    { at: 1200, line: "● Each one names a mechanism" },
    { at: T.end, line: "✓ Read the class, then the mechanism" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Queue",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "queue", label: "Queue", at: 0 },
      { id: "read", label: "Read", at: 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["alarm-bell", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[1],
};
