"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { EventRoll, LotBase, SpecSheet, type BayState, type FlowState, type PhaseId } from "../pipeline-line";
import { capturedUpdate, linesOf } from "./captured";
import { AT, SPEC_LINES, ST, useTick } from "./lot";
import { ATTEMPTS_ALLOWED, FAIL_GAP, FAIL_START, failScript, runAt, scriptEnd, type FlowRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe, type FailMode } from "./store";

/* Step 6 · Break it — the CAPTURED "silver fails" update: retries, "FAILED more than 2 times", gold SKIPPED. "Once" is a modelled run where the retry works. */

const END = scriptEnd(failScript("always"));
const T = { end: END, run: FAIL_START } as const;
const SIBLING_END = FAIL_START + 5 * FAIL_GAP;
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));
const live = (r: FlowRun | undefined): boolean => !!r && (r.status === "STARTING" || r.status === "RUNNING" || r.status === "PLANNING") && !r.final;

function useRun() {
  const mode = usePipe((s) => s.fail);
  const now = useTick(100);
  const events = failScript(mode);
  const run = runAt(events, now);
  const printed = events.filter((e) => e.t <= now).length;
  const over = events.length > 0 && now >= (events[events.length - 1] as { t: number }).t;
  return { mode, now, events, run, printed, over };
}

function Scene() {
  const { mode, now, events, run, printed, over } = useRun();
  const b = run["bronze_orders"];
  const s = run["silver_orders"];
  const g = run["gold_region_sales"];
  const failedFinal = !!s?.final;
  const phase: PhaseId | "idle" = now < FAIL_START ? "idle" : over ? (failedFinal ? "failed" : "completed") : "running";
  const siblingOn = now >= FAIL_START && now < SIBLING_END;
  const states: Partial<Record<"bronze" | "silver" | "gold" | "sibling", BayState>> = { silver: failedFinal ? "failed" : "live", gold: g?.skipped ? "skipped" : "live" };
  const belts: Partial<Record<"intake" | "flow0" | "flow1" | "sibling", FlowState>> = {
    intake: live(b) ? "running" : "stopped",
    flow0: failedFinal ? "failed" : live(s) ? "running" : "stopped",
    flow1: live(g) ? "running" : "stopped",
    sibling: siblingOn ? "running" : "stopped",
  };
  const items: PlateItem[] = [
    ...(s
      ? [{ id: "silver", at: AT.silver, dx: -70, dy: 108, ring: failedFinal ? "var(--danger-text)" : "var(--info-text)", factory: [`SILVER · ATTEMPT ${Math.max(1, s.starts)} OF ${ATTEMPTS_ALLOWED}`, failedFinal ? "FAILED · NOT RESTARTED" : s.failures ? "RETRYING AFTER A FAILURE" : s.status], technical: [`silver_orders · attempt ${Math.max(1, s.starts)} of ${ATTEMPTS_ALLOWED}`, failedFinal ? "FAILED more than 2 times" : `${s.failures} failure(s) so far`] }]
      : []),
    ...(g?.skipped ? [{ id: "gold", at: AT.gold, dx: 10, dy: -64, ring: "var(--danger-text)", factory: ["GOLD · SKIPPED", "THE FLOW IT READS FAILED"], technical: ["gold_region_sales: SKIPPED", "due to upstream failure(s)"] }] : []),
    ...(now >= FAIL_START ? [{ id: "sibling", at: AT.sibling, dx: 10, dy: 60, factory: ["INDEPENDENT FLOW", siblingOn ? "RUNS ON · ILLUSTRATIVE" : "DONE · ILLUSTRATIVE"], technical: ["Independent flow (illustrative)", "reads no failed dataset"] }] : []),
  ];
  return (
    <>
      <World>
        <LotBase
          progress={{ bronze: 1, silver: 1, gold: 1 }}
          sibling
          states={states}
          belts={belts}
          caseState={g?.skipped ? "stale" : "fresh"}
          hoppers={live(s) ? "filling" : "idle"}
          files={FILES}
          roll={false}
          phase={phase}
        />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
        <EventRoll rows={events.map((e) => e.row)} progress={events.length ? printed / events.length : 0} width={400} dx={-80} dy={-72} caption={mode === "always" ? "captured lines · silver fails" : "modelled rows · the retry works"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { mode, run } = useRun();
  const set = usePipe((s) => s.set);
  const restart = (m: FailMode) => {
    player.reset();
    set({ fail: m });
    player.play();
  };
  const showMe = () => {
    restart("always");
    schedule(() => restart("once"), END + 800);
  };
  const s = run["silver_orders"];
  return (
    <>
      <MiniOverlay label="Silver attempts" value={`${s?.starts ?? 0} of ${ATTEMPTS_ALLOWED}`} />
      <ControlsOverlay>
        <ControlSegmented<FailMode>
          label="Silver fails"
          value={mode}
          onChange={restart}
          options={[
            { value: "always", label: "Every time" },
            { value: "once", label: "Once" },
          ]}
        />
        <ControlButton onClick={() => restart(mode)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, run, over } = useRun();
  const s = run["silver_orders"];
  const g = run["gold_region_sales"];
  const cap = capturedUpdate("silver-fails");
  const last: Record<string, string> = {};
  for (const l of linesOf(cap)) if (l.flow) last[l.flow] = l.status;
  const facts: Fact[] = [
    { id: "attempts", label: "Silver attempts", value: `${s?.starts ?? 0}/${ATTEMPTS_ALLOWED}`, sub: s?.final ? "not restarted after the third failure" : "default: two retries", better: s?.final ? "lower" : undefined },
    { id: "gold", label: "Gold flow", value: g?.skipped ? "SKIPPED" : g?.status === "COMPLETED" ? "COMPLETED" : "waiting", sub: g?.skipped ? "due to upstream failure(s)" : "reads silver" },
    mode === "always"
      ? { id: "others", label: "Captured, also COMPLETED", value: `${["bronze_orders", "gold_customer_sales"].filter((f) => last[f] === "COMPLETED").length}/2 flows`, sub: "bronze_orders, gold_customer_sales" }
      : { id: "others", label: "Independent flow", value: "Runs on", sub: "illustrative, not captured" },
    { id: "end", label: "Update", value: !over ? "Running" : mode === "always" ? "Failed" : "Completed", sub: mode === "always" ? (cap ? `the CLI exited with code ${cap.exitCode}` : "not captured") : "modelled" },
  ];
  const log = useTimedLog("s6", [
    { at: FAIL_START, line: mode === "always" ? "● Captured run: a negative price makes silver's query raise an error" : "● Modelled run: silver hits a retryable error once" },
    { at: FAIL_START + 6 * FAIL_GAP, line: mode === "always" ? "▲ Silver FAILED, started again, FAILED again" : "▲ Silver FAILED: the flow is retried" },
    { at: END - 1200, line: mode === "always" ? "✕ FAILED more than 2 times: gold SKIPPED, the failure stays contained" : "✓ The retry succeeded: gold ran" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Failed flow",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "run", label: "Update runs", at: T.run },
      { id: "retry", label: "Retries", at: FAIL_START + 6 * FAIL_GAP },
      { id: "end", label: "Outcome", at: T.end - 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "conveyor-belt", "update-strip", "event-roll"]), context: [] },
  realNames: REAL_NAMES[6],
};
