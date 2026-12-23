"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { SpillPuddle } from "../spark-floor";
import {
  MAX_QUEUE,
  QUERY_HISTORY_COLUMNS,
  QUERY_PROFILE_FIELDS,
  QueuedChart,
  SHAPE_NOTE,
  WAREHOUSE_EVENT_COLUMNS,
  WarehouseBay,
  fmtBytes,
  GB,
  queueSlot,
  queuedBySample,
  warehouseEventRows,
  warehouseFrameAt,
  windowFront,
  windowOf,
  clock,
} from "../service-counter";
import { SIZE, burstRun, fmtInt, FRONT_INSPECT, morningRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling, type Problem } from "./store";

/* Step 6 · Inspect: peak queued queries (the modelled series) and spill in the query profile. Shapes from the Azure Databricks docs (system.query.history, system.compute.warehouse_events, the query profile); values are placeholders (modelled). */

const ST = FRONT_INSPECT;
const T = { end: 1800, inspect: 900 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const NOTE = `${SHAPE_NOTE} (modelled).`;

/** The queueing case: the warehouse's maximum is 2 (step 5). The spill case: a quiet minute, one cluster, a query that does not fit. */
const QUEUE_RUN = burstRun(60, "classic", 2);
const EVENTS_RUN = burstRun(90, "classic", 8);
const QUEUE_FRAME = warehouseFrameAt(QUEUE_RUN, QUEUE_RUN.peakQueuedAtMin + 4);
const CALM_FRAME = warehouseFrameAt(burstRun(20, "classic", 8), 2);
const MORNING = morningRun(24, 60);
const SPILL_BYTES = [6.2, 9.8, 12.4, 7.5, 11.1].map((g) => Math.round(g * GB));

interface Row {
  statement_id: string;
  executed_by: string;
  client_application: string;
  waiting_at_capacity_duration_ms: number;
  execution_duration_ms: number;
  spilled_local_bytes: number;
}

const rowsOf = (problem: Problem): Row[] =>
  Array.from({ length: 5 }, (_, i): Row => ({
    statement_id: `01f0a1b2-0000-0000-0000-${String(i + 1).padStart(12, "0")}`,
    executed_by: problem === "queue" ? "powerbi-service@contoso.com" : "analyst@contoso.com",
    client_application: problem === "queue" ? "Power BI" : "Databricks SQL Editor",
    waiting_at_capacity_duration_ms: problem === "queue" ? Math.round(QUEUE_RUN.maxWaitMin * 60000 * (0.55 + i * 0.11)) : 0,
    execution_duration_ms: problem === "queue" ? 14000 + i * 900 : 150000 + i * 21000,
    spilled_local_bytes: problem === "queue" ? 0 : SPILL_BYTES[i],
  }));

const COLUMNS: ReadonlyArray<{ key: keyof Row; head: string }> = [
  { key: "statement_id", head: "statement_id" },
  { key: "client_application", head: "client_application" },
  { key: "waiting_at_capacity_duration_ms", head: "waiting_at_capacity_duration_ms" },
  { key: "execution_duration_ms", head: "execution_duration_ms" },
  { key: "spilled_local_bytes", head: "spilled_local_bytes" },
];

const SHOWN = new Set(["waiting_at_capacity_duration_ms", "waiting_for_compute_duration_ms", "execution_duration_ms", "spilled_local_bytes", "client_application", "compute"]);

function Table({ head, rows, hot }: { head: string[]; rows: string[][]; hot?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left type-mono-xs">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap border-b border-border-default px-2 py-1 font-semibold text-text-secondary">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} className={cn("whitespace-nowrap border-b border-border-subtle px-2 py-1.5 text-text-primary", hot === j && "font-semibold text-warning-text")}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Docs({ rows }: { rows: ReadonlyArray<{ name: string; type: string; description: string }> }) {
  return (
    <dl className="flex flex-col gap-1.5">
      {rows.map((c) => (
        <div key={c.name} className="flex gap-3">
          <dt className="w-64 shrink-0 font-mono type-mono-xs text-text-primary">{c.name}</dt>
          <dd className="type-body-s text-text-secondary">
            <span className="font-mono">{c.type}</span> · {c.description}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Peak() {
  const rows = queuedBySample(MORNING);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">Modelled series: the 4 to 8 a.m. morning of lesson 00.01. On the monitoring page the metric is Peak Queued Queries; a value that stays above 0 means more clusters or a larger size.</p>
      <div className="flex flex-wrap gap-4">
        <div className="w-80 max-w-full">
          <QueuedChart run={MORNING} />
        </div>
        <div className="min-w-60 flex-1">
          <Table head={["half hour", "pool (DWU ÷ 110)", "warehouse"]} rows={rows.map((r) => [clock(r.hour), fmtInt(r.pool), fmtInt(r.warehouse)])} />
        </div>
      </div>
    </div>
  );
}

function History({ problem }: { problem: Problem }) {
  const rows = rowsOf(problem);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{NOTE}</p>
      <Table
        head={COLUMNS.map((c) => c.head)}
        hot={problem === "queue" ? 2 : 4}
        rows={rows.map((r) => COLUMNS.map((c) => (c.key === "spilled_local_bytes" ? fmtBytes(r[c.key]) : String(r[c.key]))))}
      />
      <p className="type-body-s text-text-secondary">
        {problem === "queue" ? "Long waiting_at_capacity_duration_ms and no spill: the queries waited for a free slot. Add clusters." : "No waiting but a large spilled_local_bytes: the query did not fit in memory. Choose a bigger size."}
      </p>
      <Docs rows={QUERY_HISTORY_COLUMNS.filter((c) => SHOWN.has(c.name))} />
    </div>
  );
}

function Events() {
  const rows = warehouseEventRows(EVENTS_RUN);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">{NOTE} Rows of a classic warehouse that scales to 8 clusters for a burst.</p>
      <Table head={WAREHOUSE_EVENT_COLUMNS.map((c) => c.name)} rows={rows.map((r) => [r.warehouse_id, r.event_type, String(r.cluster_count), r.event_time])} />
      <Docs rows={WAREHOUSE_EVENT_COLUMNS} />
    </div>
  );
}

function Profile({ problem }: { problem: Problem }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">Shape from the Azure Databricks docs (Query profile). Opened from Query History.</p>
      {QUERY_PROFILE_FIELDS.map((s) => (
        <div key={s.section}>
          <h4 className="type-overline text-text-secondary">{s.section}</h4>
          <ul className="mt-1 flex flex-col gap-0.5">
            {s.fields.map((f) => {
              const spill = f.startsWith("Bytes spilled to disk");
              const queued = f.startsWith("Query status");
              return (
                <li key={f} className={cn("type-body-s text-text-primary", ((spill && problem === "spill") || (queued && problem === "queue")) && "font-semibold text-warning-text")}>
                  {f}
                  {spill && problem === "spill" ? `: ${fmtBytes(SPILL_BYTES[2])} (placeholder)` : ""}
                  {queued && problem === "queue" ? ": Queued while it waited (placeholder)" : ""}
                </li>
              );
            })}
          </ul>
          {s.note && <p className="mt-0.5 type-body-s text-text-secondary">{s.note}</p>}
        </div>
      ))}
    </div>
  );
}

function Scene() {
  const problem = useScaling((s) => s.problem);
  const queue = problem === "queue";
  const frame = queue ? QUEUE_FRAME : CALM_FRAME;
  const [qc, qr] = queueSlot(5);
  const w0 = windowOf(0);
  const w1 = windowOf(1);
  const [fc, fr] = windowFront(0);
  const items: PlateItem[] = queue
    ? [
        { id: "queue", at: [qc, qr, 0.5], dx: 30, dy: 6, ring: "var(--warning-text)", factory: [`PEAK QUEUED ${fmtInt(QUEUE_RUN.peakQueued)}`, "STAYS ABOVE 0"], technical: [`Peak Queued Queries ${fmtInt(QUEUE_RUN.peakQueued)} (modelled)`, `queue limit ${fmtInt(MAX_QUEUE)}`] },
        { id: "fix", at: [(w1.c0 + w1.c1) / 2, w1.r0, 1.9], dx: 10, dy: -40, ring: "var(--focus-ring)", factory: ["QUEUING MEANS", "MORE CLUSTERS"], technical: ["queued queries: raise max_num_clusters", "or use serverless"] },
      ]
    : [
        { id: "spill", at: [fc, fr + 1.2, 0.2], dx: 30, dy: 26, ring: "var(--warning-text)", factory: ["BYTES SPILLED TO DISK", `${fmtBytes(SPILL_BYTES[2])} · PLACEHOLDER`], technical: [`spilled_local_bytes ${fmtBytes(SPILL_BYTES[2])}`, "placeholder value"] },
        { id: "fix", at: [(w0.c0 + w0.c1) / 2, w0.r0, 1.9], dx: -20, dy: -40, ring: "var(--focus-ring)", factory: ["SPILLING MEANS", "A BIGGER SIZE"], technical: ["spill in the query profile:", "choose a larger cluster size"] },
      ];
  return (
    <>
      <World>
        <WarehouseBay frame={frame} size={SIZE} maxClusters={queue ? 2 : 3} />
        {!queue && <SpillPuddle c={fc} r={fr + 1.2} size="large" />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const problem = useScaling((s) => s.problem);
  const set = useScaling((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    set({ problem: "queue" });
    schedule(() => set({ problem: "spill" }), 2600);
  };
  return (
    <>
      <MiniOverlay label="Looking at" value={problem === "queue" ? "Queueing" : "Spilling"} />
      <ControlsOverlay>
        <ControlSegmented<Problem>
          label="Look at"
          value={problem}
          onChange={(v) => set({ problem: v })}
          options={[
            { value: "queue", label: "Queueing" },
            { value: "spill", label: "Spilling" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="Queue and spill"
        tabs={[
          { id: "peak", label: "Peak queued queries", content: <Peak /> },
          { id: "history", label: "system.query.history", content: <History problem={problem} /> },
          { id: "events", label: "warehouse_events", content: <Events /> },
          { id: "profile", label: "Query profile", content: <Profile problem={problem} /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const problem = useScaling((s) => s.problem);
  const set = useScaling((s) => s.set);
  const queue = problem === "queue";
  const facts: Fact[] = [
    { id: "peak", label: "Peak queued (modelled)", value: fmtInt(QUEUE_RUN.peakQueued), sub: "a warehouse capped at 2 clusters, 60 dashboards", better: "lower" },
    { id: "wait", label: "waiting_at_capacity", value: queue ? `${Math.round(QUEUE_RUN.maxWaitMin * 60)} s` : "0 s", sub: queue ? "waited for a free slot (placeholder)" : "no wait: the query ran at once", better: "lower" },
    { id: "spill", label: "spilled_local_bytes", value: queue ? "0 B" : fmtBytes(SPILL_BYTES[2]), sub: queue ? "nothing spilled" : "did not fit in memory (placeholder)", better: "lower" },
    { id: "fix", label: "What to change", value: queue ? "More clusters" : "A bigger size", sub: queue ? "queuing means clusters" : "spilling means size" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● A warehouse has queued queries and one slow query" },
    { at: 500, line: "● Peak Queued Queries counts the queue; the query profile shows spill" },
    { at: T.inspect, line: "✓ Shapes from the Azure Databricks docs; values are placeholders" },
  ]);
  const openDrawer = () => {
    open();
    set({ problem });
  };
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the monitoring data" onOpen={openDrawer} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Monitoring",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "peak", label: "Peak queue", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["queue-lane", "spill-puddle", "size-plate", "counter-window"]), context: legendFromDictionary(["service-counter"]) },
  realNames: REAL_NAMES[6],
};
