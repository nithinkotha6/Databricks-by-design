"use client";

import { depth, type Footprint } from "@/sim/iso";
import { Belt } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Dim } from "@/sim/primitives/yard";
import { schemaOf, type FeedFile, type SchemaColumn } from "./estate";
import {
  BIN_AT,
  BRONZE_BAY,
  CHECKOFF_AT,
  COLLECTOR,
  DEPOT_ROAD_C,
  DOORBELL_AT,
  DOORS,
  MAIN_BELT,
  MAIN_R,
  RECEIPT_AT,
  SCHEMA_CARD_AT,
  SUPPLIER,
  STUBS,
  TICKETS_AT,
  ZONES,
  slotOfFile,
  type DepotId,
  type ZoneId,
} from "./world";
import {
  BronzeBay,
  CheckoffList,
  Doorbell,
  FileEnvelope,
  LandingLot,
  PackingTemplate,
  ReceiptRoll,
  ReceivingDock,
  RescuedBin,
  SchemaCard,
  SinkGate,
  SourceDepot,
  SupplierBuilding,
  TicketQueue,
  type FileState,
  type RollState,
  type SinkState,
  type TemplateState,
} from "./parts";

/*
 * The persistent bases of the Receiving Docks lot: one per zone, state-driven only (put them in the lesson's `Base`; draw anything that moves in
 * the step's Scene with `Mover`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's store as props. `dim`
 * drops a zone to 40% saturation for steps that look elsewhere. `belt` sets whether the belts' chevrons run (they run west to east).
 *
 *   <DepotBase depots? states? supplier? dim? />          zone `depot`: the source depots (default A and B; `states` = {A?, B?: "idle|dispatching"}),
 *        the supplier building when `supplier` is true
 *   <YardBase files? states? labels? lanes? sign? dim? />  zone `yard`: the landing lot with its lane roads; `files` (FeedFile[]) lie in their slots,
 *        `states` maps a file id to "waiting|checked|late|duplicate" (default: a duplicate re-delivery is "duplicate", the rest "waiting"),
 *        `labels` is true (all), false, or the ids whose names print
 *   <DockBase bells? tickets? receipt? checkoff? labels? active? shut? belt? dim? />   zone `dock`: wall, doors, lamps, desk, intake belts,
 *        collector and the first stretch of the main belt. bells: 4 states ("silent|ringing"), false = no bells (default all silent) · tickets:
 *        the ticket queue's count (false = no queue) · receipt: {lines, state} | false (default empty roll) · checkoff: {checked, total} | false
 *        (default false) · labels: 4 door label strings (default none) · active: doors with a green lamp · shut: doors with a shutter
 *   <TemplateBase version? fields? state? flag? cards? current? bin? binCount? belt? dim? />   zone `template`: the packing template (fields
 *        default to schema v<version>), the scan gate, `cards` schema cards filed (card `current` is the current one; default the last), the
 *        rescued bin ("empty" | "holding")
 *   <ExitBase sink? rows? belt? dim? />                     zone `exit`: the belt's end, the sink gate and the bronze bay (`rows` on its plate)
 *   <CampusBase zones? belt? />                             every zone at its default state (for the establishing shot); `zones` limits the list
 * Zone floors use a dashed outline in `--scene-lane` like the other kits.
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

interface Item {
  key: string;
  f: Footprint;
  el: React.ReactNode;
}
const sorted = (items: Item[]) => [...items].sort((a, b) => depth(a.f) - depth(b.f));
const point = (c: number, r: number, h = 0): Footprint => ({ c0: c, c1: c, r0: r, r1: r, h });

/* ── Depot ────────────────────────────────────────────────────────────────────────────────── */

export interface DepotBaseProps {
  depots?: readonly DepotId[];
  states?: Partial<Record<DepotId, "idle" | "dispatching">>;
  supplier?: boolean;
  dim?: boolean;
}

export function DepotBase({ depots = ["A", "B"], states = {}, supplier = false, dim = false }: DepotBaseProps) {
  const [a, b] = [ZONES.depot.r0 + 0.4, ZONES.depot.r1 - 0.4];
  return (
    <Dim on={dim}>
      {zoneFloor("depot")}
      <Floor f={{ c0: DEPOT_ROAD_C - 0.5, c1: DEPOT_ROAD_C + 0.5, r0: a, r1: b, h: 0 }} fill="color-mix(in srgb, var(--mat-belt-base) 14%, transparent)" />
      {depots.map((id) => (
        <SourceDepot key={id} id={id} state={states[id] ?? "idle"} />
      ))}
      {supplier && <SupplierBuilding f={SUPPLIER} />}
    </Dim>
  );
}

/* ── Yard ─────────────────────────────────────────────────────────────────────────────────── */

export interface YardBaseProps {
  files?: readonly FeedFile[];
  states?: Readonly<Record<string, FileState>>;
  labels?: boolean | readonly string[];
  lanes?: number;
  sign?: boolean;
  dim?: boolean;
}

