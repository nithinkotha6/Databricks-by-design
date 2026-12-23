"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ClockOverlay, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtMB, plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { FILES, LAST_VERSION, liveAt } from "../ledger-room/story";
import { RestingCheckpoint, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, standAt, STATIONS } from "../delta-log/world";
import { BEFORE_DELETE, brokenAt, DEFAULT_FILE_DAYS, eligibleFiles, REMOVED } from "./model";
import { CrateMark, crateTop, Crew, FileCrate, kindAt, Probe, Rail, railU, READER_V, roomPlate, TtPage, yardPlate } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt } from "./store";

/* Step 5 · Mechanism — VACUUM hauls away files that have been out of the table for longer than the retention period. */

const ST = STATIONS.rest;
const A = REMOVED;
const RETENTION_H = DEFAULT_FILE_DAYS * 24;

const HOME = standAt("yard", 3.0, 5.85);
const IN = standAt("yard", 3.0, 4.6);
const LANE = standAt("yard", 1.875, 4.6);
const AT_A = standAt("yard", 1.875, 1.15);
const OUT = standAt("yard", 3.0, 7.6);

const GO = 900;
const SPEED = 2.4;
const TO_A = route(GO, SPEED, [HOME, IN, LANE, AT_A]);
const ARRIVE = TO_A.end;
/** The crew checks the crate, then takes it (or leaves it). */
const PICK = ARRIVE + 900;
const BACK = route(PICK, SPEED, [AT_A, LANE, IN, HOME]);
const HAUL = route(PICK, SPEED, [AT_A, LANE, IN, HOME, OUT]);
const END = HAUL.end + 700;

type Act = "haul" | "return";
const actOf = (days: number, dry: boolean): Act => (!dry && eligibleFiles(days * 24, RETENTION_H).length > 0 ? "haul" : "return");
const crewKeys = (act: Act): Key[] =>
  act === "haul" ? [[0, HOME[0], HOME[1]], ...TO_A.keys, ...HAUL.keys, [END, OUT[0], OUT[1]]] : [[0, HOME[0], HOME[1]], ...TO_A.keys, ...BACK.keys, [END, HOME[0], HOME[1]]];

