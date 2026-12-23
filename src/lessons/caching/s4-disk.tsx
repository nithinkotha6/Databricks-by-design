"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, Mover, QueryToken, Stockroom, usePassedEach, useStateAt, type StockroomState } from "../service-counter";
import type { StepDef } from "../types";
import { COMPUTE_MS, diskRun, FILES, NEW_SLOT, REWRITTEN, TABLE_BYTES, WORKERS, type DiskCacheStart } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Cluster, RidingCrate, YardCrates, type SlotState } from "./parts";
import { useCaching } from "./store";
import { askLane, crateAt, fetchLane, STATIONS, STOCK_F, stockLane, WINDOW_AT, YARD_F } from "./world";

/* Step 4 · Mechanism — a query reads the table's 11 files: those not in the stockroom ride in from the yard and are copied; those already there are read locally. MODELLED sizes and times. */

const ST = STATIONS.disk;
const T = { ask: 400, at: 1500, read: 1600, gap: 260, ride: 1100, done: 7000 } as const;
const ms = (n: number) => `${Math.round(n)} ms`;
const START_OPTIONS = [
  { value: "cold" as DiskCacheStart, label: "Cold" },
  { value: "warm" as DiskCacheStart, label: "Warm" },
];
const CHANGE_OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "One file" },
];

function useDisk() {
  const disk = useCaching((s) => s.disk);
  const changed = useCaching((s) => s.changed);
  const run = diskRun(disk, changed);
  const fetched = run.files.filter((f) => !f.cached);
  const arrivals = fetched.map((_, j) => T.read + j * T.gap + T.ride);
  const end = fetched.length ? arrivals[arrivals.length - 1] : T.read + 500;
  return { disk, changed, run, fetched, arrivals, end };
}

