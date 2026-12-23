"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Floor } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, ShuffleBin, SortingHub, usePassedEach, useStateAt } from "../spark-floor";
import { ALL_ROWS, blockChips, CHIP_BYTES, FEATURED, fmtVol, M, N, ROWS, rowTimes, TOTAL_CHIPS, type RowChip } from "./data";
import { arcOf, Chip, chipInfo, MapperPallet, palletTop, WorldTag } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useShuffle } from "./store";
import { binAt, HUB, mapperChipAt, MAPPER_SCALE, ST } from "./world";

/* Step 2 · Map side — each chip is hashed to a destination and written into its bin on local disk. */

const TOP = palletTop("large", MAPPER_SCALE);
const HASHES = ALL_ROWS.map((r) => rowTimes(r.mapper, r.slot).hash);
const LANDS = ALL_ROWS.map((r) => rowTimes(r.mapper, r.slot).land);
const LAST = Math.max(...LANDS);
const T = { start: HASHES[0], end: LAST + 900 } as const;

/** Chips whose bin write has landed, and chips hashed, as the playhead passes. */
function useProgress() {
  const landed = usePassedEach(LANDS);
  const hashed = usePassedEach(HASHES);
  return { landed, hashed, written: landed.filter(Boolean).length, hashedN: hashed.filter(Boolean).length };
}

function RowFlight({ row, customer }: { row: RowChip; customer: number }) {
  const { hash, leave, land } = rowTimes(row.mapper, row.slot);
  const [hashed, flying] = usePassedEach([hash, leave]);
  const [c, r] = mapperChipAt(row.mapper, row.slot);
  const [bc, br] = binAt(row.mapper, row.dest);
  const ring = row.featured === customer ? "var(--focus-ring)" : undefined;
  return (
    <>
      {!flying && <Chip c={c} r={r} h={TOP} dest={hashed ? row.dest : null} ring={ring} hover={chipInfo(row, hashed)} />}
      {hashed && !flying && <WorldTag c={c} r={r} h={TOP + 0.45} text={`${row.key} → ${row.dest}`} />}
      <Mover path={arcOf([c, r, TOP], [bc, br, 0.32], 0.7, 12)} t0={leave} t1={land} showAfter={false}>
        <Chip c={0} r={0} dest={row.dest} ring={ring} hover={false} />
      </Mover>
    </>
  );
}

function Bins({ customer, landed }: { customer: number; landed: boolean[] }) {
  const want = FEATURED[customer].dest;
  return (
    <>
      {ROWS.map((_, m) =>
        Array.from({ length: N }, (_, d) => {
          const [c, r] = binAt(m, d);
          const done = ALL_ROWS.filter((row, i) => row.mapper === m && row.dest === d && landed[i]).length;
          const fill = done / blockChips(m, d);
          return (
            <g key={`${m}-${d}`}>
              {d === want && <Floor f={{ c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: 0 }} stroke="var(--focus-ring)" strokeWidth={2} />}
              <ShuffleBin c={c} r={r} n={d} fill={fill} state="filling" scale={0.9} hover={{ real: `Shuffle block · map task ${m} → reduce task ${d}`, description: `Rows map task ${m} has for reduce task ${d}, written to local disk` }} />
            </g>
          );
        }),
      )}
    </>
  );
}

function Scene() {
  const customer = useShuffle((s) => s.customer);
  const { landed, written } = useProgress();
  const hub = useStateAt<"idle" | "writing">([[T.start - 300, "writing"], [LAST + 200, "idle"]], "idle");
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const [bc, br] = binAt(3, 1);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -50, dy: -34, factory: ["SORTING HUB"], technical: ["Exchange", "map side"] },
    ...(written > 0 ? [{ id: "bins", at: [bc, br, 0.35], dx: -50, dy: 64, factory: ["BINS ON LOCAL DISK", `${M * N} SHUFFLE BLOCKS`], technical: ["shuffle blocks", "shuffle files on local disk"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <SortingHub state={hub} count={written > 0 ? fmtVol(written * CHIP_BYTES) : undefined} />
        {ROWS.map((rows, m) => (
          <g key={m}>
            <MapperPallet m={m} />
            {rows.map((row) => (
              <RowFlight key={row.slot} row={row} customer={customer} />
            ))}
          </g>
        ))}
        <Bins customer={customer} landed={landed} />
      </World>
      <AnchoredPlates station={ST.doors} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const customer = useShuffle((s) => s.customer);
  const set = useShuffle((s) => s.set);
  const { written } = useProgress();
  return (
    <>
      <MiniOverlay label="Shuffle write" value={fmtVol(written * CHIP_BYTES)} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Follow customer" value={String(customer)} onChange={(v) => set({ customer: Number(v) })} options={FEATURED.map((f, i) => ({ value: String(i), label: f.key }))} />
        <ControlButton onClick={() => player.replay()}>Run the map side again</ControlButton>
        <ShowMeLink onClick={() => player.replay()} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { written, hashedN } = useProgress();
  const done = written === TOTAL_CHIPS;
  const facts: Fact[] = [
    { id: "write", label: "Shuffle write", value: fmtVol(written * CHIP_BYTES), sub: "to local disk, not to storage", live: !done },
    { id: "placed", label: "Chips placed", value: `${written} of ${TOTAL_CHIPS}`, sub: `${hashedN} hashed` },
    { id: "bins", label: "Bins", value: M * N, unit: "bins", sub: `${M} tasks × ${N} destinations` },
    { id: "net", label: "Network bytes", value: "0 MB", sub: "nothing is sent yet" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[300, T.start, T.start + 2400, T.end - 500]} />;
}

export const step2: StepDef = {
  station: ST.doors,
  zone: "Map side",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Four map tasks", at: 0 },
      { id: "hash", label: "Hash the keys", at: T.start },
      { id: "written", label: "Written", at: LAST },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "shuffle-bin", "sorting-hub"]), context: [] },
  realNames: REAL_NAMES[2],
};
