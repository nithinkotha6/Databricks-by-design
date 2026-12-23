"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtMB, plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { FILES, LAST_VERSION, file, liveAt, type FileId } from "../ledger-room/story";
import { Actor, RestingCheckpoint, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, crateSlot, standAt, STATIONS } from "../delta-log/world";
import { BEFORE_DELETE, brokenAt, DEFAULT_FILE_DAYS, eligibleFiles, REMOVED, retentionRefused } from "./model";
import { CrateMark, crateTop, Crew, FileCrate, kindAt, Probe, Rail, railU, READER_V, roomPlate, TtPage, yardPlate, type CrateKind } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt, type Retention } from "./store";

/* Step 6 · Break it — 0-hour retention: the crew hauls away a file a long query still needs, and time travel to its version breaks. */

const ST = STATIONS.rest;
const A = REMOVED;
/** Illustrative: file A left the table minutes ago when VACUUM runs. */
const AGE_H = 0.1;
const HOURS: Record<Retention, number> = { "7d": DEFAULT_FILE_DAYS * 24, "0h": 0 };

const HOME = standAt("yard", 3.0, 5.85);
const IN = standAt("yard", 3.0, 4.6);
const LANE = standAt("yard", 1.875, 4.6);
const AT_A = standAt("yard", 1.875, 1.15);
const OUT = standAt("yard", 3.0, 7.6);

const CREW = 1300;
const SPEED = 2.6;
const TO_A = route(CREW, SPEED, [HOME, IN, LANE, AT_A]);
const ARRIVE = TO_A.end;
const PICK = ARRIVE + 600;
const BACK = route(PICK, SPEED, [AT_A, LANE, IN, HOME]);
const HAUL = route(PICK, SPEED, [AT_A, LANE, IN, HOME, OUT]);

/** The long query reads its pinned files one after another (the order is illustrative), A last. */
const ORDER: FileId[] = [...liveAt(BEFORE_DELETE).filter((id) => id !== A.id), A.id];
const READ_MS = 650;
const READER_SPEED = 2.4;
const standAtFile = (id: FileId) => standAt("yard", crateSlot(file(id).slot).u + 0.45, 1.75);
const SCHEDULE = (() => {
  const keys: Key[] = [];
  const arrive: number[] = [];
  const leave: number[] = [];
  let t = 0;
  ORDER.forEach((id, i) => {
    const [c, r] = standAtFile(id);
    if (i > 0) {
      const [pc, pr] = standAtFile(ORDER[i - 1]);
      t += Math.round((Math.hypot(c - pc, r - pr) / READER_SPEED) * 1000);
    }
    arrive.push(t);
    keys.push([t, c, r]);
    t += READ_MS;
    leave.push(t);
    keys.push([t, c, r]);
  });
  return { keys, arrive, leave };
})();
const READ_A = SCHEDULE.arrive[ORDER.indexOf(A.id)];
const END = Math.max(HAUL.end, SCHEDULE.leave[SCHEDULE.leave.length - 1]) + 900;

type Outcome = "refused" | "kept" | "hauled";

function outcomeOf(retention: Retention, check: boolean): Outcome {
  const hours = HOURS[retention];
  if (retentionRefused(hours, check)) return "refused";
  return eligibleFiles(AGE_H, hours).length > 0 ? "hauled" : "kept";
}

const crewKeys = (outcome: Outcome): Key[] =>
  outcome === "hauled"
    ? [[0, HOME[0], HOME[1]], ...TO_A.keys, ...HAUL.keys, [END, OUT[0], OUT[1]]]
    : outcome === "kept"
      ? [[0, HOME[0], HOME[1]], ...TO_A.keys, ...BACK.keys, [END, HOME[0], HOME[1]]]
      : [[0, HOME[0], HOME[1]], [END, HOME[0], HOME[1]]];

