"use client";

import { Crate, Stack } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { StorageYard } from "@/sim/primitives/yard";
import { DisplayCase, type CaseState } from "../pipeline-line/parts";
import { Chip } from "../receiving-docks/parts";
import { Hovered, info, useMark } from "../security-office/parts";
import {
  AnswerRack,
  BenchPin,
  CounterWindow,
  PoolLot,
  QueueLane,
  ReportScreen,
  ServiceCounter,
  SizePlate,
  Stockroom,
  TypeBay,
  ZoneTitle,
  PowerMeter,
  type AnswerRackState,
  type BenchPinProps,
  type CounterWindowProps,
  type ReportState,
  type StockroomState,
  type TypeBayProps,
} from "./parts";
import { W } from "@/sim/iso";
import type { SizeId } from "./estate";
import {
  BENCH_F,
  CASE_F,
  COUNTER_METER_AT,
  COUNTER_PLATE_AT,
  FACT_F,
  METER_AT,
  STOCK_WINDOW_AT,
  YARD_F,
  ZONES,
  benchPinAt,
  reportScreenAt,
  type ZoneId,
} from "./world";

/*
 * The persistent bases of the Service Counter lot: one per zone, state-driven only (put them in the lesson's `Base`; draw anything time-driven or moving in the step's Scene with `Mover`, or pass a
 * MotionValue where a part takes `Progress`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's store as props. For a warehouse driven by a simulation frame use
 * `WarehouseBay` (parts.tsx) in the Scene instead of CounterBase + BackroomBase. Zone floors are dashed outlines in `--scene-lane`.
 *
 *   <PoolBase queued? sparkBusy? />                 zone `pool`: the dedicated SQL pool (`sealed-warehouse` lot) with `queued` Power BI users in line and a "30,000 DWU MAX" chip
 *   <CounterBase state? windows? queue? queueLimit? timedOut? size? plate? meter? />   zone `counter`: the service counter (`state` running | stopped | starting), its size plate, the queue lane
 *                                                   (`queue` waiting tokens; `queue` undefined leaves the lane out) and, if `meter` (a string such as "12 DBU/h"), a power meter. Shutters follow `state`
 *   <BackroomBase windows? size? busy? plate? meter? />   zone `backroom`: `windows` is a list of states ("open" | "opening" | "closing" | "closed") for windows 0 to 7 (default ["open", "closed", "closed"]);
 *                                                   `size` sets the clerks per window; `busy` clerks working; `plate` the size plate (default true)
 *   <BiBase screens? mv? fact? />                   zone `bi`: `screens` = [{state, tiles?, docked?}] report screens 0 to 2 (default one `current`, docked); `fact` draws the 2 TB gold fact table (illustrative);
 *                                                   `mv` = a CaseState draws the gold materialized view in its display case
 *   <TypesBase classic? pro? serverless? />         zone `types`: the three type bays (each a TypeBayProps; `false` leaves one out)
 *   <CachesBase rack? stockroom? pins? yard? />     zone `caches`: the storage yard behind (with `yard` crates, 0 to 9), the answer rack (`rack` state), the stockroom with its counter window
 *                                                   (`stockroom` {state, fill?, pct?, caption?}), and the bench with `pins` (BenchPinProps[], up to 6; omit for a bare bench)
 *   <LotBase pool? counter? backroom? bi? types? caches? />  every zone (the establishing shot); pass the props of each base under its name
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

const title = (z: ZoneId, text: string) => <ZoneTitle c={ZONES[z].c0 + 0.3} r={ZONES[z].r1 - 0.3} text={text} />;

/* ── Pool ─────────────────────────────────────────────────────────────────────────────────── */

export interface PoolBaseProps {
  queued?: number;
  sparkBusy?: boolean;
}

export function PoolBase({ queued = 0, sparkBusy = false }: PoolBaseProps) {
  const { px } = useMark();
  const [x, y] = W(5.5, 11, 0);
  return (
    <g>
      {zoneFloor("pool")}
      <PoolLot queued={queued} sparkBusy={sparkBusy} />
      <Chip x={x} y={y + px(8)} text="DEDICATED POOL · 30,000 DWU MAX" size={px(6.2)} tone="paper" />
    </g>
  );
}

/* ── Counter ──────────────────────────────────────────────────────────────────────────────── */

export interface CounterBaseProps {
  state?: "running" | "stopped" | "starting";
  windows?: number;
  queue?: number;
  queueLimit?: number;
  timedOut?: number;
  size?: SizeId;
  plate?: boolean;
  meter?: string;
}

export function CounterBase({ state = "running", windows = 3, queue, queueLimit, timedOut, size = "Small", plate = true, meter }: CounterBaseProps) {
  return (
    <g>
      {zoneFloor("counter")}
      {title("counter", "SERVICE COUNTER")}
      <ServiceCounter state={state} windows={windows} />
      {plate && <SizePlate c={COUNTER_PLATE_AT[0]} r={COUNTER_PLATE_AT[1]} h={COUNTER_PLATE_AT[2]} size={size} />}
      {meter !== undefined && <PowerMeter c={COUNTER_METER_AT[0]} r={COUNTER_METER_AT[1]} h={COUNTER_METER_AT[2]} state={state === "stopped" ? "idle" : "running"} readout={meter} />}
      {queue !== undefined && <QueueLane count={queue} limit={queueLimit} timedOut={timedOut} />}
    </g>
  );
}

/* ── Back room ────────────────────────────────────────────────────────────────────────────── */

export interface BackroomBaseProps {
  windows?: ReadonlyArray<NonNullable<CounterWindowProps["state"]>>;
  size?: SizeId;
  busy?: number;
  plate?: boolean;
  meter?: string;
}

