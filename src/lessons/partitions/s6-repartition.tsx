"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { BAY_H, fromSlot, hubToSlot, Mover, PAD_SCALE, Pallet, slotTop, SortingHub, STATIONS, useStateAt, usePassedEach, type HubState, type PalletSize } from "../spark-floor";
import { coalesceGroups, REPART_IN_MB, repartResult, TARGETS, type Method } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { usePartitions } from "./store";

/* Step 6 · Mechanism — repartition(n) sends every pallet through the sorting hub; coalesce(n) merges neighbours in place. Sizes are illustrative. */

const ST = STATIONS.bays;
const T = { go: 900, depart: 130, travelIn: 1700, out: 3600, outStep: 90, travelOut: 1600, merge: 900, mergeStep: 150, mergeTravel: 900, end: 7000 } as const;
const TOTAL_MB = REPART_IN_MB.reduce((a, b) => a + b, 0);
const MEAN_FACTOR = 1.5;

/** Local size classes for this step's MB-sized pallets: 64 MB and up is huge. */
const sizeOf = (mb: number): PalletSize => (mb >= 64 ? "huge" : mb >= 32 ? "large" : mb >= 8 ? "medium" : "small");
const mbText = (mb: number) => `${Number(mb.toFixed(1))} MB`;

/** Input partition j sits on a pad of bay 0 (j 0 to 3) or bay 1 (j 4 to 7); output m on bay 2 (m 0 to 7) or bay 3 (m 8 to 15). */
const inPad = (j: number) => ({ bay: j < 4 ? 0 : 1, core: j % 4 });
const outPad = (m: number) => ({ bay: m < 8 ? 2 : 3, core: m % 8 });

function Inputs({ method, target }: { method: Method; target: number }) {
  return (
    <g>
      {REPART_IN_MB.map((mb, j) => {
        const { bay, core } = inPad(j);
        return (
          <Mover key={`${method}-${target}-in-${j}`} path={fromSlot(bay, core, j % 4)} t0={T.go + j * T.depart} t1={T.go + j * T.depart + T.travelIn} showBefore showAfter={false}>
            <Pallet c={0} r={0} size={sizeOf(mb)} scale={PAD_SCALE} hover={{ factory: `PARTITION ${j}`, metrics: [mbText(mb)] }} />
          </Mover>
        );
      })}
    </g>
  );
}

function Repartitioned({ target }: { target: number }) {
  const sizes = repartResult("repartition", target);
  return (
    <g>
      {sizes.map((mb, m) => {
        const { bay, core } = outPad(m);
        const t0 = T.out + m * T.outStep;
        return (
          <Mover key={`out-${target}-${m}`} path={hubToSlot(bay, core, m % 3)} t0={t0} t1={t0 + T.travelOut}>
            <Pallet c={0} r={0} size={sizeOf(mb)} scale={PAD_SCALE} hover={{ factory: `PARTITION ${m}`, metrics: [mbText(mb)] }} />
          </Mover>
        );
      })}
    </g>
  );
}

function Survivor({ group, target }: { group: number[]; target: number }) {
  const first = group[0];
  const sum = group.reduce((a, i) => a + REPART_IN_MB[i], 0);
  const doneAt = T.merge + (coalesceGroups(target).findIndex((g) => g[0] === first)) * T.mergeStep + T.mergeTravel;
  const [merged] = usePassedEach([doneAt]);
  const { bay, core } = inPad(first);
  const [c, r] = slotTop(bay, core);
  const mb = merged ? sum : REPART_IN_MB[first];
  const skewed = merged && group.length > 1 && sum > (TOTAL_MB / coalesceGroups(target).length) * MEAN_FACTOR;
  return <Pallet c={c} r={r} h={BAY_H} size={sizeOf(mb)} scale={PAD_SCALE} skewed={skewed} hover={{ factory: merged ? `PARTITION ${coalesceGroups(target).findIndex((g) => g[0] === first)}` : `PARTITION ${first}`, metrics: [mbText(mb)] }} />;
}

