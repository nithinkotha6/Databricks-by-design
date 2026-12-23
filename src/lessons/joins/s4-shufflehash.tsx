"use client";

import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { legendFromDictionary, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { StrategyCard } from "./cards";
import { S } from "./choreo";
import { useRunSizes } from "./mech";
import { fmtSize, hashPerPartition, network, NODE, pick, SHUFFLE_PARTS, THRESHOLD } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { ShuffleOverlays, ShuffleScene, SHUFFLE_BEATS } from "./shuffle";
import { ST } from "./world";

/* Step 4 · Mechanism — shuffle hash join: shuffle both sides by the key, hash the smaller side in each partition. */

function Scene() {
  return <ShuffleScene kind="hash" />;
}

function Overlays() {
  return <ShuffleOverlays strategy="shuffle-hash" from={7} to={3} />;
}

function Panel() {
  const { small, big } = useRunSizes();
  const p = pick(small);
  const facts: Fact[] = [
    { id: "net", label: "Network (modelled)", value: fmtSize(network("shuffle-hash", big, small)), sub: "the same as sort-merge" },
    { id: "hash", label: "Hash table per partition", value: fmtSize(hashPerPartition(small)), sub: `from products over ${SHUFFLE_PARTS} partitions (modelled)` },
    { id: "sort", label: "Sorting", value: "None", sub: "sort-merge sorts both sides" },
    { id: "pick", label: "Spark would pick", value: NODE[p.strategy], sub: small > THRESHOLD ? "no hint: sort-merge, not hash" : "no hint: broadcast" },
  ];
  const log = useTimedLog("s4", [
    { at: S.in0, line: "● Orders and products reach the workstations" },
    { at: S.write, line: "● Map side: pallets are cut by product_id and sent to the hub" },
    { at: S.fetch, line: "● Reduce side: each worker collects its keys" },
    { at: S.post0, line: "● Each partition hashes products, then probes it with orders" },
    { at: S.res0 + S.resDur, line: "✓ Result returned" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<StrategyCard small={small} big={big} focus="shuffle-hash" />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Hash join",
  script: { duration: S.end, speeds: [0.5, 1, 2], beats: SHUFFLE_BEATS },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "hash-board", "pallet", "workstation", "conveyor-belt", "result-tray"]), context: [] },
  realNames: REAL_NAMES[4],
};
