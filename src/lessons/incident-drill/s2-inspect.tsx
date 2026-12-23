"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { EventRoll } from "../pipeline-line/parts";
import { STORY } from "../repair-bay";
import { CAPTURED_ERROR, DOC_SHAPE, EVENT_ROWS, ROLL_ROWS, RUN_ATTEMPTS, RUN_TASKS, RUNS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RunCard } from "./parts";
import { useIncident } from "./store";
import { RUN_CARD_AT, ROLL_AT, STRIP_RAISED } from "./world";

/* Step 2 · Inspect: the job run history and the pipeline event log (documented shape, placeholder values) and the real captured error text. Picking the first failure in each lights its station. */

const ST = STRIP_RAISED;
const T = { end: 2600, rows: 400 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

const TH = "bg-surface-sunk px-2 py-1 text-left font-semibold whitespace-nowrap text-text-secondary";
const TR = "cursor-pointer border-t border-border-subtle text-text-primary hover:bg-surface-hover";

function useClues() {
  const found = useIncident((s) => s.found);
  const set = useIncident((s) => s.set);
  const add = (id: string) => set({ found: found.includes(id) ? found : [...found, id], note: null });
  return { found, add, set };
}

function RunHistory() {
  const { found, add, set } = useClues();
  const pick = (first: boolean | undefined) => (first ? add("run-history") : set({ note: "That task never started: it was only waiting for another. Look for the task that failed first." }));
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        Jobs → contoso-nightly → Runs · {DOC_SHAPE}. Pick the first failure of tonight&apos;s run.
      </p>
      <table className="w-full border-collapse type-mono-xs" aria-label="Run history">
        <thead>
          <tr>
            {["Run start", "Status", "Duration"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RUNS.map((r) => (
            <tr key={r.start} className="border-t border-border-subtle text-text-primary">
              <td className="px-2 py-1">{r.start}</td>
              <td className={cn("px-2 py-1", r.status === "Failed" && "font-semibold text-danger-text")}>{r.status}</td>
              <td className="px-2 py-1">{r.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="w-full border-collapse type-mono-xs" aria-label="Tasks of tonight's run">
        <thead>
          <tr>
            {["Task of tonight's run", "Status", "Attempt"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RUN_TASKS.map((t) => (
            <tr key={t.id} tabIndex={0} onClick={() => pick(t.first)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pick(t.first)} aria-selected={t.first && found.includes("run-history")} className={cn(TR, t.first && found.includes("run-history") && "bg-surface-hover ring-2 ring-focus-ring ring-inset")}>
              <td className="px-2 py-1">{t.task}</td>
              <td className={cn("px-2 py-1", t.status === "Failed" && "font-semibold text-danger-text")}>{t.status}</td>
              <td className="px-2 py-1">{t.attempt}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="type-mono-xs text-text-secondary">{RUN_ATTEMPTS.join(" · ")} (illustrative)</p>
    </div>
  );
}

function EventLog() {
  const { found, add, set } = useClues();
  const pick = (first: boolean | undefined, error: boolean) => (first ? add("event-log") : set({ note: error ? "A later error: a consequence of the first. Look for the earliest one." : "A routine row. Look for the first ERROR." }));
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">Pipeline event log · {DOC_SHAPE}. Pick the earliest error.</p>
      <table className="w-full border-collapse type-mono-xs" aria-label="Pipeline event log">
        <thead>
          <tr>
            {["timestamp", "event_type", "level", "message"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {EVENT_ROWS.map((e) => (
            <tr key={e.id} tabIndex={0} onClick={() => pick(e.first, e.level === "ERROR")} onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && pick(e.first, e.level === "ERROR")} aria-selected={e.first && found.includes("event-log")} className={cn(TR, e.first && found.includes("event-log") && "bg-surface-hover ring-2 ring-focus-ring ring-inset")}>
              <td className="px-2 py-1 whitespace-nowrap">{e.time}</td>
              <td className="px-2 py-1 whitespace-nowrap">{e.type}</td>
              <td className={cn("px-2 py-1", e.level === "ERROR" && "font-semibold text-danger-text")}>{e.level}</td>
              <td className="px-2 py-1">{e.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Captured() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">The error of the refused write, as the engine printed it: {CAPTURED_ERROR.provenance}</p>
      <pre className="overflow-auto rounded-2 border border-border-subtle bg-surface-sunk p-3 type-mono-xs whitespace-pre-wrap text-text-primary">{`${CAPTURED_ERROR.errorClass ? `error class: ${CAPTURED_ERROR.errorClass}\n` : ""}${CAPTURED_ERROR.message}`}</pre>
      <p className="type-body-s text-text-primary">The captured fix: {CAPTURED_ERROR.fixLine} ({CAPTURED_ERROR.nullRows.toLocaleString("en-US")} rows in the capture).</p>
    </div>
  );
}

function Scene() {
  const found = useIncident((s) => s.found);
  const printed = usePassed(ROLL_ROWS.map((_, i) => T.rows * (i + 1)));
  const items: PlateItem[] = [
    ...(found.includes("event-log") ? [{ id: "log", at: [8.6, 20.9, 1.6] as const, dx: -150, dy: -210, ring: "var(--danger-text)", factory: ["FIRST FAILURE", `AUTO LOADER STOPPED ${STORY.streamStopped}`], technical: ["flow_progress ERROR", "UNKNOWN_FIELD_EXCEPTION"] }] : []),
    ...(found.includes("run-history") ? [{ id: "run", at: [31.2, 20.4, 0] as const, dx: -30, dy: -110, ring: "var(--danger-text)", factory: ["FIRST FAILURE", "INGEST_LANDING, THEN 4 NEVER STARTED"], technical: ["ingest_landing: Failed", "4 tasks Upstream failed"] }] : []),
  ];
  return (
    <>
      <World>
        <EventRoll c={ROLL_AT[0]} r={ROLL_AT[1]} rows={ROLL_ROWS} progress={printed / ROLL_ROWS.length} max={5} width={200} caption="documented shape" />
        <RunCard c={RUN_CARD_AT[0]} r={RUN_CARD_AT[1]} lit={found.includes("run-history")} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { found, set } = useClues();
  const note = useIncident((s) => s.note);
  const showMe = () => {
    open();
    set({ found: [], note: null });
    schedule(() => set({ found: ["run-history"], note: null }), 900);
    schedule(() => set({ found: ["run-history", "event-log"], note: null }), 1900);
  };
  return (
    <>
      <MiniOverlay label="First failures found" value={`${found.length} of 2`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the clues</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="THE FIRST FAILURE"
        tabs={[
          { id: "runs", label: "Run history", content: <RunHistory /> },
          { id: "log", label: "Event log", content: <EventLog /> },
          { id: "cap", label: "Captured error", content: <Captured /> },
        ]}
      />
      {note && (
        <p role="status" className="pointer-events-none absolute bottom-[42%] left-4 z-40 max-w-sm rounded-2 bg-surface-panel p-2 type-body-s text-text-primary shadow-e2">
          {note}
        </p>
      )}
    </>
  );
}

function Panel() {
  const found = useIncident((s) => s.found);
  const facts: Fact[] = [
    { id: "found", label: "First failures found", value: `${found.length} of 2`, sub: "run history and event log", live: found.length < 2 },
    { id: "attempts", label: "ingest_landing attempts", value: 3, unit: "attempts", sub: "the first and two retries (illustrative)" },
    { id: "never", label: "Tasks that never started", value: 4, unit: "tasks", sub: "Upstream failed" },
    { id: "when", label: "Earliest error", value: STORY.streamStopped, sub: "00:43 (illustrative)" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● The run history and the event log are open for reading" },
    { at: 2, line: found.includes("run-history") ? "✓ First failure in the run: ingest_landing" : "● Pick the first failed task" },
    { at: 3, line: found.includes("event-log") ? "✓ Earliest error: the stream met an unknown field" : "● Pick the earliest error" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} action={<InspectCard label="Open the run history and event log" onOpen={open} />} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Clues",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "roll", label: "Event roll prints", at: 0 },
      { id: "inspect", label: "Inspect", at: 1600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["event-roll", "run-timeline", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[2],
};
