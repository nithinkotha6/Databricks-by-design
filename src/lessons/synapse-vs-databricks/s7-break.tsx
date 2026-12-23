"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, D, STATIONS } from "../migration/world";
import { LEVELS } from "./base";
import { PANELS, REAL_NAMES } from "./panels";
import { useArch } from "./store";

/* Step 7 · Break it — porting the distribution key as a partition. */

const ST = STATIONS.databricks;
const T = { table: 0, end: 1200 } as const;
const KEYS = [LEVELS[1].keys, LEVELS[2].keys, LEVELS[3].keys];

function Scene() {
  const level = useArch((s) => s.level);
  const lv = LEVELS[level];
  const items: PlateItem[] = [
    { id: "yard", at: at("databricks", 3.8, D.yard.v0), dx: -80, dy: -26, ring: level > 1 ? "var(--warning-text)" : undefined, factory: [`PARTITIONED · ${lv.files.toLocaleString("en-US")} FILES`], technical: ["PARTITIONED BY (customer_key)", `${lv.keys} folders · ${lv.mb} per file`] },
  ];
  return <AnchoredPlates station={ST} items={items} />;
}

function Overlays() {
  const level = useArch((s) => s.level);
  const set = useArch((s) => s.set);
  return (
    <>
      <MiniOverlay label="Average file" value={LEVELS[level].mb} />
      <ControlsOverlay>
        <Slider label="Distinct customer_key values" value={level} min={1} max={3} onChange={(v) => set({ level: v as 1 | 2 | 3 })} format={(v) => KEYS[v - 1]} />
        <ShowMeLink onClick={() => set({ level: 3 })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const level = useArch((s) => s.level);
  const lv = LEVELS[level];
  const facts: Fact[] = [
    { id: "keys", label: "Partitions (one per key)", value: lv.keys, sub: "a folder each", better: "lower" },
    { id: "files", label: "Files, at least", value: lv.files.toLocaleString("en-US"), sub: "illustrative", better: "lower" },
    { id: "size", label: "Average file size", value: lv.mb, sub: "500 GB table", better: "higher" },
    { id: "read", label: "Files a one-day query reads", value: lv.files.toLocaleString("en-US"), sub: "a date filter can't prune customer_key folders", better: "lower" },
  ];
  const extra = [learnerEvent("lv", level > 1 ? "warning" : "info", level > 1 ? `${lv.keys} keys: ${lv.files.toLocaleString("en-US")} files of ${lv.mb}` : `${lv.keys} keys: ${lv.files.toLocaleString("en-US")} files of ${lv.mb}, still workable`)];
  return <MigPanel specs={PANELS} n={7} facts={facts} times={[T.table]} extra={extra} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Lakehouse yard",
  script: { duration: T.end, speeds: [0.5, 1, 2], beats: [{ id: "table", label: "The table", at: T.table }] },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "envelope"]), context: [] },
  realNames: REAL_NAMES[7],
};
