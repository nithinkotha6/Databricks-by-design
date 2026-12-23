"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cartBack, cartPath, CHECKOFF_AT, checkInPath, CheckoffList, DeliveryCart, DOORBELL_AT, FileEnvelope, Mover, slotAt, STATIONS, TARGET, usePassedEach } from "../receiving-docks";
import { COPY_FILES, COPY_MAX, distinctRows, rowsAfter, toLoad, type CopyRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { LaneFile } from "./parts";
import { useIngest } from "./store";

/* Step 3 · Mechanism: COPY INTO skips files it already loaded (idempotent); `force` turns that off. */

const ST = STATIONS.doors;
const ARRIVE = 400;
const DRIVE = 1400;
const STAGGER = 150;
const LOAD_GAP = 380;
const TRAVEL = 1500;
const END = 8600;

type Copy = CopyRun & { known: number };

const timesOf = (s: Copy) => {
  const arrived = s.delivered - s.known;
  const run = arrived > 0 ? 3000 : 700;
  const load = toLoad(s);
  const starts = load.map((_, k) => run + 400 + k * LOAD_GAP);
  const end = starts.length ? starts[starts.length - 1] + TRAVEL : run + 400;
  return { arrived, run, load, starts, end, land: ARRIVE + DRIVE };
};

function Scene() {
  const s = useIngest((x) => x.copy);
  const t = timesOf(s);
  const forced = s.force && s.loaded > 0;
  const lane = COPY_FILES.slice(0, s.delivered);
  const startsPassed = usePassedEach(t.starts);
  const [runOn] = usePassedEach([t.run]);
  const newLoaded = t.load.filter((idx, k) => idx >= s.loaded && startsPassed[k]).length;
  const skipped = s.delivered - t.load.length;
  const door = DOORBELL_AT(1);
  const items: PlateItem[] = [
    {
      id: "door",
      at: [door[0], door[1], door[2]],
      dx: 14,
      dy: -52,
      factory: ["COPY INTO", runOn ? `${t.load.length} TO LOAD · ${skipped} SKIPPED` : "SCHEDULED RUN"],
      technical: ["COPY INTO", runOn ? `${t.load.length} loaded · ${skipped} skipped` : "a scheduled SQL command"],
    },
    { id: "list", at: [CHECKOFF_AT[0], CHECKOFF_AT[1], 2.4], dx: 12, dy: -44, factory: ["CHECKOFF LIST"], technical: ["Files already loaded", "are skipped"] },
    ...(runOn && skipped > 0 && !s.force ? [{ id: "skip", at: [...slotAt(1, 11), 0.7] as [number, number, number], dx: -40, dy: -44, factory: ["ALREADY LOADED", "SKIPPED"], technical: ["Loaded by an earlier run", "skipped, not read again"] } satisfies PlateItem] : []),
    ...(forced && runOn ? [{ id: "force", at: [...slotAt(1, 11), 0.7] as [number, number, number], dx: -40, dy: -44, ring: "var(--warning-text)", factory: ["FORCED: LOADED AGAIN", "DUPLICATE ROWS"], technical: ["force = true", "idempotency is off"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {t.arrived > 0 && (
          <>
            <Mover path={cartPath("A", 1, COPY_FILES[s.delivered - 1].slot)} t0={ARRIVE} t1={ARRIVE + DRIVE} showAfter={false}>
              <DeliveryCart state="arriving" load={Math.min(4, t.arrived)} />
            </Mover>
            <Mover path={cartBack("A", 1, COPY_FILES[s.delivered - 1].slot)} t0={ARRIVE + DRIVE + 200} t1={ARRIVE + DRIVE + 1400} showAfter={false}>
              <DeliveryCart state="unloaded" />
            </Mover>
          </>
        )}
        {lane.map((f, i) => (
          <LaneFile key={f.id} f={f} appear={i >= s.known ? t.land + (i - s.known) * STAGGER : null} checked={i < s.loaded} at={i >= s.loaded ? (t.starts[t.load.indexOf(i)] ?? null) : null} />
        ))}
        {t.load.map((idx, k) => (
          <Mover key={`m${idx}`} path={checkInPath(1, COPY_FILES[idx].slot)} t0={t.starts[k]} t1={t.starts[k] + TRAVEL} showAfter={false}>
            <FileEnvelope scale={0.8} state="checked" hover={false} />
          </Mover>
        ))}
        <CheckoffList c={CHECKOFF_AT[0]} r={CHECKOFF_AT[1]} h={CHECKOFF_AT[2]} checked={s.loaded + newLoaded} total={s.delivered} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const s = useIngest((x) => x.copy);
  const set = useIngest((x) => x.set);
  const t = timesOf(s);
  const [ended] = usePassedEach([t.end]);
  const go = (next: (cur: Copy) => Copy) => {
    const cur = useIngest.getState().copy;
    const after = next(cur);
    player.reset();
    set({ copy: after });
    player.play();
  };
  const carry = (cur: Copy): Copy => ({ known: cur.delivered, delivered: cur.delivered, loaded: cur.delivered, rows: rowsAfter(cur), force: cur.force });
  return (
    <>
      <MiniOverlay label="Rows in bronze (illustrative)" value={(ended ? rowsAfter(s) : s.rows).toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlButton onClick={() => go((cur) => ({ ...carry(cur), delivered: Math.min(COPY_MAX, cur.delivered + 2) }))} disabled={s.delivered >= COPY_MAX}>
          Deliver 2 more files
        </ControlButton>
        <ControlButton onClick={() => go(carry)}>Run COPY INTO again</ControlButton>
        <ControlSegmented<"false" | "true">
          label="force option"
          value={s.force ? "true" : "false"}
          onChange={(v) => go((cur) => ({ ...carry(cur), force: v === "true" }))}
          options={[
            { value: "false", label: "false" },
            { value: "true", label: "true" },
          ]}
        />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const s = useIngest((x) => x.copy);
  const t = timesOf(s);
  const [ended] = usePassedEach([t.end]);
  const after = ended ? rowsAfter(s) : s.rows;
  const dup = Math.max(0, after - (ended ? distinctRows(s.delivered) : distinctRows(s.loaded)));
  const skipped = s.delivered - t.load.length;
  const facts: Fact[] = [
    { id: "folder", label: "Files in the folder", value: s.delivered, unit: "files", sub: "illustrative day of files" },
    { id: "loaded", label: "Loaded by this run", value: t.load.length, unit: "files", sub: s.force ? "force = true: every file" : "only the files not loaded before", live: !ended },
    { id: "skipped", label: "Skipped as already loaded", value: skipped, unit: "files", sub: "idempotent: same result on a re-run" },
    { id: "rows", label: `Rows in ${TARGET.table}`, value: after.toLocaleString("en-US"), sub: dup > 0 ? `${dup.toLocaleString("en-US")} duplicate rows (illustrative counts)` : "no duplicates (illustrative counts)", better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[ARRIVE, t.run, t.end]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "COPY INTO",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "land", label: "Deliveries", at: 0 },
      { id: "run", label: "COPY INTO runs", at: 3000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["checkoff-list", "raw-delivery", "receiving-dock", "delivery-cart"]), context: [] },
  realNames: REAL_NAMES[3],
};
