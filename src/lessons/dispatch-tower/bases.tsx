"use client";

import { Floor } from "@/sim/primitives/shapes";
import { FileEnvelope, type FileState } from "../receiving-docks/parts";
import {
  AlarmBell,
  AllPurposeBay,
  ClockTower,
  ContinuousBelt,
  DispatchBoard,
  DispatchTower,
  Doorbell,
  JobClusterBay,
  LandingGate,
  LedgerWatcher,
  LoopSign,
  NotifyStall,
  ServerlessBay,
  type AllPurposeBayProps,
  type JobClusterBayProps,
  type ServerlessBayProps,
} from "./parts";
import { BELL_DOOR, ZONES, targetAt, type ZoneId } from "./world";

/*
 * The persistent bases of the Dispatch Tower lot: one per zone, state-driven only (put them in the lesson's `Base`; draw anything time-driven or moving in the step's Scene with
 * `Mover`, or pass a MotionValue as `boot` / `assign`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's store as props. The readable
 * DagBoard, the RunTimeline and the RunStrip are NOT in a base: draw them yourself (they take the job and the statuses). Zone floors are dashed outlines in `--scene-lane`.
 *
 *   <BoardBase board? name? floor? />        zone `board`: the dispatch tower and its small dispatch board (`board`: "idle" | "running" | "failed" | "repaired")
 *   <TimelineBase />                         zone `timeline`: the floor under the board (RunTimeline / RunStrip hang over it)
 *   <BellBase ringing? notified? targets? /> zone `bell`: the alarm bell (silent unless `ringing`) and the four notification stalls (`notified`: indexes 0 email · 1 team chat · 2 pager · 3 webhook)
 *   <CrewsBase job? serverless? allPurpose? bays? />   zone `crews`: the three crew bays. `job` (JobClusterBayProps: boot, phase, …), `serverless` (ServerlessBayProps: assign, phase, …) and
 *        `allPurpose` (AllPurposeBayProps: users, idleMin, …); each defaults to an idle bay (no cluster; warm pool standing; standing crew landed); pass `false` to leave a bay out;
 *        `bays` = which bays to draw at all (default [0, 1, 2])
 *   <TriggersBase clock? gate? watcher? loop? />   zone `triggers`: `clock` {state, minute, cron} · `gate` {bell: "silent"|"ringing", files: {name, state?}[] (up to 8)} · `watcher` {state, table} ·
 *        `loop` {running}; each defaults to its idle state; pass `false` to leave one out
 *   <LotBase board? bell? crews? triggers? />  every zone (the establishing shot); pass the props of each base under its name
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

/* ── Board, timeline, bell ────────────────────────────────────────────────────────────────── */

export interface BoardBaseProps {
  board?: "idle" | "running" | "failed" | "repaired";
  name?: string;
}

export function BoardBase({ board = "idle", name }: BoardBaseProps) {
  return (
    <g>
      {zoneFloor("board")}
      <DispatchTower state={board === "failed" ? "failed" : board === "running" ? "running" : "idle"} />
      <DispatchBoard state={board} name={name} />
    </g>
  );
}

export function TimelineBase() {
  return <g>{zoneFloor("timeline")}</g>;
}

const STALLS = ["email", "chat", "pager", "webhook"] as const;

export interface BellBaseProps {
  ringing?: boolean;
  notified?: readonly number[];
  /** Draw the four notification stalls (default true). */
  targets?: boolean;
}

export function BellBase({ ringing = false, notified = [], targets = true }: BellBaseProps) {
  return (
    <g>
      {zoneFloor("bell")}
      {targets &&
        STALLS.map((kind, i) => {
          const [c, r] = targetAt(i);
          return <NotifyStall key={kind} c={c} r={r} kind={kind} notified={notified.includes(i)} />;
        })}
      <AlarmBell state={ringing ? "ringing" : "silent"} />
    </g>
  );
}

/* ── Crews ────────────────────────────────────────────────────────────────────────────────── */

export interface CrewsBaseProps {
  job?: JobClusterBayProps | false;
  serverless?: ServerlessBayProps | false;
  allPurpose?: AllPurposeBayProps | false;
  bays?: readonly number[];
}

export function CrewsBase({ job, serverless, allPurpose, bays = [0, 1, 2] }: CrewsBaseProps) {
  return (
    <g>
      {zoneFloor("crews")}
      {bays.includes(0) && job !== false && <JobClusterBay {...(job ?? { boot: 0, phase: "off" as const })} />}
      {bays.includes(1) && serverless !== false && <ServerlessBay {...(serverless ?? { assign: 0, phase: "idle" as const })} />}
      {bays.includes(2) && allPurpose !== false && <AllPurposeBay {...(allPurpose ?? {})} />}
    </g>
  );
}

/* ── Triggers ─────────────────────────────────────────────────────────────────────────────── */

export interface LandingFile {
  name: string;
  state?: FileState;
}

export interface TriggersBaseProps {
  clock?: { state?: "ticking" | "firing"; minute?: number; cron?: string } | false;
  gate?: { bell?: "silent" | "ringing"; files?: readonly LandingFile[] } | false;
  watcher?: { state?: "watching" | "firing"; table?: string } | false;
  loop?: { running?: boolean } | false;
}

/** Where file `k` (0 to 7) lies outside the landing gate. */
const fileSlot = (k: number): [number, number] => [57.4 + (k % 2) * 1.5, 2.8 + Math.floor(k / 2) * 1.55];

export function TriggersBase({ clock, gate, watcher, loop }: TriggersBaseProps) {
  return (
    <g>
      {zoneFloor("triggers")}
      {clock !== false && <ClockTower cron={clock?.cron} minute={clock?.minute} state={clock?.state} />}
      {gate !== false && (
        <>
          <LandingGate />
          {(gate?.files ?? []).slice(0, 8).map((f, k) => {
            const [c, r] = fileSlot(k);
            return <FileEnvelope key={f.name} c={c} r={r} name={f.name} format="json" state={f.state ?? "waiting"} />;
          })}
          <Doorbell c={BELL_DOOR[0]} r={BELL_DOOR[1]} h={BELL_DOOR[2] + 0.1} state={gate?.bell ?? "silent"} />
        </>
      )}
      {watcher !== false && <LedgerWatcher state={watcher?.state} table={watcher?.table} />}
      {loop !== false && (
        <>
          <ContinuousBelt running={loop?.running ?? false} />
          <LoopSign running={loop?.running ?? false} />
        </>
      )}
    </g>
  );
}

/* ── The whole lot ────────────────────────────────────────────────────────────────────────── */

export interface LotBaseProps {
  board?: BoardBaseProps;
  bell?: BellBaseProps;
  crews?: CrewsBaseProps;
  triggers?: TriggersBaseProps;
}

export function LotBase({ board, bell, crews, triggers }: LotBaseProps) {
  return (
    <g>
      <BoardBase {...board} />
      <TimelineBase />
      <BellBase {...bell} />
      <TriggersBase {...triggers} />
      <CrewsBase {...crews} />
    </g>
  );
}
