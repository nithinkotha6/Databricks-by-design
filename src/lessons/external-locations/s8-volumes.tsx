"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { GROUPS, GroupStack, LOCKERS, LOTS, Mover, PUCK_H, STATIONS, STOPS, TurnstileGate, usePassedEach, walkPath } from "../security-office";
import { FOLDERS, mayReadVolume, VOLUME, VOLUME_PATH, type Folder, type Who } from "./model";
import { Ambient, LandingContents, LotRing } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { walkMs } from "./world";

/* Step 8 · Mechanism — a volume is a governed folder: a group reads a file by its /Volumes path and READ VOLUME is checked at the gate. */

const ST = STATIONS.yard;
const T0 = 400;
const SPEED = 6.5;
const GATE_AT: [number, number] = [LOTS.landing.c0 + 1.0, STOPS.landing[1]];
const TO_GATE = [...walkPath("yardGate", "j1"), [GATE_AT[0] - 0.7, GATE_AT[1], PUCK_H] as const];
const toLocker = (i: number) => [...TO_GATE, [GATE_AT[0] + 0.7, GATE_AT[1], PUCK_H] as const, [LOCKERS[i][0], GATE_AT[1], PUCK_H] as const, [LOCKERS[i][0], LOCKERS[i][1] + 1.0, PUCK_H] as const];
const T_GATE = T0 + walkMs(TO_GATE, SPEED);
const T_END = T0 + Math.max(...FOLDERS.map((_, i) => walkMs(toLocker(i), SPEED)));
const END = T_END + 2200;
const WHO_LABEL: Record<Who, string> = { "data-engineering": "Engineering", "finance-analysts": "Finance" };

function Scene() {
  const folder = useEx((s) => s.folder);
  const reader = useEx((s) => s.reader);
  const i = FOLDERS.indexOf(folder);
  const allowed = mayReadVolume(reader);
  const path = allowed ? toLocker(i) : TO_GATE;
  const t1 = T0 + walkMs(path, SPEED);
  const [checked, inside] = usePassedEach([T_GATE, t1]);
  const members = GROUPS.find((g) => g.name === reader)?.members ?? 0;
  const lamp = !checked ? "off" : allowed ? "open" : "denied";
  const items: PlateItem[] = [
    { id: "door", at: [LOCKERS[i][0], LOCKERS[i][1], 1.6], dx: 24, dy: -34, ring: "var(--focus-ring)", factory: [`FOLDER: ${folder.toUpperCase()}`, "A GOVERNED PATH"], technical: [`${VOLUME_PATH}/${folder}/`, "external volume"] },
    ...(checked && !allowed ? [{ id: "result", at: [GATE_AT[0], GATE_AT[1], 1.7] as const, dx: -260, dy: 12, ring: "var(--danger-text)", factory: ["DENIED", "NO READ VOLUME FOR THIS GROUP"], technical: [reader, `no READ VOLUME on ${VOLUME.full}`] } satisfies PlateItem] : []),
    ...(inside && allowed ? [{ id: "result", at: [LOCKERS[i][0], LOCKERS[i][1] + 1.0, 0.9] as const, dx: 30, dy: 40, ring: "var(--success-text)", factory: ["FILE READ", "THROUGH THE VOLUME PATH"], technical: [`READ VOLUME · ${VOLUME.full}`, `${VOLUME_PATH}/${folder}/…`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <LotRing lot="landing" />
        <Ambient skip={["landing"]} />
        <LandingContents lit={i} />
        <TurnstileGate c={GATE_AT[0]} r={GATE_AT[1]} lamp={lamp} label="READ VOLUME" />
        <Mover key={`${folder}-${reader}`} path={path} t0={T0} t1={t1} ease={false}>
          <GroupStack name={reader} members={members} />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const folder = useEx((s) => s.folder);
  const reader = useEx((s) => s.reader);
  const set = useEx((s) => s.set);
  const [checked] = usePassedEach([T_GATE]);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ folder: Folder; reader: Who }>) => {
    const s = useEx.getState();
    player.reset();
    set({ folder: s.folder, reader: s.reader, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ reader: "data-engineering" });
    schedule(() => restart({ reader: "finance-analysts" }), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Read" value={!checked ? "checking…" : mayReadVolume(reader) ? "allowed" : "denied"} />
      <ControlsOverlay>
        <ControlSegmented<Folder> label="Folder in the volume" value={folder} onChange={(v) => restart({ folder: v })} options={FOLDERS.map((f) => ({ value: f, label: f }))} />
        <ControlSegmented<Who> label="Who reads" value={reader} onChange={(v) => restart({ reader: v })} options={[{ value: "data-engineering", label: WHO_LABEL["data-engineering"] }, { value: "finance-analysts", label: WHO_LABEL["finance-analysts"] }]} />
        <ControlButton onClick={() => restart({})}>Read a file</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const folder = useEx((s) => s.folder);
  const reader = useEx((s) => s.reader);
  const allowed = mayReadVolume(reader);
  const t1 = T0 + walkMs(allowed ? toLocker(FOLDERS.indexOf(folder)) : TO_GATE, SPEED);
  const [checked, inside] = usePassedEach([T_GATE, t1]);
  const facts: Fact[] = [
    { id: "volume", label: "Volume", value: VOLUME.full, sub: "external · on the landing lot" },
    { id: "path", label: "Path in the volume", value: `${folder}/`, sub: VOLUME_PATH },
    { id: "priv", label: "Needs", value: "READ VOLUME", sub: checked ? (allowed ? "held (illustrative grant)" : "not held by this group") : "checked at the gate" },
    { id: "result", label: "Result", value: !checked ? "—" : allowed ? (inside ? "file read" : "allowed") : "denied", sub: !checked ? "walking to the gate" : allowed ? "the path opened" : "the gate stays down", live: !checked },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: `● Volume ${VOLUME.full}: one door per folder` },
    { at: T0, line: `● ${reader} walks to the ${folder} door` },
    { at: allowed ? undefined : T_GATE, line: "✕ Denied: no READ VOLUME on the volume" },
    { at: allowed ? T_GATE : undefined, line: "✓ READ VOLUME found: the gate opens" },
    { at: allowed ? t1 : undefined, line: `✓ File read from ${VOLUME_PATH}/${folder}/` },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Volumes",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "walk", label: "Walk", at: T0 },
      { id: "gate", label: "Gate", at: T_GATE },
      { id: "read", label: "Read", at: T_END },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["volume-locker", "turnstile-gate", "group-stack", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[8],
};
