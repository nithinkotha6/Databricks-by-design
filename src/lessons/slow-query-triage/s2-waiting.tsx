"use client";

import { useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtMs, profileWall, RULES } from "../repair-bay";
import { BranchTree } from "./branch";
import { LANE_PLATE_AT, useWaitPhase, WAIT_PLATE_AT, WaitScene } from "./areas";
import { ProfileCard } from "./cards";
import { waitProfile, waitTimes, waitWorkMs, waitingMs } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage, type Queue, type Warehouse } from "./store";
import { ST } from "./world";

/* Step 2 · Mechanism — Waiting or working? The Monday 08:00 dashboard query with the queue and the cold start switched on or off (MODELLED: the split is the profile's, the replay is the 12.02 counter). */

const STATION = ST.wait;
const END = 8200;
const WAREHOUSE = [
  { value: "stopped" as const, label: "Stopped" },
  { value: "running" as const, label: "Running" },
];
const QUEUE = [
  { value: "busy" as const, label: "Busy" },
  { value: "free" as const, label: "Free" },
];

function useCase() {
  const warehouse = useTriage((s) => s.warehouse);
  const queue = useTriage((s) => s.queue);
  const p = waitProfile(warehouse, queue);
  return { warehouse, queue, p, times: waitTimes(p) };
}

function Scene() {
  const t = useT();
  const { warehouse, p, times } = useCase();
  const phase = useWaitPhase(times, warehouse);
  const wall = profileWall(p);
  const xs = [times.arrive, times.queueEnd, times.startEnd + 1, times.compileEnd + 2, times.end - 600 + 3];
  const marker = useTransform(t, xs, [0, p.ms.queue / wall, (p.ms.queue + p.ms.start) / wall, waitingMs(p) / wall, 1], { clamp: true });
  const items: PlateItem[] = [];
  if (phase === "queue" && times.ahead > 0) items.push({ id: "lane", at: LANE_PLATE_AT, dx: 30, dy: -10, ring: "var(--info-text)", factory: ["THE LINE", `${times.ahead} QUERIES AHEAD OF YOURS`], technical: ["waiting_at_capacity_duration_ms", "queued behind other queries (modelled)"] });
  if (phase === "start") items.push({ id: "phase", at: WAIT_PLATE_AT, dx: 40, dy: -30, ring: "var(--info-text)", factory: ["COLD START", "THE SHUTTERS ROLL UP"], technical: ["waiting_for_compute_duration_ms", "the warehouse is starting"] });
  if (phase === "compile") items.push({ id: "phase", at: WAIT_PLATE_AT, dx: 40, dy: -30, ring: "var(--info-text)", factory: ["PLANNING THE QUERY", "BEFORE THE FIRST TASK"], technical: ["compilation_duration_ms", "metadata and optimizer"] });
  if (phase === "work") items.push({ id: "phase", at: WAIT_PLATE_AT, dx: 40, dy: -30, ring: "var(--success-text)", factory: ["NOW IT WORKS", `${fmtMs(waitWorkMs(p))} OF REAL WORK`], technical: ["execution_duration_ms", "the tasks run on the clusters"] });
  if (phase === "done") items.push({ id: "phase", at: WAIT_PLATE_AT, dx: 40, dy: -30, ring: "var(--success-text)", factory: ["THE ANSWER", `AFTER ${fmtMs(wall)} (MODELLED)`], technical: ["total_duration_ms", `${fmtMs(wall)} (modelled)`] });
  return (
    <>
      <World>
        <BranchTree st={STATION} branch="waiting" p={p} />
        <WaitScene times={times} warehouse={warehouse} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={p} highlight="waiting" marker={marker} title="Revenue by region, Monday 08:00" story="The dashboard query. The bar moves with the replay." />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { warehouse, queue, p } = useCase();
  const set = useTriage((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { warehouse?: Warehouse; queue?: Queue } = {}) => {
    const cur = useTriage.getState();
    player.reset();
    set({ warehouse: cur.warehouse, queue: cur.queue, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ warehouse: "stopped", queue: "busy" });
    schedule(() => restart({ warehouse: "running" }), END + 300);
    schedule(() => restart({ queue: "free" }), (END + 300) * 2);
  };
  return (
    <>
      <MiniOverlay label="Waiting before any work" value={fmtMs(waitingMs(p))} />
      <ControlsOverlay>
        <ControlSegmented<Warehouse> label="Warehouse" value={warehouse} onChange={(v) => restart({ warehouse: v })} options={WAREHOUSE} />
        <ControlSegmented<Queue> label="Queue" value={queue} onChange={(v) => restart({ queue: v })} options={QUEUE} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { p, times } = useCase();
  const wall = profileWall(p);
  const share = waitingMs(p) / wall;
  const facts: Fact[] = [
    { id: "wall", label: "Wall-clock time", value: fmtMs(wall), sub: "modelled" },
    { id: "wait", label: "Waiting before work", value: fmtMs(waitingMs(p)), sub: `queue ${fmtMs(p.ms.queue)} · start ${fmtMs(p.ms.start)} · compile ${fmtMs(p.ms.compile)}`, better: "lower" },
    { id: "work", label: "The work itself", value: fmtMs(waitWorkMs(p)), sub: "the same in every case" },
    { id: "share", label: "Share spent waiting", value: `${Math.round(share * 100)}%`, sub: share >= RULES.waitingShare ? `${Math.round(RULES.waitingShare * 100)}% or more: waiting (course rule)` : "under 40%: it is working" },
  ];
  const log = useTimedLog("s2", [
    { at: times.arrive, line: "● The dashboard query reaches the counter" },
    { at: p.ms.queue > 0 ? times.arrive + 1 : undefined, line: `▲ Every slot is busy: it queues for ${fmtMs(p.ms.queue)} (modelled)` },
    { at: p.ms.start > 0 ? times.queueEnd : undefined, line: `▲ The warehouse was stopped: it starts for ${fmtMs(p.ms.start)} (modelled)` },
    { at: times.startEnd, line: `● The query is compiled: ${fmtMs(p.ms.compile)}` },
    { at: times.compileEnd, line: "● The first task runs: the work begins" },
    { at: times.end - 600, line: `✓ The answer returns after ${fmtMs(wall)} (modelled): ${Math.round(share * 100)}% of it was waiting` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: STATION,
  zone: "Waiting",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Arrives", at: 0 },
      { id: "wait", label: "Waits", at: 1500 },
      { id: "work", label: "Works", at: 5500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "queue-lane", "shutter", "query-token"]), context: [] },
  realNames: REAL_NAMES[2],
};
