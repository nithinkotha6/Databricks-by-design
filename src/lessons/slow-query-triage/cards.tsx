"use client";

import type { ReactNode } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { useTechnical } from "@/sim/context";
import { INK, NSS } from "../security-office/parts";
import { BASIS_LABEL, DIAGNOSIS_LABEL, fmtBytes, fmtCount, fmtMs, IncidentConsole, profileWall, type Basis, type Diagnosis, type IncidentConsoleProps, type SlowProfile } from "../repair-bay";
import { CARD, footAt } from "./world";
import type { Station } from "@/sim/iso";

/*
 * Local cards of lesson 14.02 (the repair bay kit has the decision tree and the Spark UI tables; it has no card for a SlowProfile). Everything here is screen-space (frame px) and sits in the left column
 * of the scene: `ProfileCard` (the query profile of the slow query: where the wall-clock time went, plus the fields the decision tree reads), `BeforeAfterCard` (step 8) and `MiniTree` (the kit's
 * `IncidentConsole` standing at a frame position, at half size). Factory View uses plain words, Technical View the `system.query.history` column names (verified in the Azure Databricks docs).
 */

const SOFT = "color-mix(in srgb, var(--mat-paper-edge) 22%, transparent)";
const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`);

function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > max && cur) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

function T({ x, y, size = 8, weight = 500, anchor = "start", fill = INK, opacity, children }: { x: number; y: number; size?: number; weight?: number; anchor?: "start" | "middle" | "end"; fill?: string; opacity?: number; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={weight} fill={fill} opacity={opacity} style={NSS}>
      {children}
    </text>
  );
}

type Bucket = keyof SlowProfile["ms"];
const BUCKETS: ReadonlyArray<{ key: Bucket; factory: string; technical: string; fill: string; opacity: number; group: Diagnosis | null }> = [
  { key: "queue", factory: "queued", technical: "waiting_at_capacity", fill: "var(--info-fill)", opacity: 1, group: "waiting" },
  { key: "start", factory: "cold start", technical: "waiting_for_compute", fill: "var(--info-fill)", opacity: 0.65, group: "waiting" },
  { key: "compile", factory: "planning", technical: "compilation", fill: "var(--info-fill)", opacity: 0.35, group: "waiting" },
  { key: "scan", factory: "reading", technical: "scan", fill: "var(--mat-machine-edge)", opacity: 0.9, group: "scan-bound" },
  { key: "shuffle", factory: "moving", technical: "shuffle", fill: "var(--mat-crate-edge)", opacity: 0.9, group: "shuffle-bound" },
  { key: "compute", factory: "computing", technical: "compute", fill: "var(--ink)", opacity: 0.35, group: null },
  { key: "spill", factory: "spilling", technical: "spill", fill: "var(--warning-fill)", opacity: 1, group: "spilling" },
];

/** The profile's story, except the waiting one: the estate's line quotes a Friday time that the model does not reproduce, so the lesson says less. */
const storyOf = (p: SlowProfile): string => (p.id === "p-waiting" ? "The dashboard query took 74 seconds on Monday at 08:00. It felt quick on Friday." : p.story);

/** The playhead marker over a bar: `value` runs 0 to 1. */
function Marker({ value, x, w, h }: { value: MotionValue<number>; x: number; w: number; h: number }) {
  const mx = useTransform(value, (v): number => x + Math.min(1, Math.max(0, v)) * w);
  return <motion.rect y={0} width={2} height={h} fill="var(--ink)" style={{ x: mx }} />;
}

export interface TimeBarProps {
  p: SlowProfile;
  x: number;
  y: number;
  w: number;
  h?: number;
  highlight?: Diagnosis | null;
  /** Full scale in ms (default the profile's own wall time): pass the same value for a before and an after bar so they compare. */
  scale?: number;
  marker?: MotionValue<number> | null;
}

/** A stacked bar of the wall-clock time: queue, cold start, compile, scan, shuffle, compute, spill. */
export function TimeBar({ p, x, y, w, h = 14, highlight = null, scale, marker = null }: TimeBarProps) {
  const full = Math.max(1, scale ?? profileWall(p));
  const cum = BUCKETS.reduce<number[]>((acc, b) => [...acc, (acc[acc.length - 1] ?? 0) + p.ms[b.key]], []);
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={x} y={0} width={w} height={h} rx={2} fill={SOFT} stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />
      {BUCKETS.map((b, i) => {
        const ms = p.ms[b.key];
        const sw = (ms / full) * w;
        const x0 = x + (((cum[i] ?? 0) - ms) / full) * w;
        if (sw <= 0.2) return null;
        const on = highlight !== null && b.group === highlight;
        return <rect key={b.key} x={x0} y={0} width={sw} height={h} fill={b.fill} opacity={highlight && !on ? 0.3 : b.opacity} stroke={on ? "var(--ink)" : "none"} strokeWidth={on ? 1.5 : 0} style={NSS} />;
      })}
      {marker && <Marker value={marker} x={x} w={w} h={h} />}
    </g>
  );
}

interface Row {
  group: Diagnosis;
  factory: string;
  technical: string;
  value: string;
}

function rowsOf(p: SlowProfile): Row[] {
  const ratio = p.tasks.maxMs / Math.max(1, p.tasks.medianMs);
  return [
    { group: "waiting", factory: "Queued", technical: "waiting_at_capacity_duration_ms", value: fmtMs(p.ms.queue) },
    { group: "waiting", factory: "Cold start", technical: "waiting_for_compute_duration_ms", value: fmtMs(p.ms.start) },
    { group: "waiting", factory: "Planning (compile)", technical: "compilation_duration_ms", value: fmtMs(p.ms.compile) },
    { group: "scan-bound", factory: "Files read", technical: "read_files of total", value: `${fmtCount(p.scan.filesRead)} of ${fmtCount(p.scan.filesTotal)}` },
    { group: "scan-bound", factory: "Bytes read", technical: "read_bytes", value: fmtBytes(p.scan.bytesRead) },
    { group: "shuffle-bound", factory: "Rows moved", technical: "shuffle_read_bytes", value: `${fmtBytes(p.shuffle.bytes)} · ${p.shuffle.partitions} parts` },
    { group: "skewed", factory: "Longest ÷ median task", technical: "task time max ÷ median", value: `${fmtMs(p.tasks.maxMs)} ÷ ${fmtMs(p.tasks.medianMs)} = ${ratio.toFixed(1)}×` },
    { group: "spilling", factory: "Spilled to disk", technical: "spilled_local_bytes", value: p.spill.bytes > 0 ? `${p.spill.tasks} of ${p.tasks.count} tasks · ${fmtBytes(p.spill.bytes)}` : "none" },
  ];
}

export interface ProfileCardProps {
  p: SlowProfile;
  /** The branch under study: its bar segments and its rows are outlined. */
  highlight?: Diagnosis | null;
  marker?: MotionValue<number> | null;
  /** Replaces the profile's own title and story. */
  title?: string;
  story?: string | null;
  /** The label of the basis chip; default the profile's. */
  basis?: Basis;
  x?: number;
  y?: number;
  w?: number;
}

const ROW_H = 16;

/** The query profile of the slow query as a card in the left column (screen px): the time split and the fields the decision tree reads. */
export function ProfileCard({ p, highlight = null, marker = null, title, story, basis, x = CARD.x, y = CARD.y, w = CARD.w }: ProfileCardProps) {
  const tech = useTechnical();
  const lines = wrap(story === undefined ? storyOf(p) : (story ?? ""), 40).slice(0, 2);
  const rows = rowsOf(p);
  const barY = 68 + (lines.length ? lines.length * 13 : 0);
  const legendY = barY + 26;
  const tableY = legendY + 34;
  const hh = tableY + rows.length * ROW_H + 26;
  const b = basis ?? p.basis;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={hh} rx={6} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
      <rect width={w} height={24} rx={6} fill="var(--mat-machine-top)" />
      <T x={10} y={12} size={9.5} weight={800}>
        QUERY PROFILE
      </T>
      <T x={w - 10} y={12} size={8.5} anchor="end" opacity={0.9}>
        {clip(title ?? p.title, 30)}
      </T>
      <T x={10} y={42} size={17} weight={800}>
        {fmtMs(profileWall(p))}
      </T>
      <T x={w - 10} y={42} size={8} anchor="end" opacity={0.85}>
        {clip(BASIS_LABEL[b], 28)}
      </T>
      {lines.map((l, i) => (
        <T key={i} x={10} y={60 + i * 13} size={8.5} opacity={0.9}>
          {l}
        </T>
      ))}
      <TimeBar p={p} x={10} y={barY} w={w - 20} h={16} highlight={highlight} marker={marker} />
      <g transform={`translate(10 ${legendY})`}>
        {BUCKETS.filter((bk) => p.ms[bk.key] > 0).map((bk, i) => (
          <g key={bk.key} transform={`translate(${(i % 3) * 106} ${Math.floor(i / 3) * 13})`}>
            <rect width={8} height={8} y={-4} fill={bk.fill} opacity={bk.opacity} />
            <T x={12} y={0} size={7.5}>
              {clip(tech ? bk.technical : bk.factory, 16)}
            </T>
          </g>
        ))}
      </g>
      {rows.map((r, i) => {
        const on = highlight === r.group;
        const yy = tableY + i * ROW_H;
        return (
          <g key={r.technical}>
            <rect x={6} y={yy - ROW_H / 2 + 1} width={w - 12} height={ROW_H - 1} rx={2} fill={i % 2 ? SOFT : "transparent"} stroke={on ? "var(--focus-ring)" : "none"} strokeWidth={on ? 2 : 0} style={NSS} />
            <T x={10} y={yy + 1} size={8} weight={on ? 800 : 500}>
              {clip(tech ? r.technical : r.factory, 27)}
            </T>
            <T x={w - 10} y={yy + 1} size={8} weight={on ? 800 : 600} anchor="end">
              {clip(r.value, 27)}
            </T>
          </g>
        );
      })}
      <T x={10} y={hh - 10} size={6.8} opacity={0.8}>
        {tech ? "fields: system.query.history · time split: course view" : "reading, moving, computing: the course's view of the time"}
      </T>
    </g>
  );
}

export interface BeforeAfterCardProps {
  before: SlowProfile;
  after: SlowProfile | null;
  /** The lever is the right one for this profile. */
  right: boolean;
  lever: string;
  evidence: { label: string; before: string; after: string; source: string } | null;
  x?: number;
  y?: number;
  w?: number;
}

/** Before and after the lever on one shared time scale: the modelled bars, and the captured evidence of the same lever where the artifacts have one. */
export function BeforeAfterCard({ before, after, right, lever, evidence, x = CARD.x, y = CARD.y, w = CARD.w }: BeforeAfterCardProps) {
  const full = profileWall(before);
  const ev = evidence ? [...wrap(`before: ${evidence.before}`, 50), ...wrap(`after: ${evidence.after}`, 50)] : [];
  const note = evidence ? wrap(evidence.source, 56) : [];
  const hh = 150 + (evidence ? 26 + (ev.length + note.length) * 11 : 22);
  const aMs = after ? profileWall(after) : full;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={hh} rx={6} fill="var(--mat-paper-top)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} style={NSS} />
      <rect width={w} height={22} rx={6} fill="var(--mat-machine-top)" />
      <T x={10} y={11} size={8.5} weight={800}>
        BEFORE AND AFTER
      </T>
      <T x={w - 10} y={11} size={7.5} anchor="end">
        {after ? `lever: ${clip(lever, 24)}` : "no lever applied yet"}
      </T>
      <T x={10} y={36} size={7.5} weight={700}>
        {`Before · ${fmtMs(full)}`}
      </T>
      <TimeBar p={before} x={10} y={44} w={w - 20} scale={full} />
      <T x={10} y={78} size={7.5} weight={700} fill={after ? (right ? "var(--success-text)" : "var(--warning-text)") : INK}>
        {after ? `After · ${fmtMs(aMs)} · ${(full / Math.max(1, aMs)).toFixed(1)}× faster` : "After"}
      </T>
      {after ? (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          <TimeBar p={after} x={10} y={86} w={w - 20} scale={full} />
        </motion.g>
      ) : (
        <rect x={10} y={86} width={w - 20} height={14} rx={2} fill="none" stroke="var(--mat-paper-edge)" strokeDasharray="4 3" strokeWidth={1} style={NSS} />
      )}
      <T x={10} y={116} size={6.8} opacity={0.85}>
        {`the bars are MODELLED by ${after ? "the lever's rule" : "the course"}: they share one time scale`}
      </T>
      {after && (
        <T x={10} y={130} size={7} weight={700} fill={right ? "var(--success-text)" : "var(--warning-text)"}>
          {right ? "The right lever: it hits the biggest bucket" : "A smaller change: this lever hits a smaller bucket"}
        </T>
      )}
      {evidence ? (
        <g transform="translate(0 150)">
          <line x1={8} x2={w - 8} y1={-2} y2={-2} stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
          <T x={10} y={10} size={7} weight={800}>
            {clip(evidence.label.toUpperCase(), 52)}
          </T>
          {ev.map((l, i) => (
            <T key={i} x={10} y={24 + i * 11} size={6.8}>
              {l}
            </T>
          ))}
          {note.map((l, i) => (
            <T key={i} x={10} y={26 + (ev.length + i) * 11} size={6.3} opacity={0.75}>
              {l}
            </T>
          ))}
        </g>
      ) : (
        <T x={10} y={160} size={6.8} opacity={0.8}>
          No captured run for this lever: the numbers are modelled only
        </T>
      )}
    </g>
  );
}

/** The kit's decision tree at half size, standing at a frame position (x, y = its bottom centre). Resting station `st` only. */
export function MiniTree({ st, x, y, scale = 0.5, ...props }: { st: Station; x: number; y: number; scale?: number } & Omit<IncidentConsoleProps, "c" | "r" | "h" | "scale">) {
  const [c, r] = footAt(st, x, y, 0);
  return <IncidentConsole c={c} r={r} h={0} scale={scale} {...props} />;
}

export { DIAGNOSIS_LABEL };
