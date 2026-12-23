"use client";

import { usePassed, useSim } from "@/sim/context";
import { Floor } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { DayCrates, GoldProducts, ReportBoard, type BarState, type DayState } from "./parts";
import { MedPanel, useTimedLog } from "./panel";
import { REAL_NAMES } from "./panels";
import { fmt, money, SILVER_ROWS, TABLES, weekRevenue } from "./model";
import { useMedallion } from "./store";
import { DAYS, floorCenter, MACHINES, REPORT, slotCorner, STATIONS } from "./world";

/* Step 6 · Break it: a silver bug corrupts a week of data. */

const ST = STATIONS.overview;
const FIRST = 4;
const SHIP = 500;
const AT = (day: number) => 900 + (day - FIRST) * 450;
const DAY_TIMES = Array.from({ length: DAYS - FIRST + 1 }, (_, i) => AT(FIRST + i));
const GOLD_TIMES = DAY_TIMES.map((t) => t + 250);
const REPORT_AT = AT(DAYS) + 500;
const END = REPORT_AT + 1500;

type Day = "4" | "8";

/** The silver and gold state the playhead has reached: days processed so far, and whether the bug has hit them. */
function useRun() {
  const bugOn = useMedallion((s) => s.bugOn);
  const bugDay = Number(useMedallion((s) => s.bugDay));
  const silver = usePassed(DAY_TIMES);
  const gold = usePassed(GOLD_TIMES);
  const wrong = usePassed([REPORT_AT]) > 0;
  const hit = (day: number, processed: number) => bugOn && day >= bugDay && day <= FIRST - 1 + processed;
  const days: DayState[] = Array.from({ length: DAYS }, (_, i) => (hit(i + 1, silver) ? "bad" : "ok"));
  const bars: BarState[] = Array.from({ length: DAYS }, (_, i) => ({ shown: true, bad: hit(i + 1, gold) }));
  const bad = days.filter((d) => d === "bad").length;
  return { bugOn, bugDay, silver, days, bars, bad, wrong: bugOn && wrong, reported: wrong };
}

/** An info ring under the silver crate that is being processed. */
function DayRing({ day }: { day: number }) {
  const t = AT(day);
  const on = usePassed([t, t + 400]) === 1;
  if (!on) return null;
  const [c, r] = slotCorner("silver", day - 1);
  return <Floor f={{ c0: c - 0.1, c1: c + 0.9, r0: r - 0.1, r1: r + 0.9, h: 0 }} stroke="var(--info-text)" strokeWidth={2.5} />;
}

function Scene() {
  const run = useRun();
  const shipped = usePassed([SHIP]) > 0;
  const cast = MACHINES[0];
  const [bc] = floorCenter("bronze");
  const items: PlateItem[] = [];
  if (run.bugOn) {
    items.push({ id: "bronze", at: [bc, 2, 0], dx: -50, dy: -34, ring: "var(--success-text)", factory: ["BRONZE UNTOUCHED"], technical: [TABLES.bronze, "every original row intact"] });
    if (shipped) items.push({ id: "bug", at: [cast.c, 3, 0.9], dx: -60, dy: -50, ring: "var(--danger-text)", factory: ["CAST: BUG SHIPPED", "amount ÷ 100 twice"], technical: ["amount / 100 / 100", "wrong cast logic"] });
    if (run.bars.some((b) => b.bad)) items.push({ id: "gold", at: [23.5, 6.3, 0.5], dx: -40, dy: 50, ring: "var(--danger-text)", factory: ["GOLD BARS COLLAPSE", "built from wrong silver"], technical: [TABLES.gold, "sums the wrong amounts"] });
    if (run.wrong) items.push({ id: "bi", at: [REPORT.c, REPORT.r, 2], dx: -70, dy: -60, ring: "var(--danger-text)", factory: [`DASHBOARD: ${money(weekRevenue(true))}`, "no error raised"], technical: ["Power BI shows the wrong total", "no error raised"] });
  }
  return (
    <>
      <World>
        {Array.from({ length: DAYS - FIRST + 1 }, (_, i) => (
          <DayRing key={i} day={FIRST + i} />
        ))}
        <DayCrates floor="silver" states={run.days} />
        <GoldProducts bars={run.bars} />
        <ReportBoard c={REPORT.c} r={REPORT.r} state={run.wrong ? "wrong" : "ok"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useMedallion((s) => s.set);
  const run = useRun();
  // Reset wipes the step's slice, so the choices are set after it.
  const restart = (patch: { bugOn?: boolean; bugDay?: Day } = {}) => {
    const next = { bugOn: run.bugOn, bugDay: String(run.bugDay) as Day, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Days corrupted" value={`${run.bad} of ${DAYS}`} />
      <ControlsOverlay>
        <Switch label="Silver bug" checked={run.bugOn} onChange={(v) => restart({ bugOn: v })} />
        <ControlSegmented<Day>
          label="Bug ships on"
          value={String(run.bugDay) as Day}
          onChange={(v) => restart({ bugDay: v })}
          options={[
            { value: "4", label: "Day 4 · a week" },
            { value: "8", label: "Day 8 · 3 days" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ bugOn: true, bugDay: "4" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const run = useRun();
  const first = AT(run.bugDay);
  const facts: Fact[] = [
    { id: "days", label: "Silver days corrupted", value: `${run.bad} of ${DAYS}`, sub: run.bad ? `${fmt(run.bad * SILVER_ROWS)} rows wrong · illustrative` : "silver is correct", better: "lower" },
    { id: "bi", label: "Dashboard shows", value: run.wrong ? money(weekRevenue(true)) : money(weekRevenue(false)), sub: "revenue of the last 7 days · illustrative", live: !run.reported },
    { id: "err", label: "Errors raised", value: 0, sub: "the job reports success", better: "lower" },
    { id: "bronze", label: "Bronze rows changed", value: 0, sub: "the originals are intact", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: SHIP, line: run.bugOn ? "▲ Bug ships: amounts divided by 100 twice" : "● Silver bug off: every day is correct" },
    { at: run.bugOn ? first : undefined, line: `✕ Silver days ${run.bugDay} to ${DAYS} corrupted, gold bars collapse` },
    { at: REPORT_AT, line: run.bugOn ? "✕ Dashboard shows the wrong revenue · no error raised" : "✓ Dashboard shows the right revenue" },
  ]);
  return <MedPanel n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Silver bug",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ship", label: "Ship", at: SHIP },
      { id: "week", label: "Week", at: AT(FIRST) },
      { id: "report", label: "Report", at: REPORT_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "crate", "report-screen", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[6],
};
