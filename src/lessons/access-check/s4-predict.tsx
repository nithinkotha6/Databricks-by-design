"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { frameAt, GATES, GrantBadge, STOPS, usePassedEach } from "../security-office";
import { CHRIS, CHRIS_PRINCIPALS, FIXED_GRANTS, gateCover, planWalk, T4, TABLE, WHAT_IF_GRANTS } from "./model";
import { PANELS, REAL_NAMES, STEP4_AFTER } from "./panels";
import { TokenWalker } from "./parts";
import { useAccess } from "./store";
import { GATE } from "./world";

/* Step 4 · Predict — SELECT on the table but no USE SCHEMA: the token stops at the schema gate. After the answer, grant USE SCHEMA and walk again. */

const [EC, ER] = STOPS.entrance;
const CORRECT = "1";

function useRun() {
  const fix = useAccess((s) => s.fix);
  return useMemo(() => {
    const grants = fix ? FIXED_GRANTS : WHAT_IF_GRANTS;
    return { fix, grants, plan: planWalk(CHRIS_PRINCIPALS, grants, T4.t0) };
  }, [fix]);
}

function Scene() {
  const { grants, plan } = useRun();
  const { waiting } = useGate("predict");
  const [l1, l2, l3, done] = usePassedEach([...plan.lamps.map((l) => l[0]?.[0] ?? Infinity), plan.verdictAt]);
  const lit = [l1, l2, l3];
  const ask = frameAt(GATE, GATES[1][0], GATES[1][1], 1.0);
  const items: PlateItem[] = [
    { id: "who", at: [EC, ER, 1.0], dx: -8, dy: -50, factory: [CHRIS.name.toUpperCase(), "FINANCE-ANALYSTS"], technical: [CHRIS.email, "finance-analysts"] },
    ...(!done && !lit.some(Boolean)
      ? [{ id: "grants", at: [GATES[2][0], GATES[2][1], 1.0] as const, dx: 60, dy: 110, factory: ["GRANTS (ILLUSTRATIVE)", "USE CATALOG: YES", "SELECT ON THE TABLE: YES", "USE SCHEMA: NO"], technical: ["USE CATALOG on contoso", `SELECT on ${TABLE}`, "USE SCHEMA on contoso.gold: none"] } satisfies PlateItem]
      : []),
    ...(done && plan.ok ? [{ id: "ok", at: [STOPS.corner[0], STOPS.corner[1], 1.1] as const, dx: 12, dy: 52, ring: "var(--success-text)", factory: ["CLEARED: 3 OF 3"], technical: ["USE SCHEMA granted", "all three held"] } satisfies PlateItem] : []),
    ...(done && !plan.ok ? [{ id: "stop", at: [GATES[1][0], GATES[1][1], 1.0] as const, dx: 20, dy: 70, ring: "var(--danger-text)", factory: ["DENIED AT THE SCHEMA GATE"], technical: ["USE SCHEMA missing", "on contoso.gold"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {GATES.map(([c, r], i) => {
          const cover = lit[i] ? gateCover(plan, CHRIS_PRINCIPALS, grants, i) : null;
          return cover ? <GrantBadge key={i} c={c - 0.2} r={r + 1.35} privilege={plan.steps[i].privilege} state={cover.state} on={cover.grant.securable} /> : null;
        })}
        <TokenWalker keys={plan.keys} initials={CHRIS.initials} name={CHRIS.name} email={CHRIS.email} />
      </World>
      <AnchoredPlates station={GATE} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the gate in question, which holds a slow pulse */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-0502-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={ask[0]} cy={ask[1] + 14} rx={62} ry={46} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-0502-veil)" />
          <motion.ellipse cx={ask[0]} cy={ask[1] + 14} rx={62} ry={46} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { fix, plan } = useRun();
  const set = useAccess((s) => s.set);
  const [, , , done] = usePassedEach([...plan.lamps.map((l) => l[0]?.[0] ?? Infinity), plan.verdictAt]);
  // Reset wipes the step's slice, so set the choice after it; a locked-in answer stays locked.
  const restart = (next: boolean) => {
    player.reset();
    set({ fix: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Verdict" value={done ? (plan.ok ? "cleared" : "denied: USE SCHEMA") : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<"missing" | "granted"> label="What-if · USE SCHEMA" value={fix ? "granted" : "missing"} onChange={(v) => restart(v === "granted")} options={[{ value: "missing", label: "Missing" }, { value: "granted", label: "Granted" }]} />
        )}
        <ControlButton onClick={() => restart(fix)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
        {predictLocked && <ShowMeLink onClick={() => restart(!fix)}>{fix ? "Show me it missing" : "Show me it granted"}</ShowMeLink>}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { fix, plan } = useRun();
  const p = predictOf(PANELS[4]);
  const reveal = PANELS[4].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const [l1, l2, l3, done] = usePassedEach([...plan.lamps.map((l) => l[0]?.[0] ?? Infinity), plan.verdictAt]);
  const passed = [l1, l2, l3].filter((x, i) => x && plan.steps[i]?.ok).length;
  const facts: Fact[] = [
    { id: "held", label: "Privileges held", value: fix ? "3 of 3" : "2 of 3", sub: fix ? "USE SCHEMA granted on contoso.gold" : "USE CATALOG and SELECT, no USE SCHEMA" },
    { id: "passed", label: "Gates passed", value: `${passed} of 3`, sub: "USE CATALOG, USE SCHEMA, SELECT", live: predictLocked && !done },
    { id: "stop", label: "Stopped at", value: done ? (plan.ok ? "Nowhere: cleared" : plan.steps[plan.deniedAt].privilege) : "—", sub: done && !plan.ok ? "the schema gate: crimson lamp" : "the first missing privilege" },
    { id: "data", label: "Rows read", value: done ? (plan.ok ? "On their way" : 0) : "—", sub: done && !plan.ok ? "no pass is issued" : "after the pass (step 5)" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog("s4", [
    { at: T4.predict + 1, line: l[0] },
    { at: plan.lamps[0][0]?.[0], line: l[1] },
    { at: plan.ok ? plan.verdictAt : plan.lamps[1][0]?.[0], line: plan.ok ? "✓ USE SCHEMA, SELECT: cleared" : l[2] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP4_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step4: StepDef = {
  station: GATE,
  zone: "The gates",
  predictGate: "predict",
  script: {
    duration: 10600,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: T4.predict, gate: "predict" },
      { id: "walk", label: "Walk", at: T4.t0 },
      { id: "verdict", label: "Verdict", at: T4.t0 + 5100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["query-token", "turnstile-gate", "grant-badge"]), context: [] },
  realNames: REAL_NAMES[4],
};
