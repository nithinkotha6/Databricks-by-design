"use client";

import { usePassed, useSim } from "@/sim/context";
import { Bot } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Hovered, info } from "../security-office/parts";
import { BOT_AT, CompactionPress, EnvelopeSwarm, fmtCount, MaintenanceBot, maintenancePlan, pageAt, PRESS_AT, SCRAP_AT, useStateAt } from "../tuning-shop";
import type { StepDef } from "../types";
import { ADDED, FILES, TABLE, VERSIONS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CommitPage, HEAP, PAD, useClimb, useCount, YARD_PRESS } from "./shop";
import { useSmall, type Level } from "./store";

/* Step 6 · Predictive optimization — DOCUMENTED, not run here: an automatic crew schedules OPTIMIZE, then VACUUM after the retention window. The file counts are the modelled story. */

const ST = YARD_PRESS;
const T = { bot: 600, work: 1800, out0: 2400, work1: 4600, seal: 5000, vacuum: 6400, vacuumEnd: 7400, done: 8000 } as const;
const PLAN = maintenancePlan();
const SCOPE: Record<Level, { sql: string; text: string }> = {
  table: { sql: `ALTER TABLE ${TABLE} ENABLE PREDICTIVE OPTIMIZATION`, text: "ON FOR THIS TABLE" },
  schema: { sql: "ALTER SCHEMA contoso.bronze ENABLE PREDICTIVE OPTIMIZATION", text: "ON FOR THE SCHEMA: ITS TABLES INHERIT" },
  catalog: { sql: "ALTER CATALOG contoso ENABLE PREDICTIVE OPTIMIZATION", text: "ON FOR THE CATALOG: ITS TABLES INHERIT" },
};

function usePassedAfter(t: number) {
  return usePassed([t]) > 0;
}

function useCrew() {
  const po = useSmall((s) => s.po) === "on";
  const level = useSmall((s) => s.level);
  const clear = useClimb(T.work, T.work1, 14);
  const filled = useClimb(T.out0, T.work1, 8);
  const gone = usePassedAfter(T.vacuum);
  const afterOpt = usePassedAfter(T.work1);
  const small = po ? Math.round(FILES * (1 - clear)) : FILES;
  const crates = po ? Math.round(ADDED * filled) : 0;
  const ghost = po && afterOpt && !gone;
  return { po, level, small, crates, ghost, gone };
}

