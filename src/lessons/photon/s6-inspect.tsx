"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Fact } from "@/components/metrics/Facts";
import { useTechnical } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { allNodes, ENGINE, PlanText, PlanTree } from "../query-engine";
import { PANELS, REAL_NAMES } from "./panels";
import { ILLUSTRATIVE, PLAN_KINDS, planOf, type PhotonPlan } from "./plans";
import { usePhoton, type PlanKind } from "./store";
import { ST } from "./world";

/* Step 6 · Inspect — the plan, with the operators Photon runs drawn with a cyan border and a bolt. The real Spark plan, and two illustrative Photon plans built from it. */

const T = { end: 1800, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

const SHORT: Record<PlanKind, string> = { real: "Real", photon: "Photon", udf: "UDF" };

function usePlan() {
  const kind = usePhoton((s) => s.plan);
  const sel = usePhoton((s) => s.sel);
  return { kind, sel, plan: planOf(kind) };
}

function Caption({ plan }: { plan: PhotonPlan }) {
  return (
    <>
      <span className="block">{plan.source}</span>
      <span className="mt-1 block">{plan.sql.replace(/\n/g, " ")}</span>
    </>
  );
}

function Scene() {
  const { plan, sel } = usePlan();
  const set = usePhoton((s) => s.set);
  const drawer = useLessonSessionStore((s) => s.drawerOpen);
  const technical = useTechnical();
  const h = drawer ? 340 : 464;
  return (
    <Screen>
      <rect x={52} y={160} width={838} height={h} rx={8} fill="var(--bg-scene)" stroke="var(--scene-lane)" strokeWidth={1} />
      <text x={68} y={181} className="font-mono" fontSize={10} fontWeight={700} fill={plan.real ? "var(--text-primary)" : "var(--photon-edge)"}>
        {plan.real ? `REAL · CAPTURED FROM APACHE SPARK ${ENGINE.spark}, LOCAL MODE` : ILLUSTRATIVE.toUpperCase()}
      </text>
      <PlanTree
        root={plan.root.children[0] ?? plan.root}
        box={{ x: 64, y: 192, w: 814, h: h - 44 }}
        technical={technical}
        marks={plan.marks}
        selected={sel}
        onSelect={(id) => set({ sel: id })}
        aria={`${plan.title}. ${plan.photon} of ${plan.total} operators run on Photon.`}
      />
    </Screen>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { kind, sel, plan } = usePlan();
  const set = usePhoton((s) => s.set);
  const showMe = () => {
    const nodeOf = (k: PlanKind, op: string) => allNodes(planOf(k).root).find((n) => n.op === op)?.id ?? null;
    set({ plan: "photon", sel: nodeOf("photon", "PhotonScan parquet") });
    open();
    schedule(() => set({ plan: "udf", sel: nodeOf("udf", "BatchEvalPython") }), 2200);
  };
  return (
    <>
      <MiniOverlay label="On Photon" value={`${plan.photon} of ${plan.total} operators`} />
      <ControlsOverlay>
        <ControlSegmented<PlanKind>
          label="Plan"
          value={kind}
          onChange={(v) => set({ plan: v, sel: null })}
          options={PLAN_KINDS.map((k) => ({ value: k, label: SHORT[k] }))}
        />
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EXPLAIN"
        tabs={[
          {
            id: "explain",
            label: "EXPLAIN",
            content: (
              <div className="flex flex-col gap-3">
                <SegmentedControl<PlanKind>
                  label="Plan"
                  value={kind}
                  onChange={(v) => set({ plan: v, sel: null })}
                  options={PLAN_KINDS.map((k) => ({ value: k, label: planOf(k).tab }))}
                  height={32}
                  className="w-full max-w-md"
                />
                <PlanText text={plan.text} root={plan.root} label={`EXPLAIN, ${plan.tab}`} caption={<Caption plan={plan} />} selected={sel} onSelect={(id) => set({ sel: id })} />
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

function Panel() {
  const { plan } = usePlan();
  const facts: Fact[] = [
    { id: "plan", label: "Plan on show", value: plan.tab, sub: plan.real ? "captured, open-source Spark" : "illustrative, not captured" },
    { id: "ops", label: "Operators on Photon", value: `${plan.photon} of ${plan.total}`, sub: plan.real ? "open-source Spark has none" : "the root is not an operator", better: "higher" },
    { id: "first", label: "First classic operator", value: plan.fallbackAt ?? "None", sub: plan.fallbackAt ? "above it, everything stays classic" : plan.real ? "every operator is classic" : "nothing fell back" },
    { id: "prefix", label: "How to spot Photon", value: "Photon prefix", sub: "a cyan border and a bolt in the plan view" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● EXPLAIN printed the physical plan: no task ran" },
    { at: 500, line: plan.real ? "● Real Spark plan: every operator is classic" : `● ${plan.photon} of ${plan.total} operators carry the Photon prefix` },
    { at: T.inspect, line: plan.fallbackAt ? `▲ ${plan.fallbackAt}: the first operator Photon cannot run` : "✓ No classic operator among them" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the plan" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Plan",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "plan", label: "Plan printed", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "photon-bot", "handoff-plate"]), context: [] },
  realNames: REAL_NAMES[6],
};
