"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { useSim, usePassed } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { ACTIONS, EventRoll, EVENT_LOG_NOTE, PRINTER_AT, SILVER_ID, UpdateStrip, type ExpectAction } from "../pipeline-line";
import { INSPECT_QUERY, INSPECT_RULE, inspectLog, prettyDetails, type InspectLog } from "./model";
import { CodeCard } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useExp } from "./store";
import { PANEL_STATION } from "./world";

/* Step 5 · Inspect: the data-quality counts in the event log. The shape is from the Azure Databricks docs; the values are placeholders. */

const ST = PANEL_STATION;
const T = { first: 300, gap: 450, inspect: 2700, end: 3000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const ACTION_OPTIONS: { value: ExpectAction; label: string }[] = [
  { value: "warn", label: "Warn" },
  { value: "drop", label: "Drop" },
  { value: "fail", label: "Fail" },
];
const times = (n: number) => Array.from({ length: n }, (_, i) => T.first + i * T.gap);

const PLACEHOLDER = "Placeholder values";

function Block({ text }: { text: string }) {
  return <pre className="overflow-x-auto rounded-2 border border-border-subtle bg-surface-sunk p-3 type-mono-xs text-text-primary">{text}</pre>;
}

function RowTab({ log }: { log: InspectLog }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        The <span className="font-mono text-text-primary">details</span> column of the {log.error ? "failed" : "completed"} <span className="font-mono text-text-primary">flow_progress</span> row for {SILVER_ID} ({EVENT_LOG_NOTE}).
      </p>
      <Block text={prettyDetails(log.focus)} />
      {log.error && (
        <>
          <p className="type-body-s text-text-secondary">The error column of the row, in the shape of the docs example (the values come from the violating row):</p>
          <Block text={log.error} />
        </>
      )}
    </div>
  );
}

function MetricsTab({ log }: { log: InspectLog }) {
  const m = log.metrics;
  if (!m)
    return (
      <p className="type-body-s text-text-secondary">
        No data-quality metrics are recorded when an expectation fails the update. The update fails and the table update is rolled back ({EVENT_LOG_NOTE}).
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        {PLACEHOLDER}: the counts from <span className="font-mono text-text-primary">data_quality</span> for {SILVER_ID} ({EVENT_LOG_NOTE}).
      </p>
      <table className="w-full type-mono-xs text-text-primary">
        <thead className="text-left text-text-secondary">
          <tr>
            <th className="py-1 pr-3">name</th>
            <th className="py-1 pr-3">passed_records</th>
            <th className="py-1 pr-3">failed_records</th>
            <th className="py-1">dropped_records</th>
          </tr>
        </thead>
        <tbody>
          {m.expectations.map((e) => (
            <tr key={e.name} className={cn("border-t border-border-subtle")}>
              <td className="py-1 pr-3">{e.name}</td>
              <td className="py-1 pr-3">{e.passed_records}</td>
              <td className="py-1 pr-3">{e.failed_records}</td>
              <td className="py-1">{m.dropped_records}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QueryTab() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">Built from the documented JSON paths. The docs query a view called <span className="font-mono text-text-primary">event_log_raw</span> that they show how to create.</p>
      <Block text={INSPECT_QUERY} />
    </div>
  );
}

function useLog() {
  const action = useExp((s) => s.action);
  return { action, log: inspectLog(action) };
}

function Scene() {
  const { log } = useLog();
  const printed = usePassed(times(log.rows.length));
  const phase = printed >= log.rows.length ? (log.error ? "failed" : "completed") : "running";
  const m = log.metrics;
  const items: PlateItem[] = [{ id: "roll", at: [PRINTER_AT[0], PRINTER_AT[1], 0.2], dx: 24, dy: 40, factory: ["EVENT ROLL"], technical: ["Pipeline event log"] }];
  return (
    <>
      <World>
        <EventRoll rows={log.rows} progress={printed / log.rows.length} caption={EVENT_LOG_NOTE} width={360} dx={120} dy={-20} />
        <UpdateStrip phase={phase} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 440, 380, 540]}>
          <CodeCard
            title="WHAT THE GATE COUNTED"
            technicalTitle="data_quality"
            lines={m ? [`${INSPECT_RULE.name}: passed ${m.expectations[0].passed_records}, failed ${m.expectations[0].failed_records}`, `dropped_records: ${m.dropped_records}`] : ["No metrics recorded: the update failed."]}
          />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { action, log } = useLog();
  const set = useExp((s) => s.set);
  const schedule = useSchedule();
  const restart = (next: ExpectAction) => {
    player.reset();
    set({ action: next });
    player.play();
  };
  const showMe = () => {
    open();
    restart("warn");
    schedule(() => restart("drop"), T.end + 1200);
    schedule(() => restart("fail"), 2 * (T.end + 1200));
  };
  return (
    <>
      <MiniOverlay label="Dropped records" value={log.metrics ? String(log.metrics.dropped_records) : "not recorded"} />
      <ControlsOverlay>
        <ControlSegmented<ExpectAction> label="Action on the rule" value={action} onChange={restart} options={ACTION_OPTIONS} />
        <ControlButton onClick={open}>Open the event log</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EVENT LOG"
        tabs={[
          { id: "row", label: "Event row", content: <RowTab log={log} /> },
          { id: "metrics", label: "Metrics", content: <MetricsTab log={log} /> },
          { id: "query", label: "Query", content: <QueryTab /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const { action, log } = useLog();
  const m = log.metrics;
  const e = m?.expectations[0];
  const facts: Fact[] = [
    { id: "rule", label: "Expectation", value: INSPECT_RULE.name, sub: `${INSPECT_RULE.expr}, on ${ACTIONS[action].label.toLowerCase()}` },
    { id: "passed", label: "passed_records", value: e ? e.passed_records : "none", sub: e ? "placeholder value" : "no metrics when the update fails" },
    { id: "failed", label: "failed_records", value: e ? e.failed_records : "none", sub: e ? "placeholder value" : "no metrics when the update fails" },
    { id: "dropped", label: "dropped_records", value: m ? m.dropped_records : "none", sub: m ? "placeholder value" : "no metrics when the update fails" },
  ];
  const lines = log.rows.map((r, i) => ({ at: T.first + i * T.gap, line: `${r.tone === "error" ? "✕" : r.tone === "ok" ? "✓" : "●"} ${r.text.slice(9)}` }));
  const logRows = useTimedLog("s5", lines);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={logRows} action={<InspectCard label="Open the event log" onOpen={open} />} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Control panel",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "printed", label: "Events printed", at: T.first },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["event-roll", "update-strip", "qc-gate"]), context: [] },
  realNames: REAL_NAMES[5],
};
