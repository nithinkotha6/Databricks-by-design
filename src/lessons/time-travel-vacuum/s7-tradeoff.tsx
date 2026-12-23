"use client";

import { World } from "@/sim/Stage";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtKB, fmtMB, plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { LAST_VERSION, liveAt } from "../ledger-room/story";
import { RestingCheckpoint } from "../delta-log/parts";
import { at, box, LOTS, STATIONS } from "../delta-log/world";
import { DEFAULT_FILE_DAYS, DEFAULT_LOG_DAYS, fmtStored, LIVE_BYTES, tradeoff } from "./model";
import { TtPage } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt } from "./store";

/* Step 7 · Trade-off — log retention vs file retention vs storage: time travel reaches as far as the shorter clock. */

const ST = STATIONS.rest;
const HORIZON = 90;
const LOG_CHOICES = [7, 30, 90] as const;
const FILE_CHOICES = [1, 7, 30, 90] as const;
const LIVE_FILES = liveAt(LAST_VERSION).length;
/** Block area on the yard floor: tiles² per file (a picture of bytes, not a measurement). */
const AREA = 0.1;
const side = (files: number) => Math.sqrt(files * AREA);
/** The days-back axis along the yard's empty bottom row: 0 days at the left, the horizon at the right. */
const dayU = (d: number) => 0.8 + (4.6 * d) / HORIZON;
const AXIS_V = { log: [4.2, 4.55], files: [4.7, 5.05], reach: [4.1, 5.15] } as const;

const BAND_INFO = {
  log: { objectId: "ledger-page", factory: "LOG KEPT", real: "delta.logRetentionDuration", description: "How far back the ledger still has its pages" },
  files: { objectId: "crate", factory: "FILES KEPT", real: "delta.deletedFileRetentionDuration", description: "How long a removed crate waits in the yard before VACUUM may haul it" },
} as const;

function Scene() {
  const logDays = useTt((s) => s.logDays);
  const fileDays = useTt((s) => s.fileDays);
  const m = tradeoff(logDays, fileDays);
  const liveSide = side(LIVE_FILES);
  const keptSide = side(fileDays);
  const yardC = LOTS.yard.c0;
  const yardR = LOTS.yard.r0;
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "live", at: at("yard", 0.8 + liveSide / 2, 0.9 + liveSide / 2, 0.55), dx: -150, dy: -10, factory: ["LIVE TABLE", `${LIVE_FILES} FILES · ${fmtMB(LIVE_BYTES)}`], technical: ["files in the current version", `${LIVE_FILES} files · ${fmtMB(LIVE_BYTES)}`] },
    {
      id: "kept",
      at: at("yard", 2.5 + keptSide / 2, 0.9 + keptSide / 2, 0.5),
      dx: 20,
      dy: -30,
      factory: [`FILES KEPT ${fileDays} ${fileDays === 1 ? "DAY" : "DAYS"}`, `×${m.keptFiles} · ${fmtStored(m.keptBytes)} · ILLUSTRATIVE`],
      technical: ["deletedFileRetentionDuration", `${fileDays} d · ${fmtStored(m.keptBytes)} (illustrative)`],
    },
    {
      id: "log",
      at: at("room", 0.9, 0.9, 0.1),
      dx: 20,
      dy: -26,
      factory: [`LOG KEPT ${logDays} DAYS`, `×${m.keptPages} PAGES · ${fmtKB(m.logBytes)} · ILLUSTRATIVE`],
      technical: ["logRetentionDuration", `${logDays} d · ${fmtKB(m.logBytes)} (illustrative)`],
    },
    {
      id: "reach",
      at: at("yard", dayU(m.reach), AXIS_V.reach[1], 0),
      dx: -120,
      dy: 70,
      ring: "var(--success-text)",
      factory: ["TIME TRAVEL REACHES", `${m.reach} ${m.reach === 1 ? "DAY" : "DAYS"}`],
      technical: ["min(log, files)", `${m.reach} ${plural(m.reach, "day")}`],
    },
  ];
  return (
    <>
      <World>
        <Hoverable info={{ objectId: "crate", factory: "LIVE TABLE", real: `${LIVE_FILES} files`, description: "The files of the current version, drawn by their bytes", metrics: [fmtMB(LIVE_BYTES)] }}>
          <Box f={box("yard", 0.8, 0.8 + liveSide, 0.9, 0.9 + liveSide, 0.5)} mat="silver" sheen />
        </Hoverable>
        <Hoverable info={{ objectId: "crate", factory: "REMOVED FILES KEPT", real: "Model: one removed file per day", description: "Ghosted crates waiting for VACUUM", metrics: [`${m.keptFiles} ${plural(m.keptFiles, "file")} · ${fmtStored(m.keptBytes)}`] }}>
          <Box f={box("yard", 2.5, 2.5 + keptSide, 0.9, 0.9 + keptSide, 0.5)} mat="silver" ghost />
        </Hoverable>
        {/* The days-back axis: paper = the log, silver = the files, green = what time travel can reach */}
        <Floor f={box("yard", 0.8, dayU(m.reach), AXIS_V.reach[0], AXIS_V.reach[1], 0)} fill="color-mix(in srgb, var(--success-fill) 30%, transparent)" stroke="var(--success-text)" strokeWidth={1.5} />
        <Hoverable info={BAND_INFO.log}>
          <Box f={box("yard", 0.8, dayU(logDays), AXIS_V.log[0], AXIS_V.log[1], 0.12)} mat="paper" shadow={false} />
        </Hoverable>
        <Hoverable info={BAND_INFO.files}>
          <Box f={box("yard", 0.8, dayU(fileDays), AXIS_V.files[0], AXIS_V.files[1], 0.12)} mat="silver" shadow={false} />
        </Hoverable>
        {[DEFAULT_FILE_DAYS, DEFAULT_LOG_DAYS, HORIZON].map((d) => (
          <WorldLine key={d} points={[[yardC + dayU(d), yardR + 4.05], [yardC + dayU(d), yardR + 5.2]]} stroke="var(--scene-lane)" width={1} dash="2 3" />
        ))}
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <TtPage key={v} v={v} />
        ))}
        <RestingCheckpoint />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

