"use client";

import { W } from "@/sim/iso";
import { Box } from "@/sim/primitives/shapes";
import { useSweptView } from "@/sim/context";
import {
  BELT_R,
  CARRY_H,
  Chip,
  divertPath,
  dropPath,
  FlowBelt,
  hopperAt,
  Mover,
  QC_C,
  QcGate,
  QuarantineCage,
  useMark,
  usePassedEach,
  type CageRow,
  type GateAction,
  type Lever,
} from "../pipeline-line";
import { EXIT, HOLD, WALK, type RowPlan } from "./model";

/* Scene parts shared by the steps: the row slips that ride the belt, the gate with live counters, and the code card. */

const START_C = 17.2;
const BELT_END_C = 26.8;
const at = (c: number, h = CARRY_H) => [c, BELT_R, h] as const;
const TO_GATE = [at(START_C), at(QC_C - 0.25)] as const;
const AT_GATE = [at(QC_C), at(QC_C)] as const;
const ONWARD = [at(QC_C - 0.25), at(BELT_END_C), [...hopperAt("silver"), 0.5] as const] as const;

/** A paper slip with the value the gate looks at; a bad row wears a ✕ (and amber) once the gate has tested it. Draw at c = 0, r = 0 inside a Mover. */
function Slip({ label, bad }: { label: string; bad?: boolean }) {
  const { px } = useMark();
  const [, y] = W(0, 0, 0.1);
  return (
    <g>
      <Box f={{ c0: -0.3, c1: 0.3, r0: -0.22, r1: 0.22, h: 0.1 }} mat="paper" shadow={false} />
      <Chip x={0} y={y - px(11)} text={bad ? `✕ ${label}` : label} size={px(6)} tone={bad ? "amber" : "paper"} />
    </g>
  );
}

/** The batch: each row walks to the gate, then goes where its fate sends it (onward to silver, down the chute, into the cage, or it stops the line). */
export function Rows({ plan }: { plan: readonly RowPlan[] }) {
  return (
    <>
      {plan
        .filter((p) => p.fate !== "unseen")
        .map((p) => {
          const path = p.fate === "drop" ? dropPath() : p.fate === "divert" ? divertPath() : p.fate === "fail" ? AT_GATE : ONWARD;
          return (
            <g key={p.row.n}>
              <Mover path={TO_GATE} t0={p.gateT - WALK} t1={p.gateT} ease={false} showAfter={false}>
                <Slip label={p.value} />
              </Mover>
              <Mover path={path} t0={p.gateT} t1={p.gateT + EXIT} ease={false} showAfter={p.fate === "fail"}>
                <Slip label={p.value} bad={p.bad} />
              </Mover>
            </g>
          );
        })}
    </>
  );
}

export interface GateLive {
  pass: number;
  fail: number;
  state: GateAction;
  /** Rows written to silver so far (before any rollback). */
  landed: number;
  caged: readonly RowPlan[];
  /** The update failed at the gate. */
  halted: boolean;
  /** The last row has left the gate. */
  done: boolean;
}

/** The gate's counters and lamp as the playhead passes each row's gate time. */
export function useGateLive(plan: readonly RowPlan[]): GateLive {
  const seen = plan.filter((p) => p.fate !== "unseen");
  const tested = usePassedEach(seen.map((p) => p.gateT));
  const settled = usePassedEach(seen.map((p) => p.gateT + HOLD));
  const arrived = usePassedEach(seen.map((p) => p.gateT + EXIT));
  let pass = 0;
  let fail = 0;
  let state: GateAction = "pass";
  let landed = 0;
  const caged: RowPlan[] = [];
  seen.forEach((p, i) => {
    if (tested[i]) {
      if (p.fate === "pass") pass += 1;
      if (p.bad) fail += 1;
      if (p.fate !== "pass" && (!settled[i] || p.fate === "fail")) state = p.fate as GateAction;
    }
    if (arrived[i] && (p.fate === "pass" || p.fate === "warn")) landed += 1;
    if (arrived[i] && p.fate === "divert") caged.push(p);
  });
  const halted = seen.some((p, i) => p.fate === "fail" && tested[i]);
  const done = seen.length > 0 && arrived[seen.length - 1];
  return { pass, fail, state, landed, caged, halted, done };
}

/** The gate with its live counters, the belt that hazard-stripes when the update fails, the silver tally, and (optionally) the quarantine cage. */
export function Gate({ lever, rule, cage = false, live }: { lever: Lever; rule?: string; cage?: boolean; live: GateLive }) {
  const { px } = useMark();
  const [sx, sy] = W(28.6, 13.3, 1.6);
  const rows: CageRow[] = live.caged.map((p) => ({ order_id: p.row.order_id, amount: p.row.amount, customer_id: p.row.customer_id }));
  return (
    <>
      {cage && <QuarantineCage state={live.done ? "open" : "holding"} rows={rows} count={live.caged.length} />}
      {live.halted && <FlowBelt c0={17} c1={27} state="failed" />}
      <QcGate lever={lever} state={live.state} pass={live.pass} fail={live.fail} rule={rule} />
      <Chip x={sx} y={sy} text={live.halted ? "ROLLED BACK" : `SILVER +${live.landed}`} size={px(6.5)} tone={live.halted ? "danger" : "paper"} />
    </>
  );
}

/** The rule on the gate as code: the SQL, and in the Technical view the Python decorator too. */
export function CodeCard({ title, technicalTitle, sql, python, lines }: { title: string; technicalTitle: string; sql?: string; python?: string; lines?: readonly string[] }) {
  const tech = useSweptView(240) === "technical";
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{tech ? technicalTitle : title}</p>
      {sql && <pre className="mt-2 whitespace-pre-wrap type-mono-s text-text-primary">{sql}</pre>}
      {lines?.map((l) => (
        <pre key={l} className="mt-1 whitespace-pre-wrap type-mono-s text-text-primary">
          {l}
        </pre>
      ))}
      {tech && python && <pre className="mt-2 whitespace-pre-wrap type-mono-xs text-text-secondary">{python}</pre>}
    </div>
  );
}
