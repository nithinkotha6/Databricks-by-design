"use client";

import { useSim } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { at, D, STATIONS } from "../migration/world";
import { CLUSTERED, LEVELS } from "./base";
import { PANELS, REAL_NAMES } from "./panels";
import { useArch, type Layout } from "./store";

/* Step 8 · Fix it — cluster by what you filter on. A what-if compares the two layouts. */

const ST = STATIONS.databricks;
const T = { layout: 0, end: 1200 } as const;

function Scene() {
  const layout = useArch((s) => s.layout);
  const clustered = layout === "clustered";
  const lv = LEVELS[3];
  const items: PlateItem[] = [
    clustered
      ? { id: "yard", at: at("databricks", 3.8, D.yard.v0), dx: -80, dy: -26, ring: "var(--success-text)", factory: [`CLUSTERED · ${CLUSTERED.files.toLocaleString("en-US")} FILES`], technical: ["CLUSTER BY (order_date, region)", `${CLUSTERED.mb} per file · data skipping`] }
      : { id: "yard", at: at("databricks", 3.8, D.yard.v0), dx: -80, dy: -26, ring: "var(--warning-text)", factory: [`PARTITIONED · ${lv.files.toLocaleString("en-US")} FILES`], technical: ["PARTITIONED BY (customer_key)", `${lv.keys} folders · ${lv.mb} per file`] },
  ];
  return <AnchoredPlates station={ST} items={items} />;
}

function Overlays() {
  const { player } = useSim();
  const layout = useArch((s) => s.layout);
  const set = useArch((s) => s.set);
  // Reset restores the step's defaults, so set the learner's choice after it.
  const choose = (v: Layout) => {
    player.reset();
    set({ layout: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Files a day query reads" value={layout === "clustered" ? `${CLUSTERED.read}` : LEVELS[3].files.toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlSegmented<Layout>
          label="What-if · Layout"
          value={layout}
          onChange={choose}
          options={[
            { value: "clustered", label: "Clustered" },
            { value: "partitioned", label: "Partitioned" },
          ]}
        />
        <ShowMeLink onClick={() => choose("partitioned")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const layout = useArch((s) => s.layout);
  const c = layout === "clustered";
  const facts: Fact[] = [
    { id: "files", label: "Files", value: c ? CLUSTERED.files.toLocaleString("en-US") : LEVELS[3].files.toLocaleString("en-US"), sub: "illustrative", better: "lower" },
    { id: "size", label: "Average file size", value: c ? CLUSTERED.mb : LEVELS[3].mb, sub: "500 GB table", better: "higher" },
    { id: "read", label: "Files a one-day query reads", value: c ? CLUSTERED.read : LEVELS[3].files.toLocaleString("en-US"), sub: c ? "skips the rest by min/max" : "can't prune customer_key folders", better: "lower" },
    { id: "key", label: "Distribution key to choose", value: "None", sub: "layout follows the filters" },
  ];
  const extra = [learnerEvent("lay", c ? "success" : "warning", c ? "Clustered: a one-day query reads 6 files" : "Partitioned by customer_key: a one-day query opens every file")];
  return <MigPanel specs={PANELS} n={8} facts={facts} times={[T.layout]} extra={extra} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Lakehouse yard",
  script: { duration: T.end, speeds: [0.5, 1, 2], beats: [{ id: "layout", label: "Layout", at: T.layout }] },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "envelope", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[8],
};