const WINDOW_WORKERS: Record<SizeId, number> = { "2X-Small": 1, "X-Small": 2, Small: 4, Medium: 8, Large: 16, "X-Large": 32, "2X-Large": 64, "3X-Large": 128, "4X-Large": 256, "5X-Large": 512 };

export function BackroomBase({ windows = ["open", "closed", "closed"], size = "Small", busy = 0, plate = true, meter }: BackroomBaseProps) {
  return (
    <g>
      {zoneFloor("backroom")}
      {title("backroom", "BACK ROOM")}
      {windows.slice(0, 8).map((state, i) => (
        <CounterWindow key={i} i={i} state={state} workers={WINDOW_WORKERS[size]} busy={state === "open" ? busy : 0} />
      ))}
      {plate && <SizePlate size={size} />}
      {meter !== undefined && <PowerMeter c={METER_AT[0]} r={METER_AT[1]} h={METER_AT[2]} state="running" readout={meter} />}
    </g>
  );
}

/* ── BI ───────────────────────────────────────────────────────────────────────────────────── */

export interface BiBaseProps {
  screens?: ReadonlyArray<{ state?: ReportState; tiles?: number; docked?: number }>;
  mv?: CaseState | false;
  fact?: boolean;
}

export function BiBase({ screens = [{ state: "current" }], mv = false, fact = false }: BiBaseProps) {
  return (
    <g>
      {zoneFloor("bi")}
      {title("bi", "BI TOOLS")}
      {fact && (
        <Hovered i={info("table-bay", "FACT TABLE", "contoso.gold.fact_shipments (illustrative: 2 TB)", "The big gold table the report's visuals read when nothing is pre-aggregated")}>
          <Stack f={FACT_F} layer="gold" />
        </Hovered>
      )}
      {mv !== false && (
        <>
          <Hovered i={info("table-bay", "MATERIALIZED VIEW", "contoso.gold.mv_shipments_daily (illustrative name)", "Pre-aggregated answers, kept in a display case")}>
            <Stack f={{ ...CASE_F, h: 0.5 }} layer="gold" />
          </Hovered>
          <DisplayCase f={CASE_F} state={mv} name="mv_shipments_daily" />
        </>
      )}
      {screens.slice(0, 3).map((s, k) => {
        const [c, r] = reportScreenAt(k);
        return <ReportScreen key={k} c={c} r={r} state={s.state ?? "current"} tiles={s.tiles} docked={s.docked} />;
      })}
    </g>
  );
}

/* ── Types ────────────────────────────────────────────────────────────────────────────────── */

export interface TypesBaseProps {
  classic?: TypeBayProps | false;
  pro?: TypeBayProps | false;
  serverless?: TypeBayProps | false;
}

export function TypesBase({ classic, pro, serverless }: TypesBaseProps) {
  return (
    <g>
      {zoneFloor("types")}
      {classic !== false && <TypeBay type="classic" state="running" {...classic} />}
      {pro !== false && <TypeBay type="pro" state="running" {...pro} />}
      {serverless !== false && <TypeBay type="serverless" state="running" {...serverless} />}
    </g>
  );
}

/* ── Caches ───────────────────────────────────────────────────────────────────────────────── */

export interface CachesBaseProps {
  rack?: AnswerRackState;
  stockroom?: { state?: StockroomState; fill?: number; pct?: number; caption?: string };
  pins?: ReadonlyArray<Pick<BenchPinProps, "state" | "sizeGB" | "label">>;
  yard?: number;
}

export function CachesBase({ rack = "idle", stockroom, pins = [], yard = 6 }: CachesBaseProps) {
  const crates = Math.max(0, Math.min(9, yard));
  return (
    <g>
      {zoneFloor("caches")}
      {title("caches", "CACHES")}
      <Hovered i={info("storage-yard", "STORAGE YARD", "contosolake (ADLS Gen2)", "Where the table's files live; a read that misses every cache goes here")}>
        <StorageYard f={YARD_F} gate={[0.42, 0.58]} />
      </Hovered>
      {Array.from({ length: crates }, (_, k) => (
        <Crate key={k} c={YARD_F.c0 + 1 + (k % 3) * 1.1} r={YARD_F.r0 + 0.8 + Math.floor(k / 3) * 1.4} layer="silver" size={0.7} />
      ))}
      <AnswerRack state={rack} />
      <Stockroom {...stockroom} />
      <CounterWindow c={STOCK_WINDOW_AT[0]} r={STOCK_WINDOW_AT[1]} state="open" workers={2} depth={4.4} label="WINDOW" hover={{ real: "Warehouse cluster (the stockroom is its local SSD)" }} />
      <Hovered i={info("workbench", "BENCH", "Executor memory (classic cluster)", "Where a cached DataFrame stays pinned")}>
        <Box f={BENCH_F} mat="machine" />
      </Hovered>
      {pins.slice(0, 6).map((p, k) => {
        const [c, r, h] = benchPinAt(k);
        return <BenchPin key={k} c={c} r={r} h={h} {...p} />;
      })}
    </g>
  );
}

/* ── The whole lot ────────────────────────────────────────────────────────────────────────── */

export interface LotBaseProps {
  pool?: PoolBaseProps;
  counter?: CounterBaseProps;
  backroom?: BackroomBaseProps;
  bi?: BiBaseProps;
  types?: TypesBaseProps;
  caches?: CachesBaseProps;
}

export function LotBase({ pool, counter, backroom, bi, types, caches }: LotBaseProps) {
  return (
    <g>
      <PoolBase {...pool} />
      <CounterBase {...counter} />
      <BackroomBase {...backroom} />
      <BiBase {...bi} />
      <TypesBase {...types} />
      <CachesBase {...caches} />
    </g>
  );
}
