"use client";

import { motion } from "framer-motion";
import { project } from "@/sim/iso";
import { Bot, Stack } from "@/sim/primitives/objects";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { learnerEvent, LakePanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { useLake } from "./store";
import { at, box, SHELL, STATIONS, YARD } from "./world";

/* Step 7 · Trade-off — storage and compute scale and bill separately. */

const ST = STATIONS.overview;
const T = { both: 0, meters: 800, end: 1600 } as const;

/** Illustrative units: a lakehouse pays 1 per 10 TB and 1 per clerk; a warehouse node is 10 TB and 2 clerks for 3. */
function bills(data: number, clerks: number) {
  const nodes = Math.max(data, Math.ceil(clerks / 2));
  return { lakeStorage: data, lakeCompute: clerks, lakeTotal: data + clerks, nodes, whTotal: nodes * 3, whTB: nodes * 10, usedTB: data * 10 };
}

const BLOCKS: Array<[number, number, number, number]> = [
  [2.2, 4.4, 0.8, 2.2],
  [4.8, 7.0, 0.8, 2.2],
  [2.2, 4.4, 2.8, 4.2],
  [4.8, 7.0, 2.8, 4.2],
];

function Meter({ label, units, max, tone }: { label: string; units: number; max: number; tone: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 type-overline text-text-secondary">{label}</span>
      <span className="h-2.5 flex-1 rounded-full bg-surface-sunk">
        <span className={`block h-full rounded-full transition-[width] duration-300 ${tone}`} style={{ width: `${Math.min(100, (units / max) * 100)}%` }} />
      </span>
      <span className="w-12 text-right type-mono-s text-text-primary">{units}</span>
    </div>
  );
}

function Scene() {
  const data = useLake((s) => s.data);
  const clerks = useLake((s) => s.clerks);
  const b = bills(data, clerks);
  const wh = project(ST, ...at("warehouse", 4, 4, 0));
  const lh = project(ST, ...at("lakehouse", 4, 4, 0));
  const items: PlateItem[] = [
    { id: "w", at: at("warehouse", 4, SHELL.v0, SHELL.h), dx: -50, dy: -40, factory: [`WAREHOUSE ×${b.nodes}`], technical: ["Data warehouse", `${b.whTB} TB + ${b.nodes * 2} clerks, one SKU`] },
    { id: "y", at: at("lakehouse", (YARD.u0 + YARD.u1) / 2, YARD.v0), dx: -40, dy: -26, factory: [`YARD · ${data * 10} TB`], technical: ["ADLS Gen2", `${data * 10} TB stored`] },
    { id: "c", at: at("lakehouse", 4, 6.5, 1), dx: -10, dy: 36, factory: [`CLERKS ×${clerks}`], technical: ["Compute", `${clerks} workers, billed apart`] },
  ];
  return (
    <>
      <World>
        {BLOCKS.slice(0, data).map(([u0, u1, v0, v1], i) => (
          <motion.g key={i} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Stack f={box("lakehouse", u0, u1, v0, v1, 1.5)} layer="crate" />
          </motion.g>
        ))}
        {Array.from({ length: clerks }, (_, i) => {
          const [c, r] = at("lakehouse", 2.2 + i * 0.5, 6.5);
          return (
            <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              <Bot c={c} r={r} kind="worker" light="green" scale={0.9} />
            </motion.g>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[60, 410, 280, 486]} leader={{ from: [wh[0], 410], to: [wh[0], wh[1] + 36] }}>
          <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
            <p className="type-overline text-text-secondary">WAREHOUSE · ONE BILL</p>
            <div className="mt-2">
              <Meter label="Both" units={b.whTotal} max={16} tone="bg-warning-fill" />
            </div>
          </div>
        </Callout>
        <Callout rect={[640, 164, 920, 258]} leader={{ from: [lh[0] + 20, 258], to: [lh[0] + 20, lh[1] - 150] }}>
          <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
            <p className="type-overline text-text-secondary">LAKEHOUSE · TWO BILLS</p>
            <div className="mt-2 flex flex-col gap-1.5">
              <Meter label="Storage" units={b.lakeStorage} max={16} tone="bg-navy-700" />
              <Meter label="Compute" units={b.lakeCompute} max={16} tone="bg-lava-500" />
            </div>
          </div>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const clerks = useLake((s) => s.clerks);
  const data = useLake((s) => s.data);
  const set = useLake((s) => s.set);
  const b = bills(data, clerks);
  const showMe = () => {
    set({ clerks: 8, data: 1 });
    window.setTimeout(() => set({ data: 2 }), 1800);
  };
  return (
    <>
      <MiniOverlay label="Lakehouse vs warehouse" value={`${b.lakeTotal} vs ${b.whTotal} units`} />
      <ControlsOverlay>
        <Slider label="Compute size" value={clerks} min={1} max={8} onChange={(v) => set({ clerks: v })} format={(v) => `${v} clerk${v === 1 ? "" : "s"}`} />
        <ControlButton onClick={() => set({ data: data + 1 })} disabled={data >= 4}>
          Add 10 TB of data
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const data = useLake((s) => s.data);
  const clerks = useLake((s) => s.clerks);
  const b = bills(data, clerks);
  const facts: Fact[] = [
    { id: "ls", label: "Lakehouse storage bill", value: b.lakeStorage, unit: "units", sub: `${b.usedTB} TB stored`, better: "lower" },
    { id: "lc", label: "Lakehouse compute bill", value: b.lakeCompute, unit: "units", sub: `${clerks} clerks · moves on its own`, better: "lower" },
    { id: "wb", label: "Warehouse bill", value: b.whTotal, unit: "units", sub: "storage and compute together", better: "lower" },
    { id: "cap", label: "Warehouse capacity bought", value: `${b.whTB} TB`, sub: `for ${b.usedTB} TB used`, better: "lower" },
  ];
  const extra = [
    ...(data > 1 ? [learnerEvent("data", "info", `Added ${(data - 1) * 10} TB: lakehouse storage ×${data}, warehouse ×${b.nodes}`)] : []),
    ...(clerks !== 2 ? [learnerEvent("clerks", "info", `Compute set to ${clerks} clerks: only the compute bill moved in the lakehouse`)] : []),
  ];
  return <LakePanel n={7} facts={facts} times={[T.both, T.meters]} extra={extra} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Two meters",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "both", label: "Both", at: T.both },
      { id: "meters", label: "Meters", at: T.meters },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "storage-yard", "worker-bot", "power-meter"]), context: [] },
  realNames: REAL_NAMES[7],
};
