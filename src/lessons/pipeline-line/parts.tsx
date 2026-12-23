"use client";

import { useEffect, useId } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useAmbient } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Belt, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { FloorText, GHOST, Hovered, info, INK, Lift, NSS, useMark, type HoverProp } from "../security-office/parts";
import { TableBay } from "../security-office/buildings";
import type { MedalLayer } from "../security-office/estate";
import { Chip } from "../receiving-docks/parts";
import { BAYS, BELT_R, CAGE, CHUTE_AT, DOCK_C0, DOCK_C1, DOCK_WALL_SEGMENTS, LECTERN, NODE_AT, PANEL, QC_C, SPEC_AT, STRIP, VIEW_FRAME, type NodeId } from "./world";
import {
  SIBLING_DEF,
  UPDATE_PHASES,
  VIEW_DEF,
  type DatasetKind,
  type EventLogEntry,
  type ExpectAction,
  type GraphEdge,
  type PhaseId,
  type PipelineGraph,
} from "./estate";

/*
 * Parts of the Self-Building Line (Visual Bible 8.15 and 15.11). Pure functions of their props, drawn in world space inside <World>. Every part
 * carries a hover card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and
 * `hover={{ real: "…" }}` overrides fields. A part never draws another hoverable part inside itself (no double wrapping): the Delta bay inside
 * `AssemblingBay` is drawn with its own card off. Do NOT wrap parts in your own `Hoverable`.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; all default to 0 (or the part's home in world.ts)
 * so parts that move can be drawn at c = 0, r = 0 inside a `Mover` (from "../spark-floor", re-exported by this kit). Footprint parts take `f`.
 * Marks and text keep their size ON SCREEN at every zoom (they read the step's resting station), so labels look right only at that station.
 * Colours come only from CSS variables: both themes work. Crimson hazard stripes mean failure only; amber is a signal (warn, stale, caution cage).
 * `progress` props take a number or a MotionValue (a number is fine when the lesson drives it from state).
 *
 * Spec        <SpecSheet c? r? h? state="draft|deployed" title? lines? listed? lectern? />   `spec-sheet`: the sheet on its lectern (default SPEC_AT). `lines`
 *                [{text, kind?}] are the dataset definitions written on it (the first `listed` show, default all); draft = dashed edge, deployed = ✓ stamp
 * Tables      <AssemblingBay f? id? name full layer kind="streaming-table|materialized-view" progress crates? state="live|failed|skipped" />   a Delta bay that BUILDS
 *                ITSELF: progress 0 → 0.5 draws the outline on, 0.5 → 1 fills it in (floor, crates, ledger, name plate). Never place a bay by hand: drive
 *                `progress` from the update. failed = hazard-striped edge, skipped = ghosted
 *                <IntakeHopper c r h? state="idle|filling" />                             `intake-hopper`: a streaming table's intake (default home: hopperAt(bay))
 *                <DisplayCase f state="fresh|refreshing|stale" refresh="incremental|full" name? />   `display-case`: a glass case around a materialized view's bay with
 *                   the refresh badge; draw it AFTER the bay
 *                <ViewFrame f? label? />                                                   `view-frame`: a dashed glass frame showing a projection; holds no crates
 * Flows       <FlowBelt c0 c1 r? state="running|stopped|failed" speed? label? />           `conveyor-belt` as a flow: running = chevrons scroll; stopped = still;
 *                failed = hazard stripes on the belt
 * Quality     <QcGate c? r? lever="warn|drop|fail|divert" state="pass|warn|drop|divert|fail" pass fail rule? />   `qc-gate`: an arch over the belt with a lever, pass and
 *                fail counters and a lamp. `state` is what the gate is doing to the current row: pass (green), warn (amber, the fail counter ticks), drop (the
 *                chute opens), divert (the arm swings toward the cage), fail (hazard stripes, the line stops: stop the belts yourself)
 *                <QuarantineCage f? state="holding|open" rows? count? />                   `quarantine-cage`: caution-striped wire cage; open shows `rows` (sample rows)
 * Log         <EventRoll c? r? h? rows progress? max? width? dx? dy? caption? />          `event-roll`: the printer at the control panel; `rows` = EventRow[] (see
 *                eventRowOf(entry)); the first floor(progress × rows.length) have printed (progress default 1), the last `max` show
 *                <UpdateStrip phase="idle|initializing|setting-up-tables|running|completed|failed" />   `update-strip`: five segments on a gantry over the line
 *                <ControlPanel f? title? />                                                the panel the roll and strip belong to (no dictionary id)
 * Graph       <GraphOverlay graph anchors? progress? />                                    ink dependency arrows that draw in one after another; `anchors` default to
 *                anchorsOf(graph); an arrow needs an anchor for both ends
 * Dock        <AutoLoaderDock active? />                                                    `receiving-dock`: a one-door wall at the landing patch, lamp, sign (use the
 *                receiving-docks `FileEnvelope` for the files; DockBase lays them out)
 *
 * Helpers: anchorsOf(graph) · eventRowOf(entry) · Chip (re-export) · Hovered, info, Lift, useMark, HoverProp (re-exports)
 */

export { Hovered, info, Lift, useMark, type HoverProp } from "../security-office/parts";
export { Chip } from "../receiving-docks/parts";

export type Progress = number | MotionValue<number>;

/** A MotionValue for a number-or-MotionValue prop (a number is mirrored into an own value). */
export function useProgress(p: Progress): MotionValue<number> {
  const own = useMotionValue(typeof p === "number" ? p : 0);
  useEffect(() => {
    if (typeof p === "number") own.set(p);
  }, [p, own]);
  return typeof p === "number" ? own : p;
}

