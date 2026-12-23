"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { JobClusterBay, PolicyPlate, STATIONS, crewOf, meterAt, policyAt, type PolicyRule } from "../dispatch-tower";
import { JOB_POLICY, PACE, REQUESTS, TERM_SEC, durationOf, fmtMin, horizonOf, policyOutcome, runOf, scaleScn, workersAt, type ReqKind } from "./model";
import { GhostSlots, JobBay, RunCard, useRestart, useSec } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 6 · Mechanism: autoscaling adds and removes workers mid-run; a cluster policy blocks an oversized request. Policy limits and the 8x node size are illustrative / modelled. */

const ST = STATIONS.bayJob;
const FIXED = runOf(scaleScn(false, "right"));
const HORIZON = Math.max(...([false, true] as const).flatMap((a) => (["right", "oversized"] as const).map((q) => horizonOf(runOf(scaleScn(a, q))))));
const T = { end: durationOf(HORIZON) } as const;
const booth = crewOf(0).booth;
const [mc, mr, mh] = meterAt(0);
const [pc, pr] = policyAt(0);
const ATTRS = Object.keys(JOB_POLICY.definition);

const short = (v: string | number | boolean | undefined) => String(v ?? "(not set)").replace("Standard_", "");
function ruleText(r: PolicyRule): string {
  if (r.type === "allowlist") return `allowlist: ${r.values.map(short).join(", ")}`;
  if (r.type === "range") return `range: ${r.minValue ?? "…"} to ${r.maxValue ?? "…"}`;
  if (r.type === "fixed") return `fixed: ${String(r.value)}`;
  return r.type;
}

function useScale() {
  const autoscale = useJc((s) => s.autoscale);
  const req = useJc((s) => s.req);
  const policy = useJc((s) => s.policy);
  const out = policyOutcome(req, policy);
  return { autoscale, req, policy, out, run: runOf(scaleScn(autoscale, req)) };
}