function Scene() {
  const days = useTt((s) => s.days);
  const dry = useTt((s) => s.dry);
  const probe = useTt((s) => s.probe);
  const eligible = eligibleFiles(days * 24, RETENTION_H);
  const act = actOf(days, dry);
  const [arrived, picked] = usePassedEach([ARRIVE, PICK]);
  const deleted = act === "haul" && picked;
  const gone = deleted ? eligible : [];
  const version = probe ?? LAST_VERSION;
  const broken = brokenAt(version, gone);
  const live = liveAt(version).length;
  const isEligible = eligible.includes(A.id);
  const ringOf = (id: string) => (id === A.id && arrived && !deleted ? (isEligible ? "var(--warning-text)" : "var(--success-text)") : undefined);
  const aPlate: PlateItem = deleted
    ? { id: "a", at: crateTop(A.id), dx: -176, dy: 22, ring: "var(--success-text)", factory: [`FILE ${A.id}: HAULED AWAY`, `${fmtMB(A.bytes)} FREED`], technical: ["file deleted from storage", `${A.bytes.toLocaleString("en-US")} bytes`] }
    : !arrived
      ? { id: "a", at: crateTop(A.id), dx: -176, dy: 22, factory: [`FILE ${A.id}: REMOVED`, `${days} ${days === 1 ? "DAY" : "DAYS"} AGO`], technical: [`remove · v${A.removedAt}`, `unreferenced ${days} d`] }
      : isEligible && dry
        ? { id: "a", at: crateTop(A.id), dx: -176, dy: 22, ring: "var(--warning-text)", factory: ["DRY RUN: WOULD DELETE", `FILE ${A.id}`], technical: ["DRY RUN lists it", "nothing is deleted"] }
        : isEligible
          ? { id: "a", at: crateTop(A.id), dx: -176, dy: 22, ring: "var(--warning-text)", factory: [`FILE ${A.id}: OVER ${DEFAULT_FILE_DAYS} DAYS`, "HAUL IT"], technical: [`unreferenced ${days} d`, `> retention ${DEFAULT_FILE_DAYS} d`] }
          : { id: "a", at: crateTop(A.id), dx: -176, dy: 22, ring: "var(--success-text)", factory: [`FILE ${A.id}: KEEP`, `${days} D, LIMIT ${DEFAULT_FILE_DAYS} D`], technical: [`unreferenced ${days} d`, `<= retention ${DEFAULT_FILE_DAYS} d`] };
  const items: PlateItem[] = [
    yardPlate(["contoso.silver.orders", `retention ${DEFAULT_FILE_DAYS} days`]),
    roomPlate,
    ...(probe === null ? [aPlate] : []),
    ...(probe !== null
      ? [
          {
            id: "probe",
            at: at("room", railU(probe), READER_V, 1.1),
            dx: -180,
            dy: 72,
            ring: broken.length ? "var(--danger-text)" : "var(--success-text)",
            factory: broken.length ? ["READER", `v${probe}: FILE ${broken.join(", ")} MISSING`] : ["READER", `v${probe} · ${live} ${live === 1 ? "FILE" : "FILES"}`],
            technical: broken.length ? [`VERSION AS OF ${probe}`, `file ${broken[0]} not found`] : [`VERSION AS OF ${probe}`, `${live} ${plural(live, "file")}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <g key={`${days}-${dry}`}>
          {FILES.map((f) => (
            <FileCrate key={f.id} id={f.id} kind={kindAt(f.id, version, gone)} ring={ringOf(f.id)} />
          ))}
          <Crew keys={crewKeys(act)} carryFrom={act === "haul" ? PICK : Infinity} />
        </g>
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <TtPage key={v} v={v} dim={probe !== null && v > probe} ring={probe === v ? "var(--focus-ring)" : undefined} />
        ))}
        <RestingCheckpoint />
        <Rail last={LAST_VERSION} />
        {probe !== null && <Probe version={probe} light={broken.length ? "crimson" : "green"} />}
        {probe !== null && broken.map((id) => <CrateMark key={id} id={id} kind="fail" />)}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const days = useTt((s) => s.days);
  const probe = useTt((s) => s.probe);
  const set = useTt((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ days: number; dry: boolean }>) => {
    player.reset();
    set({ days, dry: false, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ days: DEFAULT_FILE_DAYS - 4, dry: false });
    schedule(() => restart({ days: DEFAULT_FILE_DAYS + 1, dry: false }), END + 500);
    schedule(() => set({ probe: BEFORE_DELETE }), 2 * END + 1000);
    schedule(() => set({ probe: A.removedAt }), 2 * END + 2600);
  };
  return (
    <>
      <ClockOverlay time={`+${days} ${days === 1 ? "day" : "days"} · illustrative`} />
      <MiniOverlay label="File A out for" value={`${days} ${days === 1 ? "day" : "days"}`} />
      <ControlsOverlay>
        <Slider label="Days since DELETE" min={0} max={14} value={days} onChange={(v) => restart({ days: v })} format={(v) => `${v} d`} />
        <ControlButton onClick={() => restart({ dry: true })}>Dry run</ControlButton>
        <ControlButton onClick={() => restart({ dry: false })}>Run VACUUM</ControlButton>
        <Slider label="Read as of" min={0} max={LAST_VERSION} value={probe ?? LAST_VERSION} onChange={(v) => set({ probe: v })} format={(v) => `v${v}`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const days = useTt((s) => s.days);
  const dry = useTt((s) => s.dry);
  const probe = useTt((s) => s.probe);
  const eligible = eligibleFiles(days * 24, RETENTION_H);
  const act = actOf(days, dry);
  const [arrived, picked] = usePassedEach([ARRIVE, PICK]);
  const deleted = act === "haul" && picked;
  const broken = probe === null ? [] : brokenAt(probe, deleted ? eligible : []);
  const eligibleText = eligible.length ? `${eligible.join(", ")} · ${fmtMB(A.bytes)}` : "none";
  const facts: Fact[] = [
    { id: "age", label: "File A out for", value: days, unit: plural(days, "day"), sub: `illustrative · limit ${DEFAULT_FILE_DAYS} days` },
    { id: "eligible", label: "Over the limit", value: arrived ? eligibleText : "checking…", sub: arrived ? (eligible.length ? "VACUUM may delete these" : `${days} is not more than ${DEFAULT_FILE_DAYS}`) : "listing the yard", live: !arrived },
    { id: "deleted", label: "Deleted", value: deleted ? `${eligible.length} ${plural(eligible.length, "file")}` : "0 files", sub: dry ? "dry run: nothing deleted" : deleted ? `${fmtMB(A.bytes)} freed` : picked ? "nothing to haul" : "not yet", better: "none" },
    { id: "travel", label: "Time travel", value: probe === null ? "not tried" : broken.length ? `v${probe}: broken` : `v${probe}: works`, sub: probe === null ? "scrub back after VACUUM" : broken.length ? `file ${broken.join(", ")} is gone` : "its files are in the yard" },
  ];
  const log = useTimedLog("s5", [
    { at: GO, line: `● VACUUM${dry ? " … DRY RUN" : ""}: listing the yard (${FILES.length} files)` },
    { at: ARRIVE, line: eligible.length ? `● File ${A.id}: out of the table ${days} days, limit ${DEFAULT_FILE_DAYS}` : `● File ${A.id}: out ${days} ${plural(days, "day")}, limit ${DEFAULT_FILE_DAYS}: keep it` },
    { at: PICK, line: !eligible.length ? "✓ Nothing to delete" : dry ? `● DRY RUN: would delete ${A.id} (${fmtMB(A.bytes)}), nothing deleted` : `✓ ${A.id} hauled away · ${fmtMB(A.bytes)} freed` },
    { at: probe !== null && deleted ? PICK : undefined, line: broken.length ? `✕ Reader at v${probe}: file ${broken.join(", ")} not found` : `● Reader at v${probe}: its files are still in the yard` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Yard",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "go", label: "Crew leaves", at: GO },
      { id: "check", label: "Check", at: ARRIVE },
      { id: "haul", label: "Haul", at: PICK },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["scrap-crew", "crate", "ghost", "version-scrubber", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