export function YardBase({ files = [], states = {}, labels = false, lanes = 4, sign = true, dim = false }: YardBaseProps) {
  const items: Item[] = files.map((f) => {
    const [c, r] = slotOfFile(f);
    return {
      key: f.id,
      f: point(c, r),
      el: <FileEnvelope c={c} r={r} name={f.name} format={f.format} bytes={f.bytes} state={states[f.id] ?? (f.kind === "redelivery" ? "duplicate" : "waiting")} label={labels === true || (Array.isArray(labels) && labels.includes(f.id))} />,
    };
  });
  return (
    <Dim on={dim}>
      <LandingLot lanes={lanes} sign={sign} />
      {sorted(items).map((i) => (
        <g key={i.key}>{i.el}</g>
      ))}
    </Dim>
  );
}

/* ── Dock ─────────────────────────────────────────────────────────────────────────────────── */

export interface DockBaseProps {
  bells?: readonly ("silent" | "ringing")[] | false;
  tickets?: number | false;
  receipt?: { lines: readonly string[]; state?: RollState } | false;
  checkoff?: { checked: number; total?: number } | false;
  labels?: readonly string[];
  active?: readonly number[];
  shut?: readonly number[];
  belt?: boolean;
  dim?: boolean;
}

const SILENT = ["silent", "silent", "silent", "silent"] as const;

export function DockBase({ bells = SILENT, tickets = 0, receipt = { lines: [] }, checkoff = false, labels, active, shut, belt = false, dim = false }: DockBaseProps) {
  return (
    <Dim on={dim}>
      {zoneFloor("dock")}
      {STUBS.map(([c0, c1, r]) => (
        <Belt key={r} c0={c0} c1={c1} r={r} running={belt} />
      ))}
      <Box f={COLLECTOR} mat="belt" shadow={false} />
      <Belt c0={MAIN_BELT.c0} c1={ZONES.template.c0} r={MAIN_R} running={belt} />
      <ReceivingDock labels={labels} active={active} shut={shut} />
      {bells !== false &&
        DOORS.map((_, k) => {
          const [c, r, h] = DOORBELL_AT(k);
          return <Doorbell key={k} c={c} r={r} h={h} state={bells[k] ?? "silent"} />;
        })}
      {tickets !== false && <TicketQueue c={TICKETS_AT[0]} r={TICKETS_AT[1]} h={TICKETS_AT[2]} tickets={tickets} />}
      {receipt !== false && <ReceiptRoll c={RECEIPT_AT[0]} r={RECEIPT_AT[1]} h={RECEIPT_AT[2]} lines={receipt.lines} state={receipt.state} />}
      {checkoff !== false && <CheckoffList c={CHECKOFF_AT[0]} r={CHECKOFF_AT[1]} h={CHECKOFF_AT[2]} checked={checkoff.checked} total={checkoff.total} />}
    </Dim>
  );
}

/* ── Template ─────────────────────────────────────────────────────────────────────────────── */

export interface TemplateBaseProps {
  version?: 0 | 1;
  fields?: readonly SchemaColumn[];
  state?: TemplateState;
  flag?: string;
  cards?: number;
  current?: number;
  bin?: "empty" | "holding";
  binCount?: number;
  belt?: boolean;
  dim?: boolean;
}

export function TemplateBase({ version = 0, fields, state = "matching", flag, cards = 1, current, bin = "empty", binCount, belt = false, dim = false }: TemplateBaseProps) {
  const cur = current ?? Math.max(0, cards - 1);
  return (
    <Dim on={dim}>
      {zoneFloor("template")}
      <Belt c0={ZONES.template.c0} c1={ZONES.exit.c0} r={MAIN_R} running={belt} />
      <PackingTemplate fields={fields ?? schemaOf(version).columns} version={version} state={state} flag={flag} />
      {Array.from({ length: Math.min(4, cards) }, (_, i) => {
        const [c, r] = SCHEMA_CARD_AT(i);
        return <SchemaCard key={i} c={c} r={r} version={i} state={i === cur ? "current" : "superseded"} />;
      })}
      <RescuedBin c={BIN_AT[0]} r={BIN_AT[1]} state={bin} count={binCount} />
    </Dim>
  );
}

/* ── Exit ─────────────────────────────────────────────────────────────────────────────────── */

export interface ExitBaseProps {
  sink?: SinkState;
  rows?: string;
  belt?: boolean;
  dim?: boolean;
}

export function ExitBase({ sink = "open", rows, belt = false, dim = false }: ExitBaseProps) {
  return (
    <Dim on={dim}>
      {zoneFloor("exit")}
      <Belt c0={ZONES.exit.c0} c1={BRONZE_BAY.c0} r={MAIN_R} running={belt} />
      <SinkGate state={sink} />
      <BronzeBay rows={rows} />
    </Dim>
  );
}

/* ── The campus ───────────────────────────────────────────────────────────────────────────── */

const ORDER: readonly ZoneId[] = ["depot", "yard", "dock", "template", "exit"];

/** Every zone at its default state, west to east (painter order). */
export function CampusBase({ zones = ORDER, belt = false }: { zones?: readonly ZoneId[]; belt?: boolean }) {
  return (
    <g>
      {ORDER.filter((z) => zones.includes(z)).map((z) => {
        switch (z) {
          case "depot":
            return <DepotBase key={z} supplier />;
          case "yard":
            return <YardBase key={z} />;
          case "dock":
            return <DockBase key={z} belt={belt} />;
          case "template":
            return <TemplateBase key={z} belt={belt} />;
          default:
            return <ExitBase key={z} belt={belt} />;
        }
      })}
    </g>
  );
}
