"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { HallBase, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { GoldCard } from "./cards";
import { RATE_OPTIONS } from "./controls";
import { GoldReads, Strips } from "./feed";
import { FIRST, GOLD, LAST, RATES, SLOTS, boardIndices, fmtBytes, fmtRatio, goldAfter, readsFor, rowsBetween, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdf } from "./store";
import { BOARD } from "./world";

/* Step 5 · Stream the change feed: gold starts at a version, folds the change rows of the versions it has not seen, and ends with the same answer as a rescan. */

const ST = BOARD;
const READ = 900;
const GAP = 220;

function useRange() {
  const start = useCdf((s) => s.start);
  const latest = useCdf((s) => s.latest);
  const rate = useCdf((s) => s.rate5);
  const rows = latest >= start ? rowsBetween(start, latest) : [];
  const shown = boardIndices(rows).map((i) => stripOf(rows[i]));
  const doneAt = READ + Math.max(1, shown.length) * GAP + 1100;
  return { start, latest, rate, rows, shown, doneAt, commits: Math.max(1, latest - start + 1) };
}

function Scene() {
  const { start, latest, rate, rows, shown, doneAt } = useRange();
  const [reading, done] = usePassedEach([READ, doneAt]);
  const g = goldAfter(start, latest);
  const items: PlateItem[] = [
    { id: "board", at: [35, 19.4, 3.4], dx: -300, dy: -44, factory: [`GOLD STARTS AT v${start}`, `READS v${start} TO v${latest}`], technical: [`startingVersion ${start}`, `readChangeFeed = true`] },
    { id: "gold", at: [42, 21, 1.2], dx: -190, dy: 30, ring: done ? (g.same ? "var(--success-text)" : "var(--danger-text)") : undefined, factory: ["GOLD AGGREGATOR", done ? (g.same ? "SAME AS A RESCAN" : "DIFFERS") : "FOLDING THE ROWS IN"], technical: [GOLD, done ? (g.same ? "equals a silver rescan" : "differs") : "folding the rows in"] },
  ];
  return (
    <>
      <World>
        <g key={`${start}-${latest}`}>
          <HallBase zones={["bulletin"]} belt="stopped" bulletin={{ posting: false, gold: { state: reading && !done ? "reading" : "idle", crates: done && rows.length ? 4 : 2 } }} />
          <Strips strips={shown} />
          <GoldReads strips={shown} slots={shown.map((_, i) => i)} from={READ} gap={GAP} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <GoldCard y={590} start={start} latest={latest} rate={RATES[rate]} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { start, latest, rate } = useRange();
  const set = useCdf((s) => s.set);
  const restart = (patch: Partial<{ start: number; latest: number; rate5: number }>) => {
    const next = { start, latest, rate5: rate, ...patch };
    if (patch.start !== undefined && next.start > next.latest) next.latest = next.start;
    if (patch.latest !== undefined && next.latest < next.start) next.start = next.latest;
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ start: FIRST, latest: FIRST });
    schedule(() => restart({ start: FIRST, latest: LAST }), 4200);
    schedule(() => restart({ start: LAST, latest: LAST }), 9000);
  };
  return (
    <>
      <MiniOverlay label="Stream" value={`v${start} to v${latest}`} />
      <ControlsOverlay>
        <Slider label="Start at" min={FIRST} max={LAST} value={start} onChange={(v) => restart({ start: v })} format={(v) => `v${v}`} />
        <Slider label="Silver is at" min={FIRST} max={LAST} value={latest} onChange={(v) => restart({ latest: v })} format={(v) => `v${v}`} />
        <ControlSegmented<string> label="Rows changed per night" value={String(rate)} onChange={(v) => restart({ rate5: Number(v) })} options={RATE_OPTIONS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { start, latest, rate, rows, doneAt, commits } = useRange();
  const g = goldAfter(start, latest);
  const r = readsFor(RATES[rate], commits);
  const facts: Fact[] = [
    { id: "range", label: "Versions read", value: `v${start} to v${latest}`, sub: `${commits} ${commits === 1 ? "commit" : "commits"}` },
    { id: "rows", label: "Change rows folded", value: rows.length, sub: "illustrative rows" },
    { id: "same", label: "Gold vs a rescan", value: g.same ? "Same" : "Differs", sub: "revenue by region" },
    { id: "bytes", label: "Bytes read", value: fmtBytes(r.feed), sub: r.ratio >= 1.5 ? `${fmtRatio(r.ratio)} fewer than a rescan (modelled)` : "little saved (modelled)", better: "lower" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: `● The stream starts at v${start}` },
    { at: READ, line: `● Copies of ${Math.min(rows.length, SLOTS)} strips ride to the gold aggregator` },
    { at: doneAt, line: g.same ? "✓ Gold equals a rescan of silver, without reading silver" : "✕ Gold differs from a rescan" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Silver to gold",
  script: {
    duration: 6500,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "Stream starts", at: 0 },
      { id: "read", label: "Gold reads", at: READ },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bulletin-board", "change-strip", "table-bay"]), context: [] },
  realNames: REAL_NAMES[5],
};