const around = (c: number, r: number, hc: number, hr: number, h: number): Footprint => ({ c0: c - hc, c1: c + hc, r0: r - hr, r1: r + hr, h });

/* ── Spec sheet ───────────────────────────────────────────────────────────────────────────── */

export interface SpecLine {
  text: string;
  kind?: DatasetKind;
}

export interface SpecSheetProps {
  c?: number;
  r?: number;
  h?: number;
  state?: "draft" | "deployed";
  title?: string;
  lines?: readonly SpecLine[];
  /** How many lines are written so far (default all). */
  listed?: number;
  /** Draw the lectern under the sheet (default true). */
  lectern?: boolean;
  hover?: HoverProp;
}

const KIND_TAG: Record<DatasetKind, string> = { "streaming-table": "ST", "materialized-view": "MV", view: "V" };

/** `spec-sheet` on a lectern: the dataset definitions, written as code. Draft: dashed edge; deployed: a ✓ stamp. The line (bays and belts) builds itself from this sheet. */
export function SpecSheet({ c = SPEC_AT[0], r = SPEC_AT[1], h = SPEC_AT[2], state = "draft", title = "orders_pipeline", lines = [], listed, lectern = true, hover }: SpecSheetProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const shown = lines.slice(0, listed ?? lines.length);
  const w = px(176);
  const rowH = px(12);
  const head = px(22);
  const hh = head + Math.max(3, shown.length) * rowH + px(8);
  const fs = px(7);
  const dx = c - SPEC_AT[0];
  const dy = r - SPEC_AT[1];
  const f: Footprint = { ...LECTERN, c0: LECTERN.c0 + dx, c1: LECTERN.c1 + dx, r0: LECTERN.r0 + dy, r1: LECTERN.r1 + dy, h: LECTERN.h + (h - SPEC_AT[2]) };
  const deployed = state === "deployed";
  return (
    <Hovered
      i={info("spec-sheet", "SPEC SHEET", "Pipeline source code (dataset definitions)", deployed ? "Deployed: the platform built the line from these definitions" : "Draft: the datasets to build, as code. The platform works out the rest")}
      hover={hover}
    >
      <g>
        {lectern && (
          <g>
            <Box f={{ ...f, c0: f.c0 + 0.25, c1: f.c1 - 0.25, r0: f.r0 + 0.2, r1: f.r1 - 0.2, h: f.h - 0.1 }} mat="machine" />
            <Lift h={f.h - 0.1}>
              <Box f={{ c0: f.c0, c1: f.c1, r0: f.r0, r1: f.r1, h: 0.1 }} mat="machine" shadow={false} />
            </Lift>
          </g>
        )}
        <g transform={`translate(${x} ${y - px(8) - hh})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} strokeDasharray={deployed ? undefined : "5 3"} style={NSS} />
          <text x={-w / 2 + px(7)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill={INK}>
            {`SPEC · ${title}`}
          </text>
          <line x1={-w / 2 + px(5)} x2={w / 2 - px(5)} y1={px(18)} y2={px(18)} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
          {shown.map((l, i) => (
            <g key={i} transform={`translate(${-w / 2 + px(7)} ${head + i * rowH + rowH / 2})`}>
              {l.kind && (
                <text x={0} y={0} dominantBaseline="central" className="font-mono" fontSize={fs * 0.85} fontWeight={800} fill="var(--info-text)">
                  {KIND_TAG[l.kind]}
                </text>
              )}
              <text x={px(15)} y={0} dominantBaseline="central" className="font-mono" fontSize={fs * 0.92} fill={INK}>
                {l.text.length > 27 ? `${l.text.slice(0, 26)}…` : l.text}
              </text>
            </g>
          ))}
        </g>
        <g transform={`translate(${x + w / 2 - px(4)} ${y - px(8) - hh - px(2)})`}>
          <Chip x={0} y={0} text={deployed ? "DEPLOYED ✓" : "DRAFT"} size={px(6.5)} tone={deployed ? "success" : "paper"} anchor="end" />
        </g>
      </g>
    </Hovered>
  );
}

/* ── Assembling bay ───────────────────────────────────────────────────────────────────────── */

export interface AssemblingBayProps {
  /** The bay's footprint (default: the line's bay of `id`). */
  f?: Footprint;
  id?: NodeId;
  /** The nameplate (Factory View): default `LAYER · NAME`. */
  name?: string;
  /** The full table name (Technical View and the hover card), e.g. `contoso.silver.orders`. */
  full?: string;
  layer: MedalLayer;
  kind: Exclude<DatasetKind, "view">;
  /** 0 → 0.5 the outline draws on; 0.5 → 1 the bay fills in. */
  progress: Progress;
  crates?: number;
  /** live (default) · failed (hazard stripes around the bay: its flow failed) · skipped (ghosted: an upstream flow failed so it did not run). */
  state?: BayState;
  hover?: HoverProp;
}

export type BayState = "live" | "failed" | "skipped";

/** A Delta table bay (`table-bay`, the Track 02 look) that assembles itself: the outline draws on, then the floor, crates, ledger and nameplate fill in. */
export function AssemblingBay({ f, id, name, full, layer, kind, progress, crates = 8, state = "live", hover }: AssemblingBayProps) {
  const fp = f ?? BAYS[id ?? (layer as NodeId)];
  const pv = useProgress(progress);
  const draw = useTransform(pv, [0, 0.5], [0, 1], { clamp: true });
  const fill = useTransform(pv, [0.45, 1], [0, 1], { clamp: true });
  const lift = useTransform(fill, [0, 1], [-10, 0]);
  const outlineOn = useTransform(draw, (v): number => (v > 0.001 ? 1 : 0));
  const outline = pts([W(fp.c0, fp.r0, 0.02), W(fp.c1, fp.r0, 0.02), W(fp.c1, fp.r1, 0.02), W(fp.c0, fp.r1, 0.02), W(fp.c0, fp.r0, 0.02)]);
  const label = name ?? `${layer.toUpperCase()} · ${(full ?? layer).split(".").pop()?.toUpperCase()}`;
  const st = kind === "streaming-table";
  return (
    <Hovered
      i={info(
        "table-bay",
        `${st ? "STREAMING TABLE" : "MATERIALIZED VIEW"} BAY · ${label.toUpperCase()}`,
        `${full ?? label} (${st ? "streaming table" : "materialized view"})`,
        st ? "A Delta table that takes each input row once: built from its definition on the spec sheet" : "A Delta table kept equal to its query over the current inputs: built from its definition on the spec sheet",
      )}
      hover={hover}
    >
      <g style={state === "skipped" ? GHOST : undefined}>
        <motion.polyline points={outline} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pathLength={draw} style={{ ...NSS, opacity: outlineOn }} />
        <motion.g style={{ opacity: fill, y: lift }}>
          <TableBay f={fp} name={label} full={full} layer={layer} crates={crates} hover={false} />
        </motion.g>
        {state === "failed" && <polyline points={outline} fill="none" stroke="url(#lf-hazard)" strokeWidth={6} strokeLinejoin="round" style={NSS} />}
      </g>
    </Hovered>
  );
}

/* ── Intake hopper ────────────────────────────────────────────────────────────────────────── */

/** `intake-hopper`: the funnel at a streaming table's west end, fed by a belt. Filling: paper slips drop in. */
export function IntakeHopper({ c = 0, r = 0, h = 0, state = "idle", hover }: { c?: number; r?: number; h?: number; state?: "idle" | "filling"; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const lower = around(c, r, 0.3, 0.3, 0.6);
  const upper = around(c, r, 0.48, 0.48, 0.3);
  const rim = boxFaces(WORLD_SPACE, { ...upper, c0: upper.c0 + 0.1, c1: upper.c1 - 0.1, r0: upper.r0 + 0.1, r1: upper.r1 - 0.1, h: 0.9 }).top;
  const [sx, sy] = W(c, r, h + 0.95);
  const filling = state === "filling";
  return (
    <Hovered i={info("intake-hopper", "INTAKE HOPPER", "Streaming table (reads its source as a stream)", filling ? "Filling: new rows from the belt are taken in once" : "Idle: waiting for new rows from the belt")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={lower} mat="machine" />
          <Lift h={0.6}>
            <Box f={{ ...upper, h: 0.3 }} mat="machine" shadow={false} />
          </Lift>
        </Lift>
        <g transform={`translate(0 ${-h * 32})`}>
          <polygon points={pts(rim)} fill="var(--mat-belt-base)" opacity={0.9} />
        </g>
        {filling &&
          [0, 1, 2].map((i) => (
            <motion.rect
              key={i}
              x={sx - px(3) + (i - 1) * px(3)}
              y={sy - px(4)}
              width={px(6)}
              height={px(4)}
              rx={px(0.8)}
              fill="var(--mat-paper-top)"
              stroke="var(--mat-paper-edge)"
              strokeWidth={0.75}
              style={NSS}
              initial={false}
              animate={ambient ? { y: [-px(26), px(2)], opacity: [1, 0] } : { y: -px(10) * (i + 1) * 0.6, opacity: 1 }}
              transition={ambient ? { duration: 1.1, repeat: Infinity, ease: "easeIn", delay: i * 0.36 } : undefined}
            />
          ))}
      </g>
    </Hovered>
  );
}

/* ── Display case and view frame ──────────────────────────────────────────────────────────── */

export type CaseState = "fresh" | "refreshing" | "stale";

const CASE_TEXT: Record<CaseState, string> = {
  fresh: "Fresh: the results match the current inputs",
  refreshing: "Refreshing: recomputing the results to match the current inputs",
  stale: "Stale: an input changed and the results have not been refreshed yet",
};

export interface DisplayCaseProps {
  f: Footprint;
  state?: CaseState;
  /** The refresh badge: `incremental` (only the changes are processed) or `full` (a full recompute). */
  refresh?: "incremental" | "full";
  name?: string;
  hover?: HoverProp;
}

/** `display-case`: a glass case around a materialized view's bay, with its refresh badge and state. Draw it after the bay it covers. */
export function DisplayCase({ f, state = "fresh", refresh = "incremental", name, hover }: DisplayCaseProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const top = { ...f, h: 1.5 };
  const faces = boxFaces(WORLD_SPACE, top);
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 1.5);
  const tone = state === "fresh" ? "success" : state === "refreshing" ? "info" : "amber";
  return (
    <Hovered i={info("display-case", `DISPLAY CASE${name ? ` · ${name.toUpperCase()}` : ""}`, "Materialized view", `${CASE_TEXT[state]}. Refresh: ${refresh === "full" ? "full recompute" : "incremental"}`)} hover={hover}>
      <g>
        <Box f={top} mat="glass" opacity={0.32} shadow={false} />
        {state === "stale" && <polygon points={pts(faces.top)} fill="none" stroke="var(--warning-fill)" strokeWidth={2.5} strokeDasharray="6 4" style={NSS} />}
        {state === "refreshing" && (
          <motion.polygon points={pts(faces.top)} fill="var(--info-fill)" initial={false} animate={ambient ? { opacity: [0.1, 0.45, 0.1] } : { opacity: 0.3 }} transition={ambient ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : undefined} />
        )}
        <Chip x={x} y={y - px(8)} text={refresh === "full" ? "FULL RECOMPUTE" : "INCREMENTAL"} size={px(6.5)} />
        <Chip x={x} y={y - px(22)} text={state === "fresh" ? "FRESH ✓" : state === "refreshing" ? "REFRESHING" : "STALE"} size={px(6.5)} tone={tone} />
      </g>
    </Hovered>
  );
}

/** `view-frame`: a dashed glass frame showing a projection (strips) of its source bay. A view holds no crates and no data of its own. */
export function ViewFrame({ f = VIEW_FRAME, label = VIEW_DEF.short, hover }: { f?: Footprint; label?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  return (
    <Hovered i={info("view-frame", `VIEW FRAME · ${label.toUpperCase()}`, `${VIEW_DEF.id} (view)`, "A saved query: it shows a projection of its source and holds no data of its own")} hover={hover}>
      <g>
        <Floor f={f} fill="color-mix(in srgb, var(--mat-glass-edge) 10%, transparent)" stroke="var(--mat-glass-edge)" dash="5 3" />
        {[0.3, 0.9, 1.5, 2.1, 2.7].map((v) => (
          <Box key={v} f={{ c0: f.c0 + 0.5, c1: f.c1 - 0.5, r0: f.r0 + v * 0.95 + 0.35, r1: f.r0 + v * 0.95 + 0.6, h: 0.05 }} mat="paper" dashed shadow={false} />
        ))}
        <Box f={f} mat="glass" dashed shadow={false} />
        <Chip x={x} y={y - px(8)} text={label} size={px(6.5)} />
      </g>
    </Hovered>
  );
}

/* ── Flow belt ────────────────────────────────────────────────────────────────────────────── */

export type FlowState = "running" | "stopped" | "failed";

const FLOW_TEXT: Record<FlowState, string> = {
  running: "Running: rows move to the next dataset",
  stopped: "Stopped: nothing moves",
  failed: "Failed: hazard stripes: the flow stopped with an error",
};

/** `conveyor-belt` as a flow between datasets: graphite belt with chevrons west → east. Failed: crimson hazard stripes. `label` names the flow above it. */
export function FlowBelt({ c0, c1, r = BELT_R, state = "running", speed = 1, label, hover }: { c0: number; c1: number; r?: number; state?: FlowState; speed?: number; label?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W((c0 + c1) / 2, r, 0.1);
  return (
    <Hovered i={info("conveyor-belt", `FLOW BELT${label ? ` · ${label.toUpperCase()}` : ""}`, "Flow (a query that reads a source and writes a target)", FLOW_TEXT[state])} hover={hover}>
      <g>
        <Belt c0={c0} c1={c1} r={r} running={state === "running"} speed={speed} />
        {state === "failed" && (
          <Lift h={0.12}>
            <Floor f={{ c0, c1, r0: r - 0.5, r1: r + 0.5, h: 0 }} fill="url(#lf-hazard)" opacity={0.7} />
          </Lift>
        )}
        {label && <Chip x={x} y={y - px(10)} text={label} size={px(6)} />}
      </g>
    </Hovered>
  );
}

/* ── QC gate ──────────────────────────────────────────────────────────────────────────────── */

export type Lever = ExpectAction | "divert";
export type GateAction = "pass" | "warn" | "drop" | "divert" | "fail";

const LEVERS: readonly Lever[] = ["warn", "drop", "fail", "divert"];
const LAMP: Record<GateAction, BeaconState> = { pass: "green", warn: "amber", drop: "off", divert: "blue", fail: "crimson" };
const GATE_TEXT: Record<GateAction, string> = {
  pass: "The row passes the rule",
  warn: "Warn: the row breaks the rule but passes, and the fail counter ticks",
  drop: "Drop: the row falls through the chute and is not written",
  divert: "Divert: the arm swings the row into the quarantine cage",
  fail: "Fail: the update stops and nothing is written",
};

export interface QcGateProps {
  c?: number;
  r?: number;
  lever?: Lever;
  state?: GateAction;
  pass?: number;
  fail?: number;
  /** The expectation's name, printed above the gate (e.g. `valid_amount`). */
  rule?: string;
  hover?: HoverProp;
}

/** `qc-gate`: an arch over the belt (the belt runs along c, the arch spans r) with a lever, pass and fail counters and a lamp, a chute (drop) and a divert arm. */
export function QcGate({ c = QC_C, r = BELT_R, lever = "warn", state = "pass", pass = 0, fail = 0, rule, hover }: QcGateProps) {
  const { s, px } = useMark();
  const half = 1.1;
  const failed = state === "fail";
  const beam: Footprint = { c0: c - 0.12, c1: c + 0.12, r0: r - half, r1: r + half, h: 0.25 };
  const faces = boxFaces(WORLD_SPACE, beam);
  const [gx, gy] = W(c, r, 1.7);
  const [lx, ly] = W(c, r - half - 0.1, 0.95);
  const angle = { warn: -62, drop: -21, fail: 21, divert: 62 }[lever];
  const swung = lever === "divert" && state === "divert";
  const a = swung ? 1.05 : 0;
  const arm = [W(c - 0.35, r + 0.7, 0.35), W(c - 0.35 + Math.cos(a) * 1.9, r + 0.7 + Math.sin(a) * 1.9, 0.35), W(c - 0.35 + Math.cos(a) * 1.9, r + 0.7 + Math.sin(a) * 1.9 + 0.34, 0.35), W(c - 0.35, r + 1.04, 0.35)];
  const chuteOpen = lever === "drop" && state === "drop";
  return (
    <Hovered i={info("qc-gate", `QC GATE${rule ? ` · ${rule.toUpperCase()}` : ""}`, rule ? `Expectation ${rule}` : "Expectation (data-quality rule)", GATE_TEXT[state])} hover={hover}>
      <g>
        {failed && <Floor f={{ c0: c - 0.45, c1: c + 0.45, r0: r - half, r1: r + half, h: 0 }} fill="url(#lf-hazard)" opacity={0.85} />}
        <Box f={{ c0: c - 0.14, c1: c + 0.14, r0: r - half - 0.28, r1: r - half, h: 1.35 }} mat="machine" />
        <Box f={{ c0: c - 0.14, c1: c + 0.14, r0: r + half, r1: r + half + 0.28, h: 1.35 }} mat="machine" />
        <Lift h={1.35}>
          <Box f={beam} mat="machine" shadow={false}>
            {failed && (
              <>
                <polygon points={pts(faces.top)} fill="url(#lf-hazard)" />
                <polygon points={pts(faces.left)} fill="url(#lf-hazard)" />
              </>
            )}
          </Box>
        </Lift>
        {lever === "divert" && <polygon points={pts(arm)} fill="var(--warning-fill)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />}
        {lever === "drop" && (
          <g>
            <Box f={{ c0: c + (CHUTE_AT[0] - QC_C) - 0.55, c1: c + (CHUTE_AT[0] - QC_C) + 0.55, r0: r + (CHUTE_AT[1] - BELT_R) - 0.45, r1: r + (CHUTE_AT[1] - BELT_R) + 0.45, h: 0.22 }} mat="machine" />
            <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c + (CHUTE_AT[0] - QC_C) - 0.4, c1: c + (CHUTE_AT[0] - QC_C) + 0.4, r0: r + (CHUTE_AT[1] - BELT_R) - 0.3, r1: r + (CHUTE_AT[1] - BELT_R) + 0.3, h: 0.22 }).top)} fill={chuteOpen ? "var(--mat-belt-base)" : "var(--mat-machine-top)"} />
          </g>
        )}
        <Beacon c={c} r={r - half - 0.12} h={1.6} state={LAMP[state]} scale={Math.max(1, 0.5 / s)} />
        <g transform={`translate(${lx} ${ly})`}>
          <rect x={-px(15)} y={-px(11)} width={px(30)} height={px(15)} rx={px(2)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          {LEVERS.map((l, i) => (
            <circle key={l} cx={-px(10.5) + i * px(7)} cy={-px(8)} r={px(1.1)} fill={l === lever ? INK : "var(--mat-paper-edge)"} />
          ))}
          <g transform={`translate(0 ${px(2)}) rotate(${angle * 0.5})`}>
            <line x1={0} y1={0} x2={0} y2={-px(9)} stroke={INK} strokeWidth={px(1.8)} strokeLinecap="round" />
            <circle cx={0} cy={-px(9)} r={px(2)} fill="var(--warning-fill)" stroke={INK} strokeWidth={0.75} style={NSS} />
          </g>
        </g>
        <Chip x={lx} y={ly + px(14)} text={lever === "divert" ? "DIVERT" : lever.toUpperCase()} size={px(6)} tone={lever === "fail" ? "danger" : lever === "warn" ? "amber" : "paper"} />
        {rule && <Chip x={gx} y={gy - px(32)} text={rule} size={px(6.5)} />}
        <g transform={`translate(${gx} ${gy - px(14)})`}>
          <Chip x={-px(26)} y={0} text={`PASS ${pass}`} size={px(6.5)} tone="success" />
          <motion.g key={fail} initial={{ scale: fail ? 1.3 : 1 }} animate={{ scale: 1 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <Chip x={px(26)} y={0} text={`FAIL ${fail}`} size={px(6.5)} tone={state === "warn" || fail > 0 ? "amber" : "paper"} />
          </motion.g>
        </g>
        {failed && <Chip x={gx} y={gy + px(30)} text="LINE STOPPED" size={px(6.5)} tone="danger" />}
      </g>
    </Hovered>
  );
}

/* ── Quarantine cage ──────────────────────────────────────────────────────────────────────── */

export interface CageRow {
  order_id: number;
  amount: number;
  customer_id: number | null;
}

/** `quarantine-cage`: a caution-striped wire cage beside the line (a table kept for review). Holding: closed, `count` printed; open: the lid lifts and `rows` show. */
export function QuarantineCage({ f = CAGE, state = "holding", rows = [], count, hover }: { f?: Footprint; state?: "holding" | "open"; rows?: readonly CageRow[]; count?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const n = count ?? rows.length;
  const open = state === "open";
  const walls = { ...f, h: 0.8 };
  const faces = boxFaces(WORLD_SPACE, walls);
  const base = boxFaces(WORLD_SPACE, { ...f, h: 0.12 }).top;
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0.8);
  const w = px(132);
  const shown = rows.slice(0, 4);
  return (
    <Hovered
      i={info("quarantine-cage", "QUARANTINE CAGE", "Quarantine table (a separate table for rows that failed the rules)", open ? "Open: the quarantined rows are there to review" : "Holding: failing rows are kept for review, not discarded")}
      hover={hover}
    >
      <g>
        <Box f={{ ...f, h: 0.12 }} mat="machine" />
        <polygon points={pts(base)} fill="url(#lf-caution)" opacity={0.9} />
        <polygon points={pts(faces.left)} fill="url(#lf-mesh)" stroke="var(--warning-fill)" strokeWidth={1.5} opacity={0.9} style={NSS} />
        <polygon points={pts(faces.right)} fill="url(#lf-mesh)" stroke="var(--warning-fill)" strokeWidth={1.5} opacity={0.9} style={NSS} />
        {!open && <polygon points={pts(faces.top)} fill="url(#lf-mesh)" stroke="var(--warning-fill)" strokeWidth={1.5} opacity={0.75} style={NSS} />}
        {Array.from({ length: Math.min(4, n) }, (_, i) => (
          <Box key={i} f={{ c0: f.c0 + 0.35 + i * 0.5, c1: f.c0 + 0.7 + i * 0.5, r0: f.r0 + 0.5 + (i % 2) * 0.5, r1: f.r0 + 0.95 + (i % 2) * 0.5, h: 0.2 + (i % 2) * 0.06 }} mat="paper" shadow={false} />
        ))}
        <Chip x={x} y={y - px(8)} text={`QUARANTINE ×${n}`} size={px(6.5)} tone="amber" />
        {open && shown.length > 0 && (
          <g transform={`translate(${x} ${y - px(20) - (shown.length * px(11) + px(8))})`}>
            <rect x={-w / 2} y={0} width={w} height={shown.length * px(11) + px(8)} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--warning-fill)" strokeWidth={1.5} style={NSS} />
            {shown.map((row, i) => (
              <text key={row.order_id} x={-w / 2 + px(6)} y={px(9) + i * px(11)} dominantBaseline="central" className="font-mono" fontSize={px(7)} fill={INK}>
                {`${row.order_id} · ${row.customer_id ?? "null"} · ${row.amount.toFixed(2)}`}
              </text>
            ))}
          </g>
        )}
      </g>
    </Hovered>
  );
}

/* ── Event roll, control panel ────────────────────────────────────────────────────────────── */

export interface EventRow {
  id: string;
  text: string;
  tone?: "info" | "ok" | "warn" | "error";
}

/** A printed row for an event-log entry: `HH:MM:SS event_type detail` (the update state or the flow and its status). */
export function eventRowOf(e: EventLogEntry): EventRow {
  const d = JSON.parse(e.details) as Record<string, { state?: string; status?: string; action?: string; data_quality?: unknown }>;
  const body = d[e.event_type];
  const flow = (e.origin.flow_name ?? "").split(".").slice(-2).join(".");
  const detail = e.event_type === "update_progress" ? (body?.state ?? "") : e.event_type === "flow_progress" ? `${flow} ${body?.status ?? ""}${body?.data_quality ? " +dq" : ""}` : e.event_type === "flow_definition" ? flow : (body?.action ?? "");
  const tone: EventRow["tone"] = e.level === "ERROR" ? "error" : e.level === "WARN" ? "warn" : /COMPLETED/.test(detail) ? "ok" : "info";
  return { id: e.id, text: `${e.timestamp.slice(11, 19)} ${e.event_type} ${detail}`.trim(), tone };
}

export interface EventRollProps {
  c?: number;
  r?: number;
  h?: number;
  rows: readonly EventRow[];
  /** 0 → 1: the share of `rows` printed so far (default 1). */
  progress?: number;
  /** How many printed rows show at once (default 6). */
  max?: number;
  /** Panel width on screen in px (default 270). */
  width?: number;
  dx?: number;
  dy?: number;
  /** A small line under the title, e.g. the EVENT_LOG_NOTE. */
  caption?: string;
  hover?: HoverProp;
}

const ROW_COLOR: Record<NonNullable<EventRow["tone"]>, string> = { info: INK, ok: "var(--success-text)", warn: "var(--warning-text)", error: "var(--danger-text)" };

/** `event-roll`: the printer at the control panel. The paper strip above it shows the last `max` printed rows (newest at the bottom). */
export function EventRoll({ c = 40.7, r = 3.7, h = 0, rows, progress = 1, max = 6, width = 270, dx = 0, dy = 0, caption, hover }: EventRollProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.9);
  const printed = Math.min(rows.length, Math.floor(Math.max(0, progress) * rows.length + 1e-6));
  const shown = rows.slice(Math.max(0, printed - max), printed);
  const w = px(width);
  const rowH = px(11);
  const head = px(caption ? 30 : 18);
  const hh = head + max * rowH + px(6);
  const fs = px(7.2);
  const cut = Math.floor((width - 12) / 4.5);
  const printing = printed < rows.length;
  return (
    <Hovered i={info("event-roll", "EVENT ROLL", "Pipeline event log", printing ? "Printing: every step of the update is logged as a row" : "Every step of an update is logged as a row: states, flows, data quality")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={around(c, r, 0.6, 0.5, 0.8)} mat="machine" />
          <Lift h={0.8}>
            <Box f={around(c, r, 0.3, 0.38, 0.3)} mat="paper" shadow={false} />
          </Lift>
        </Lift>
        <g transform={`translate(${x + px(dx)} ${y - px(8) - hh + px(dy)})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} style={NSS} />
          <text x={-w / 2 + px(6)} y={px(9)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={800} fill={INK}>
            event_log
          </text>
          {caption && (
            <text x={-w / 2 + px(6)} y={px(21)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.82} fill="var(--text-secondary)">
              {caption}
            </text>
          )}
          {shown.map((row, i) => (
            <motion.text
              key={row.id}
              x={-w / 2 + px(6)}
              y={head + (max - shown.length + i) * rowH + rowH / 2}
              dominantBaseline="central"
              className="font-mono"
              fontSize={fs}
              fontWeight={i === shown.length - 1 ? 700 : 500}
              fill={ROW_COLOR[row.tone ?? "info"]}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {row.text.length > cut ? `${row.text.slice(0, cut - 1)}…` : row.text}
            </motion.text>
          ))}
        </g>
      </g>
    </Hovered>
  );
}

/** The control panel the event roll and update strip belong to: a machine with a screen face (no dictionary id). */
export function ControlPanel({ f = PANEL, title = "PIPELINE", hover }: { f?: Footprint; title?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, f.h * 0.62);
  return (
    <Hovered i={info("", "CONTROL PANEL", "Pipeline monitoring page", "Where the update, the graph and the event log are watched")} hover={hover}>
      <g>
        <Box f={f} mat="machine" />
        <polygon points={pts([W(f.c0 + 0.3, f.r1, f.h - 0.15), W(f.c1 - 0.3, f.r1, f.h - 0.15), W(f.c1 - 0.3, f.r1, 0.35), W(f.c0 + 0.3, f.r1, 0.35)])} fill="var(--mat-belt-base)" />
        <polygon points={pts(faces.top)} fill="none" />
        <Chip x={x} y={y} text={title} size={px(6.5)} />
      </g>
    </Hovered>
  );
}

/* ── Update strip ─────────────────────────────────────────────────────────────────────────── */

const PHASE_TEXT: Record<PhaseId | "idle", string> = {
  idle: "No update running",
  initializing: "Initializing: starting the compute and checking the definitions",
  "setting-up-tables": "Setting up tables: preparing the tables and views the flows write to",
  running: "Running: the flows run in dependency order",
  completed: "Completed: every flow finished",
  failed: "Failed: the update ended with an error",
};

export interface UpdateStripProps {
  phase: PhaseId | "idle";
  c0?: number;
  c1?: number;
  r?: number;
  h0?: number;
  h1?: number;
  hover?: HoverProp;
}

/** `update-strip`: five segments (initializing → setting up tables → running → completed | failed) on a gantry above the line. Passed segments are filled; the current one is lit. */
export function UpdateStrip({ phase, c0 = STRIP.c0, c1 = STRIP.c1, r = STRIP.r, h0 = STRIP.h0, h1 = STRIP.h1, hover }: UpdateStripProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  const cur = phase === "idle" ? -1 : UPDATE_PHASES.findIndex((p) => p.id === phase);
  const n = UPDATE_PHASES.length;
  const w = (c1 - c0) / n;
  const fs = px(6.6);
  return (
    <Hovered i={info("update-strip", "UPDATE STRIP", "Pipeline update state (update_progress)", PHASE_TEXT[phase])} hover={hover}>
      <g>
        <Box f={{ c0: c0 - 0.2, c1: c0, r0: r - 0.1, r1: r + 0.1, h: h1 }} mat="machine" />
        <Box f={{ c0: c1, c1: c1 + 0.2, r0: r - 0.1, r1: r + 0.1, h: h1 }} mat="machine" />
        {UPDATE_PHASES.map((p, i) => {
          const a = c0 + i * w;
          const b = a + w;
          const failedSeg = p.id === "failed";
          const done = i < cur && !(p.id === "completed" || failedSeg);
          const now = i === cur;
          const dead = cur >= 3 && (p.id === "completed" || failedSeg) && !now;
          const fill = now ? (failedSeg ? "url(#lf-hazard)" : p.id === "completed" ? "var(--success-fill)" : "var(--info-fill)") : done ? "var(--success-tint)" : "var(--mat-paper-top)";
          const quad = [W(a, r, h0), W(b, r, h0), W(b, r, h1), W(a, r, h1)];
          const [tx, ty] = W((a + b) / 2, r, (h0 + h1) / 2);
          const stroke = now ? (failedSeg ? "var(--danger-fill)" : p.id === "completed" ? "var(--success-text)" : "var(--info-text)") : "var(--mat-paper-edge)";
          const label = (
            <FloorText x={tx} y={ty} size={fs} weight={800} fill={now && !failedSeg ? "#FFFFFF" : INK}>
              {p.label.toUpperCase()}
            </FloorText>
          );
          return (
            <g key={p.id} style={dead ? GHOST : undefined}>
              <motion.polygon points={pts(quad)} fill={fill} stroke={stroke} strokeWidth={now ? 2 : 1} style={NSS} initial={false} animate={now && p.id === "running" && ambient ? { opacity: [0.75, 1, 0.75] } : { opacity: 1 }} transition={now && ambient ? { duration: 1.2, repeat: Infinity } : undefined} />
              {failedSeg && now ? <g transform={`translate(${tx} ${ty}) matrix(1 0.5 0 1 0 0)`}><rect x={-fs * 3.3} y={-fs * 0.85} width={fs * 6.6} height={fs * 1.7} fill="var(--mat-paper-top)" /></g> : null}
              {label}
            </g>
          );
        })}
      </g>
    </Hovered>
  );
}

/* ── Dependency arrows ────────────────────────────────────────────────────────────────────── */

type Anchor = readonly [number, number, number];

/** Anchors for a graph's nodes: the files sources, the three bays by layer, the sibling, the view. A node with no anchor draws no arrow. */
export function anchorsOf(graph: Pick<PipelineGraph, "nodes" | "edges">): Record<string, Anchor> {
  const out: Record<string, Anchor> = {};
  for (const n of graph.nodes) {
    if (n.kind === "files") out[n.id] = graph.edges.some((e) => e.from === n.id && e.to === SIBLING_DEF.id) ? NODE_AT.files2 : NODE_AT.files;
    else if (n.kind === "view") out[n.id] = NODE_AT.view;
    else if (n.id === SIBLING_DEF.id) out[n.id] = NODE_AT.sibling;
    else if (n.kind !== "table") out[n.id] = n.id.includes(".bronze.") ? NODE_AT.bronze : n.id.includes(".silver.") ? NODE_AT.silver : NODE_AT.gold;
  }
  return out;
}

function Arrow({ edge, a, b, pv, lo, hi }: { edge: GraphEdge; a: Anchor; b: Anchor; pv: MotionValue<number>; lo: number; hi: number }) {
  const id = useId().replace(/:/g, "");
  const { px } = useMark();
  const p = useTransform(pv, [lo, hi], [0, 1], { clamp: true });
  const head = useTransform(p, (v): number => (v >= 0.98 ? 1 : 0));
  const top = Math.max(a[2], b[2]) + 0.8;
  const side = b[0] >= a[0] ? 0.5 : -0.5;
  const points: [number, number, number][] = [
    [a[0] + side, a[1], a[2]],
    [a[0] + side, a[1], top],
    [b[0] - side, b[1], top],
    [b[0] - side, b[1], b[2]],
  ];
  const world = points.map((q) => W(q[0], q[1], q[2]));
  const line = pts(world);
  const [e0, e1] = [world[world.length - 2], world[world.length - 1]];
  const ang = (Math.atan2(e1[1] - e0[1], e1[0] - e0[0]) * 180) / Math.PI;
  const k = px(5);
  const stream = edge.via === "stream";
  return (
    <Hovered i={info("dependency-arrow", "DEPENDENCY ARROW", "Dataset dependency (inferred from the table reference in the query)", stream ? "The query reads its source as a stream" : "The query reads its source as a batch")}>
      <g>
        <mask id={`ga${id}`} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={8000} height={8000}>
          <motion.polyline points={line} fill="none" stroke="white" strokeWidth={px(14)} strokeLinecap="round" strokeLinejoin="round" pathLength={p} />
        </mask>
        <g mask={`url(#ga${id})`}>
          <polyline points={line} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={stream ? undefined : "6 4"} style={NSS} />
        </g>
        <motion.polygon points={`0,0 ${-k * 1.7},${-k * 0.85} ${-k * 1.7},${k * 0.85}`} transform={`translate(${e1[0]} ${e1[1]}) rotate(${ang})`} fill={INK} style={{ opacity: head }} />
      </g>
    </Hovered>
  );
}

/**
 * The pipeline graph as ink arrows above the line: one arrow per edge inferred from the table references, drawn in one after another as `progress`
 * goes 0 → 1 (all of them at 1). Solid = a stream reference (`STREAM(...)`), dashed = a batch reference.
 */
export function GraphOverlay({ graph, anchors, progress = 1 }: { graph: Pick<PipelineGraph, "nodes" | "edges">; anchors?: Record<string, Anchor>; progress?: Progress }) {
  const pv = useProgress(progress);
  const at = anchors ?? anchorsOf(graph);
  const edges = graph.edges.filter((e) => at[e.from] && at[e.to]).sort((x, y) => at[x.to][0] - at[y.to][0] || at[x.from][0] - at[y.from][0]);
  return (
    <g>
      {edges.map((e, i) => (
        <Arrow key={`${e.from}>${e.to}`} edge={e} a={at[e.from]} b={at[e.to]} pv={pv} lo={i / edges.length} hi={(i + 1) / edges.length} />
      ))}
    </g>
  );
}

/* ── Auto Loader dock ─────────────────────────────────────────────────────────────────────── */

/** `receiving-dock`: a one-door wall at the landing patch (the door sits on the belt row), a lamp (green = checking files in) and the sign. The same dock as Track 07, reduced to one door. */
export function AutoLoaderDock({ active = false, label = "AUTO LOADER", hover }: { active?: boolean; label?: string; hover?: HoverProp }) {
  const { s, px } = useMark();
  const [x, y] = W(DOCK_C0 + 0.6, BELT_R, 2.9);
  return (
    <Hovered i={info("receiving-dock", "AUTO LOADER DOCK", "Auto Loader (STREAM read_files)", active ? "Checking in new files from the landing zone" : "Waiting: new files in the landing zone are picked up on the next update")} hover={hover}>
      <g>
        {DOCK_WALL_SEGMENTS.map((seg, i) => (
          <Box key={i} f={seg} mat="machine" />
        ))}
        <Lift h={1.75}>
          <Box f={{ c0: DOCK_C0, c1: DOCK_C1, r0: BELT_R - 1.15, r1: BELT_R + 1.15, h: 0.45 }} mat="machine" shadow={false} />
        </Lift>
        <Beacon c={DOCK_C0 + 0.6} r={BELT_R - 1.4} h={2.2} state={active ? "green" : "off"} scale={Math.max(1, 0.5 / s)} />
        <Chip x={x} y={y - px(2)} text={label} size={px(7)} />
      </g>
    </Hovered>
  );
}
