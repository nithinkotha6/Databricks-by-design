"use client";

import { Screen } from "@/sim/Stage";
import { Floor } from "@/sim/primitives/shapes";
import { W } from "@/sim/iso";
import {
  ClockTower,
  clock,
  ContinuousBelt,
  Chip,
  DEADLINE_MIN,
  Doorbell,
  GATE_C,
  LandingGate,
  LedgerWatcher,
  LoopSign,
  Mover,
  ZONES,
  arrivalLane,
  type Arrival,
  type LanePath,
  type TriggerKind,
  type TriggerSim,
} from "../dispatch-tower";
import { FileEnvelope, useMark, type ChipTone } from "../receiving-docks";
import { AXIS_MIN, CONC, TABLE, tOf, type LaneRun } from "./model";
import { useSimMinute } from "./hooks";

/*
 * Drawing shared by the eight steps of 10.03. `Base` draws the east wing's floor only (everything else is time-driven and lives in each step's Scene). `Night` draws the trigger
 * sources of the kit (ClockTower, LandingGate + Doorbell, LedgerWatcher, LoopSign over its belt) and the files rolling in; `DayChart` and `LaneChart` are the night's timeline
 * on the screen layer (modelled: relative minutes, not measured times).
 */

export function Base() {
  return <Floor f={ZONES.triggers} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;
}

/** A file's way from the south road through the gate door to its slot inside the landing zone (k = 0 to 11). */
export const landLane = (k: number): LanePath => {
  const a = arrivalLane(k % 6);
  const c = GATE_C - 0.8 - (k % 4) * 0.75;
  const r = 7.3 + Math.floor(k / 4) * 0.9;
  return [a[0], a[1], a[2], [GATE_C - 0.4, 6, 0.1], [c, 6.6, 0.1], [c, r, 0.1]];
};

const RIDE_MS = 350;

export function RunChip({ at, text, tone }: { at: readonly [number, number, number]; text: string; tone: ChipTone }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], at[2]);
  return <Chip x={x} y={y} text={text} size={px(8)} tone={tone} />;
}

export interface NightProps {
  /** Which sources to draw. */
  show: readonly TriggerKind[];
  sims: Partial<Record<TriggerKind, TriggerSim>>;
  arr: readonly Arrival[];
  /** Whose runs tick the files off (null: none). */
  watch: TriggerKind | null;
  cron?: string;
  /** Draw the doorbell (file arrival is a trigger in this step). */
  bell?: boolean;
  /** Draw the landing gate and the files. */
  landing?: boolean;
}

const CHIP_AT: Record<TriggerKind, readonly [number, number, number]> = {
  scheduled: [50.9, 7.2, 0],
  "file-arrival": [57.6, 6, 0],
  "table-update": [50.8, 13.2, 0],
  continuous: [54.2, 17.8, 0],
};

