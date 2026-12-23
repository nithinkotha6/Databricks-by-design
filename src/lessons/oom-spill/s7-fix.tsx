"use client";

import Link from "next/link";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, BENCH_F, BENCH_TOP, DESK_F, DriverDesk, WorkbenchMemory, benchAt, taskToBench, taskToDesk, usePassedEach } from "../repair-bay";
import { FIXES, VERDICT_LABEL, fixResult, type Fix, type Problem } from "./model";
import { Carry, Pads } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { DESK_MID, ST_BENCH, T7 } from "./world";

/* Step 7 · Fix it — match the lever to the cause. Three problems × four fixes (MODELLED on the unified-memory arithmetic; illustrative 8 GiB bench); the captured numbers that back a verdict are marked. */

const PROBLEM_OPTIONS: Array<{ value: Problem; label: string }> = [
  { value: "spill", label: "Spill" },
  { value: "oom", label: "Exec OOM" },
  { value: "driver", label: "Driver OOM" },
];
const FIX_LABEL: Record<Fix, string> = { partitions: "More partitions", skew: "Fix the skew", node: "Bigger nodes", driver: "Keep data off" };
const FIX_SHORT: Record<Fix, string> = { partitions: "Partitions", skew: "Skew", node: "Bigger nodes", driver: "Off the driver" };
const PROBLEM_TEXT: Record<Problem, string> = { spill: "A STAGE SPILLS", oom: "EXECUTOR OUT OF MEMORY", driver: "DRIVER: collect() ABORTED" };

function useResult() {
  const problem = useOom((s) => s.problem7);
  const fix = useOom((s) => s.fix7);
  return { problem, fix, r: fixResult(problem, fix) };
}

