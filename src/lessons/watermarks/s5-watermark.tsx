"use client";

import { useTransform } from "framer-motion";
import { useSim, useT, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, clock, usePassedEach, WATERMARK_R, type TallyCol } from "../conveyor-hall";
import { Board, cOf, Provenance, Rec } from "./board";
import { landTimes, ST } from "./common";
import { DELAY_STOPS, DEFAULT_DELAY, filesOf, FROM_REAL, statsFor, wmAfterFile } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 5 · Mechanism — watermark = latest event time seen minus the allowed delay. The captured run (10 minutes) moved it in B1 and B3, each an empty batch; other delays are modelled. */

const T = { f0: 500, wm1: 2400, f1: 3200, wm2: 5000, end: 7000 } as const;
const EV = filesOf(0, 1);
const LAND = landTimes(EV, { 0: T.f0, 1: T.f1 }, 120);
const MAX = [Math.max(...filesOf(0).map((e) => e.min)), Math.max(...EV.map((e) => e.min))];
const TRAYS: { n: number; at: [number, number]; t: number; empty?: boolean }[] = [
  { n: 0, at: [0.9, 18.3], t: T.f0 },
  { n: 1, at: [2.1, 18.3], t: T.wm1 - 300, empty: true },
  { n: 2, at: [0.9, 19.9], t: T.f1 },
  { n: 3, at: [2.1, 19.9], t: T.wm2 - 300, empty: true },
];

function useRun() {
  const idx = useWm((s) => s.delay5);
  const delay = DELAY_STOPS[idx];
  const [wm1, wm2, done] = usePassedEach([T.wm1, T.wm2, T.wm2 + 800]);
  const run = statsFor(delay).run;
  const wm = [wmAfterFile(0, delay), wmAfterFile(1, delay)];
  // Windows the watermark has finalised by each stage: the model emits at step n the windows the watermark after file n-2 passed.
  const emittedBy = (f: number) => run.steps.slice(0, f + 2).flatMap((s) => s.emitted);
  const emitted = done ? emittedBy(1) : wm1 ? emittedBy(0) : [];
  const landedFile = usePassedEach([LAND[8] + 450, LAND[16] + 450]);
  const fileNow = landedFile[1] ? 1 : landedFile[0] ? 0 : -1;
  const open: TallyCol[] =
    fileNow < 0
      ? []
      : run.steps[fileNow].state
          .filter((s) => !emitted.some((x) => x.window.startMin === s.window.startMin))
          .map((s) => ({ label: clock(s.window.startMin), count: s.count }));
  return { idx, delay, wm1, wm2, done, wm, emitted, open, run, fileNow };
}

