"use client";

import { motion, useTransform } from "framer-motion";
import type { ReactNode } from "react";
import { Floor } from "@/sim/primitives/shapes";
import { FileEnvelope, type FileState } from "../receiving-docks/parts";
import {
  AssemblingBay,
  AutoLoaderDock,
  ControlPanel,
  DisplayCase,
  EventRoll,
  FlowBelt,
  IntakeHopper,
  QcGate,
  QuarantineCage,
  SpecSheet,
  UpdateStrip,
  ViewFrame,
  type CageRow,
  type CaseState,
  type EventRow,
  type FlowState,
  type GateAction,
  type Lever,
  type Progress,
  type BayState,
  type SpecLine,
} from "./parts";
import { PIPELINE_DEFS, SIBLING_DEF, type PhaseId } from "./estate";
import { BAYS, FLOW_BELTS, INTAKE_BELT, LANDING_PATCH, SIBLING, ZONES, fileSlot, hopperAt, type NodeId, type ZoneId } from "./world";
import { useProgress } from "./parts";

/*
 * The persistent bases of the Self-Building Line lot: one per zone, state-driven only (put them in the lesson's `Base`; draw anything that moves in
 * the step's Scene with `Mover`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's store as props.
 * IMPORTANT: no bay exists until its `progress` says so: the line ASSEMBLES ITSELF (outline draws on, then fills in). A lesson that has not
 * "deployed" yet passes progress 0 (or omits the bay), never a hand-placed bay.
 *
 *   <SpecBase state? lines? listed? title? />                    zone `spec`: the lectern and the spec sheet (`lines`: SpecLine[]; default none)
 *   <DockBase files? active? />                                  zone `dock`: the landing patch with `files` ({name, state?}[], up to 12) lying in their slots, and
 *        the Auto Loader dock wall (`active` lights its lamp)
 *   <LineBase progress? hoppers? belt? belts? caseState? caseRefresh? view? sibling? fed? />   zone `line`: the bays and what hangs on them.
 *        progress: Partial<Record<"bronze"|"silver"|"gold", number | MotionValue>> (default 1 each; 0 = not built) · hoppers: "idle" | "filling" (the two
 *        streaming tables' intake hoppers; they appear with their bay) · belt: the state of every belt (default "running") · belts: override per belt
 *        ("intake" | "flow0" | "flow1" | "sibling") · caseState: the gold display case ("fresh" | "refreshing" | "stale", or false = no case; default
 *        "fresh") · caseRefresh: "incremental" | "full" (the badge) · view: show the view frame (number | MotionValue | boolean; default false) ·
 *        sibling: the independent second flow (true, a progress, or false; default false) · states: per-bay "live" | "failed" (hazard stripes) | "skipped"
 *        (ghosted), keys bronze | silver | gold | sibling · fed: draw the intake belts (default true)
 *   <PanelBase rows? printed? phase? caption? roll? strip? />   zone `panel`: the control panel, the event roll (`rows`: EventRow[]; `printed` = share
 *        printed, 0 → 1) and the update strip over the line (`phase`)
 *   <QcBase lever? state? pass? fail? rule? cage? gate? />       zone `qc`: the QC gate over the bronze → silver belt and the quarantine cage
 *        (`cage`: false | {state?, rows?, count?}; `gate`: false hides the gate)
 *   <LotBase {...all of the above} specState? lines? listed? files? active? />   every zone (for the establishing shot); the QC zone shows only when `cage` or `gate` is given
 * Zone floors use a dashed outline in `--scene-lane` like the other kits. Pass the SAME `belt` state to every base that draws belts.
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

/** Fades its children in as a progress goes from `from` to `to`. */
function Fade({ p, from = 0, to = 1, children }: { p: Progress; from?: number; to?: number; children: ReactNode }) {
  const pv = useProgress(p);
  const o = useTransform(pv, [from, Math.max(to, from + 0.01)], [0, 1], { clamp: true });
  return <motion.g style={{ opacity: o }}>{children}</motion.g>;
}

/* ── Spec ─────────────────────────────────────────────────────────────────────────────────── */

