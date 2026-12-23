"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtSize, keyColor, Mover, ShuffleBin, SortingHub, usePassedEach, useStateAt } from "../spark-floor";
import { blockBytes, fetchTimes, fmtVol, M, N, REMOTE_SHARE, WRITE_BYTES } from "./data";
import { Arc, arcOf, MapperPallet, ReducerPallet } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useShuffle } from "./store";
import { arrivalAt, binAt, HUB, reducerAt, ST } from "./world";

/* Step 3 · The exchange — every reducer fetches its bin from every mapper: an M × N web. */

const PAIRS = Array.from({ length: M * N }, (_, i) => ({ m: Math.floor(i / N), n: i % N }));
const ARRIVE = PAIRS.map(({ m, n }) => fetchTimes(m, n).t1);
const LAST = Math.max(...ARRIVE);
const T = { start: 1600, end: LAST + 900 } as const;

const pathOf = (m: number, n: number) => {
  const [bc, br] = binAt(m, n);
  const [ac, ar] = arrivalAt(n, m);
  return arcOf([bc, br, 0.32], [ac, ar, 0.32], 2.4);
};

/** Blocks arrived, bytes read, and bytes sent over the network as the playhead passes each arrival. */
function useArrivals() {
  const done = usePassedEach(ARRIVE);
  const read = PAIRS.reduce((sum, { m, n }, i) => (done[i] ? sum + blockBytes(m, n) : sum), 0);
  return { done, blocks: done.filter(Boolean).length, read, network: read * REMOTE_SHARE };
}

function Packet({ m, n, dim }: { m: number; n: number; dim: boolean }) {
  const { t0, t1 } = fetchTimes(m, n);
  const source = useStateAt<"filling" | "fetched">([[t0, "fetched"]], "filling");
  const [bc, br] = binAt(m, n);
  return (
    <>
      <ShuffleBin c={bc} r={br} h={0} n={n} fill={1} state={source} scale={0.9} hover={{ real: `Shuffle block · map task ${m} → reduce task ${n}`, description: "Written by the map task; waits for its reducer" }} />
      <Mover path={pathOf(m, n)} t0={t0} t1={t1} ease={false}>
        <g opacity={dim ? 0.3 : 1}>
          <ShuffleBin c={0} r={0} n={n} fill={1} scale={0.9} hover={{ real: `Shuffle block · map task ${m} → reduce task ${n}`, description: "Fetched over the network by the reduce task" }} />
        </g>
      </Mover>
    </>
  );
}

function Scene() {
  const lane = useShuffle((s) => s.lane);
  const { done, blocks } = useArrivals();
  const hub = useStateAt<"idle" | "fetching">([[T.start - 300, "fetching"], [LAST + 200, "idle"]], "idle");
  const lit = (n: number) => lane === "all" || lane === String(n);
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const [bc, br] = binAt(1, 1);
  const [rc, rr] = reducerAt(1);
  const got = (n: number) => PAIRS.reduce((sum, p, i) => (p.n === n && done[i] ? sum + blockBytes(p.m, n) : sum), 0);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -110, dy: -30, factory: ["SORTING HUB"], technical: ["Exchange", "fetches in flight"] },
    { id: "bins", at: [bc, br, 0.35], dx: -120, dy: 84, factory: [`${M * N} BINS WAITING`], technical: ["shuffle blocks", "on the map workers' disks"] },
    { id: "red", at: [rc, rr, 1.0], dx: 36, dy: -44, ring: lane === "all" ? undefined : "var(--focus-ring)", factory: [`REDUCER R1 FETCHES ${M} BINS`], technical: ["reduce task 1", `shuffle read from ${M} map tasks`] },
  ];
  return (
    <>
      <World>
        <SortingHub state={hub} count={blocks > 0 ? `${blocks}/${M * N}` : undefined} />
        {Array.from({ length: M }, (_, m) => (
          <MapperPallet key={m} m={m} state="done" />
        ))}
        {Array.from({ length: N }, (_, n) => (
          <ReducerPallet key={n} n={n} count={got(n) > 0 ? fmtSize(got(n), 0) : undefined} />
        ))}
        {PAIRS.map(({ m, n }) => (
          <Arc key={`a${m}${n}`} path={pathOf(m, n)} color={keyColor(n)} at={T.start - 500} dim={!lit(n)} />
        ))}
        {PAIRS.map(({ m, n }) => (
          <Packet key={`p${m}${n}`} m={m} n={n} dim={!lit(n)} />
        ))}
      </World>
      <AnchoredPlates station={ST.exchange} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const lane = useShuffle((s) => s.lane);
  const set = useShuffle((s) => s.set);
  const { read } = useArrivals();
  return (
    <>
      <MiniOverlay label="Shuffle read" value={fmtVol(read)} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Light the arcs of"
          value={lane}
          onChange={(v) => set({ lane: v })}
          options={[
            { value: "all", label: "All" },
            ...Array.from({ length: N }, (_, n) => ({ value: String(n), label: `R${n}` })),
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Fetch again</ControlButton>
        <ShowMeLink onClick={() => player.replay()} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { read, network, blocks } = useArrivals();
  const done = blocks === M * N;
  const facts: Fact[] = [
    { id: "write", label: "Shuffle write", value: fmtSize(WRITE_BYTES, 0), sub: "done in stage 1" },
    { id: "read", label: "Shuffle read", value: fmtVol(read), sub: `${blocks} of ${M * N} blocks fetched`, live: !done },
    { id: "net", label: "Network bytes", value: fmtVol(network), sub: "3 of every 4 bytes cross it", live: !done },
    { id: "spill", label: "Spill", value: "0 MB", sub: "nothing is merged yet" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[300, T.start, T.start + 2200, T.end - 500]} />;
}

export const step3: StepDef = {
  station: ST.exchange,
  zone: "Sorting hub",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Bins ready", at: 0 },
      { id: "fetch", label: "Fetch", at: T.start },
      { id: "fetched", label: "Fetched", at: LAST },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "shuffle-bin", "pallet"]), context: [] },
  realNames: REAL_NAMES[3],
};
