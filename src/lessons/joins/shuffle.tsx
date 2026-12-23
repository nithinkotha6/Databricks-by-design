"use client";

import { useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import { AnchoredPlates, MiniOverlay, type PlateItem } from "../kit";
import { BAY_H, usePassedEach } from "../spark-floor";
import { ShuffleRun, S, SHUFFLE_BYTES } from "./choreo";
import { linePlates, MechControls, useRunSizes } from "./mech";
import { fmtSize, network, palletSize, SHUFFLE_PARTS } from "./model";
import { TrayFill } from "./parts";
import { bayCenter, HUB_AT, ST } from "./world";

/* The Scene and Overlays shared by steps 3 and 4: both sides go through the sorting hub, then the reduce side zips (merge) or probes (hash). */

const LANDED = [0, 1, 2, 3].map((q) => S.res0 + q * S.resGap + S.resDur);

export function ShuffleScene({ kind }: { kind: "merge" | "hash" }) {
  const { small, big, bigIdx } = useRunSizes();
  const [writing, post] = usePassedEach([S.write, S.post0]);
  const [bc, br] = bayCenter(2);
  const items: PlateItem[] = [
    ...linePlates(small, big, bigIdx),
    ...(writing ? [{ id: "hub", at: HUB_AT, dx: 60, dy: 60, factory: ["BOTH LINES THROUGH", "THE SORTING HUB"], technical: ["Exchange hashpartitioning", `product_id · ${SHUFFLE_PARTS} partitions`] } satisfies PlateItem] : []),
    ...(post
      ? [
          kind === "merge"
            ? ({ id: "post", at: [bc, br, BAY_H + 0.3], dx: 60, dy: 30, factory: ["MERGE ZIPPER"], technical: ["SortMergeJoin", "sorted by product_id"] } satisfies PlateItem)
            : ({ id: "post", at: [bc, br, BAY_H + 0.3], dx: 60, dy: 30, factory: ["HASH BOARD", "FROM THE SMALLER SIDE"], technical: ["ShuffledHashJoin", "build side: products"] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <TrayFill times={LANDED} />
        <ShuffleRun kind={kind} productsSize={palletSize(small)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

export function ShuffleOverlays({ strategy, from, to }: { strategy: "sort-merge" | "shuffle-hash"; from: number; to: number }) {
  const t = useT();
  const { small, big } = useRunSizes();
  const total = network(strategy, big, small);
  const text = useTransform(t, (v) => fmtSize(total * Math.min(1, Math.max(0, (v - SHUFFLE_BYTES.from) / (SHUFFLE_BYTES.to - SHUFFLE_BYTES.from)))));
  return (
    <>
      <MiniOverlay label="Network (modelled)" value={text} />
      <MechControls from={from} to={to} />
    </>
  );
}

export const SHUFFLE_BEATS = [
  { id: "arrive", label: "Arrive", at: S.in0 },
  { id: "map", label: "To the hub", at: S.hub0 },
  { id: "reduce", label: "From the hub", at: S.out0 },
  { id: "join", label: "Join", at: S.post0 },
  { id: "result", label: "Result", at: S.res0 },
];