function Scene() {
  const t = useT();
  const { delay, wm1, wm2, done, wm, emitted, open, run } = useRun();
  const line = useTransform(t, [T.wm1, T.wm1 + 1, T.wm2, T.wm2 + 800], [wm[0], wm[0], wm[0], wm[1]], { clamp: true });
  const stage = done ? 1 : wm1 && !wm2 ? 0 : -1;
  const shownWm = stage < 0 ? null : wm[stage];
  const dropped = new Set(run.steps[1].dropped.map((d) => d.id));
  const fated = usePassed([T.f1 + 1400]) > 0;
  const lateCount = fated ? EV.filter((e) => e.file === 1 && dropped.has(e.tag)).length : 0;
  const bands = [0, 10, 20].map((s) => {
    const x = emitted.find((e) => e.window.startMin === s);
    return { w: { startMin: s, endMin: s + 10 }, state: x ? ("emitted" as const) : ("open" as const), count: x?.count };
  });
  const items: PlateItem[] =
    shownWm === null
      ? []
      : [
          {
            id: "wm",
            at: [cOf(shownWm), WATERMARK_R[1], 0.2],
            dx: 26,
            dy: 4,
            ring: "var(--focus-ring)",
            factory: [`WATERMARK ${clock(shownWm)}`, `${clock(MAX[stage])} − ${delay} MIN`],
            technical: [`eventTime.max ${clock(MAX[stage])}`, `eventTime.watermark ${clock(shownWm)}`],
          },
        ];
  return (
    <>
      <World>
        <Board
          bands={bands}
          tally={open}
          tallyState={emitted.length ? "trimmed" : "growing"}
          tallyTitle="STATE STORE"
          watermark={wm1 ? line : null}
          watermarkLabel={shownWm === null ? `WM ${clock(wm[0])}` : `WM ${clock(shownWm)}`}
          late={lateCount}
        />
        {TRAYS.map((tr) => (
          <TrayAt key={tr.n} {...tr} />
        ))}
        {EV.map((e, i) => (
          <Rec key={e.tag} e={e} t0={LAND[i]} tv={dropped.has(e.tag) && e.file === 1 ? T.f1 + 1400 : undefined} verdict={dropped.has(e.tag) && e.file === 1 ? "dropped" : undefined} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Provenance>{delay === DEFAULT_DELAY ? `${FROM_REAL}: this is the real watermark, B1 and B3` : "Modelled: the kit's watermark model on the real orders. 10 minutes is the real run"}</Provenance>
    </>
  );
}

function TrayAt({ n, at, t, empty }: { n: number; at: [number, number]; t: number; empty?: boolean }) {
  const [on, off] = usePassedEach([t, t + 900]);
  return <BatchTray c={at[0]} r={at[1]} h={0.1} n={n} state={off ? "committed" : on ? "processing" : "planned"} rows={empty ? 0 : 3} scale={0.75} />;
}

function Overlays() {
  const { player } = useSim();
  const { idx, done, wm1, wm } = useRun();
  const set = useWm((s) => s.set);
  const wmNow = done ? wm[1] : wm1 ? wm[0] : null;
  return (
    <>
      <MiniOverlay label="Watermark" value={wmNow === null ? "—" : clock(wmNow)} />
      <ControlsOverlay>
        <Slider label="Allowed delay" value={idx} min={0} max={DELAY_STOPS.length - 1} step={1} onChange={(v) => set({ delay5: v })} format={(v) => `${DELAY_STOPS[v]} min`} />
        <ShowMeLink
          onClick={() => {
            player.reset();
            set({ delay5: DELAY_STOPS.indexOf(DEFAULT_DELAY) });
            player.play();
          }}
        />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { delay, done, wm1, wm, emitted, fileNow } = useRun();
  const stage = done ? 1 : wm1 ? 0 : -1;
  const real = delay === DEFAULT_DELAY;
  const facts: Fact[] = [
    { id: "max", label: "Latest event time seen", value: fileNow < 0 ? "—" : clock(MAX[fileNow]), sub: fileNow < 0 ? "waiting for batch B0" : `after batch B${fileNow * 2}`, live: fileNow < 0 },
    { id: "delay", label: "Allowed delay", value: delay, unit: "min", sub: real ? "the captured run" : "modelled" },
    { id: "wm", label: "Watermark", value: stage < 0 ? "—" : clock(wm[stage]), sub: stage < 0 ? "starts at the epoch: no data seen" : `${real ? `B${stage * 2 + 1}, an empty batch` : "modelled"}`, live: stage < 0 },
    { id: "final", label: "Windows final", value: emitted.length, unit: "windows", sub: emitted.length ? emitted.map((x) => `${clock(x.window.startMin)}-${clock(x.window.endMin)} = ${x.count}`).join(", ") : "none yet" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[T.f0 + 1300, T.wm1 + 500, T.f1 + 1200, T.wm2 + 900]} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Watermark",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "b0", label: "Batch B0", at: T.f0 },
      { id: "b1", label: "Empty batch B1", at: T.wm1 },
      { id: "b2", label: "Batch B2", at: T.f1 },
      { id: "b3", label: "Empty batch B3", at: T.wm2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["watermark-line", "window-band", "tally-board", "batch-tray"]), context: [] },
  realNames: REAL_NAMES[5],
};
