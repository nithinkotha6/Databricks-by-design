"use client";

import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { clock, JOIN_OUT, STATIONS, type HoldItem } from "../conveyor-hall";
import { Provenance } from "./board";
import { FROM_REAL, JOIN, JOIN_BATCHES, JOIN_ROWS, JOIN_WM, joinState, statusAt } from "./data";
import { HOLD, JoinScene } from "./join";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 7 · Mechanism — stream-stream joins buffer both sides in state: the captured join run, batch by batch (waiting, matched, expired). */

const ST = STATIONS.join;
const T = { end: 1400 } as const;

function useRun() {
  const jb = useWm((s) => s.jb);
  const rows = JOIN_ROWS.map((r) => ({ r, status: statusAt(r, jb) })).filter((x) => x.status !== "absent");
  const items: HoldItem[] = rows.map(({ r, status }) => ({ id: r.id, side: r.side, state: status === "absent" ? "waiting" : status }));
  const buffered = rows.filter((x) => x.status !== "expired").length;
  const arrivals = JOIN_ROWS.filter((r) => r.batch === jb);
  const never = JOIN_ROWS.filter((r) => r.removedIn !== null && r.removedIn <= jb && !(r.matchedIn !== null && r.matchedIn <= r.removedIn)).length;
  return { jb, items, buffered, arrivals, never, state: joinState(jb), wm: JOIN_WM[jb] };
}

function Scene() {
  const { items, arrivals, buffered, state } = useRun();
  const plates: PlateItem[] = [
    { id: "hold", at: [HOLD.c0 + 2, HOLD.r0, 0.1], dx: -20, dy: -30, factory: ["HOLDING AREA", `${buffered} ROWS WAITING OR MATCHED`], technical: ["join state", `${state.total} state rows (the engine's count)`] },
    { id: "out", at: [JOIN_OUT[0], JOIN_OUT[1], 0.3], dx: 12, dy: -34, factory: [`${state.matches} PAIRS OUT`], technical: [`${state.matches} rows written`, "append mode"] },
  ];
  return (
    <>
      <World>
        <JoinScene items={items} arrivals={arrivals} />
      </World>
      <AnchoredPlates station={ST} items={plates} />
      <Provenance>{`${FROM_REAL}: the stream-stream join run`}</Provenance>
    </>
  );
}

function Overlays() {
  const { jb, buffered } = useRun();
  const set = useWm((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ jb: 0 });
    for (let b = 1; b < JOIN_BATCHES; b++) schedule(() => set({ jb: b }), b * 900);
  };
  return (
    <>
      <MiniOverlay label="Rows buffered" value={`${buffered} rows`} />
      <ControlsOverlay>
        <Slider label="Batch" value={jb} min={0} max={JOIN_BATCHES - 1} step={1} onChange={(v) => set({ jb: v })} format={(v) => `B${v}${JOIN.batches[v].progress.summary.numInputRows === 0 ? " empty" : ""}`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { jb, buffered, never, state, wm } = useRun();
  const facts: Fact[] = [
    { id: "batch", label: `Batch B${jb}`, value: state.arrived === 0 ? "empty" : `${state.arrived} rows in`, sub: state.arrived === 0 ? "the watermark moved: state is trimmed" : "orders and shipments that arrived" },
    { id: "buffered", label: "Rows buffered", value: buffered, unit: "rows", sub: `${state.total} state rows (the engine's count)`, better: "lower" },
    { id: "pairs", label: "Pairs joined so far", value: state.matches, unit: "pairs", sub: "a shipment within 15 minutes of its order" },
    { id: "wm", label: "Watermark", value: wm === null ? "—" : clock(wm), sub: never ? `${never} rows expired with no match` : "no row has expired yet" },
  ];
  const log = PANELS[7].log.filter((_, i) => jb >= [0, 1, 4, 10][i]).map((line, i) => ({ id: `s7-${i}`, ...parseLog(line) }));
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Join state",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "state", label: "State", at: 0 },
      { id: "step", label: "Step through", at: 700 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["holding-area", "conveyor-belt", "record", "result-tray"]), context: [] },
  realNames: REAL_NAMES[7],
};
