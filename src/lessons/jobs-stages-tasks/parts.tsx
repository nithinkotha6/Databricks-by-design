"use client";

import { useMemo, type ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { useSweptView, useT } from "@/sim/context";
import { Floor } from "@/sim/primitives/shapes";
import { Callout } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { cn } from "@/lib/cn";
import {
  BAY_H,
  BlueprintRoll,
  BOOTH_DESK,
  LineSegment,
  PAD_SCALE,
  Pallet,
  ResultTray,
  SortingHub,
  usePassedEach,
  WorkOrderTag,
  ZONES,
  type HubState,
  type TagState,
} from "../spark-floor";
import { SLOTS, stageName, type Job, type PlanNode, type Stage } from "./plan";
import { PLAN_RECT, segment, tagAt, TIMELINE_RECT } from "./world";

/* Scene parts of lesson 03.03: the plan card, and a released job on the floor (segments, tags, hub, tray) with its timeline. */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The value of the last event the playhead has passed (events in ascending time), or null before the first. */
function useLast<V>(events: ReadonlyArray<{ at: number; v: V }>): V | null {
  const passed = usePassedEach(events.map((e) => e.at));
  const i = passed.lastIndexOf(true);
  return i < 0 ? null : events[i].v;
}

/* ── The plan card ────────────────────────────────────────────────────────────────────────── */

/** The blueprint as a list of nodes: plain words in Factory View, the code in Technical View. */
export function PlanCard({ nodes, status, showKinds = false }: { nodes: PlanNode[]; status: ReactNode; showKinds?: boolean }) {
  const technical = useSweptView((PLAN_RECT[0] + PLAN_RECT[2]) / 2) === "technical";
  return (
    <Callout rect={PLAN_RECT}>
      <div className="flex max-h-full flex-col overflow-hidden rounded-3 border border-[var(--mat-paper-edge)] bg-[#F9F5ED] px-3 py-2 shadow-e2 dark:bg-[#E9E1D1]">
        <p className="type-overline text-[#5A6F77]">
          {technical ? "Query plan" : "Blueprint"} · {status}
        </p>
        <ol className="mt-1 flex flex-col gap-0.5">
          {nodes.map((n, i) => (
            <li key={n.key} className="flex items-baseline gap-1.5 text-[#1B3139]">
              <span className="w-3 shrink-0 text-right type-mono-xs text-[#5A6F77]">{i + 1}</span>
              <span className={cn("min-w-0 flex-1", technical ? "type-mono-xs break-all" : "type-body-s")}>{technical ? n.technical : n.factory}</span>
              {showKinds && (
                <span className={cn("shrink-0 rounded-1 px-1 type-mono-xs", n.wide ? "bg-[#C81E4A]/15 text-[#A1163A]" : "text-[#5A6F77]")}>{n.wide ? "wide" : "narrow"}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </Callout>
  );
}

/* ── A released job on the floor ──────────────────────────────────────────────────────────── */

/** Ms after the release when the stage signs are painted. */
const PAINT_MS = 350;

function StageSegment({ stage, n, p0, selected }: { stage: Stage; n: number; p0: number; selected: boolean }) {
  const [painted, running, done] = usePassedEach([p0 + PAINT_MS + stage.id * 120, p0 + stage.startMs, p0 + stage.endMs]);
  if (!painted) return null;
  const f = segment(stage.id, n);
  return (
    <g>
      <LineSegment f={f} label={`S${stage.id}`} state={done ? "complete" : running ? "running" : "pending"} boundary={stage.shuffleOut ? "end" : undefined} />
      {selected && <Floor f={f} stroke="var(--focus-ring)" strokeWidth={2.5} />}
    </g>
  );
}

type Tagged = { state: TagState; label: string };

/** One slot's tag and pallet: queued as the stage is dealt, running through the stage, done at its end. */
function SlotTag({ g, job, p0 }: { g: number; job: Job; p0: number }) {
  const events = useMemo(() => {
    const ev: Array<{ at: number; v: Tagged }> = [];
    for (const s of job.stages) {
      const idx = s.runs.findIndex((r) => r.slot === g);
      if (idx < 0) continue;
      const label = `${s.id}.${idx}`;
      ev.push(
        { at: p0 + s.startMs - 300, v: { state: "queued", label } },
        { at: p0 + s.startMs + s.runs[idx].startMs, v: { state: "running", label } },
        { at: p0 + s.endMs, v: { state: "done", label } },
      );
    }
    return ev;
  }, [job, p0, g]);
  const cur = useLast(events);
  if (!cur) return null;
  const [c, r, h] = tagAt(g);
  return (
    <g>
      <Pallet c={c} r={r} h={BAY_H} size="small" state={cur.state === "queued" ? "queued" : "idle"} scale={PAD_SCALE} hover={false} />
      <WorkOrderTag c={c} r={r} h={h} state={cur.state} label={cur.label} scale={0.9} />
    </g>
  );
}

type HubAt = { state: HubState; count?: string };

/** The sorting hub writes while a stage ends in a shuffle and fetches while the next stage starts on its output. */
function JobHub({ job, p0 }: { job: Job; p0: number }) {
  const events = useMemo(() => {
    const ev: Array<{ at: number; v: HubAt }> = [];
    job.stages.forEach((s, i) => {
      const span = s.endMs - s.startMs;
      if (s.input === "shuffle") ev.push({ at: p0 + s.startMs, v: { state: "fetching", count: `×${s.tasks}` } });
      if (s.shuffleOut) {
        const next = job.stages.find((x, j) => j > i && x.input === "shuffle");
        ev.push({ at: p0 + s.startMs + (s.input === "shuffle" ? span / 2 : 0), v: { state: "writing", count: `×${next?.tasks ?? 1}` } });
      }
      ev.push({ at: p0 + s.endMs, v: { state: "idle" } });
    });
    return ev;
  }, [job, p0]);
  const cur = useLast(events);
  return <SortingHub state={cur?.state ?? "idle"} count={cur?.count} />;
}

/** The booth's blueprint: rolled until the release, then spread flat with the job number. */
export function JobBlueprint({ p0, jobNo, scale = 1.4 }: { p0: number; jobNo?: number; scale?: number }) {
  const [released] = usePassedEach([p0]);
  return <BlueprintRoll c={BOOTH_DESK[0]} r={BOOTH_DESK[1]} h={BOOTH_DESK[2]} state={released ? "released" : "rolled"} job={released ? jobNo : undefined} scale={scale} />;
}

/** Everything a released job puts on the floor. `p0` is the playhead ms of the release (a job that ran long ago: pass a negative p0). */
export function JobFloor({ job, p0, jobNo, selected = null }: { job: Job; p0: number; jobNo?: number; selected?: number | null }) {
  const [out] = usePassedEach([p0 + job.durationMs + 300]);
  return (
    <>
      {job.stages.map((s) => (
        <StageSegment key={s.id} stage={s} n={job.stages.length} p0={p0} selected={selected === s.id} />
      ))}
      <JobHub job={job} p0={p0} />
      <JobBlueprint p0={p0} jobNo={jobNo} />
      {Array.from({ length: SLOTS }, (_, g) => (
        <SlotTag key={g} g={g} job={job} p0={p0} />
      ))}
      {out && <ResultTray c={ZONES.tray.c0 + 1.5} r={(ZONES.tray.r0 + ZONES.tray.r1) / 2} />}
    </>
  );
}

/** A job's tasks finished at the playhead, as text for a facts mini. */
export function useTasksDoneText(job: Job | null, p0: number) {
  const t = useT();
  return useTransform(t, (v): string => {
    if (!job) return "0";
    const rel = v - p0;
    let n = 0;
    while (n < job.taskEnds.length && job.taskEnds[n] <= rel) n++;
    return `${n} of ${job.tasks}`;
  });
}

/* ── The timeline ─────────────────────────────────────────────────────────────────────────── */

function niceStep(total: number) {
  return [500, 1000, 2000, 5000, 10000].find((s) => total / s <= 7) ?? 20000;
}

function StageBar({ s, p0, x, y, w, h, total }: { s: Stage; p0: number; x: number; y: number; w: number; h: number; total: number }) {
  const t = useT();
  const full = ((s.endMs - s.startMs) / total) * w;
  const width = useTransform(t, (v): number => clamp01((v - p0 - s.startMs) / Math.max(1, s.endMs - s.startMs)) * full);
  return <motion.rect x={x + (s.startMs / total) * w} y={y} height={h} width={width} rx={2} fill="var(--info-fill)" />;
}

/** A Spark UI-style event timeline under the floor: one row per stage, bars that grow as the stage runs. ILLUSTRATIVE timings. */
export function Timeline({ job, p0, jobNo }: { job: Job; p0: number; jobNo: number }) {
  const [x, y, w, h] = TIMELINE_RECT;
  const t = useT();
  const technical = useSweptView(x + w / 2) === "technical";
  const labelW = 92;
  const plotX = x + labelW + 8;
  const plotW = w - labelW - 24;
  const total = job.durationMs + 300;
  const rows = job.stages.length;
  const rowH = Math.min(24, (h - 62) / Math.max(1, rows));
  const top = y + 42;
  const step = niceStep(total);
  const ticks = Array.from({ length: Math.floor(total / step) + 1 }, (_, k) => k * step);
  const cursor = useTransform(t, (v): number => plotX + clamp01((v - p0) / total) * plotW);
  return (
    <Screen>
      <g>
        <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--surface-raised)" stroke="var(--border-default)" />
        <text x={x + 12} y={y + 18} className="font-mono" fontSize={10} fontWeight={600} fill="var(--text-secondary)" letterSpacing={0.6}>
          {technical ? `SPARK UI · JOB ${jobNo} · EVENT TIMELINE` : `JOB ${jobNo} · FLOOR TIMELINE`}
        </text>
        <text x={x + w - 12} y={y + 18} textAnchor="end" className="font-mono" fontSize={9} fill="var(--text-secondary)">
          illustrative timings
        </text>
        {ticks.map((k) => (
          <g key={k}>
            <line x1={plotX + (k / total) * plotW} x2={plotX + (k / total) * plotW} y1={top - 4} y2={top + rows * rowH} stroke="var(--border-subtle)" />
            <text x={plotX + (k / total) * plotW} y={top + rows * rowH + 12} textAnchor="middle" className="font-mono" fontSize={9} fill="var(--text-secondary)">
              {k / 1000}s
            </text>
          </g>
        ))}
        {job.stages.map((s, i) => (
          <g key={s.id}>
            <text x={x + 12} y={top + i * rowH + rowH / 2} dominantBaseline="central" className="font-mono" fontSize={10} fill="var(--text-primary)">
              {technical ? `Stage ${s.id}` : `S${s.id}`} · {s.tasks} {s.tasks === 1 ? "task" : "tasks"}
            </text>
            <StageBar s={s} p0={p0} x={plotX} y={top + i * rowH + 3} w={plotW} h={rowH - 6} total={total} />
          </g>
        ))}
        <motion.line x1={cursor} x2={cursor} y1={top - 4} y2={top + rows * rowH} stroke="var(--ink)" strokeWidth={1} strokeDasharray="3 3" />
      </g>
    </Screen>
  );
}

/** A stage's name and task count for captions: "S2 · join · 200 tasks". */
export const stageCaption = (s: Stage) => `S${s.id} · ${stageName(s)} · ${s.tasks} ${s.tasks === 1 ? "task" : "tasks"}`;
