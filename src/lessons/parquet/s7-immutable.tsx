"use client";

import { useMemo } from "react";
import { motion, useTransform } from "framer-motion";
import { usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { project } from "@/sim/iso";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, fmtMB, ROWS } from "../ledger-room/artifacts";
import { crateOfDay, DAY_LABEL, ROWS_TEXT } from "./data";
import { HOP, PackingPlates, PackingWorld, slotBox, type PackPhase, type PackPlan } from "./packing";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet, type Change } from "./store";
import { STATIONS } from "./world";

/* Step 7 · Trade-off — crates are immutable: fixing one price repacks the whole crate; adding a day packs only the new one. */

const ST = STATIONS.dock;
const T = { write: 500, ghost: 4700, settle: 5600, end: 7200 } as const;
// One batch a second (two tiles apart on the belt), and the lid closes only after the last batch has landed.
const PLAN: PackPlan = { arrive: [900, 1900, 2900], seal: 4300, carry: { start: 4800, end: 6000 }, slot: 1, speed: 2, walkIn: { by: T.write, from: 2.5 } };
const CHANGE_LABEL: Record<Change, string> = { fix: "Fix one price", add: "Add a day" };

/** The crate this run packs: the corrected 1 Dec crate (all the rows again), or 2 Dec (only its rows). */
const runOf = (change: Change) => ({ bytes: change === "fix" ? crateOfDay(1) : crateOfDay(2), rowsPerChange: change === "fix" ? ROWS : 1, note: change === "fix" ? "UPDATE → copy-on-write: rewrite the file" : "APPEND → add a new file" });

function useChange() {
  const change = useParquet((s) => s.change);
  return { change, run: runOf(change), plan: useMemo(() => PLAN, []) };
}

function Scene() {
  const { change, run, plan } = useChange();
  const ghostAt = usePassed([T.ghost]) > 0;
  const ghost = change === "fix" && ghostAt;
  const [sealed, carrying, carried] = [usePassed([plan.seal]) > 0, usePassed([plan.carry!.start]) > 0, usePassed([plan.carry!.end - 1]) > 0];
  const packed = usePassed(plan.arrive.map((a) => a + HOP + 100));
  const phase: PackPhase = carried ? "stored" : carrying ? "carry" : sealed ? "sealed" : "fill";
  const old = slotBox(0);
  const items: PlateItem[] = [
    { id: "old", at: [(old.c0 + old.c1) / 2, (old.r0 + old.r1) / 2, old.h], dx: 44, dy: 6, factory: [ghost ? "1 DEC · SET ASIDE" : "1 DEC"], technical: ["Parquet files are immutable"] },
  ];
  return (
    <>
      <World>
        <PackingWorld plan={plan} stored={[{ slot: 0, day: 1, bytes: crateOfDay(1), ghost }]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <PackingPlates plan={plan} station={ST} bytes={run.bytes} packed={packed} phase={phase} />
      <Meter change={change} />
    </>
  );
}

/** The rewrite meter: bytes written climb while the crate is packed; rows written per row changed settles last. Technical View names the operation. */
function Meter({ change }: { change: Change }) {
  const t = useT();
  const run = runOf(change);
  const written = useTransform(t, [T.write, PLAN.seal], [0, run.bytes], { clamp: true });
  const writtenText = useTransform(written, (v) => fmtMB(v));
  const rows = useTransform(t, [T.settle - 500, T.settle + 300], [0, run.rowsPerChange], { clamp: true });
  const rowsText = useTransform(rows, (v) => fmtInt(Math.round(v)));
  const [x, y] = project(ST, 11, 12.6);
  const technical = useSweptView(x) === "technical";
  return (
    <Screen>
      <Callout rect={[x - 230, y + 52, x + 90, y + (technical ? 190 : 168)]}>
        <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
          <p className="type-overline text-text-secondary">Bytes written · {CHANGE_LABEL[change]}</p>
          <motion.p className="type-mono-l text-text-primary">{writtenText}</motion.p>
          <p className="mt-1 type-overline text-text-secondary">Rows written per row changed</p>
          <motion.p className="type-mono-l text-text-primary">{rowsText}</motion.p>
          {technical && <p className="mt-1 type-mono-xs text-text-secondary">{run.note}</p>}
        </div>
      </Callout>
    </Screen>
  );
}

function Overlays() {
  const { player } = useSim();
  const { change, run } = useChange();
  const set = useParquet((s) => s.set);
  const t = useT();
  const text = useTransform(useTransform(t, [T.settle - 500, T.settle + 300], [0, run.rowsPerChange], { clamp: true }), (v) => fmtInt(Math.round(v)));
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (c: Change) => {
    player.reset();
    set({ change: c });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows per change" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Change>
          label="What-if · Change"
          value={change}
          onChange={restart}
          options={[
            { value: "fix", label: "Fix one price" },
            { value: "add", label: "Add a day" },
          ]}
        />
        <ControlButton onClick={() => restart(change)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart(change === "fix" ? "add" : "fix")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { change, run } = useChange();
  const other = runOf(change === "fix" ? "add" : "fix");
  const settled = usePassed([T.settle]) > 0;
  const facts: Fact[] = [
    { id: "bytes", label: "Bytes written", value: Number((run.bytes / 1e6).toFixed(1)), unit: "MB", sub: CHANGE_LABEL[change].toLowerCase(), whatIf: fmtMB(other.bytes), live: !settled, better: "lower" },
    { id: "rows", label: "Rows written per row changed", value: run.rowsPerChange === 1 ? "1" : ROWS_TEXT, sub: "rows rewritten or added", whatIf: other.rowsPerChange === 1 ? "1" : ROWS_TEXT, better: "lower" },
    { id: "crates", label: "Crates in the yard", value: change === "fix" ? "2 (1 removed)" : "2", sub: change === "fix" ? "the old crate is set aside" : "the 1 Dec crate is untouched", whatIf: change === "fix" ? "2" : "2 (1 removed)" },
    { id: "day", label: "New crate", value: change === "fix" ? "1 Dec, repacked" : `${DAY_LABEL(2)}, packed`, sub: fmtMB(run.bytes) },
  ];
  const l = PANELS[7].log;
  const log = useTimedLog("s7", [
    { at: 0, line: change === "fix" ? l[0] : `● Writer asked to add a day: ${ROWS_TEXT} new rows` },
    { at: change === "fix" ? 700 : undefined, line: l[1] },
    { at: PLAN.seal, line: l[2] },
    { at: T.settle, line: change === "fix" ? l[3] : `✓ 1 Dec crate untouched · ${fmtMB(run.bytes)} written for ${ROWS_TEXT} new rows` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Dock",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "write", label: "Write", at: T.write },
      { id: "seal", label: "Seal", at: PLAN.seal },
      { id: "settle", label: "Settle", at: T.settle },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "worker-bot", "conveyor-belt", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[7],
};
