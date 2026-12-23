"use client";

import { useEffect } from "react";
import { PredictCard } from "@/components/cards/ActionCards";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { Fact } from "@/components/metrics/Facts";
import { Callout } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, predictOf, silhouette } from "../kit";
import { BRIEF, CAMPUS_SITES, COMPONENTS, removeComponent, type ComponentId } from "../campus-blueprint";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { RowsCard, type Row } from "./cards";
import { CORE, PLAIN, PREDICT_CORRECT, PREDICT_REMOVED, REQ_LABEL, STATE_WORD, VIEW } from "./model";
import { PANELS, REAL_NAMES, STEP8_AFTER } from "./panels";
import { useCampus } from "./store";

/* Step 8 · Predict: remove one component. The first removal is the Predict; afterwards any box can be clicked to remove it. Every answer comes from `removeComponent`. */

const ST = VIEW.all;
const area = (id: ComponentId) => (CAMPUS_SITES[id].c1 - CAMPUS_SITES[id].c0) * (CAMPUS_SITES[id].r1 - CAMPUS_SITES[id].r0);
/** Big sites first, so the small boxes stand on top and stay clickable. */
const BY_SIZE = [...CORE].sort((a, b) => area(b) - area(a));

const factory = (id: ComponentId) => COMPONENTS[id].name.toUpperCase();
const real = (id: ComponentId) => PLAIN[id];

function rowsOf(removed: ComponentId): Row[] {
  const r = removeComponent(removed);
  const later = r.breaksLater;
  const unmet = r.affected.filter((a) => a.state === "unmet").map((a) => REQ_LABEL[a.id]);
  const soft = r.affected.filter((a) => a.state === "degraded").map((a) => REQ_LABEL[a.id]);
  const rows: Row[] = [
    ...r.breaksFirst.map((i) => ({ factory: `Stops first: ${factory(i.id)} ${STATE_WORD[i.state]}. ${i.why}.`, technical: `first: ${real(i.id)} ${STATE_WORD[i.state]}\n${i.why}` })),
    ...(later.length ? [{ factory: `Then: ${later.map((i) => factory(i.id)).join(", ")}`, technical: `then: ${later.map((i) => real(i.id)).join(", ")}` }] : []),
    { factory: `Keeps working: ${r.keepsWorking.length ? r.keepsWorking.map(factory).join(", ") : "nothing"}`, technical: `still ok: ${r.keepsWorking.length ? r.keepsWorking.map(real).join(", ") : "nothing"}` },
    {
      factory: r.noOp ? "The brief is unaffected." : `Brief: ${BRIEF.length - r.affected.length} of ${BRIEF.length} still hold.${unmet.length ? ` Lost: ${unmet.join(", ")}.` : ""}${soft.length ? ` Weakened: ${soft.join(", ")}.` : ""}`,
      technical: r.noOp ? "brief: unaffected" : `brief: ${BRIEF.length - r.affected.length}/${BRIEF.length} hold${unmet.length ? `\nunmet: ${unmet.join(", ")}` : ""}${soft.length ? `\ndegraded: ${soft.join(", ")}` : ""}`,
    },
  ];
  return rows;
}