export function SpecBase({ state = "draft", lines = [], listed, title }: { state?: "draft" | "deployed"; lines?: readonly SpecLine[]; listed?: number; title?: string }) {
  return (
    <g>
      {zoneFloor("spec")}
      <SpecSheet state={state} lines={lines} listed={listed} title={title} />
    </g>
  );
}

/* ── Dock ─────────────────────────────────────────────────────────────────────────────────── */

export interface LandingFile {
  name: string;
  state?: FileState;
}

export function DockBase({ files = [], active = false }: { files?: readonly LandingFile[]; active?: boolean }) {
  return (
    <g>
      {zoneFloor("dock")}
      <Floor f={LANDING_PATCH} tint="raw" stroke="var(--scene-lane)" dash="6 4" />
      {files.slice(0, 12).map((f, i) => {
        const [c, r] = fileSlot(i);
        return <FileEnvelope key={f.name} c={c} r={r} name={f.name} state={f.state ?? "waiting"} />;
      })}
      <AutoLoaderDock active={active} />
    </g>
  );
}

/* ── Line ─────────────────────────────────────────────────────────────────────────────────── */

export type BeltKey = "intake" | "flow0" | "flow1" | "sibling";

export interface LineBaseProps {
  progress?: Partial<Record<NodeId, Progress>>;
  hoppers?: "idle" | "filling";
  belt?: FlowState;
  belts?: Partial<Record<BeltKey, FlowState>>;
  caseState?: CaseState | false;
  caseRefresh?: "incremental" | "full";
  view?: Progress | boolean;
  sibling?: Progress | boolean;
  /** Per-bay run state: "failed" (hazard stripes), "skipped" (ghosted), default "live". */
  states?: Partial<Record<NodeId | "sibling", BayState>>;
  fed?: boolean;
}

const KIND = { bronze: "streaming-table", silver: "streaming-table", gold: "materialized-view" } as const;
const DEF = Object.fromEntries(PIPELINE_DEFS.map((d) => [d.layer, d])) as Record<NodeId, (typeof PIPELINE_DEFS)[number]>;

export function LineBase({ progress = {}, hoppers = "idle", belt = "running", belts = {}, caseState = "fresh", caseRefresh = "incremental", view = false, sibling = false, states = {}, fed = true }: LineBaseProps) {
  const p = (id: NodeId): Progress => progress[id] ?? 1;
  const b = (k: BeltKey): FlowState => belts[k] ?? belt;
  const viewP: Progress = view === true ? 1 : view === false ? 0 : view;
  return (
    <g>
      {zoneFloor("line")}
      {fed && (
        <Fade p={p("bronze")} from={0.5}>
          <FlowBelt c0={INTAKE_BELT.c0} c1={INTAKE_BELT.c1} state={b("intake")} />
        </Fade>
      )}
      <AssemblingBay id="bronze" layer="bronze" kind={KIND.bronze} full={DEF.bronze.id} progress={p("bronze")} state={states.bronze} />
      <Fade p={p("bronze")} from={0.7}>
        <IntakeHopper c={hopperAt("bronze")[0]} r={hopperAt("bronze")[1]} state={hoppers} />
      </Fade>
      <Fade p={p("silver")} from={0.5}>
        <FlowBelt c0={FLOW_BELTS[0].c0} c1={FLOW_BELTS[0].c1} state={b("flow0")} />
      </Fade>
      <AssemblingBay id="silver" layer="silver" kind={KIND.silver} full={DEF.silver.id} progress={p("silver")} state={states.silver} />
      <Fade p={p("silver")} from={0.7}>
        <IntakeHopper c={hopperAt("silver")[0]} r={hopperAt("silver")[1]} state={hoppers} />
      </Fade>
      <Fade p={p("gold")} from={0.5}>
        <FlowBelt c0={FLOW_BELTS[1].c0} c1={FLOW_BELTS[1].c1} state={b("flow1")} />
      </Fade>
      <AssemblingBay id="gold" layer="gold" kind={KIND.gold} full={DEF.gold.id} progress={p("gold")} state={states.gold} />
      {caseState && (
        <Fade p={p("gold")} from={0.85}>
          <DisplayCase f={BAYS.gold} state={caseState} refresh={caseRefresh} name="revenue" />
        </Fade>
      )}
      {view !== false && (
        <Fade p={viewP}>
          <ViewFrame />
        </Fade>
      )}
      {sibling !== false && (
        <g>
          <Fade p={sibling === true ? 1 : sibling} from={0.5}>
            <FlowBelt c0={SIBLING.belt.c0} c1={SIBLING.belt.c1} r={SIBLING.belt.r} state={b("sibling")} />
          </Fade>
          <AssemblingBay f={SIBLING.bay} layer="bronze" kind="streaming-table" name="BRONZE · CUSTOMERS" full={SIBLING_DEF.id} progress={sibling === true ? 1 : sibling} crates={6} state={states.sibling} />
          <Fade p={sibling === true ? 1 : sibling} from={0.7}>
            <IntakeHopper c={SIBLING.hopper[0]} r={SIBLING.hopper[1]} state={hoppers} />
          </Fade>
        </g>
      )}
    </g>
  );
}

