"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { plural } from "../ledger-room/artifacts";
import { BAY_H, intake, Mover, PAD_SCALE, Pallet, queueSlot, slotOf, slotTop, toSlot, usePassedEach } from "../spark-floor";
import { CORES_PER_WORKER, evenPlan, fmtMs, fmtSize, N_FILES, palletSize, SLOTS, TOTAL } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { YardFiles } from "./parts";
import { usePartitions } from "./store";
import { CLOSE } from "./world";

/* Step 1 · Setup — why split the work: the same table as 1, 8, or 32 pallets on a 32-slot floor. */

const ST = CLOSE;
const T = { out: 500, stagger: 40, travel: 2400, end: 9500 } as const;
const CHOICES = ["1", "8", "32"] as const;
/** The animation is not to scale: a pallet works for its modelled time shrunk by 0.27, kept between 1.3 and 6 seconds. */
const workMs = (n: number) => Math.min(6000, Math.max(1300, evenPlan(n).spanMs * 0.27));

function Run({ j, n }: { j: number; n: number }) {
  const g = Math.floor((j * SLOTS) / n);
  const { bay, core } = slotOf(g, CORES_PER_WORKER);
  const t0 = T.out + j * T.stagger;
  const t1 = t0 + T.travel;
  const [arrived, finished] = usePassedEach([t1, t1 + workMs(n)]);
  const size = palletSize(TOTAL / n);
  const [c, r] = slotTop(bay, core);
  const path = [...intake(j % N_FILES, 0), ...toSlot(bay, core, queueSlot(0)).slice(1)];
  return (
    <g>
      <Mover path={path} t0={t0} t1={t1} showAfter={false}>
        <Pallet c={0} r={0} size={size} hover={{ factory: `PALLET ${j + 1}`, metrics: [fmtSize(TOTAL / n)] }} />
      </Mover>
      {arrived && <Pallet c={c} r={r} h={BAY_H} size={size} scale={PAD_SCALE} state={finished ? "done" : "running"} hover={{ factory: `PALLET ${j + 1}`, metrics: [fmtSize(TOTAL / n)] }} />}
    </g>
  );
}

function Scene() {
  const n = usePartitions((s) => s.pallets);
  const working = Math.min(n, SLOTS);
  const items: PlateItem[] = [
    { id: "yard", at: [4.2, 6.1, 0.8], dx: -70, dy: -28, factory: ["YARD", `${N_FILES} FILES · ${fmtSize(TOTAL)}`], technical: ["contoso.silver.orders", `${N_FILES} live Parquet files`] },
    {
      id: "slots",
      at: [15.8, 4.6, 1.2],
      dx: -50,
      dy: -34,
      ring: n < SLOTS ? "var(--warning-text)" : "var(--success-text)",
      factory: [`${working} OF ${SLOTS} SLOTS WORKING`],
      technical: [`${plural(n, "partition")}: ${n}`, `${working} of ${SLOTS} cores busy`],
    },
  ];
  return (
    <>
      <World>
        <YardFiles />
        {Array.from({ length: n }, (_, j) => (
          <Run key={`${n}-${j}`} j={j} n={n} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const n = usePartitions((s) => s.pallets);
  const set = usePartitions((s) => s.set);
  const run = (pallets: number) => {
    player.reset();
    set({ pallets });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Read time (illustrative)" value={fmtMs(evenPlan(n).spanMs)} />
      <ControlsOverlay>
        <ControlSegmented<string> label="What-if · Pallets" value={String(n)} onChange={(v) => run(Number(v))} options={CHOICES.map((c) => ({ value: c, label: c }))} />
        <ShowMeLink onClick={() => run(32)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const n = usePartitions((s) => s.pallets);
  const one = evenPlan(1);
  const plan = evenPlan(n);
  const working = Math.min(n, SLOTS);
  const last = T.out + (n - 1) * T.stagger + T.travel;
  const log = useTimedLog("s1", [
    { at: 1, line: `● Yard: ${N_FILES} live files · ${fmtSize(TOTAL)}` },
    { at: 2, line: "● Cluster: 4 workers × 8 cores = 32 slots" },
    { at: T.out, line: `● ${n} ${plural(n, "pallet")} leave the yard` },
    { at: last, line: `${n < SLOTS ? "▲" : "●"} ${working} ${plural(working, "slot")} working, ${SLOTS - working} idle` },
    { at: last + workMs(n), line: `✓ Read done · ${fmtMs(plan.spanMs)} (illustrative)` },
  ]);
  const facts: Fact[] = [
    { id: "pallets", label: "Pallets", value: n, sub: `${fmtSize(TOTAL / n)} each` },
    { id: "slots", label: "Slots working", value: `${working} of ${SLOTS}`, sub: n < SLOTS ? `${SLOTS - working} stand idle` : "none idle" },
    { id: "time", label: "Read time", value: fmtMs(plan.spanMs), sub: "illustrative: 20 MB/s per core + 100 ms per task", better: "lower" },
    { id: "speed", label: "Against one pallet", value: `${(one.spanMs / plan.spanMs).toFixed(1)}× faster`, sub: n === 1 ? "this is the baseline" : "same data, more hands" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Why split",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "yard", label: "Yard", at: 0 },
      { id: "cut", label: "Pallets out", at: T.out },
      { id: "work", label: "Work", at: 3400 },
      { id: "done", label: "Done", at: 8800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "pallet", "worker-bot", "workstation"]), context: [] },
  realNames: REAL_NAMES[1],
};