type Pick = `${number}`;

function Overlays() {
  const schedule = useSchedule();
  const logDays = useTt((s) => s.logDays);
  const fileDays = useTt((s) => s.fileDays);
  const set = useTt((s) => s.set);
  const m = tradeoff(logDays, fileDays);
  // The scene is a pure function of the two choices, so a change needs no restart.
  const showMe = () => {
    set({ logDays: DEFAULT_LOG_DAYS, fileDays: 90 });
    schedule(() => set({ logDays: 7, fileDays: 90 }), 1800);
    schedule(() => set({ logDays: DEFAULT_LOG_DAYS, fileDays: DEFAULT_FILE_DAYS }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Time travel reaches" value={`${m.reach} ${plural(m.reach, "day")}`} />
      <ControlsOverlay>
        <ControlSegmented<Pick>
          label="Log retention"
          value={`${logDays}`}
          onChange={(v) => set({ logDays: Number(v) })}
          options={LOG_CHOICES.map((d) => ({ value: `${d}` as Pick, label: `${d} d` }))}
        />
        <ControlSegmented<Pick>
          label="File retention"
          value={`${fileDays}`}
          onChange={(v) => set({ fileDays: Number(v) })}
          options={FILE_CHOICES.map((d) => ({ value: `${d}` as Pick, label: `${d} d` }))}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const logDays = useTt((s) => s.logDays);
  const fileDays = useTt((s) => s.fileDays);
  const m = tradeoff(logDays, fileDays);
  const facts: Fact[] = [
    { id: "reach", label: "Time travel reaches", value: m.reach, unit: plural(m.reach, "day"), sub: "the shorter of the two clocks" },
    { id: "history", label: "History listed", value: logDays, unit: "days", sub: m.pagesWithoutFiles > 0 ? `${m.pagesWithoutFiles} days have no files` : "every listed day is readable" },
    { id: "kept", label: "Removed files kept", value: m.keptFiles, unit: plural(m.keptFiles, "file"), sub: `${fmtStored(m.keptBytes)} · illustrative`, better: "lower" },
    { id: "stored", label: "Stored", value: fmtStored(m.stored), sub: `illustrative: live ${fmtMB(LIVE_BYTES)} + kept + log` },
  ];
  const log = useTimedLog("s7", [
    { at: 0, line: `● Log kept ${logDays} days, files kept ${fileDays} days` },
    { at: 0, line: `● Time travel reaches back ${m.reach} ${plural(m.reach, "day")}` },
    {
      at: 0,
      line:
        m.pagesWithoutFiles > 0
          ? `▲ History lists ${m.pagesWithoutFiles} days you cannot read`
          : m.filesBeyondReach > 0
            ? `▲ ${m.filesBeyondReach} days of kept files that no page lets you reach`
            : "✓ Both clocks agree: nothing is wasted",
    },
    { at: logDays < fileDays ? 0 : undefined, line: "▲ Databricks Runtime 18.0+ requires log retention at least the file retention" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Retention",
  script: {
    duration: 1200,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "settle", label: "Settle", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger-page", "crate", "ghost", "version-scrubber"]), context: [] },
  realNames: REAL_NAMES[7],
};