function Coalesced({ target }: { target: number }) {
  const groups = coalesceGroups(target);
  return (
    <g>
      {groups.map((group, g) => {
        const t0 = T.merge + g * T.mergeStep;
        const [sc, sr] = slotTop(inPad(group[0]).bay, inPad(group[0]).core, 0.05);
        return (
          <g key={`co-${target}-${g}`}>
            <Survivor group={group} target={target} />
            {group.slice(1).map((i) => {
              const { bay, core } = inPad(i);
              const [c, r] = slotTop(bay, core, 0.05);
              return (
                <Mover key={i} path={[[c, r, BAY_H + 0.05], [sc, sr, BAY_H + 0.05]]} t0={t0} t1={t0 + T.mergeTravel} showBefore showAfter={false}>
                  <Pallet c={0} r={0} size={sizeOf(REPART_IN_MB[i])} scale={PAD_SCALE} hover={{ factory: `PARTITION ${i}`, metrics: [mbText(REPART_IN_MB[i])] }} />
                </Mover>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

function Hub({ active }: { active: boolean }) {
  const state = useStateAt<HubState>([[T.go, active ? "writing" : "idle"], [T.out, active ? "fetching" : "idle"], [T.out + 2500, "idle"]], "idle");
  return <SortingHub state={state} open={active && state !== "idle"} />;
}

function Scene() {
  const method = usePartitions((s) => s.method);
  const target = usePartitions((s) => s.target);
  const after = repartResult(method, target);
  const shuffle = method === "repartition";
  const capped = !shuffle && target > REPART_IN_MB.length;
  const big = Math.max(...after);
  const small = Math.min(...after);
  const hub: PlateItem = {
    id: "hub",
    at: [19.25, 13.3, 0],
    dx: -45,
    dy: 46,
    ring: shuffle ? "var(--warning-text)" : "var(--success-text)",
    factory: [shuffle ? "FULL SHUFFLE" : "NO SHUFFLE"],
    technical: shuffle ? ["repartition: exchange", "every row moves"] : ["coalesce: narrow dependency", "partitions merge in place"],
  };
  const items: PlateItem[] = shuffle
    ? [
        { id: "in", at: [13.9, 5.6, 1.7], dx: -40, dy: -30, factory: [`BEFORE · ${REPART_IN_MB.length} PALLETS`], technical: [`${REPART_IN_MB.length} partitions`, "after a selective filter"] },
        { id: "out", at: [17.4, 5.6, 1.7], dx: 24, dy: -30, factory: [`AFTER · ${after.length} PALLETS`], technical: [`${after.length} partitions`, `repartition(${target})`] },
        hub,
      ]
    : [
        { id: "in", at: [13.9, 5.6, 1.7], dx: -40, dy: -30, factory: [`${REPART_IN_MB.length} → ${after.length} PALLETS`, "MERGED IN PLACE"], technical: [`${REPART_IN_MB.length} → ${after.length} partitions`, capped ? "coalesce cannot add partitions" : `coalesce(${target})`] },
        ...(capped ? [] : [{ id: "skew", at: [14, 16.5, 1.5] as [number, number, number], dx: -40, dy: -30, ring: "var(--warning-text)", factory: [`LARGEST ${mbText(big)}`, `SMALLEST ${mbText(small)}`], technical: [`largest ${mbText(big)}`, `smallest ${mbText(small)}`] } satisfies PlateItem]),
        hub,
      ];
  return (
    <>
      <World>
        <Hub active={shuffle} />
        <Inputs method={method} target={target} />
        {shuffle ? <Repartitioned target={target} /> : <Coalesced target={target} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const method = usePartitions((s) => s.method);
  const target = usePartitions((s) => s.target);
  const set = usePartitions((s) => s.set);
  const schedule = useSchedule();
  const run = (m: Method, t: number) => {
    player.reset();
    set({ method: m, target: t });
    player.play();
  };
  const after = repartResult(method, target);
  const showMe = () => {
    run("coalesce", 4);
    schedule(() => run("coalesce", 16), 4000);
  };
  return (
    <>
      <MiniOverlay label={`${method}(${target})`} value={`${REPART_IN_MB.length} → ${after.length} partitions`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Method"
          value={method}
          onChange={(v) => run(v === "coalesce" ? "coalesce" : "repartition", target)}
          options={[
            { value: "repartition", label: "repartition" },
            { value: "coalesce", label: "coalesce" },
          ]}
        />
        <ControlSegmented<string> label="Target partitions" value={String(target)} onChange={(v) => run(method, Number(v))} options={TARGETS.map((x) => ({ value: String(x), label: String(x) }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const method = usePartitions((s) => s.method);
  const target = usePartitions((s) => s.target);
  const after = repartResult(method, target);
  const shuffle = method === "repartition";
  const big = Math.max(...after);
  const small = Math.min(...after);
  const capped = !shuffle && target > REPART_IN_MB.length;
  const facts: Fact[] = [
    { id: "parts", label: "Partitions", value: `${REPART_IN_MB.length} → ${after.length}`, sub: capped ? "coalesce can only reduce: it stays at 8" : `${method}(${target})` },
    { id: "shuffle", label: "Shuffle", value: shuffle ? "Yes: every pallet" : "No", sub: shuffle ? `${TOTAL_MB} MB (illustrative) through the hub` : "merged where they stand" },
    { id: "big", label: "Largest pallet", value: mbText(big), sub: `smallest ${mbText(small)}`, better: "lower" },
    { id: "even", label: "Sizes", value: big - small < 0.5 ? "Even" : `${(big / small).toFixed(1)}× apart`, sub: shuffle ? "rows redistributed evenly" : "neighbours merged by count, not size" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● ${REPART_IN_MB.length} partitions after a filter: ${REPART_IN_MB.join(", ")} MB (illustrative)` },
    { at: T.go, line: shuffle ? `● repartition(${target}): every pallet goes to the hub` : `● coalesce(${target}): neighbours merge in place` },
    { at: shuffle ? T.out : T.merge + T.mergeTravel, line: shuffle ? `● Hub regroups ${TOTAL_MB} MB into ${target} even pallets` : capped ? "▲ coalesce cannot add partitions: still 8" : `▲ Merged by neighbour: largest ${mbText(big)}, smallest ${mbText(small)}` },
    { at: shuffle ? T.out + (target - 1) * T.outStep + T.travelOut : T.merge + T.mergeTravel + 500, line: `✓ ${after.length} partitions` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Hub",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "before", label: "Before", at: 0 },
      { id: "reshape", label: "Reshape", at: T.go },
      { id: "after", label: "After", at: 4600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "sorting-hub", "workstation"]), context: [] },
  realNames: REAL_NAMES[6],
};
