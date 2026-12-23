"use client";

import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { legendFromDictionary, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { StrategyCard } from "./cards";
import { S } from "./choreo";
import { useRunSizes } from "./mech";
import { fmtSize, network, NODE, pick, SHUFFLE_PARTS, THRESHOLD, WORKERS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { ShuffleOverlays, ShuffleScene, SHUFFLE_BEATS } from "./shuffle";
import { ST } from "./world";

/* Step 3 · Mechanism — sort-merge join: shuffle both sides by the key, sort each partition, zip. */

function Scene() {
  return <ShuffleScene kind="merge" />;
}

function Overlays() {
  return <ShuffleOverlays strategy="sort-merge" from={7} to={3} />;
}

function Panel() {
  const { small, big } = useRunSizes();
  const p = pick(small);
  const facts: Fact[] = [
    { id: "net", label: "Network (modelled)", value: fmtSize(network("sort-merge", big, small)), sub: `both tables shuffled, ${WORKERS - 1} of ${WORKERS} bytes cross` },
    { id: "sort", label: "Sorted per partition", value: fmtSize((big + small) / SHUFFLE_PARTS), sub: `${SHUFFLE_PARTS} partitions, even keys (modelled)` },
    { id: "pick", label: "Spark would pick", value: NODE[p.strategy], sub: small > THRESHOLD ? "no hint: over the threshold" : "no hint: small enough to broadcast" },
    { id: "bcast", label: "Broadcast would send", value: fmtSize(network("broadcast", big, small)), sub: small > THRESHOLD ? "not planned: over the threshold" : "and the orders stay put" },
  ];
  const log = useTimedLog("s3", [
    { at: S.in0, line: "● Orders and products reach the workstations" },
    { at: S.write, line: "● Map side: pallets are cut by product_id and sent to the hub" },
    { at: S.fetch, line: "● Reduce side: each worker collects its keys" },
    { at: S.post0, line: "● Each partition is sorted by product_id, then zipped" },
    { at: S.res0 + S.resDur, line: "✓ Result returned" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} action={<StrategyCard small={small} big={big} focus="sort-merge" />} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Sort-merge",
  script: { duration: S.end, speeds: [0.5, 1, 2], beats: SHUFFLE_BEATS },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "merge-zipper", "pallet", "workstation", "conveyor-belt", "result-tray"]), context: [] },
  realNames: REAL_NAMES[3],
};