function Scene() {
  const { po, level, small, crates, ghost, gone } = useCrew();
  const bot = useStateAt([[T.bot, "scheduled"], [T.work, "working"], [T.work1, "scheduled"], [T.vacuum, "working"], [T.vacuumEnd, "idle"]] as const, "idle");
  const press = useStateAt([[T.work, "pressing"], [T.work1, "idle"]] as const, "idle");
  const page = useStateAt([[T.work1, "draft"], [T.seal, "sealed"]] as const, "none");
  const [pc, pr] = pageAt(3);
  const items: PlateItem[] = [
    po
      ? { id: "bot", at: [BOT_AT[0], BOT_AT[1], 2.4], dx: -230, dy: -44, factory: ["PREDICTIVE OPTIMIZATION", SCOPE[level].text, "DOCUMENTED, NOT RUN HERE"], technical: [SCOPE[level].sql, "documented, not run here"] }
      : { id: "bot", at: [BOT_AT[0], BOT_AT[1], 2.4], dx: -230, dy: -44, factory: ["PREDICTIVE OPTIMIZATION OFF", "NOBODY SCHEDULES OPTIMIZE"], technical: ["DISABLE or INHERIT off", "files keep piling up"] },
    ...(po ? [{ id: "crew", at: [SCRAP_AT[0], SCRAP_AT[1], 1.8] as const, dx: 30, dy: -30, factory: ["SCRAP CREW", "VACUUM COMES LATER"], technical: ["VACUUM", "after the retention window: 7 days by default"] }] : []),
    ...(po && gone ? [{ id: "later", at: [HEAP.c, HEAP.r, 0.3] as const, dx: -70, dy: -10, factory: ["7 DAYS LATER", "THE REMOVED FILES ARE DELETED"], technical: ["VACUUM ran", "default retention is 7 days"] }] : []),
    ...(page === "sealed" ? [{ id: "ledger", at: [pc, pr, 0.3] as const, dx: -150, dy: 54, factory: [`PAGE v${VERSIONS.optimize}`, "OPTIMIZE, RUN BY THE BOT"], technical: [`commit ${VERSIONS.optimize}: OPTIMIZE`, "modelled"] }] : []),
  ];
  return (
    <>
      <World>
        {small > 0 && <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={small} />}
        {ghost && <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={FILES} ghost label="removed, still on disk" />}
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state={po ? press : "idle"} />
        {crates > 0 && <EnvelopeSwarm kind="crate" c={PAD.c} r={PAD.r} size={PAD.size} count={crates} label={false} />}
        <MaintenanceBot c={BOT_AT[0]} r={BOT_AT[1]} state={po ? bot : "idle"} />
        <Hovered i={info("worker-bot", "SCRAP CREW", "VACUUM", "Hauls away files the table no longer references, once they are past the retention window")}>
          <Bot c={SCRAP_AT[0]} r={SCRAP_AT[1]} kind="worker" light={po && gone ? "green" : "off"} scale={1.4} />
        </Hovered>
        {page !== "none" && po && <CommitPage i={3} v={VERSIONS.optimize} state={page} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { po, level } = useCrew();
  const set = useSmall((s) => s.set);
  const shown = useCount(T.work, T.work1, FILES, po ? ADDED : FILES, fmtCount);
  const apply = (patch: { po?: "on" | "off"; level?: Level }) => {
    const cur = useSmall.getState();
    const next = { po: cur.po, level: cur.level, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    apply({ po: "off" });
    schedule(() => apply({ po: "on", level: "table" }), 3500);
    schedule(() => apply({ po: "on", level: "catalog" }), 12000);
  };
  return (
    <>
      <MiniOverlay label="Files · modelled story" value={shown} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off"> label="Predictive optimization" value={po ? "on" : "off"} onChange={(v) => apply({ po: v })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ControlSegmented<Level> label="Enabled at" value={level} onChange={(v) => apply({ level: v })} options={[{ value: "table", label: "Table" }, { value: "schema", label: "Schema" }, { value: "catalog", label: "Catalog" }]} />
        <ControlButton onClick={() => apply({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { po, level, small, crates, gone } = useCrew();
  const facts: Fact[] = [
    { id: "files", label: "Files in the table · modelled", value: fmtCount(small + crates), sub: po ? "the bot ran OPTIMIZE" : "nobody ran OPTIMIZE", better: "lower" },
    { id: "ops", label: "It queues", value: po ? "OPTIMIZE, VACUUM, ANALYZE" : "Nothing", sub: "documented: when each is cost effective" },
    { id: "where", label: "Runs on", value: "Serverless jobs", sub: "serverless compute for jobs, billed as such (documented)" },
    { id: "scope", label: "Covers", value: "Managed tables", sub: po ? `enabled at the ${level}${gone ? "; VACUUM ran after 7 days" : ""}` : "external tables are not covered" },
  ];
  const log = useTimedLog("s6", [
    { at: po ? T.bot : undefined, line: PANELS[6].log[0] },
    { at: po ? T.work : undefined, line: `● The bot queues OPTIMIZE: ${PLAN[0].reason} (modelled)` },
    { at: po ? T.vacuum : undefined, line: PANELS[6].log[2] },
    { at: po ? undefined : T.work1, line: "▲ Predictive optimization is off: the files stay as they are" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Press bay",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "schedule", label: "Scheduled", at: T.bot },
      { id: "optimize", label: "OPTIMIZE", at: T.work },
      { id: "vacuum", label: "VACUUM", at: T.vacuum },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["maintenance-bot", "compaction-press", "envelope", "crate"]), context: [] },
  realNames: REAL_NAMES[6],
};
