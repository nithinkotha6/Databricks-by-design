"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useMotionValueEvent } from "framer-motion";
import { useT } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { WorldLine } from "@/sim/primitives/shapes";
import { BAY_H, crateCorner, PAD_SCALE, Pallet, QUEUE_MAX, queueSlot, slotOf, slotTop, WorkOrderTag, type PalletSize, type TaskRun } from "../spark-floor";
import { FILE_BYTES, fmtSize, LIVE_IDS, palletSize } from "./data";

/* Scene parts local to lesson 03.02: the yard's files, the queue of pallets, and the pallets on the slot pads. */

const FILE_LETTER = LIVE_IDS as readonly string[];

/** The 11 live files of `contoso.silver.orders` as crates in the yard; `cuts` draws where Spark cuts each one. */
export function YardFiles({ cuts, showCuts = true }: { cuts?: number[][]; showCuts?: boolean }) {
  const size = 0.9;
  const back = (i: number) => crateCorner(i, size)[0] + crateCorner(i, size)[1];
  const order = FILE_BYTES.map((_, i) => i).sort((a, b) => back(a) - back(b));
  return (
    <g>
      {order.map((i) => {
        const [c, r] = crateCorner(i, size);
        const top = 0.75 * size;
        return (
          <g key={i}>
            <Hoverable info={{ objectId: "crate", factory: `FILE ${FILE_LETTER[i]}`, real: "Parquet data file", description: "One of the table's live files", metrics: [fmtSize(FILE_BYTES[i])] }}>
              <Crate c={c} r={r} layer="silver" size={size} />
            </Hoverable>
            {showCuts &&
              cuts?.[i]?.map((f, k) => (
                <WorldLine key={k} points={[[c + f * size, r, top], [c + f * size, r + size, top]]} stroke="var(--danger-fill)" width={1.75} />
              ))}
          </g>
        );
      })}
    </g>
  );
}

/** How many tasks have started and finished at the playhead; re-renders only when either changes. */
export function useCounts(runs: readonly TaskRun[]): { started: number; finished: number } {
  const t = useT();
  const count = (v: number) => {
    let started = 0;
    let finished = 0;
    for (const r of runs) {
      if (r.startMs <= v + 0.5) started++;
      if (r.endMs <= v + 0.5) finished++;
    }
    return { started, finished };
  };
  const [, rerender] = useState("");
  useMotionValueEvent(t, "change", (v) => {
    const c = count(v);
    rerender(`${c.started}/${c.finished}`);
  });
  return count(t.get());
}

/** The queue on the staging line: the tasks that have not started, front of the line first (up to 30 pallets). */
export function QueueLine({ bytes, started, tags = false, label = "PALLET" }: { bytes: readonly number[]; started: number; tags?: boolean; label?: string }) {
  const shown = Math.max(0, Math.min(QUEUE_MAX, bytes.length - started));
  return (
    <g>
      {Array.from({ length: shown }, (_, q) => {
        const idx = started + q;
        const [c, r] = queueSlot(q);
        const size: PalletSize = palletSize(bytes[idx]);
        return (
          <g key={idx}>
            <Pallet c={c} r={r} size={size} state="queued" scale={0.9} hover={{ factory: `${label} ${idx + 1}`, metrics: [fmtSize(bytes[idx])] }} />
            {tags && <WorkOrderTag c={c} r={r} h={size === "small" ? 0.2 : 0.45} state="queued" scale={0.7} hover={false} />}
          </g>
        );
      })}
    </g>
  );
}

type Phase = "idle" | "running" | "done";

/** One slot's pallet at the playhead: the task it has started last, running until it ends, then done until the next one arrives. */
function Lane({ g, cores, list, runs, bytes, tags }: { g: number; cores: number; list: readonly number[]; runs: readonly TaskRun[]; bytes: (task: number) => number; tags: boolean }) {
  const t = useT();
  const calc = (v: number): { i: number; phase: Phase } => {
    let i = -1;
    for (let k = 0; k < list.length; k++) {
      if (runs[list[k]].startMs <= v + 0.5) i = k;
      else break;
    }
    if (i < 0) return { i, phase: "idle" };
    return { i, phase: v >= runs[list[i]].endMs - 0.5 ? "done" : "running" };
  };
  const [, rerender] = useState("");
  useMotionValueEvent(t, "change", (v) => {
    const s = calc(v);
    rerender(`${s.i}:${s.phase}`);
  });
  const { i, phase } = calc(t.get());
  if (i < 0) return null;
  const { bay, core } = slotOf(g, cores);
  const [c, r] = slotTop(bay, core);
  const task = list[i];
  const size = palletSize(bytes(task));
  return (
    <g>
      <Pallet c={c} r={r} h={BAY_H} size={size} scale={PAD_SCALE} state={phase === "running" ? "running" : "done"} hover={{ factory: `PALLET ${task + 1}`, metrics: [fmtSize(bytes(task))] }} />
      {tags && <WorkOrderTag c={c} r={r} h={BAY_H + (size === "small" ? 0.12 : 0.22)} state={phase === "running" ? "running" : "done"} scale={0.5} hover={false} />}
    </g>
  );
}

/** The pallets on the slot pads for a schedule: slot g (executor-major) holds the task it is running, or its last finished one. */
export function SlotLanes({ runs, slots, cores, bytes, tags = false }: { runs: readonly TaskRun[]; slots: number; cores: number; bytes: (task: number) => number; tags?: boolean }) {
  const lanes = useMemo(() => {
    const out: number[][] = Array.from({ length: slots }, () => []);
    runs.forEach((r, i) => out[r.slot]?.push(i));
    return out;
  }, [runs, slots]);
  return (
    <g>
      {lanes.map((list, g) => (list.length ? <Lane key={g} g={g} cores={cores} list={list} runs={runs} bytes={bytes} tags={tags} /> : null))}
    </g>
  );
}

/* ── Meter cards (HTML in the Screen layer) ───────────────────────────────────────────────── */

export function StatCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{title}</p>
      <div className="mt-2 flex flex-col gap-1.5">{children}</div>
    </div>
  );
}

/** A labelled bar of 0 to 1 with its value; `color` is a CSS color. */
export function Meter({ label, value, text, color }: { label: string; value: number; text: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[4.75rem] type-overline text-text-secondary">{label}</span>
      <span className="h-2.5 flex-1 rounded-full bg-surface-sunk">
        <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
      </span>
      <span className="w-12 text-right type-mono-s text-text-primary">{text}</span>
    </div>
  );
}

/** A bar split into parts (work, overhead, idle) that adds up to 1. */
export function SplitBar({ parts }: { parts: Array<{ label: string; value: number; color: string }> }) {
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-surface-sunk">
        {parts.map((p) => (
          <span key={p.label} className="block h-full transition-[width] duration-300" style={{ width: `${Math.max(0, p.value) * 100}%`, background: p.color }} />
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-1 type-mono-xs text-text-secondary">
            <span className="inline-block size-2 rounded-full" style={{ background: p.color }} />
            {p.label} {Math.round(p.value * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}

export const COLORS = { work: "var(--ink)", overhead: "var(--warning-fill)", idle: "var(--border-strong)", good: "var(--success-fill)" } as const;