function Scene() {
  const { problem, fix, r } = useResult();
  const [applied] = usePassedEach([T7.after]);
  const s = applied ? r.after : r.before;
  const benchBeacon = s.crashed ? "crimson" : s.spilledBytes > 0 ? "amber" : "green";
  const deskBeacon = s.failed ? "crimson" : "green";
  const tone = r.verdict === "fixed" ? "var(--success-text)" : "var(--danger-text)";
  const items: PlateItem[] = [
    { id: "problem", at: [benchAt(0.3), BENCH_F.r0, BENCH_TOP + 2.2], dx: -70, dy: -24, factory: [PROBLEM_TEXT[problem], applied ? "AFTER THE FIX" : "BEFORE THE FIX"], technical: [problem === "driver" ? "maxResultSize exceeded" : problem === "oom" ? "OutOfMemoryError" : "Spill (Disk) > 0", applied ? "after the fix" : "before the fix"] },
    ...(applied ? [{ id: "verdict", at: [benchAt(0.75), BENCH_F.r1, BENCH_TOP + 0.4], dx: 30, dy: 62, ring: tone, factory: [VERDICT_LABEL[r.verdict].toUpperCase(), FIX_LABEL[fix].toUpperCase()], technical: [VERDICT_LABEL[r.verdict], FIX_SHORT[fix]] } satisfies PlateItem] : []),
    { id: "desk", at: [DESK_MID[0], DESK_MID[1], DESK_F.h + 2.2], dx: -10, dy: -40, factory: [s.failed ? "THE JOB ABORTED" : "THE DESK IS FINE"], technical: [s.failed ? "driver: job aborted" : "driver: ok"] },
  ];
  return (
    <>
      <World>
        <WorkbenchMemory demand={s.demand} heap={s.heap} crashed={s.crashed} />
        <DriverDesk papers={s.papers} labels={false} />
        <Pads items={Array.from({ length: 8 }, (_, k) => ({ k, state: s.crashed ? ("ghost" as const) : ("running" as const) }))} />
        <AndonBeacon c={BENCH_F.c1 + 1.4} r={BENCH_F.r1 + 0.9} h={0} state={benchBeacon} />
        <AndonBeacon c={DESK_F.c1 + 1.4} r={DESK_F.r1 + 0.6} h={0} state={deskBeacon} />
        {Array.from({ length: 4 }, (_, i) => (
          <Carry key={`${problem}${fix}${i}`} crate path={fix === "driver" ? taskToDesk(i) : taskToBench(i)} t0={T7.fix - 900 + i * 90} t1={T7.fix + i * 90} />
        ))}
      </World>
      <AnchoredPlates station={ST_BENCH} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { problem, fix, r } = useResult();
  const set = useOom((s) => s.set);
  const fixIdx = FIXES.indexOf(fix);
  // Reset wipes the step's slice, so set both choices after it.
  const restart = (patch: { problem7?: Problem; fix7?: Fix }) => {
    player.reset();
    set({ problem7: patch.problem7 ?? problem, fix7: patch.fix7 ?? fix });
    player.play();
  };
  const showMe = () => {
    const tries: Array<[Problem, Fix]> = [["oom", "partitions"], ["oom", "skew"], ["spill", "partitions"], ["driver", "driver"]];
    tries.forEach(([p, f], i) => schedule(() => restart({ problem7: p, fix7: f }), i * T7.end));
  };
  return (
    <>
      <MiniOverlay label="Verdict" value={VERDICT_LABEL[r.verdict]} />
      <ControlsOverlay>
        <ControlSegmented<Problem> label="The problem" value={problem} onChange={(v) => restart({ problem7: v })} options={PROBLEM_OPTIONS} />
        <Slider label="The fix" value={fixIdx} min={0} max={FIXES.length - 1} step={1} onChange={(v) => restart({ fix7: FIXES[v] })} format={(v) => FIX_SHORT[FIXES[v]]} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Links() {
  return (
    <div className="rounded-3 border border-border-subtle bg-surface-sunk p-3">
      <p className="type-overline text-text-secondary">Where to go deeper</p>
      <ul className="mt-2 flex flex-col gap-1 type-body-s">
        <li>
          <Link href="/data-skew/1" className="text-text-link hover:underline">
            Lesson 11.04 · Data Skew: find and split a hot key
          </Link>
        </li>
        <li>
          <Link href="/aqe/1" className="text-text-link hover:underline">
            Lesson 04.03 · Adaptive Query Execution: skewed partitions and shuffle partitions
          </Link>
        </li>
      </ul>
    </div>
  );
}

function Panel() {
  const { problem, fix, r } = useResult();
  const facts: Fact[] = [
    { id: "problem", label: "The problem", value: PROBLEM_TEXT[problem].toLowerCase().replace(/^./, (c) => c.toUpperCase()), sub: "modelled on an 8 GiB bench" },
    { id: "fix", label: "The fix", value: FIX_LABEL[fix], sub: "your pick" },
    { id: "verdict", label: "Verdict", value: VERDICT_LABEL[r.verdict], sub: r.why, better: r.verdict === "fixed" ? "higher" : "lower" },
    { id: "evidence", label: "Evidence", value: r.evidence ? "Captured" : "Modelled", sub: r.evidence ?? "no real run for this pair: the effect is modelled" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: `● ${PROBLEM_TEXT[problem].toLowerCase()}: the picture before the fix` },
    { at: T7.fix, line: `● Fix: ${FIX_LABEL[fix].toLowerCase()}` },
    { at: T7.after, line: r.verdict === "fixed" ? "✓ It works" : r.verdict === "not-enough" ? "▲ It helps, but it is not enough" : "▲ It does not touch the cause" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<Links />} />;
}

export const step7: StepDef = {
  station: ST_BENCH,
  zone: "Memory bench",
  script: {
    duration: T7.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "before", label: "Before", at: 0 },
      { id: "fix", label: "The fix", at: T7.fix },
      { id: "after", label: "After", at: T7.after },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workbench", "control-booth", "crate", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[7],
};