function Scene() {
  const retention = useTt((s) => s.retention);
  const check = useTt((s) => s.check);
  const probe = useTt((s) => s.probe);
  const outcome = outcomeOf(retention, check);
  const [started, crewArrived, picked, readA] = usePassedEach([CREW, ARRIVE, PICK, READ_A]);
  const leaves = usePassedEach(SCHEDULE.leave);
  const hauled = outcome === "hauled" && picked;
  const gone: FileId[] = hauled ? [A.id] : [];
  const failed = outcome === "hauled";
  const broken = probe === null ? [] : brokenAt(probe, gone);
  const live = probe === null ? 0 : liveAt(probe).length;
  const kindOf = (id: FileId): CrateKind => {
    if (probe !== null) return kindAt(id, probe, gone);
    if (gone.includes(id)) return "gone";
    return ORDER.includes(id) ? (id === A.id ? "removed" : "live") : "later";
  };
  const aPlate = (factory: string[], technical: string[], ring?: string): PlateItem => ({ id: "a", at: crateTop(A.id), dx: -176, dy: 22, ring, factory, technical });
  const aItem: PlateItem = readA
    ? failed
      ? aPlate([`FILE ${A.id} NOT FOUND`, "QUERY FAILED"], ["FileNotFoundException", `${file(A.id).short}`], "var(--danger-text)")
      : aPlate([`FILE ${A.id} READ`, "QUERY DONE"], ["file opened", `${ORDER.length} files read`], "var(--success-text)")
    : picked && outcome === "hauled"
      ? aPlate([`FILE ${A.id}: HAULED AWAY`, "RETENTION 0 H"], ["file deleted", "retention 0 hours"], "var(--danger-text)")
      : crewArrived && outcome === "kept"
        ? aPlate([`KEEP FILE ${A.id}`, `OUT MINUTES, LIMIT ${DEFAULT_FILE_DAYS} D`], ["unreferenced minutes", `< retention ${DEFAULT_FILE_DAYS} d`], "var(--success-text)")
        : aPlate([`FILE ${A.id}: REMOVED`, "QUERY STILL NEEDS IT"], [`remove · v${A.removedAt}`, `pinned by v${BEFORE_DELETE}`], "var(--warning-text)");
  const items: PlateItem[] = [
    yardPlate(),
    roomPlate,
    { id: "query", at: crateTop(ORDER[0]), dx: 70, dy: -44, ring: "var(--focus-ring)", factory: ["LONG QUERY", `PINNED TO v${BEFORE_DELETE}`], technical: ["snapshot isolation", `reads v${BEFORE_DELETE}: ${ORDER.length} files`] },
    ...(probe === null ? [aItem] : []),
    ...(started && outcome === "refused"
      ? [{ id: "refused", at: [HOME[0], HOME[1], 1] as const, dx: -180, dy: 40, ring: "var(--danger-text)", factory: ["VACUUM REFUSED", "RETENTION TOO SHORT"], technical: [`retention 0 h < default ${DEFAULT_FILE_DAYS} d`, "retentionDurationCheck is on"] } satisfies PlateItem]
      : []),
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
        <g key={`${retention}-${check}`}>
          {FILES.map((f) => (
            <FileCrate key={f.id} id={f.id} kind={kindOf(f.id)} ring={probe === null && f.id === A.id && !readA ? "var(--warning-text)" : undefined} />
          ))}
          {probe === null &&
            ORDER.map((id, i) => (leaves[i] && (id !== A.id || !failed) ? <CrateMark key={id} id={id} kind="in" /> : null))}
          {probe === null && readA && failed && <CrateMark id={A.id} kind="fail" />}
          <Crew keys={crewKeys(outcome)} carryFrom={outcome === "hauled" ? PICK : Infinity} lights={outcome === "refused" ? [[CREW, "crimson"]] : []} />
          <Actor
            keys={SCHEDULE.keys}
            kind="reader"
            lights={failed ? [[READ_A, "crimson"]] : []}
            hover={{ objectId: "reader-bot", factory: "LONG QUERY", real: "A query pinned to one version", description: "Reads the files its snapshot names, one after another" }}
          />
        </g>
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <TtPage key={v} v={v} dim={probe !== null && v > probe} ring={probe === v || (probe === null && v === BEFORE_DELETE) ? "var(--focus-ring)" : undefined} />
        ))}
        <RestingCheckpoint />
        <Rail last={LAST_VERSION} />
        {probe !== null && <Probe version={probe} light={broken.length ? "crimson" : "green"} />}
        {probe !== null && broken.map((id) => <CrateMark key={`m-${id}`} id={id} kind="fail" />)}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