function Scene() {
  const { disk, changed, run, fetched, arrivals, end } = useDisk();
  const landed = usePassedEach(arrivals).filter(Boolean).length;
  const finished = usePassed([end + 800]) > 0;
  const state = useStateAt<StockroomState>(run.cachedAtStart > 0 ? [[T.read, "hit"]] : [[arrivals[0] ?? Infinity, "warm"]], run.cachedAtStart > 0 ? "warm" : "cold");
  const busy = useStateAt<"idle" | "busy">([[T.at, "busy"], [end + 800, "idle"]], "idle");
  const slots: Array<SlotState | undefined> = Array.from({ length: 12 }, (_, i) => (i < FILES.length ? (changed && i === REWRITTEN ? "gone" : "live") : changed && i === NEW_SLOT ? "live" : undefined));
  const fill = (run.cachedAtStart + landed) / FILES.length;
  const [sc, sr] = [(STOCK_F.c0 + STOCK_F.c1) / 2, STOCK_F.r0];
  const [rc, rr] = crateAt(REWRITTEN);
  const items: PlateItem[] = [
    {
      id: "stock",
      at: [sc, sr, STOCK_F.h],
      dx: -30,
      dy: -46,
      ring: finished && run.pct > 0 ? "var(--success-text)" : undefined,
      factory: finished ? [`${run.pct}% READ FROM CACHE`, `${fmtBytes(run.bytesFromCache)} OF ${fmtBytes(TABLE_BYTES)} · MODELLED`] : ["STOCKROOM", disk === "cold" ? "EMPTY: THE FIRST READ FILLS IT" : "HOLDS COPIES OF THE FILES"],
      technical: finished ? [`read_io_cache_percent ${run.pct} (modelled)`, `${fmtBytes(run.bytesFromCache)} from the disk cache`] : ["Disk cache on local SSD", disk === "cold" ? "empty: filled on first read" : "holds copies of data files"],
    },
    {
      id: "yard",
      at: [YARD_F.c1 - 3, YARD_F.r0, 0.4],
      dx: 20,
      dy: -34,
      factory: ["STORAGE YARD", `${fetched.length} OF ${FILES.length} FILES FETCHED`],
      technical: ["Cloud object storage", `${fetched.length} of ${FILES.length} files read remotely`],
    },
    {
      id: "window",
      at: [WINDOW_AT[0], 52.9, 2.2],
      dx: 30,
      dy: -44,
      factory: finished ? [disk === "cold" ? "QUERY A · FIRST READ" : "QUERY B · SAME DATA", `READ ${ms(run.readMs)} · MODELLED`] : ["COUNTER WINDOW", "THE WAREHOUSE CLUSTER"],
      technical: finished ? [disk === "cold" ? "first query on the table" : "a different query, same files", `read ${ms(run.readMs)} (modelled)`] : ["SQL warehouse cluster", "driver and workers"],
    },
    ...(changed ? [{ id: "file", at: [rc, rr, 0.8] as const, dx: -150, dy: -46, ring: "var(--warning-text)", factory: ["FILE REWRITTEN BY AN UPDATE", "THE OLD COPY IS DROPPED"], technical: ["data file changed", "stale cache entry invalidated"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <YardCrates slots={slots} />
        <Stockroom f={STOCK_F} state={state} fill={fill} pct={finished ? run.pct : 0} caption={finished ? undefined : `FROM CACHE 0%`} />
        <Cluster busy={busy === "busy" ? 2 : 0} />
        <Mover path={askLane()} t0={T.ask} t1={T.at} showAfter={false}>
          <QueryToken />
        </Mover>
        {fetched.map((f, j) => (
          <Mover key={f.id} path={fetchLane(f.slot)} t0={T.read + j * T.gap} t1={T.read + j * T.gap + T.ride} showAfter={false}>
            <RidingCrate />
          </Mover>
        ))}
        <Mover path={stockLane()} t0={end} t1={end + 800} showAfter={false}>
          <RidingCrate />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function useReplay() {
  const { player } = useSim();
  const set = useCaching((s) => s.set);
  return (patch: Partial<{ disk: DiskCacheStart; changed: boolean }> = {}) => {
    const s = useCaching.getState();
    const next = { disk: s.disk, changed: s.changed, ...patch };
    player.reset();
    set(next);
    player.play();
  };
}

function Overlays() {
  const schedule = useSchedule();
  const { disk, changed, run, end } = useDisk();
  const replay = useReplay();
  const finished = usePassed([end + 800]) > 0;
  const showMe = () => {
    replay({ disk: "cold", changed: false });
    schedule(() => replay({ disk: "warm", changed: false }), 7600);
    schedule(() => replay({ disk: "warm", changed: true }), 12600);
  };
  return (
    <>
      <MiniOverlay label="Bytes from cache · modelled" value={`${fmtBytes(finished ? run.bytesFromCache : 0)} of ${fmtBytes(TABLE_BYTES)}`} />
      <ControlsOverlay>
        <ControlSegmented<DiskCacheStart> label="Disk cache" value={disk} onChange={(v) => replay({ disk: v })} options={START_OPTIONS} />
        <ControlSegmented<string> label="A file changes" value={changed ? "yes" : "no"} onChange={(v) => replay({ changed: v === "yes" })} options={CHANGE_OPTIONS} />
        <ControlButton onClick={() => replay()}>Read again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { disk, run, fetched, end } = useDisk();
  const finished = usePassed([end + 800]) > 0;
  const facts: Fact[] = [
    { id: "pct", label: "Read from cache · modelled", value: finished ? `${run.pct}%` : "…", sub: `${fmtBytes(run.bytesFromCache)} of ${fmtBytes(TABLE_BYTES)}`, better: "higher" },
    { id: "files", label: "Files fetched from storage", value: `${fetched.length} of ${FILES.length}`, sub: disk === "cold" ? "an empty cache fetches every file" : "only files not in the stockroom", better: "lower" },
    { id: "time", label: "Whole query · modelled", value: ms(run.totalMs), sub: `reading ${ms(run.readMs)} on ${WORKERS} workers, plus a fixed ${ms(COMPUTE_MS)} of compute`, better: "lower" },
    { id: "life", label: "Cleaned when", value: "Cluster restarts", sub: "or stops; stale files are dropped as they change (docs)" },
  ];
  const log = useTimedLog("s4", [
    { at: T.at, line: PANELS[4].log[0] },
    { at: fetched.length ? T.read + 200 : undefined, line: PANELS[4].log[1] },
    { at: end + 400, line: PANELS[4].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Stockroom",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "The query", at: T.ask },
      { id: "read", label: "Reading files", at: T.read },
      { id: "done", label: "Meter", at: 5400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stockroom", "storage-yard", "crate", "counter-window"]), context: [] },
  realNames: REAL_NAMES[4],
};
