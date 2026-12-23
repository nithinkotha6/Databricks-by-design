"use client";

import { useAfter, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtSize, Mover, ShuffleBin, SortingHub, SpillPuddle, usePassedEach } from "../spark-floor";
import { ARRIVALS, CHIP_BYTES, FEATURED, fmtVol, GROUPS, M, N, SORTED, spillBytesToy, spillChips, TOY, WRITE_BYTES } from "./data";
import { Chip, chipInfo, palletTop, ReducerPallet, WorldTag } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useShuffle } from "./store";
import { arrivalAt, reducerAt, reducerChipAt, REDUCER_SCALE, ST } from "./world";

/* Step 4 · Reduce side — merge the bins, sort by key, aggregate; spill when memory is short. */

const TOP = palletTop("large", REDUCER_SCALE);
const MERGE = 1200;
const SORT = 3400;
const AGG = 5000;
const SORT_MS = 900;
const AGG_MS = 700;
const DONE = 6400;
const END = 7400;
const RING = "var(--focus-ring)";

/** When mapper m's bin for reducer n slides onto the pallet. */
const mergeTimes = (m: number, n: number) => {
  const t0 = MERGE + m * 250 + n * 60;
  return { t0, t1: t0 + 700 };
};
const LAST_MERGE = Math.max(...Array.from({ length: M * N }, (_, i) => mergeTimes(Math.floor(i / N), i % N).t1));

/** Per chip: its place in arrival order, sorted order, and in the aggregated layout. */
const PLAN = ARRIVALS.map((rows, n) => {
  const groupOfSorted: number[] = [];
  const leaderOfSorted: boolean[] = [];
  SORTED[n].forEach((row, s) => {
    const prev = SORTED[n][s - 1];
    const leader = !prev || prev.key !== row.key;
    leaderOfSorted.push(leader);
    groupOfSorted.push(leader ? (groupOfSorted[s - 1] ?? -1) + 1 : groupOfSorted[s - 1]);
  });
  return rows.map((row, i) => {
    const s = SORTED[n].indexOf(row);
    return { row, i, s, g: groupOfSorted[s], leader: leaderOfSorted[s], count: GROUPS[n][groupOfSorted[s]].count, arrive: mergeTimes(row.mapper, n).t1 };
  });
});

function ReduceChip({ n, i }: { n: number; i: number }) {
  const { row, s, g, leader, count, arrive } = PLAN[n][i];
  const [arrived, sorting, aggregating, aggregated] = usePassedEach([arrive, SORT, AGG, AGG + AGG_MS]);
  if (!arrived) return null;
  const [fc, fr] = reducerChipAt(n, i);
  const [sc, sr] = reducerChipAt(n, s);
  const [gc, gr] = reducerChipAt(n, g);
  const ring = row.featured === n ? RING : undefined;
  const info = chipInfo(row, true);
  if (!sorting) return <Chip c={fc} r={fr} h={TOP} dest={n} ring={ring} hover={info} />;
  if (!aggregating)
    return (
      <Mover path={[[fc, fr], [sc, sr]]} t0={SORT} t1={SORT + SORT_MS}>
        <Chip c={0} r={0} h={TOP} dest={n} ring={ring} hover={info} />
      </Mover>
    );
  return (
    <>
      <Mover path={[[sc, sr], [gc, gr]]} t0={AGG} t1={AGG + AGG_MS} showAfter={leader}>
        <Chip c={0} r={0} h={TOP} dest={n} ring={ring} layers={aggregated && leader && count > 1 ? 2 : 1} hover={info} />
      </Mover>
      {aggregated && leader && count > 1 && <WorldTag c={gc} r={gr} h={TOP + 0.4} text={`×${count}`} />}
    </>
  );
}

function Reducer({ n, short }: { n: number; short: boolean }) {
  const [c, r] = reducerAt(n);
  const [arrivedLast, done] = usePassedEach([LAST_MERGE, DONE]);
  const merged = usePassedEach(PLAN[n].map((p) => p.arrive)).filter(Boolean).length;
  const spilled = short && spillChips(n, true) > 0 && arrivedLast;
  const state = done ? "done" : arrivedLast ? "running" : "idle";
  return (
    <>
      <ReducerPallet n={n} state={state} count={merged > 0 ? fmtSize(merged * CHIP_BYTES, 0) : undefined} />
      {spilled && <SpillPuddle c={c + 0.95} r={r + 0.1} size="small" />}
      {Array.from({ length: M }, (_, m) => {
        const [ac, ar] = arrivalAt(n, m);
        const { t0, t1 } = mergeTimes(m, n);
        return (
          <Mover key={m} path={[[ac, ar, 0], [c, r, TOP]]} t0={t0} t1={t1} showBefore showAfter={false}>
            <ShuffleBin c={0} r={0} n={n} fill={1} scale={0.9} hover={{ real: `Shuffle block · map task ${m} → reduce task ${n}`, description: "Fetched; waiting to be merged" }} />
          </Mover>
        );
      })}
      {PLAN[n].map((p) => (
        <ReduceChip key={p.i} n={n} i={p.i} />
      ))}
    </>
  );
}

