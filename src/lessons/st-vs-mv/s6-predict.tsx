"use client";

import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { project, W } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, usePassedEach } from "../pipeline-line";
import { GuideCard, LEFT, RequestCard, RIGHT } from "./cards";
import { Live, RequestTag } from "./lot";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { useSt, type Show } from "./store";
import { AT, ST, tagHome, tagPath } from "./world";

/* Step 6 · Predict — three requests, two kinds of table. The answers are the docs' guidance; after the lock-in each request walks to its station. */

const P = 900;
const GAP = 1700;
const DUR = 1300;
const CORRECT = "1";

interface Request {
  id: Exclude<Show, "all">;
  tag: string;
  line: string;
  to: "st" | "mv";
  verdict: string;
}

const REQUESTS: readonly Request[] = [
  { id: "raw", tag: "1 · RAW FILES", line: "1 · raw ingestion of new order files", to: "st", verdict: "streaming table: each row taken once" },
  { id: "daily", tag: "2 · DAILY TOTALS", line: "2 · daily revenue aggregates", to: "mv", verdict: "materialized view: totals stay right" },
  { id: "join", tag: "3 · JOIN + FIXES", line: "3 · join to a customers table that is corrected", to: "mv", verdict: "materialized view: the join is recomputed" },
];

/** Which requests walk and when (a single case starts at once; "all" runs them one after another). */
function useWalk() {
  const show = useSt((s) => s.show);
  const walking = REQUESTS.map((r) => show === "all" || show === r.id);
  const t0 = REQUESTS.map((_, i) => (walking[i] ? P + 600 + (show === "all" ? i * GAP : 0) : Infinity));
  return { show, walking, t0 };
}

function Scene() {
  const { walking, t0 } = useWalk();
  const { waiting } = useGate("predict");
  const landed = usePassedEach(t0.map((t) => t + DUR));
  const items: PlateItem[] = [
    ...(REQUESTS.some((r, i) => r.to === "st" && walking[i] && landed[i]) ? [{ id: "st", at: AT.stBay, dx: -210, dy: -52, ring: "var(--success-text)", factory: ["STREAMING TABLE ✓", "RAW INGESTION"], technical: ["Streaming table", "ingestion, append flows"] } satisfies PlateItem] : []),
    ...(REQUESTS.some((r, i) => r.to === "mv" && walking[i] && landed[i]) ? [{ id: "mv", at: AT.mvBay, dx: 30, dy: 62, ring: "var(--success-text)", factory: ["MATERIALIZED VIEW ✓", "AGGREGATES AND JOINS"], technical: ["Materialized view", "transformations, aggregates, joins"] } satisfies PlateItem] : []),
  ];
  const focus = project(ST, 14, 13);
  return (
    <>
      <World>
        <Live>
          {REQUESTS.map((r, i) =>
            walking[i] ? (
              <Mover key={r.id} path={tagPath(r.to, i)} t0={t0[i]} t1={t0[i] + DUR} showBefore>
                <RequestTag text={r.tag} />
              </Mover>
            ) : (
              <g key={r.id} transform={`translate(${W(tagHome(i)[0], tagHome(i)[1], 1.2).join(" ")})`}>
                <RequestTag text={r.tag} />
              </g>
            ),
          )}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the gap between the stations where the requests wait (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s6-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={focus[0]} cy={focus[1]} rx={190} ry={80} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s6-veil)" />
          <motion.ellipse cx={focus[0]} cy={focus[1]} rx={190} ry={80} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
        <RequestCardLive />
        <GuideCardLive />
      </Screen>
    </>
  );
}

function RequestCardLive() {
  const { predictLocked } = useLessonRuntime();
  const { walking, t0 } = useWalk();
  const landed = usePassedEach(t0.map((t) => t + DUR));
  return <RequestCard x={LEFT.x} w={LEFT.w} lines={REQUESTS.map((r, i) => ({ text: r.line, verdict: predictLocked && walking[i] && landed[i] ? r.verdict : null }))} />;
}

function GuideCardLive() {
  const { predictLocked } = useLessonRuntime();
  return <GuideCard x={RIGHT.x} w={RIGHT.w} show={predictLocked} />;
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { show, walking } = useWalk();
  const set = useSt((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it; a locked-in answer stays locked.
  const restart = (next: Show) => {
    player.reset();
    set({ show: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Requests" value={`${walking.filter(Boolean).length} of 3 shown`} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<Show>
            label="What-if · Case"
            value={show}
            onChange={restart}
            options={[
              { value: "all", label: "All" },
              { value: "raw", label: "Raw" },
              { value: "daily", label: "Daily" },
              { value: "join", label: "Join" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart(show)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { walking, t0 } = useWalk();
  const landed = usePassedEach(t0.map((t) => t + DUR));
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const fact = (i: number): Fact => ({ id: REQUESTS[i].id, label: REQUESTS[i].line, value: predictLocked && walking[i] && landed[i] ? (REQUESTS[i].to === "st" ? "Streaming table" : "Materialized view") : "—", sub: predictLocked ? REQUESTS[i].verdict : "after you answer" });
  const facts: Fact[] = [fact(0), fact(1), fact(2), { id: "src", label: "Source of the answer", value: "Azure Databricks docs", sub: "when to use views, materialized views and streaming tables" }];
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      times={[P + 1, predictLocked ? t0[0] + DUR : Infinity, predictLocked ? t0[1] + DUR : Infinity, predictLocked ? Math.max(...t0.filter(Number.isFinite)) + DUR : Infinity]}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Predict",
  predictGate: "predict",
  script: {
    duration: P + 600 + 2 * GAP + DUR + 800,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "raw", label: "Raw files", at: P + 600 },
      { id: "daily", label: "Daily totals", at: P + 600 + GAP },
      { id: "join", label: "Join", at: P + 600 + 2 * GAP },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["intake-hopper", "display-case", "table-bay"]), context: [] },
  realNames: REAL_NAMES[6],
};
