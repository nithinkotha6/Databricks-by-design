"use client";

import { usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredCount, AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { intake, MB, Mover, Pallet, QUEUE_MAX, STATIONS } from "../spark-floor";
import { CAPS_MB, CORE_CHOICES, cutsOf, fmtSize, inputPlan, N_FILES, palletSize, pct, TOTAL } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { COLORS, Meter, StatCard, YardFiles } from "./parts";
import { usePartitions } from "./store";

/* Step 2 · Mechanism — reading: the live files are cut into input partitions by Spark's real split rule. */

const ST = STATIONS.yard;
const T = { cut: 500, move: 1100, step: 45, travel: 1100, end: 4400 } as const;

function usePlan() {
  const capIdx = usePartitions((s) => s.capIdx);
  const cores = usePartitions((s) => s.cores);
  return { capIdx, cores, plan: inputPlan(CAPS_MB[capIdx], cores) };
}

function Scene() {
  const { capIdx, cores, plan } = usePlan();
  const cutsOn = usePassed([T.cut]) > 0;
  const shown = Math.min(QUEUE_MAX, plan.tasks);
  const items: PlateItem[] = [
    { id: "yard", at: [4.2, 6.1, 0.8], dx: -150, dy: -28, factory: ["YARD", `${N_FILES} FILES · ${fmtSize(TOTAL)}`], technical: ["contoso.silver.orders", `${N_FILES} live Parquet files`] },
    { id: "line", at: [10.1, 4.6, 0.5], dx: -70, dy: -30, factory: [`${plan.tasks} PALLETS`], technical: [`${plan.tasks} input partitions`, `cut at ${fmtSize(plan.split)}`] },
  ];
  return (
    <>
      <World>
        <YardFiles cuts={cutsOf(plan)} showCuts={cutsOn} />
        {plan.parts.slice(0, shown).map((p, q) => (
          <Mover key={`${capIdx}-${cores}-${q}`} path={intake(p.pieces[0].file, q)} t0={T.move + q * T.step} t1={T.move + q * T.step + T.travel}>
            <Pallet c={0} r={0} size={palletSize(p.bytes)} scale={0.9} label={String(q + 1)} state="queued" hover={{ factory: `PALLET ${q + 1}`, metrics: [fmtSize(p.bytes), `${p.files} ${p.files === 1 ? "file" : "files"}`] }} />
          </Mover>
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {plan.tasks > QUEUE_MAX && <AnchoredCount station={ST} at={[10.6, 19.9, 0]} count={plan.tasks} dy={14} />}
        <Callout rect={[690, 172, 932, 282]}>
          <StatCard title="Slot time · illustrative">
            <Meter label="Busy" value={plan.util} text={pct(plan.util)} color={COLORS.work} />
            <Meter label="Overhead" value={plan.overhead} text={pct(plan.overhead)} color={COLORS.overhead} />
            <p className="type-mono-xs text-text-secondary">
              Last wave: {plan.idleLast} of {cores} slots idle
            </p>
          </StatCard>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { capIdx, cores, plan } = usePlan();
  const set = usePartitions((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ capIdx: 2, cores: 32 });
    schedule(() => set({ cores: 64 }), 2200);
  };
  return (
    <>
      <MiniOverlay label="Input partitions" value={`${plan.tasks} · cut at ${fmtSize(plan.split)}`} />
      <ControlsOverlay>
        <Slider label="Max partition size" value={capIdx} min={0} max={CAPS_MB.length - 1} onChange={(v) => set({ capIdx: v })} format={(v) => `${CAPS_MB[v]} MB`} />
        <ControlSegmented<string> label="Cluster cores" value={String(cores)} onChange={(v) => set({ cores: Number(v) })} options={CORE_CHOICES.map((c) => ({ value: String(c), label: String(c) }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { cores, plan } = usePlan();
  const bound = plan.split < plan.capMB * MB;
  const facts: Fact[] = [
    { id: "parts", label: "Input partitions", value: plan.tasks, sub: `from ${N_FILES} files · one task each` },
    { id: "split", label: "Cut size", value: fmtSize(plan.split), sub: bound ? "set by the cores, below the ceiling" : `set by the ${plan.capMB} MB ceiling` },
    { id: "waves", label: `Waves on ${cores} slots`, value: plan.waves, sub: `${plan.idleLast} idle in the last wave`, better: "lower" },
    { id: "over", label: "Overhead share", value: pct(plan.overhead), sub: "illustrative: 100 ms per task", better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: `● ${N_FILES} live files in the yard · ${fmtSize(TOTAL)}` },
    { at: T.cut, line: `● Cut at ${fmtSize(plan.split)} · ceiling ${plan.capMB} MB, ${cores} cores` },
    { at: T.move, line: "● Pallets queue on the staging line" },
    { at: T.end - 400, line: `✓ ${plan.tasks} input partitions planned` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Reading",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "files", label: "Files", at: 0 },
      { id: "cut", label: "Cut", at: T.cut },
      { id: "queue", label: "Queue", at: T.move },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "pallet"]), context: [] },
  realNames: REAL_NAMES[2],
};
