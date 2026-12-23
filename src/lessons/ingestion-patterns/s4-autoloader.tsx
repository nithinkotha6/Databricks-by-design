"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cartBack, cartPath, checkInPath, DeliveryCart, DOORBELL_AT, FileEnvelope, fmtCount, fmtUnits, Mover, RECEIPT_AT, ReceiptRoll, slotAt, STATIONS, usePassedEach } from "../receiving-docks";
import { fmtShare, MODEL, onLane, rowsFor, seqOf, STOPS_4 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CostCard, LaneFile } from "./parts";
import { useIngest } from "./store";

/* Step 4 · Mechanism: Auto Loader (`cloudFiles`) takes new files in as they land; the same slider shows which dock keeps up (modelled). */

const ST = STATIONS.doors;
const FILES = onLane(2, 4, 5, 12);
const END = 9800;
const DRIVE = 1100;
const TRAVEL = 1400;
const PRINT = 700;

type Mode = "always" | "once";

/** When each file lands, when the dock picks it up, and when its line prints. "always": one cart per file, picked up right after; "once": one cart, then one run. */
function timesOf(mode: Mode) {
  const land = FILES.map((_, i) => (mode === "always" ? 500 + i * 1400 + DRIVE : 1800 + i * 120));
  const pick = FILES.map((_, i) => (mode === "always" ? land[i] + 500 : 3600 + 300 + i * 400));
  const print = pick.map((p) => p + PRINT);
  return { land, pick, print, done: pick[pick.length - 1] + TRAVEL };
}

function Scene() {
  const mode = useIngest((s) => s.mode);
  const t = timesOf(mode);
  const printed = usePassedEach(t.print);
  const [finished] = usePassedEach([t.done]);
  const [started] = usePassedEach([t.pick[0]]);
  const door = DOORBELL_AT(2);
  const lines = FILES.flatMap((f, i) => (printed[i] ? [`#${i + 1} ${seqOf(f)}.parquet`] : []));
  const state = finished ? (mode === "always" ? "WAITING FOR MORE FILES" : "RUN ENDED") : started ? "CHECKING IN" : "LISTENING";
  const items: PlateItem[] = [
    {
      id: "door",
      at: [door[0], door[1], door[2]],
      dx: 14,
      dy: -52,
      factory: ["AUTO LOADER", state],
      technical: ["Auto Loader (cloudFiles)", mode === "always" ? "a stream that keeps running" : ".trigger(availableNow=True)"],
    },
    { id: "roll", at: [RECEIPT_AT[0], RECEIPT_AT[1], 1.4], dx: -150, dy: 56, factory: ["RECEIPT ROLL", "ONE LINE PER FILE"], technical: ["Checkpoint (RocksDB)", "files already ingested"] },
    { id: "new", at: [...slotAt(2, 14), 0.7], dx: -40, dy: -44, factory: ["NEW FILES ONLY"], technical: ["Files it has not ingested"] },
  ];
  return (
    <>
      <World>
        {mode === "always" &&
          FILES.map((f, i) => (
            <g key={`c${f.id}`}>
              <Mover path={cartPath("A", 2, f.slot)} t0={t.land[i] - DRIVE} t1={t.land[i]} showAfter={false}>
                <DeliveryCart state="arriving" load={1} />
              </Mover>
              <Mover path={cartBack("A", 2, f.slot)} t0={t.land[i] + 100} t1={t.land[i] + 1000} showAfter={false}>
                <DeliveryCart state="unloaded" />
              </Mover>
            </g>
          ))}
        {mode === "once" && (
          <>
            <Mover path={cartPath("A", 2, FILES[FILES.length - 1].slot)} t0={400} t1={1800} showAfter={false}>
              <DeliveryCart state="arriving" load={4} />
            </Mover>
            <Mover path={cartBack("A", 2, FILES[FILES.length - 1].slot)} t0={2000} t1={3200} showAfter={false}>
              <DeliveryCart state="unloaded" />
            </Mover>
          </>
        )}
        {FILES.map((f, i) => (
          <LaneFile key={f.id} f={f} appear={t.land[i]} checked={false} at={t.pick[i]} />
        ))}
        {FILES.map((f, i) => (
          <Mover key={`m${f.id}`} path={checkInPath(2, f.slot)} t0={t.pick[i]} t1={t.pick[i] + TRAVEL} showAfter={false}>
            <FileEnvelope scale={0.8} />
          </Mover>
        ))}
        <ReceiptRoll c={RECEIPT_AT[0]} r={RECEIPT_AT[1]} h={RECEIPT_AT[2]} lines={lines} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const mode = useIngest((s) => s.mode);
  const stop = useIngest((s) => s.stop4);
  const set = useIngest((s) => s.set);
  const files = STOPS_4[stop];
  const al = rowsFor(files)[2];
  const restart = (m: Mode) => {
    player.reset();
    set({ mode: m, stop4: stop });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Auto Loader (modelled)" value={`${fmtUnits(al.units)} · ${fmtShare(al.ratio)} of budget`} />
      <CostCard title="Work per day · modelled" rows={rowsFor(files)} note={`${fmtCount(files)} new files a day, ${MODEL.HISTORY_DAYS} days of history, budget ${fmtCount(MODEL.BUDGET_UNITS)} reads a day. Weights are illustrative.`} />
      <ControlsOverlay>
        <ControlSegmented<Mode>
          label="Trigger"
          value={mode}
          onChange={restart}
          options={[
            { value: "always", label: "Always on" },
            { value: "once", label: "Run once" },
          ]}
        />
        <Slider label="Files per day" value={stop} min={0} max={STOPS_4.length - 1} step={1} onChange={(v) => set({ stop4: v })} format={(v) => fmtCount(STOPS_4[v])} />
        <ControlButton onClick={() => restart(mode)}>Run again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const mode = useIngest((s) => s.mode);
  const stop = useIngest((s) => s.stop4);
  const t = timesOf(mode);
  const landed = usePassedEach(t.land).filter(Boolean).length;
  const printed = usePassedEach(t.print).filter(Boolean).length;
  const files = STOPS_4[stop];
  const rows = rowsFor(files);
  const keep = rows.filter((r) => r.applies && r.keepsUp).map((r) => r.label);
  const facts: Fact[] = [
    { id: "landed", label: "Files landed", value: landed, unit: `of ${FILES.length}`, sub: "illustrative files", live: landed < FILES.length },
    { id: "roll", label: "Checked in on the roll", value: printed, unit: `of ${FILES.length}`, sub: "each file only once" },
    { id: "trigger", label: "Trigger", value: mode === "always" ? "Always on" : "Run once", sub: mode === "always" ? "files are picked up as they land" : "runs, takes what has landed, stops" },
    { id: "keeps", label: `At ${fmtCount(files)} files a day`, value: keep.length ? keep.length : "None", unit: keep.length ? "of 3 file docks keep up" : "", sub: "modelled: weights are illustrative" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[t.land[0], t.pick[0], t.print[t.print.length - 1], t.done]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Auto Loader",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "land", label: "Files land", at: 0 },
      { id: "intake", label: "Checked in", at: 3600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receiving-dock", "receipt-roll", "raw-delivery", "delivery-cart"]), context: [] },
  realNames: REAL_NAMES[4],
};