export function Night({ show, sims, arr, watch, cron, bell = false, landing = true }: NightProps) {
  const m = useSimMinute();
  const activeRun = (k: TriggerKind) => sims[k]?.runs.find((r) => !r.skipped && r.startMin <= m && m < r.endMin);
  const firing = (k: TriggerKind) => !!sims[k]?.runs.some((r) => !r.skipped && m >= r.startMin && m < r.startMin + 10);
  const watched = watch ? sims[watch] : undefined;
  const chip = (k: TriggerKind) => {
    const r = activeRun(k);
    if (!r) return null;
    const text = k === "continuous" ? "RUNNING" : r.files > 0 ? `RUN · ${r.files} ${r.files === 1 ? "file" : "files"}` : "RUN · NOTHING NEW";
    return <RunChip at={CHIP_AT[k]} text={text} tone={r.files > 0 || k === "continuous" ? "info" : "amber"} />;
  };
  const ringing = bell && arr.some((a) => a.minute <= m && m < a.minute + 8);
  return (
    <g>
      {show.includes("scheduled") && (
        <>
          <ClockTower cron={cron} minute={m} state={firing("scheduled") ? "firing" : "ticking"} />
          {chip("scheduled")}
        </>
      )}
      {show.includes("table-update") && (
        <>
          <LedgerWatcher table={TABLE} state={firing("table-update") ? "firing" : "watching"} />
          {chip("table-update")}
        </>
      )}
      {show.includes("continuous") && (
        <>
          <ContinuousBelt running />
          <LoopSign running />
          {chip("continuous")}
        </>
      )}
      {landing && (
        <>
          <LandingGate />
          {arr.map((a, k) => {
            const done = watched ? a.minute + (watched.lags[k] ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
            const state = m >= done ? "checked" : m >= DEADLINE_MIN && watched ? "late" : "waiting";
            return (
              <Mover key={a.id} path={landLane(k)} t0={tOf(a.minute) - RIDE_MS} t1={tOf(a.minute)} ease={false}>
                <FileEnvelope c={0} r={0} format="json" state={state} />
              </Mover>
            );
          })}
          {bell && <Doorbell c={GATE_C} r={6} h={2.3} state={ringing ? "ringing" : "silent"} />}
          {show.includes("file-arrival") && chip("file-arrival")}
        </>
      )}
    </g>
  );
}

/* ── The night's timeline (screen layer) ──────────────────────────────────────────────────── */

export interface ChartRow {
  id: string;
  label: string;
  sub?: string;
  sim: TriggerSim;
  hi?: boolean;
}

const CX0 = 48;
const CW = 874;
const LABEL_W = 124;
const STAT_W = 206;
const PX0 = CX0 + LABEL_W;
const PW = CW - LABEL_W - STAT_W - 8;
const X = (min: number, a0 = 0, a1 = AXIS_MIN): number => PX0 + (Math.min(Math.max(min - a0, 0), a1 - a0) / (a1 - a0)) * PW;

const fmtMin = (x: number): string => (x >= 120 ? `${(x / 60).toFixed(1)} h` : x < 10 ? `${x.toFixed(1)} min` : `${Math.round(x)} min`);
export const doneText = (s: TriggerSim): string => (s.doneByMin >= 1440 ? "next night" : s.doneByMin <= 0 ? "none" : clock(s.doneByMin));

const card = { fill: "var(--surface-raised)", stroke: "var(--border-default)" } as const;

function Card({ y, h, title, note }: { y: number; h: number; title: string; note: string }) {
  return (
    <g>
      <rect x={CX0} y={y} width={CW} height={h} rx={8} fill={card.fill} stroke={card.stroke} opacity={0.97} />
      <text x={CX0 + 10} y={y + 14} className="font-mono" fontSize={10} fontWeight={700} letterSpacing={0.8} fill="var(--text-secondary)">
        {title}
      </text>
      <text x={CX0 + CW - 10} y={y + 14} textAnchor="end" className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
        {note}
      </text>
    </g>
  );
}

export function DayChart({ rows, arr, y = 158, files = true, title = "THE NIGHT", statsAfter = 0 }: { rows: ChartRow[]; arr: readonly Arrival[]; y?: number; files?: boolean; title?: string; statsAfter?: number }) {
  const m = useSimMinute(0, AXIS_MIN, 2);
  const rowH = 26;
  const top = 40;
  const fileH = files ? 20 : 0;
  const h = top + fileH + rows.length * rowH + 8;
  const hours = Array.from({ length: AXIS_MIN / 60 + 1 }, (_, i) => i);
  return (
    <Screen>
      <g transform={`translate(0 ${y})`}>
        <Card y={0} h={h} title={title} note="illustrative arrivals · modelled runs" />
        {hours.map((hr) => (
          <g key={hr}>
            <line x1={X(hr * 60)} y1={top - 8} x2={X(hr * 60)} y2={h - 6} stroke="var(--border-default)" strokeWidth={0.75} />
            <text x={X(hr * 60)} y={top - 12} textAnchor="middle" className="font-mono" fontSize={9.5} fontWeight={hr === 8 ? 800 : 400} fill={hr === 8 ? "var(--text-primary)" : "var(--text-secondary)"}>
              {hr === 8 ? "8:00 reports" : `${hr}:00`}
            </text>
          </g>
        ))}
        <line x1={X(DEADLINE_MIN)} y1={top - 8} x2={X(DEADLINE_MIN)} y2={h - 6} stroke="var(--text-primary)" strokeWidth={1.4} strokeDasharray="4 3" />
        {files && (
          <g>
            <text x={CX0 + 10} y={top + 12} className="font-mono" fontSize={10.5} fill="var(--text-secondary)">
              Files land
            </text>
            {arr
              .filter((a) => a.minute <= m)
              .map((a) => (
                <rect key={a.id} x={X(a.minute) - 1} y={top + 4} width={2.4} height={13} fill="var(--text-secondary)" />
              ))}
          </g>
        )}
        {rows.map((row, i) => {
          const yy = top + fileH + i * rowH;
          const mid = yy + rowH / 2;
          const s = row.sim;
          const total = s.usefulRuns + s.wastedRuns;
          const firstBeyond = s.runs.findIndex((r) => r.startMin >= AXIS_MIN);
          return (
            <g key={row.id}>
              {row.hi && <rect x={CX0 + 4} y={yy + 3} width={3} height={rowH - 6} rx={1.5} fill="var(--info-fill)" />}
              <text x={CX0 + 12} y={mid - (row.sub ? 4 : 0)} dominantBaseline="central" className="font-mono"               fontSize={11.5} fontWeight={row.hi ? 800 : 600} fill="var(--text-primary)">
                {row.label}
              </text>
              {row.sub && (
                              <text x={CX0 + 12} y={mid + 8} dominantBaseline="central" className="font-mono" fontSize={9} fill="var(--text-secondary)">
                  {row.sub}
                </text>
              )}
              <rect x={PX0} y={mid - 6} width={PW} height={12} rx={2} fill="var(--border-default)" opacity={0.35} />
              {s.runs.map((r, j) => {
                if (r.startMin > m) return null;
                if (r.startMin >= AXIS_MIN) {
                  return j === firstBeyond && firstBeyond === 0 ? (
                    <text key={j} x={PX0 + PW - 3} y={mid} textAnchor="end" dominantBaseline="central" className="font-mono" fontSize={9} fontWeight={700} fill="var(--text-secondary)">
                      {`▸ first run ${r.startMin >= 1440 ? "tomorrow " : ""}${clock(r.startMin % 1440)}`}
                    </text>
                  ) : null;
                }
                const x0 = X(r.startMin);
                const x1 = X(Math.min(r.endMin, m));
                const always = s.kind === "continuous";
                return (
                  <rect
                    key={j}
                    x={x0}
                    y={mid - 6}
                    width={Math.max(2.4, x1 - x0)}
                    height={12}
                    rx={2}
                    fill={r.wasted ? "none" : always ? "var(--info-tint)" : "var(--info-fill)"}
                    stroke={r.wasted ? "var(--warning-fill)" : "var(--info-fill)"}
                    strokeWidth={r.wasted ? 1.5 : 1}
                  />
                );
              })}
              {m >= statsAfter && (
                <>
                  <text x={PX0 + PW + 12} y={mid - 5} dominantBaseline="central" className="font-mono" fontSize={10.5} fill="var(--text-primary)">
                    {s.kind === "continuous" ? "1 run, always on" : `${total} ${total === 1 ? "run" : "runs"} · ${s.wastedRuns} empty`}
                  </text>
                  <text x={PX0 + PW + 12} y={mid + 7} dominantBaseline="central" className="font-mono" fontSize={10.5} fill="var(--text-secondary)">
                    {`wait ${fmtMin(s.lagMin.avg)} · done ${doneText(s)} `}
                    <tspan fontWeight={800} fill={s.meetsDeadline ? "var(--success-text)" : "var(--danger-text)"}>
                      {s.meetsDeadline ? "✓" : "✕"}
                    </tspan>
                  </text>
                </>
              )}
            </g>
          );
        })}
        <line x1={X(m)} y1={top - 6} x2={X(m)} y2={h - 6} stroke="var(--info-fill)" strokeWidth={1.6} />
      </g>
    </Screen>
  );
}

/** Step 6: requests every 10 minutes and the slots they run in. */
export function LaneChart({ runs, max, y = 158 }: { runs: LaneRun[]; max: number; y?: number }) {
  const { axis0, axis1 } = CONC;
  const m = useSimMinute(axis0, axis1 - axis0, 2);
  const rowH = 26;
  const top = 40;
  const h = top + 20 + max * rowH + 24;
  const mx = (v: number) => X(v, axis0, axis1);
  const ticks = Array.from({ length: Math.floor((axis1 - axis0) / 30) + 1 }, (_, i) => Math.ceil(axis0 / 30) * 30 + i * 30).filter((v) => v <= axis1);
  const skipped = runs.filter((r) => r.outcome === "skipped").length;
  const lastStart = Math.max(...runs.map((r) => r.start ?? 0));
  const waited = Math.max(...runs.map((r) => r.queuedMin));
  return (
    <Screen>
      <g transform={`translate(0 ${y})`}>
        <Card y={0} h={h} title="RUN REQUESTS AND SLOTS" note="illustrative: a request every 10 min, a run takes 24 min (modelled)" />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={mx(v)} y1={top - 8} x2={mx(v)} y2={h - 22} stroke="var(--border-default)" strokeWidth={0.75} />
            <text x={mx(v)} y={top - 12} textAnchor="middle" className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
              {clock(v)}
            </text>
          </g>
        ))}
        <text x={CX0 + 12} y={top + 12} className="font-mono" fontSize={10} fontWeight={600} fill="var(--text-primary)">
          Run requests
        </text>
        {runs
          .filter((r) => r.at <= m)
          .map((r) => (
            <g key={r.i}>
              <rect x={mx(r.at) - 1} y={top + 3} width={2.4} height={13} fill={r.outcome === "skipped" ? "var(--danger-fill)" : "var(--text-primary)"} />
              {r.outcome === "skipped" && (
                <text x={mx(r.at) + 4} y={top + 12} className="font-mono" fontSize={9} fontWeight={800} fill="var(--danger-text)">
                  ✕
                </text>
              )}
            </g>
          ))}
        {Array.from({ length: max }, (_, l) => {
          const mid = top + 20 + l * rowH + rowH / 2;
          return (
            <g key={l}>
              <text x={CX0 + 12} y={mid} dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={600} fill="var(--text-primary)">
                {`Run slot ${l + 1}`}
              </text>
              <rect x={PX0} y={mid - 8} width={PW} height={16} rx={2} fill="var(--border-default)" opacity={0.35} />
              {runs
                .filter((r) => r.lane === l && r.start !== null && r.end !== null)
                .map((r) => {
                  const start = r.start ?? 0;
                  const end = r.end ?? 0;
                  return (
                    <g key={r.i}>
                      {r.queuedMin > 0 && r.at <= m && <line x1={mx(r.at)} y1={mid - 11} x2={mx(Math.min(start, Math.max(m, r.at)))} y2={mid - 11} stroke="var(--warning-fill)" strokeWidth={2} strokeDasharray="3 2.5" />}
                      {start <= m && (
                        <>
                          <rect x={mx(start)} y={mid - 8} width={Math.max(2.4, mx(Math.min(end, m)) - mx(start))} height={16} rx={2} fill={m >= end ? "var(--success-fill)" : "var(--info-fill)"} />
                          {m >= start + 8 && (
                            <text x={mx(start) + 5} y={mid} dominantBaseline="central" className="font-mono" fontSize={9} fontWeight={800} fill="#fff">
                              {`#${r.i + 1}`}
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}
            </g>
          );
        })}
        <text x={CX0 + 12} y={h - 10} className="font-mono" fontSize={9.5} fill="var(--text-secondary)">
          {`blue = running · dashed amber = waiting in the queue · ✕ = skipped · ${runs.length - skipped} of ${runs.length} requests run, last starts ${clock(lastStart)}${waited > 0 ? `, longest wait ${waited} min` : ""}`}
        </text>
        <line x1={mx(m)} y1={top - 6} x2={mx(m)} y2={h - 22} stroke="var(--info-fill)" strokeWidth={1.6} />
      </g>
    </Screen>
  );
}
