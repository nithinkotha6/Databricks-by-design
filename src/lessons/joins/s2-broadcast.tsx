"use client";

import { useTransform } from "framer-motion";
import { useT, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BAY_H, SortingHub, usePassedEach } from "../spark-floor";
import { StrategyCard } from "./cards";
import { B, BroadcastRun, copyDone, ORDER_PALLETS } from "./choreo";
import { linePlates, MechControls, useRunSizes } from "./mech";
import { fmtSize, network, NODE, pick, THRESHOLD, WORKERS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { TrayFill } from "./parts";
import { bayCenter, HUB_AT, SHEET_HOME, ST } from "./world";

/* Step 2 · Mechanism — broadcast hash join: the driver copies the small side to every workstation; the orders never move. */

const LANDED = Array.from({ length: ORDER_PALLETS }, (_, i) => B.res + i * B.resGap + B.resDur);
const COPIES = [0, 1, 2, 3].map(copyDone);

function Scene() {
  const { small, big, bigIdx } = useRunSizes();
  const [collected, copied, ran] = usePassedEach([B.collected, copyDone(3), B.run]);
  const [bc, br] = bayCenter(3);
  const items: PlateItem[] = [
    ...linePlates(small, big, bigIdx, true),
    ...(collected ? [{ id: "driver", at: SHEET_HOME, dx: 26, dy: -20, factory: ["DRIVER COPIES IT"], technical: ["driver collects", "the small side"] } satisfies PlateItem] : []),
    ...(copied ? [{ id: "copies", at: [bc, br, BAY_H + 0.3], dx: 30, dy: 34, factory: ["A COPY ON", "EVERY WORKSTATION"], technical: ["broadcast variable", `× ${WORKERS} executors`] } satisfies PlateItem] : []),
    ...(ran ? [{ id: "hub", at: HUB_AT, dx: 60, dy: 60, factory: ["SORTING HUB", "NOT USED"], technical: ["no Exchange", "for orders"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <SortingHub />
        <TrayFill times={LANDED} />
        <BroadcastRun />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const t = useT();
  const { small } = useRunSizes();
  const text = useTransform(t, (v) => fmtSize(small * ((v >= B.collected ? 1 : 0) + COPIES.filter((d) => v >= d).length)));
  return (
    <>
      <MiniOverlay label="Network (modelled)" value={text} />
      <MechControls from={3} to={7} />
    </>
  );
}

function Panel() {
  const { small, big } = useRunSizes();
  const copies = usePassed(COPIES);
  const p = pick(small);
  const over = small > THRESHOLD;
  const facts: Fact[] = [
    { id: "net", label: "Network (modelled)", value: fmtSize(network("broadcast", big, small)), sub: `${fmtSize(small)} to the driver, then ${WORKERS} copies` },
    { id: "copies", label: "Copies on the floor", value: `${copies} of ${WORKERS}`, sub: "one per workstation", live: copies < WORKERS },
    { id: "pick", label: "Spark would pick", value: NODE[p.strategy], sub: over ? "no hint: over the threshold" : "no hint needed" },
    { id: "smj", label: "Sort-merge would send", value: fmtSize(network("sort-merge", big, small)), sub: "both tables shuffled (modelled)" },
  ];
  const log = useTimedLog("s2", [
    { at: over ? 1 : undefined, line: `▲ ${fmtSize(small)} is over ${fmtSize(THRESHOLD)}: Spark would not broadcast this alone` },
    { at: B.out, line: `● Driver collects products (${fmtSize(small)})` },
    { at: B.copy, line: `● A copy goes to each of ${WORKERS} workers` },
    { at: B.run, line: "● Orders join in place: look up, no shuffle" },
    { at: B.res + B.resDur, line: "✓ Result returned: the orders never moved" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} action={<StrategyCard small={small} big={big} focus="broadcast" />} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Broadcast",
  script: {
    duration: B.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "collect", label: "Collect", at: B.out },
      { id: "copy", label: "Copy", at: B.copy },
      { id: "join", label: "Join", at: B.orders },
      { id: "result", label: "Result", at: B.res },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reference-sheet", "control-booth", "workstation", "pallet", "conveyor-belt", "result-tray"]), context: [] },
  realNames: REAL_NAMES[2],
};