type Check = "on" | "off";

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const retention = useTt((s) => s.retention);
  const check = useTt((s) => s.check);
  const probe = useTt((s) => s.probe);
  const set = useTt((s) => s.set);
  const [readA] = usePassedEach([READ_A]);
  const outcome = outcomeOf(retention, check);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ retention: Retention; check: boolean }>) => {
    player.reset();
    set({ retention, check, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ retention: "0h", check: false });
    schedule(() => set({ probe: BEFORE_DELETE }), END + 400);
    schedule(() => restart({ retention: "7d", check: false }), END + 2600);
  };
  return (
    <>
      <MiniOverlay label="Long query" value={!readA ? "reading…" : outcome === "hauled" ? "failed" : "finished"} />
      <ControlsOverlay>
        <ControlSegmented<Retention>
          label="Retention"
          value={retention}
          onChange={(v) => restart({ retention: v })}
          options={[
            { value: "7d", label: "7 days" },
            { value: "0h", label: "0 hours" },
          ]}
        />
        <ControlSegmented<Check> label="Safety check" value={check ? "on" : "off"} onChange={(v) => restart({ check: v === "on" })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <Slider label="Read as of" min={0} max={LAST_VERSION} value={probe ?? LAST_VERSION} onChange={(v) => set({ probe: v })} format={(v) => `v${v}`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const retention = useTt((s) => s.retention);
  const check = useTt((s) => s.check);
  const probe = useTt((s) => s.probe);
  const outcome = outcomeOf(retention, check);
  const [started, picked, readA] = usePassedEach([CREW, PICK, READ_A]);
  const hauled = outcome === "hauled" && picked;
  const broken = probe === null ? [] : brokenAt(probe, hauled ? [A.id] : []);
  const failed = outcome === "hauled";
  const retentionText = retention === "7d" ? `${DEFAULT_FILE_DAYS} days` : "0 hours";
  const facts: Fact[] = [
    { id: "retention", label: "Retention", value: retentionText, sub: "deletedFileRetentionDuration" },
    { id: "check", label: "Safety check", value: check ? "on" : "off", sub: outcome === "refused" ? "blocks the short retention" : "retentionDurationCheck" },
    { id: "hauled", label: "Files hauled", value: hauled ? 1 : 0, unit: plural(hauled ? 1 : 0, "file"), sub: hauled ? `${A.id} · ${fmtMB(A.bytes)}` : outcome === "refused" ? "VACUUM refused" : "none yet", better: "lower" },
    { id: "query", label: "Long query", value: !readA ? "reading…" : failed ? "failed" : "finished", sub: probe === null ? (readA ? (failed ? `file ${A.id} not found` : `${ORDER.length} files read`) : `pinned to v${BEFORE_DELETE}`) : broken.length ? `time travel to v${probe} broken` : `time travel to v${probe} works`, live: !readA },
  ];
  const log = useTimedLog("s6", [
    { at: 0, line: `● Long query starts, pinned to v${BEFORE_DELETE}: files ${ORDER.slice().sort().join(", ")}` },
    { at: CREW, line: `● VACUUM runs with retention ${retentionText}${check ? "" : ", safety check off"}` },
    { at: started && outcome === "refused" ? CREW + 200 : undefined, line: "✕ VACUUM refused: retention below the default while the safety check is on" },
    { at: outcome === "kept" ? PICK : undefined, line: `✓ VACUUM done: file ${A.id} is inside the retention, nothing deleted` },
    { at: outcome === "hauled" ? PICK : undefined, line: `✕ File ${A.id} hauled away: the retention was 0 hours` },
    { at: outcome === "hauled" ? READ_A : outcome === "kept" ? SCHEDULE.leave[SCHEDULE.leave.length - 1] : undefined, line: failed ? `✕ Query fails: file ${A.id} not found` : `✓ Query finished: ${ORDER.length} files read` },
    { at: probe !== null ? 0 : undefined, line: broken.length ? `✕ Time travel to v${probe} fails: file ${broken.join(", ")} is gone` : `● Time travel to v${probe} works` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Yard",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Query starts", at: 0 },
      { id: "vacuum", label: "VACUUM runs", at: CREW },
      { id: "haul", label: "Haul", at: PICK },
      { id: "read", label: "Query opens A", at: READ_A },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "scrap-crew", "crate", "ghost", "version-scrubber"]), context: [] },
  realNames: REAL_NAMES[6],
};
