"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { plural } from "../ledger-room/artifacts";
import { clock, EventRecord, RAIL } from "../conveyor-hall";
import { Board, cOf, Provenance, Rec } from "./board";
import { bandsOf, landTimes, ST, winCols } from "./common";
import { filesOf, FROM_REAL, SLIDING_10_5, totals, TUMBLING_10, windowStarts } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 3 · Mechanism — tumbling and sliding windows: the same 17 real orders under both definitions; the learner drags an order time and sees which windows count it. */

const T = { start: 300, gap: 90, end: 3600 } as const;
const EV = filesOf(0, 1);
const LAND = landTimes(EV, { 0: T.start, 1: T.start + 9 * 90 }, T.gap);
const PROBE_R = RAIL.r - 1.9;

function useRun() {
  const win = useWm((s) => s.win);
  const minute = useWm((s) => s.minute);
  const def = win === "tumbling" ? TUMBLING_10 : SLIDING_10_5;
  const byWindow = totals(EV, def);
  const probe = windowStarts(minute, def);
  const starts = [...new Set([...byWindow.keys(), ...probe])];
  return { win, minute, def, byWindow, probe, starts };
}

function Scene() {
  const { def, minute, byWindow, probe, starts } = useRun();
  const n = probe.length;
  const bands = bandsOf(starts, def).map((b) => ({ ...b, ring: probe.includes(b.w.startMin) }));
  const items: PlateItem[] = [
    {
      id: "probe",
      at: [cOf(minute), PROBE_R, 0.4],
      dx: 22,
      dy: -64,
      ring: "var(--focus-ring)",
      factory: [`AN ORDER AT ${clock(minute)}`, `COUNTS IN ${n} ${plural(n, "WINDOW").toUpperCase()}`],
      technical: [`order_ts ${clock(minute)}`, `${n} ${plural(n, "window")}`],
    },
  ];
  return (
    <>
      <World>
        <Board bands={bands} tally={winCols(byWindow)} tallyTitle={`STATE · ${def.label.toUpperCase()}`} watermark={null} watermarkLabel="WM" late={null} />
        {EV.map((e, i) => (
          <Rec key={e.tag} e={e} t0={LAND[i]} />
        ))}
        <EventRecord c={cOf(minute)} r={PROBE_R} time={clock(minute)} state="counted" scale={1.15} hover={{ real: "The order you are trying: drag the slider to move it" }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Provenance>{`${FROM_REAL}: the orders. Sliding counts are worked out by hand`}</Provenance>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { win, minute, probe } = useRun();
  const set = useWm((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    player.reset();
    set({ win: "tumbling", minute: 9 });
    player.play();
    schedule(() => set({ minute: 19 }), 1200);
    schedule(() => set({ win: "sliding" }), 2400);
    schedule(() => set({ minute: 12 }), 3600);
  };
  return (
    <>
      <MiniOverlay label={`Order at ${clock(minute)}`} value={`${probe.length} ${plural(probe.length, "window")}`} />
      <ControlsOverlay>
        <ControlSegmented<"tumbling" | "sliding"> label="Window" value={win} onChange={(v) => set({ win: v })} options={[{ value: "tumbling", label: "Tumbling 10" }, { value: "sliding", label: "Sliding 10/5" }]} />
        <Slider label="Order time" value={minute} min={0} max={29} step={1} onChange={(v) => set({ minute: v })} format={(v) => clock(v)} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { def, minute, byWindow, probe } = useRun();
  const sum = [...byWindow.values()].reduce((a, b) => a + b, 0);
  const facts: Fact[] = [
    { id: "probe", label: `Order at ${clock(minute)} counts in`, value: probe.length, unit: plural(probe.length, "window"), sub: probe.map((s) => `${clock(s)}-${clock(s + def.sizeMin)}`).join(" and ") },
    { id: "windows", label: "Windows on the board", value: byWindow.size, unit: "windows", sub: def.label },
    { id: "sum", label: "Counts on the board added up", value: sum, unit: "counts", sub: `17 orders${def.slideMin < def.sizeMin ? ", each in two windows" : ", each in one window"}` },
    { id: "run", label: "Run on Spark", value: def.id === "tumbling" ? "Captured" : "Not run", sub: def.id === "tumbling" ? "the real run used tumbling windows" : "counted by hand from the real orders" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[T.start + 400, T.start + 1200, T.start + 2200, T.end - 300]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Windows",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "orders", label: "Orders land", at: T.start },
      { id: "windows", label: "Windows", at: T.start + 1800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["window-band", "tally-board", "record"]), context: [] },
  realNames: REAL_NAMES[3],
};