function Scene() {
  const { predictLocked } = useLessonRuntime();
  const removed = useCampus((s) => s.removed);
  const stage = useCampus((s) => s.stage);
  const pick = (id: ComponentId) => useCampus.getState().set({ removed: id, stage: 9 });
  return (
    <Screen>
      {removed && stage >= 2 && (
        <Callout rect={[40, 90, 440, 400]}>
          <RowsCard title={`IF ${factory(removed)} IS REMOVED · MODELLED`} rows={rowsOf(removed)} />
        </Callout>
      )}
      {predictLocked && (
        <g>
          {BY_SIZE.map((id) => {
            const [x0, y0, x1, y1] = silhouette(ST, CAMPUS_SITES[id], id === "access-connector" || id === "metastore" || id === "observability" ? 12 : 3);
            return (
              <rect
                key={id}
                x={x0}
                y={y0}
                width={x1 - x0}
                height={y1 - y0}
                rx={6}
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={`Remove ${PLAIN[id]}`}
                style={{ cursor: "pointer", outline: "none" }}
                className={id === removed ? "stroke-[var(--danger-fill)]" : "hover:stroke-[var(--focus-ring)] focus:stroke-[var(--focus-ring)]"}
                strokeWidth={2}
                strokeDasharray="4 3"
                onClick={() => pick(id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(id);
                  }
                }}
              >
                <title>{`Remove ${PLAIN[id]}`}</title>
              </rect>
            );
          })}
        </g>
      )}
    </Screen>
  );
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const removed = useCampus((s) => s.removed);
  const schedule = useSchedule();
  // After the lock-in the loss spreads one step at a time from the access connector: removed, then each ring of what depends on it.
  useEffect(() => {
    if (!predictLocked) return;
    [1, 2, 3, 4, 9].forEach((k, i) =>
      schedule(() => {
        const t = useCampus.getState();
        if (k === 1 ? t.removed !== null || t.stage !== 0 : t.removed !== PREDICT_REMOVED || t.stage >= k) return;
        t.set({ removed: PREDICT_REMOVED, stage: k });
      }, 300 + i * 1000),
    );
  }, [predictLocked, schedule]);
  const next = () => {
    const cur = useCampus.getState().removed;
    const i = cur ? CORE.indexOf(cur) : -1;
    useCampus.getState().set({ removed: CORE[(i + 1) % CORE.length], stage: 9 });
  };
  return (
    <>
      <MiniOverlay label="Removed" value={removed ? PLAIN[removed] : "nothing"} />
      <ControlsOverlay>
        <ControlButton disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"} onClick={next}>
          Remove the next component
        </ControlButton>
        <ControlButton disabled={!predictLocked || !removed} title={predictLocked ? undefined : "Lock in an answer first"} onClick={() => useCampus.getState().set({ removed: null, stage: 0 })}>
          Put it back
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const removed = useCampus((s) => s.removed);
  const stage = useCampus((s) => s.stage);
  const p = predictOf(PANELS[8]);
  const reveal = PANELS[8].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const r = removed && stage >= 2 ? removeComponent(removed) : null;
  const facts: Fact[] = [
    { id: "removed", label: "Removed", value: removed ? PLAIN[removed] : "nothing", sub: removed ? COMPONENTS[removed].real : "lock in an answer, then click a box", live: !predictLocked },
    { id: "first", label: "Stops first", value: r ? (r.breaksFirst.map((i) => PLAIN[i.id]).join(", ") || "nothing") : "—", sub: "components that depend on it directly" },
    { id: "later", label: "Stops later", value: r ? `${r.breaksLater.length}` : "—", sub: "further along the dependency arrows" },
    { id: "brief", label: "Brief requirements met", value: r ? `${BRIEF.length - r.affected.length}/${BRIEF.length}` : `${BRIEF.length}/${BRIEF.length}`, sub: "modelled from documented dependencies", better: "higher" },
  ];
  const log = [
    "● The campus is finished and running",
    ...(removed ? [`▲ ${PLAIN[removed]} removed (modelled)`] : []),
    ...(r ? [`✕ ${r.breaksFirst.map((i) => PLAIN[i.id]).join(", ") || "Nothing"} stops first`] : []),
  ].map((line, i) => ({ id: `s8-${i}`, ...parseLog(line) }));
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={PREDICT_CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP8_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "The campus",
  predictGate: "predict",
  script: {
    duration: 1500,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: 600, gate: "predict" },
      { id: "remove", label: "Remove", at: 601 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["key-box", "campus-directory", "service-counter", "dispatch-tower"]), context: [] },
  realNames: REAL_NAMES[8],
};
