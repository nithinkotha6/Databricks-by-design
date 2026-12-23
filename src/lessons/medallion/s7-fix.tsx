"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { DayCrates, GoldProducts, ReportBoard, Ride, type BarState, type DayState, type Stop } from "./parts";
import { MedPanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { fmt, money, SILVER_ROWS, TABLES, weekRevenue } from "./model";
import { useMedallion } from "./store";
import { BELT_R, CRATE, DAYS, floorCenter, MACHINES, REPORT, slotCenter, STATIONS } from "./world";

/* Step 7 · Fix it: replay from bronze: why the raw floor exists. */

const ST = STATIONS.overview;
/** Silver is wrong from day 4 on (the story of step 6). The learner presses the button at the gate. */
const BAD_FROM = 4;
const GATE = 600;
const BAD_DAYS = Array.from({ length: DAYS - BAD_FROM + 1 }, (_, i) => BAD_FROM + i);
const LIFT = 1.4;

type From = "4" | "1";

/** Times of the replay from day `from`: one crate per day leaves bronze, is rebuilt in silver, then gold is rebuilt and the dashboard recovers. */
function plan(from: number) {
  const days = Array.from({ length: DAYS - from + 1 }, (_, i) => from + i);
  const start = (k: number) => GATE + 100 + (k - from) * 450;
  const rebuilt = (k: number) => start(k) + 1150;
  const silverEnd = rebuilt(DAYS);
  const goldAt = (k: number) => silverEnd + 400 + (k - BAD_FROM) * 150;
  const reportAt = goldAt(DAYS) + 500;
  return { days, start, rebuilt, silverEnd, goldAt, reportAt, end: reportAt + 1500 };
}
const LONGEST = plan(1);

function Replay({ day, at }: { day: number; at: number }) {
  const [bc, br] = slotCenter("bronze", day - 1);
  const [sc, sr] = slotCenter("silver", day - 1);
  const lift = (t: number, c: number, r: number, h: number): Stop => ({ at: t, c, r, h });
  const stops: Stop[] = [
    lift(at, bc, br, 0),
    lift(at + 150, bc, br, LIFT),
    lift(at + 350, bc, BELT_R, LIFT),
    lift(at + 800, sc, BELT_R, LIFT),
    lift(at + 1000, sc, sr, LIFT),
    lift(at + 1150, sc, sr, 0),
  ];
  return (
    <Ride stops={stops} hideAfter>
      <Crate c={-CRATE / 2} r={-CRATE / 2} layer="bronze" size={CRATE} />
    </Ride>
  );
}

function useRun() {
  const from = Number(useMedallion((s) => s.from));
  const p = plan(from);
  const silver = usePassed(p.days.map(p.rebuilt));
  const gold = usePassed(BAD_DAYS.map(p.goldAt));
  const recovered = usePassed([p.reportAt]) > 0;
  const fixed = usePassed([GATE + 100]) > 0;
  const days: DayState[] = Array.from({ length: DAYS }, (_, i) => {
    const k = i + 1;
    const rebuilt = k >= from && k - from + 1 <= silver;
    return k >= BAD_FROM && !rebuilt ? "bad" : "ok";
  });
  const bars: BarState[] = Array.from({ length: DAYS }, (_, i) => ({ shown: true, bad: i + 1 >= BAD_FROM && i + 1 - BAD_FROM + 1 > gold }));
  return { from, p, silver, gold, recovered, fixed, days, bars };
}

function Scene() {
  const run = useRun();
  const cast = MACHINES[0];
  const [bc] = floorCenter("bronze");
  const [sc] = floorCenter("silver");
  const silverDone = run.silver >= run.p.days.length;
  const goldDone = run.gold >= BAD_DAYS.length;
  const items: PlateItem[] = [
    { id: "bronze", at: [bc, 2, 0], dx: -50, dy: -34, ring: "var(--success-text)", factory: ["BRONZE: THE REPLAY SOURCE", "never changed"], technical: [TABLES.bronze, "read again, not rewritten"] },
    silverDone
      ? { id: "silver", at: [sc, 2, 0], dx: -60, dy: -34, ring: "var(--success-text)", factory: ["SILVER REBUILT"], technical: [TABLES.silver, "recomputed from bronze"] }
      : { id: "silver", at: [sc, 2, 0], dx: -60, dy: -34, ring: "var(--danger-text)", factory: ["SILVER IS WRONG FROM DAY 4"], technical: [TABLES.silver, "amounts 100x too small"] },
    goldDone
      ? { id: "gold", at: [23.5, 6.3, 0.5], dx: -40, dy: 50, ring: "var(--success-text)", factory: ["GOLD REBUILT", "from the fixed silver"], technical: [TABLES.gold, "recomputed from silver"] }
      : { id: "gold", at: [23.5, 6.3, 0.5], dx: -40, dy: 50, ring: "var(--danger-text)", factory: ["GOLD IS WRONG TOO", "built from wrong silver"], technical: [TABLES.gold, "sums the wrong amounts"] },
    run.recovered
      ? { id: "bi", at: [REPORT.c, REPORT.r, 2], dx: -70, dy: -60, ring: "var(--success-text)", factory: [`DASHBOARD: ${money(weekRevenue(false))}`, "right again"], technical: ["Power BI shows the right total", "after the replay"] }
      : { id: "bi", at: [REPORT.c, REPORT.r, 2], dx: -70, dy: -60, ring: "var(--danger-text)", factory: [`DASHBOARD: ${money(weekRevenue(true))}`, "still wrong"], technical: ["Power BI shows the wrong total", "until the replay finishes"] },
  ];
  if (run.fixed) items.push({ id: "fix", at: [cast.c, 3, 0.9], dx: -60, dy: -50, ring: "var(--success-text)", factory: ["CAST FIXED", "amount ÷ 100, once"], technical: ["amount / 100", "bug removed, then replay"] });
  return (
    <>
      <World>
        <DayCrates floor="silver" states={run.days} />
        <GoldProducts bars={run.bars} />
        <ReportBoard c={REPORT.c} r={REPORT.r} state={run.recovered ? "ok" : "wrong"} />
        {run.p.days.map((k) => (
          <Replay key={k} day={k} at={run.p.start(k)} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { released } = useGate("rebuild");
  const run = useRun();
  const set = useMedallion((s) => s.set);
  const schedule = useSchedule();
  // A different replay range starts over at the gate, with the damage back in place.
  const choose = (from: From) => {
    player.reset();
    set({ from });
    player.play();
  };
  const showMe = () => {
    if (released) {
      player.replay();
      schedule(() => player.release("rebuild"), 900);
    } else player.release("rebuild");
  };
  return (
    <>
      <MiniOverlay label="Days rebuilt" value={`${run.silver} of ${run.p.days.length}`} />
      <ControlsOverlay>
        <ControlSegmented<From>
          label="Replay from"
          value={String(run.from) as From}
          onChange={choose}
          options={[
            { value: "4", label: "Day 4 (week)" },
            { value: "1", label: "Day 1 (all)" },
          ]}
        />
        <ControlButton onClick={() => player.release("rebuild")} disabled={released}>
          Rebuild silver from bronze
        </ControlButton>
        <ControlButton onClick={() => player.replay()} disabled={!released}>
          Start over
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const run = useRun();
  const facts: Fact[] = [
    { id: "days", label: "Days replayed", value: `${run.silver} of ${run.p.days.length}`, sub: run.from === 4 ? "only the bad week" : "everything, bad days or not" },
    { id: "rows", label: "Silver rows rebuilt", value: fmt(run.silver * SILVER_ROWS), sub: "11,700 a day · illustrative" },
    { id: "bi", label: "Dashboard shows", value: run.recovered ? money(weekRevenue(false)) : money(weekRevenue(true)), sub: "revenue of the last 7 days · illustrative", live: !run.recovered },
    { id: "src", label: "Source systems touched", value: 0, sub: "bronze held every original row" },
  ];
  return <MedPanel n={7} facts={facts} times={[GATE, GATE + 100, run.p.rebuilt(DAYS), run.p.reportAt - 500, run.p.reportAt]} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Replay",
  script: {
    duration: LONGEST.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "rebuild", label: "Rebuild", at: GATE, gate: "rebuild" },
      { id: "silver", label: "Silver", at: GATE + 100 },
      { id: "gold", label: "Gold", at: LONGEST.silverEnd + 400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "crate", "ledger", "report-screen"]), context: [] },
  realNames: REAL_NAMES[7],
};