/** The request against the policy, attribute by attribute. */
function PolicyCard({ req, policy, bad, x = 50, y = 168, w = 360 }: { req: ReqKind; policy: boolean; bad: ReadonlySet<string>; x?: number; y?: number; w?: number }) {
  const r = REQUESTS[req];
  const rows = ATTRS.flatMap((a) => (bad.has(a) ? [{ a, bad: true }, { a, bad: true, rule: true }] : [{ a, bad: false }]));
  const h = 58 + rows.length * 17;
  return (
    <g role="img" aria-label="Cluster request checked against the cluster policy">
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 12} y={y + 20} className="font-mono" fontSize={10.5} fontWeight={700} fill="#1B3139">
        {`REQUEST · ${req === "right" ? "RIGHT-SIZED" : "OVERSIZED"} · ILLUSTRATIVE`}
      </text>
      <text x={x + 12} y={y + 36} className="font-mono" fontSize={9.5} fill="#5A6F77">
        {policy ? `policy ${JOB_POLICY.name} checks each setting` : "no policy: nothing checks the request"}
      </text>
      {rows.map((row, i) => {
        const yy = y + 56 + i * 17;
        if ("rule" in row && row.rule) {
          return (
            <text key={i} x={x + 22} y={yy} className="font-mono" fontSize={9} fill="var(--danger-text)">
              {`↳ ${ruleText(JOB_POLICY.definition[row.a])}`}
            </text>
          );
        }
        const v = r[row.a];
        return (
          <g key={i}>
            <text x={x + 12} y={yy} className="font-mono" fontSize={9.5} fill="#1B3139">
              {row.a}
            </text>
            <text x={x + w - 36} y={yy} textAnchor="end" className="font-mono" fontSize={9.5} fontWeight={700} fill="#1B3139">
              {short(v)}
            </text>
            <text x={x + w - 14} y={yy} textAnchor="end" className="font-mono" fontSize={10.5} fontWeight={800} fill={row.bad ? "var(--danger-text)" : "var(--success-text)"}>
              {row.bad ? "✕" : "✓"}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Standby outlines for the workers the cluster could still add (up to the bay's eight). */
function Room({ run }: { run: ReturnType<typeof runOf> }) {
  const sec = useSec();
  return <GhostSlots from={Math.min(8, workersAt(run, sec))} to={8} />;
}

function Scene() {
  const { autoscale, req, policy, out, run } = useScale();
  const bad = new Set(out.violations.map((v) => v.attribute));
  const blocked = out.blocked;
  const items: PlateItem[] = [
    ...(policy
      ? [
          {
            id: "policy",
            at: [pc, pr, 1.2] as const,
            dx: 20,
            dy: 74,
            ring: blocked ? "var(--danger-text)" : "var(--success-text)",
            factory: blocked ? ["POLICY BLOCKS THE REQUEST", "NO CLUSTER STARTS"] : ["POLICY ALLOWS THE REQUEST"],
            technical: blocked ? out.violations.map((v) => `${v.attribute} ${v.requested}`).slice(0, 2) : [`policy ${JOB_POLICY.name}`, "request within the limits"],
          },
        ]
      : []),
    ...(!blocked && autoscale ? [{ id: "scale", at: [booth.c1 + 2.6, booth.r0 + 1.5, 1.8] as const, dx: 70, dy: -78, factory: ["CREW GROWS AND SHRINKS", "WITH THE TASKS"], technical: [`autoscale ${run.opts.autoscale ? run.opts.autoscale.min : 0} to ${String(REQUESTS[req]["autoscale.max_workers"])} workers`, "workers added and removed"] }] : []),
    ...(!blocked && !autoscale ? [{ id: "fixed", at: [booth.c1 + 2.6, booth.r0 + 1.5, 1.8] as const, dx: 70, dy: -78, factory: [`FIXED CREW OF ${run.opts.workers}`, "PAID ALL NIGHT"], technical: [`${run.opts.workers} workers, no autoscale`, "same size all run"] }] : []),
    ...(!blocked && req === "oversized" ? [{ id: "big", at: [mc, mr, mh + 1.2] as const, dx: 24, dy: -40, ring: "var(--warning-text)", factory: ["BIGGER MACHINES", "EIGHT TIMES THE COST EACH"], technical: ["Standard_E64ds_v4", "DBUs × 8 (modelled)"] }] : []),
  ];
  return (
    <>
      <World>
        {blocked ? (
          <JobClusterBay i={0} phase="off" boot={0} workers={4} />
        ) : (
          <>
            {autoscale && <Room run={run} />}
            <JobBay run={run} />
          </>
        )}
        {policy && <PolicyPlate c={pc} r={pr} text={JOB_POLICY.name} state={blocked ? "blocks" : "allows"} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PolicyCard req={req} policy={policy} bad={bad} />
        {!blocked && (
          <RunCard
            rows={[
              { run, live: true, label: autoscale ? "Autoscaling" : "Fixed size" },
              { run: FIXED, label: "Fixed, right-sized" },
            ]}
            x={50}
            y={600}
            w={570}
            axis={HORIZON}
          />
        )}
      </Screen>
    </>
  );
}

function Overlays() {
  const { autoscale, req, policy, run, out } = useScale();
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ autoscale: false, req: "right", policy: false });
    schedule(() => restart({ autoscale: true, req: "right", policy: false }), 6500);
    schedule(() => restart({ autoscale: true, req: "oversized", policy: false }), 13000);
    schedule(() => restart({ autoscale: true, req: "oversized", policy: true }), 19500);
  };
  return (
    <>
      <MiniOverlay label="Request" value={out.blocked ? "Blocked by the policy" : `Started · index ${run.index}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Autoscaling" value={autoscale ? "on" : "off"} onChange={(v) => restart({ autoscale: v === "on", req, policy })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ControlSegmented<ReqKind> label="Cluster request" value={req} onChange={(v) => restart({ autoscale, req: v, policy })} options={[{ value: "right", label: "Right-sized" }, { value: "oversized", label: "Oversized" }]} />
        <ControlSegmented<string> label="Cluster policy" value={policy ? "on" : "off"} onChange={(v) => restart({ autoscale, req, policy: v === "on" })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ControlButton onClick={() => restart({ autoscale, req, policy })}>Run the night</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { autoscale, req, policy, out, run } = useScale();
  const peak = Math.max(...run.segs.map((g) => g.nodes - 1));
  const low = Math.min(...run.segs.filter((g) => g.t1 > g.t0).map((g) => g.nodes - 1));
  const facts: Fact[] = [
    { id: "verdict", label: "Request", value: out.blocked ? "Blocked" : "Started", sub: out.allowed ? "within the policy's limits" : policy ? `${out.violations.length} settings outside the policy` : `would break ${out.violations.length} policy limits`, better: out.blocked ? "lower" : undefined },
    { id: "workers", label: "Workers during the run", value: out.blocked ? "none" : low === peak ? String(peak) : `${low} to ${peak}`, sub: autoscale ? "added and removed (modelled)" : "fixed size" },
    { id: "done", label: "Night finished after", value: out.blocked ? "never ran" : fmtMin(run.makespanSec), sub: `fixed, right-sized: ${fmtMin(FIXED.makespanSec)}`, better: "lower" },
    { id: "cost", label: "Cost index (modelled)", value: out.blocked ? 0 : run.index, sub: req === "oversized" ? "larger VMs: 8x per worker (modelled)" : "job cluster, shared = 100", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● A cluster request arrives: ${req === "right" ? "right-sized" : "oversized"}` },
    { at: 2, line: policy ? (out.allowed ? `✓ Policy ${JOB_POLICY.name} allows the request` : `✕ Policy ${JOB_POLICY.name} blocks the request`) : "● No policy: the request is not checked" },
    { at: out.blocked ? undefined : Math.round(run.startupSec * PACE), line: autoscale ? "● The cluster starts at its minimum size" : "● The cluster starts at its fixed size" },
    { at: out.blocked || !autoscale ? undefined : Math.round((run.startupSec + 180) * PACE), line: "● Workers are added for the heavy tasks" },
    { at: out.blocked || !autoscale ? undefined : Math.round((run.startupSec + 840) * PACE), line: "● Workers are removed when they are not needed" },
    { at: out.blocked ? undefined : Math.round((run.makespanSec + TERM_SEC) * PACE), line: "✓ The last task ends: the cluster terminates" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Policies",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "request", label: "Request", at: 0 },
      { id: "scale", label: "Scaling", at: Math.round(500 * PACE) },
      { id: "end", label: "Done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["policy-plate", "cluster-hall", "worker-bot", "power-meter"]), context: [] },
  realNames: REAL_NAMES[6],
};