function usePhase() {
  const [merging, sorted, aggregated, done] = usePassedEach([MERGE, SORT + SORT_MS, AGG + AGG_MS, DONE]);
  const merged = usePassedEach([LAST_MERGE])[0];
  return { merging, merged, sorted, aggregated, done };
}

function Scene() {
  const short = useShuffle((s) => s.short);
  const { merging, merged, sorted, aggregated } = usePhase();
  const [rc, rr] = reducerAt(1);
  const key = FEATURED[1].key;
  const plate = aggregated
    ? { factory: [`${key}: ${GROUPS[1].find((g) => g.key === key)?.count} CHIPS → 1`], technical: ["final HashAggregate", `sum(price) for ${key}`] }
    : sorted
      ? { factory: ["SORTED BY KEY"], technical: ["sort by customer_id", "equal keys side by side"] }
      : merged
        ? { factory: ["BINS MERGED"], technical: ["merged shuffle blocks", "one partition"] }
        : merging
          ? { factory: ["MERGING THE BINS"], technical: ["merge shuffle blocks", "from 4 map tasks"] }
          : { factory: ["REDUCER R1", "HOLDS ITS 4 BINS"], technical: ["reduce task 1", "shuffle read done"] };
  const [pc, pr] = reducerAt(0);
  const items: PlateItem[] = [
    { id: "phase", at: [rc, rr, 1.0], dx: -230, dy: -70, ring: aggregated ? "var(--success-text)" : undefined, ...plate },
    ...(short && merged ? [{ id: "spill", at: [pc + 0.95, pr + 0.1, 0.1], dx: 60, dy: -20, ring: "var(--warning-text)", factory: ["SPILL"], technical: ["Spill (disk)", "memory share is full"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <SortingHub state="idle" />
        {Array.from({ length: N }, (_, n) => (
          <Reducer key={n} n={n} short={short} />
        ))}
      </World>
      <AnchoredPlates station={ST.reduce} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const short = useShuffle((s) => s.short);
  const set = useShuffle((s) => s.set);
  const merged = useAfter(LAST_MERGE);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (v: boolean) => {
    player.reset();
    set({ short: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Spill" value={merged ? fmtVol(spillBytesToy(short)) : "0 MB"} />
      <ControlsOverlay>
        <ControlSegmented<"enough" | "short">
          label="Memory per task"
          value={short ? "short" : "enough"}
          onChange={(v) => restart(v === "short")}
          options={[
            { value: "enough", label: "Enough" },
            { value: "short", label: "Short" },
          ]}
        />
        <ControlButton onClick={() => restart(short)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const short = useShuffle((s) => s.short);
  const { merged, aggregated } = usePhase();
  const facts: Fact[] = [
    { id: "write", label: "Shuffle write", value: fmtSize(WRITE_BYTES, 0), sub: "done in stage 1" },
    { id: "read", label: "Shuffle read", value: fmtSize(WRITE_BYTES, 0), sub: "every bin fetched" },
    { id: "net", label: "Network bytes", value: fmtSize(TOY.remoteBytes, 0), sub: "3 of every 4 bytes" },
    { id: "spill", label: "Spill (illustrative)", value: merged ? fmtVol(spillBytesToy(short)) : "0 MB", sub: short ? "memory share holds 7 chips" : "every partition fits", better: "lower", live: !aggregated },
  ];
  const rows = [
    { at: MERGE + 200, line: "● Reducers merge their four bins" },
    { at: LAST_MERGE, line: short ? `▲ Memory is short: ${fmtSize(spillBytesToy(true), 0)} spilled to local disk` : "● Every partition fits in memory" },
    { at: SORT, line: "● Rows sorted by key" },
    { at: AGG, line: "● Equal keys added up" },
    { at: DONE, line: `✓ Result: ${GROUPS.map((g) => g.length).join(", ")} customers per reducer` },
  ];
  const log = useTimedLog("s4", rows);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST.reduce,
  zone: "Reduce side",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "fetched", label: "Bins in hand", at: 0 },
      { id: "merge", label: "Merge", at: MERGE },
      { id: "sort", label: "Sort", at: SORT },
      { id: "aggregate", label: "Aggregate", at: AGG },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "shuffle-bin", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[4],
};
