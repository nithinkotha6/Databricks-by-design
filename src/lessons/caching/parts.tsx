"use client";

import { W, type Footprint } from "@/sim/iso";
import { Crate } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { LedgerBinder, Page, StorageYard, type PageState } from "@/sim/primitives/yard";
import { NSS } from "../security-office/parts";
import { CounterWindow, Hovered, info, useMark, ZoneTitle } from "../service-counter";
import { BENCH_F, crateAt, FILE_SLOTS, LEDGER_F, pageAt, WINDOW_AT, WINDOW_DEPTH, YARD_F } from "./world";

/*
 * Local parts of lesson 12.03. The Base holds only what never changes (floor, title, storage yard, bench); everything that depends on time or on a learner choice is drawn by the steps' Scenes
 * from these pieces and the kit's AnswerRack, Stockroom, BenchPin and QueryToken. The kit's `CachesBase` is not used because its sites are spread over the whole zone.
 *   Base            the cache hall's floor, the storage yard and the empty bench
 *   Cluster         the counter window of the warehouse (or the classic cluster in steps 5 and 6) with `busy` clerks
 *   YardCrates      the table's data files in the yard: a state per slot ("live" | "gone" | undefined = empty)
 *   Ledger          the table's Delta ledger: a binder and the pages (versions) it holds, one of them optionally a draft
 *   AnswerCard      one answer card riding a lane (draw it at c = 0, r = 0 inside a `Mover`)
 *   MemoryGauge     the executor memory of a classic cluster: storage, execution and free (MODELLED)
 */

const FLOOR: Footprint = { c0: 0, c1: 38.5, r0: 45, r1: 59.5, h: 0 };

export function Base() {
  return (
    <g>
      <Floor f={FLOOR} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <ZoneTitle c={0.4} r={59.1} text="CACHES" />
      <Hovered i={info("storage-yard", "STORAGE YARD", "contosolake (ADLS Gen2)", "Where the table's files live; a read that no cache can serve goes here")}>
        <StorageYard f={YARD_F} gate={[0.42, 0.58]} />
      </Hovered>
      <Hovered i={info("workbench", "BENCH", "Executor memory (classic cluster)", "Where a Spark-cached DataFrame stays pinned")}>
        <Box f={BENCH_F} mat="machine" />
      </Hovered>
    </g>
  );
}

export function Cluster({ busy = 0, label = "WINDOW", real = "Warehouse cluster (one driver and its workers)" }: { busy?: number; label?: string; real?: string }) {
  return <CounterWindow c={WINDOW_AT[0]} r={WINDOW_AT[1]} state="open" workers={2} busy={busy} depth={WINDOW_DEPTH} label={label} hover={{ real }} />;
}

export type SlotState = "live" | "gone";

export function YardCrates({ slots }: { slots: ReadonlyArray<SlotState | undefined> }) {
  return (
    <Hovered i={info("crate", "DATA FILES", "Parquet data files of contoso.silver.orders", "The table's files in storage; a dashed crate is a file the table no longer uses")}>
      <g>
        {Array.from({ length: FILE_SLOTS }, (_, i) => {
          const s = slots[i];
          if (!s) return null;
          const [c, r] = crateAt(i);
          return <Crate key={i} c={c} r={r} layer="silver" size={0.7} state={s === "gone" ? "dashed" : "live"} slip={false} />;
        })}
      </g>
    </Hovered>
  );
}

export function Ledger({ versions, draft }: { versions: readonly number[]; draft?: number }) {
  return (
    <g>
      <Hovered i={info("ledger", "LEDGER", "Delta log (_delta_log)", "Each commit is a page; the table version is the number of its newest page")}>
        <LedgerBinder f={LEDGER_F} />
      </Hovered>
      {versions.map((v, i) => {
        const [c, r] = pageAt(i);
        return <Page key={v} c={c} r={r} n={v} state="sealed" fontSize={6} />;
      })}
      {draft !== undefined && <DraftPage i={versions.length} v={draft} />}
    </g>
  );
}

export function DraftPage({ i, v, state = "draft" }: { i: number; v: number; state?: PageState }) {
  const [c, r] = pageAt(i);
  return <Page c={c} r={r} n={v} state={state} fontSize={6} />;
}

/** A data file riding a lane (draw it at c = 0, r = 0 inside a `Mover`). */
export function RidingCrate({ state = "live" }: { state?: "live" | "dashed" }) {
  return (
    <Hovered i={info("crate", "DATA FILE", "Parquet data file", "A copy of one of the table's files on its way to a cache")}>
      <Crate c={0} r={0} layer="silver" size={0.7} state={state} slip={false} />
    </Hovered>
  );
}

export function AnswerCard() {
  return (
    <Hovered i={info("answer-rack", "ANSWER CARD", "A cached query result", "A pre-printed answer: the rows a query returned, kept for the same query")}>
      <Box f={{ c0: -0.35, c1: 0.35, r0: -0.25, r1: 0.25, h: 0.14 }} mat="paper" />
    </Hovered>
  );
}

export interface GaugeProps {
  unifiedGB: number;
  storageUsedGB: number;
  executionGB: number;
  pressure: number;
  caption?: string;
}

export function MemoryGauge({ unifiedGB, storageUsedGB, executionGB, pressure, caption }: GaugeProps) {
  const { px } = useMark();
  const [x, y] = W(30.5, 56, 3.7);
  const w = px(140);
  const bar = px(9);
  const part = (gb: number) => Math.max(0, Math.min(1, gb / Math.max(unifiedGB, 0.001))) * (w - 2);
  const storageW = part(storageUsedGB);
  const execW = Math.min(part(executionGB), w - 2 - storageW);
  return (
    <Hovered i={info("stage-gauge", "MEMORY GAUGE", "Spark unified memory (modelled)", "Storage (cached data) and execution (running queries) share one region of the executor's memory")}>
      <g transform={`translate(${x} ${y})`}>
        <text x={0} y={-bar - px(3)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6)} fontWeight={700} fill="var(--text-primary)">
          {caption ?? "EXECUTOR MEMORY · MODELLED"}
        </text>
        <rect x={-w / 2} y={-bar / 2} width={w} height={bar} rx={bar / 2} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <rect x={-w / 2 + 1} y={-bar / 2 + 1} width={storageW} height={bar - 2} rx={(bar - 2) / 2} fill="var(--info-fill)" />
        <rect x={-w / 2 + 1 + storageW} y={-bar / 2 + 1} width={execW} height={bar - 2} rx={(bar - 2) / 2} fill="var(--warning-fill)" />
        <text x={0} y={bar + px(4)} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6)} fontWeight={700} fill={pressure > 0.9 ? "var(--danger-text)" : "var(--text-primary)"}>
          {`${Math.round(pressure * 100)}% FULL`}
        </text>
      </g>
    </Hovered>
  );
}
