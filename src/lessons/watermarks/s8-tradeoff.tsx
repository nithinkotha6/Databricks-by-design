"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { clock, TALLY_AT, type TallyCol } from "../conveyor-hall";
import { Board, CHUTE_F, inView, Provenance, Rec, SPAN } from "./board";
import { ST } from "./common";
import { CAPTURED_LOST, DEFAULT_DELAY, DELAY_STOPS, EVENTS, FILES, FROM_REAL, FULL_KEYS, statsFor, TOTAL_EVENTS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 8 · Trade-off — completeness vs latency vs state size. The captured orders replayed through the kit's MODELLED watermark with the learner's delay (10 minutes = the captured run); the state store provider is a text what-if. */

const T = { first: 500, gap: 800, end: 6900 } as const;
const BT = Array.from({ length: FILES }, (_, i) => T.first + i * T.gap);

function useRun() {
  const idx = useWm((s) => s.delay8);
  const rocks = useWm((s) => s.rocks);
  const delay = DELAY_STOPS[idx];
  const k = usePassed(BT);
  const stats = statsFor(delay);
  const step = k > 0 ? stats.run.steps[k - 1] : null;
  const file = k - 1;
  const newest = k > 0 ? Math.max(...EVENTS.filter((e) => e.file === file).map((e) => e.min)) : 0;
  const from = Math.max(0, Math.floor((newest - (SPAN - 6)) / 5) * 5);
  const keys = k > 0 ? stats.keysAfter[k - 1] : 0;
  const dropped = k > 0 ? stats.droppedAfter[k - 1] : 0;
  return { idx, rocks, delay, k, stats, step, file, from, keys, dropped };
}

function Scene() {
  const { delay, rocks, k, stats, step, file, from, keys, dropped } = useRun();
  const wm = step?.wmAfterMin ?? null;
  const emitted = stats.run.steps.slice(0, Math.max(k, 0)).some((s) => s.emitted.length);
  const cols: TallyCol[] = step ? step.state.map((s) => ({ label: clock(s.window.startMin), count: s.count })) : [];
  const bands = [
    ...(step?.state ?? []).map((s) => ({ w: s.window, state: "open" as const })),
    ...(step?.emitted ?? []).map((x) => ({ w: x.window, state: "emitted" as const, count: x.count })),
  ].filter((b) => inView(b.w.startMin, from) || inView(b.w.endMin, from));
  const here = k > 0 ? EVENTS.filter((e) => e.file === file && inView(e.min, from)) : [];
  const gone = new Set(stats.droppedTags);
  const title = `STATE · ${rocks ? "ROCKSDB" : "SPARK DEFAULT"}${wm === null ? "" : ` · WM ${clock(wm)}`}`;
  const items: PlateItem[] = [
    {
      id: "store",
      at: [TALLY_AT[0] + 1.2, TALLY_AT[1], 2.4],
      dx: 28,
      dy: -40,
      factory: rocks ? ["STATE ON LOCAL DISK", "AND NATIVE MEMORY"] : ["STATE IN EXECUTOR", "JVM MEMORY"],
      technical: rocks ? ["RocksDB state store", "native memory + local disk"] : ["HDFSBackedStateStore", "JVM heap"],
    },
    ...(dropped > 0 ? [{ id: "chute", at: [CHUTE_F.c0 + 4, (CHUTE_F.r0 + CHUTE_F.r1) / 2, 0.5], dx: 20, dy: 40, ring: "var(--danger-text)", factory: [`${dropped} DROPPED`], technical: [`${dropped} orders behind the watermark`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Board
          from={from}
          bands={bands}
          tally={cols}
          tallyState={emitted ? "trimmed" : "growing"}
          tallyTitle={title}
          meter={keys / FULL_KEYS}
          watermark={wm !== null && inView(wm, from) ? wm : null}
          watermarkLabel={wm === null ? "WM" : `WM ${clock(wm)}`}
          late={dropped}
        />
        {here.map((e, i) => (
          <Rec key={e.tag} e={e} from={from} t0={BT[file] + 100 + i * 70} tv={BT[file] + 700 + i * 70} verdict={gone.has(e.tag) ? "dropped" : "counted"} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Provenance>{delay === DEFAULT_DELAY ? `${FROM_REAL}: 10 minutes is the real run` : `Modelled: ${delay} minutes on the real orders. 10 minutes is the real run`}</Provenance>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { idx, rocks, dropped, k } = useRun();
  const set = useWm((s) => s.set);
  const restart = () => {
    player.reset();
    set({ delay8: idx, rocks });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Orders dropped (modelled)" value={k > 0 ? `${dropped} of ${TOTAL_EVENTS}` : "—"} />
      <ControlsOverlay>
        <Slider label="Allowed delay" value={idx} min={0} max={DELAY_STOPS.length - 1} step={1} onChange={(v) => set({ delay8: v })} format={(v) => `${DELAY_STOPS[v]} min`} />
        <ControlSegmented<"default" | "rocks"> label="State store" value={rocks ? "rocks" : "default"} onChange={(v) => set({ rocks: v === "rocks" })} options={[{ value: "default", label: "Spark default" }, { value: "rocks", label: "RocksDB" }]} />
        <ControlButton onClick={restart}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { delay, rocks, stats } = useRun();
  const real = delay === DEFAULT_DELAY;
  const lost = stats.droppedTags.length;
  const facts: Fact[] = [
    { id: "lost", label: real ? "Orders not counted" : "Orders dropped (modelled)", value: lost, unit: "orders", sub: real ? `the captured run: ${CAPTURED_LOST} of ${TOTAL_EVENTS}` : `the captured 10 min run: ${CAPTURED_LOST}`, better: "lower" },
    { id: "keys", label: "Peak state (modelled)", value: stats.peakKeys, unit: "keys", sub: `window-and-region keys; no watermark: ${FULL_KEYS}`, better: "lower" },
    { id: "wait", label: "Wait after a window ends", value: delay === 0 ? "none" : delay, unit: delay === 0 ? undefined : "min", sub: stats.firstFinalAfter === null ? "10:00-10:10 never final in this run" : `10:00-10:10 final after ${stats.firstFinalAfter} of ${FILES} batches`, better: "lower" },
    { id: "store", label: "State store", value: rocks ? "RocksDB" : "Spark default", sub: rocks ? "native memory + local disk" : "executors' JVM memory" },
  ];
  return <MigPanel specs={PANELS} n={8} facts={facts} times={[BT[0], BT[2], BT[4], BT[6] + 500]} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Replay starts", at: BT[0] },
      { id: "mid", label: "Halfway", at: BT[3] },
      { id: "end", label: "Last batch", at: BT[6] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["watermark-line", "tally-board", "late-chute", "window-band"]), context: [] },
  realNames: REAL_NAMES[8],
};