/* ── Panel ────────────────────────────────────────────────────────────────────────────────── */

export interface PanelBaseProps {
  rows?: readonly EventRow[];
  /** The share of `rows` the event roll has printed (0 → 1, default 1). */
  printed?: number;
  phase?: PhaseId | "idle";
  caption?: string;
  roll?: boolean;
  strip?: boolean;
}

export function PanelBase({ rows = [], printed = 1, phase = "idle", caption, roll = true, strip = true }: PanelBaseProps) {
  return (
    <g>
      {zoneFloor("panel")}
      <ControlPanel />
      {roll && <EventRoll rows={rows} progress={printed} caption={caption} dy={-40} />}
      {strip && <UpdateStrip phase={phase} />}
    </g>
  );
}

/* ── QC ───────────────────────────────────────────────────────────────────────────────────── */

export interface QcBaseProps {
  lever?: Lever;
  state?: GateAction;
  pass?: number;
  fail?: number;
  rule?: string;
  cage?: false | { state?: "holding" | "open"; rows?: readonly CageRow[]; count?: number };
  gate?: boolean;
}

export function QcBase({ lever = "warn", state = "pass", pass = 0, fail = 0, rule, cage = false, gate = true }: QcBaseProps) {
  return (
    <g>
      {zoneFloor("qc")}
      {cage && <QuarantineCage state={cage.state} rows={cage.rows} count={cage.count} />}
      {gate && <QcGate lever={lever} state={state} pass={pass} fail={fail} rule={rule} />}
    </g>
  );
}

/* ── The whole lot ────────────────────────────────────────────────────────────────────────── */

export interface LotBaseProps extends LineBaseProps, PanelBaseProps, QcBaseProps {
  specState?: "draft" | "deployed";
  lines?: readonly SpecLine[];
  listed?: number;
  files?: readonly LandingFile[];
  active?: boolean;
}

/** Every zone at the given state (draw order is back to front). `qc` is off by default here: pass `cage` or `gate` to show the QC zone. */
export function LotBase(props: LotBaseProps) {
  const { specState, lines, listed, files, active, rows, printed, phase, caption, roll, strip, lever, state, pass, fail, rule, cage, gate } = props;
  const { progress: bays, hoppers, belt, belts, caseState, caseRefresh, view, sibling, states, fed } = props;
  const qc = cage !== undefined || gate !== undefined;
  return (
    <g>
      <SpecBase state={specState} lines={lines} listed={listed} />
      <PanelBase rows={rows} printed={printed} phase={phase} caption={caption} roll={roll} strip={strip} />
      <DockBase files={files} active={active} />
      <LineBase progress={bays} hoppers={hoppers} belt={belt} belts={belts} caseState={caseState} caseRefresh={caseRefresh} view={view} sibling={sibling} states={states} fed={fed} />
      {qc && <QcBase lever={lever} state={state} pass={pass} fail={fail} rule={rule} cage={cage} gate={gate} />}
    </g>
  );
}
