"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BOOTH_DESK, ZONES } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { PREDICT_JOB, SLOTS } from "./plan";
import { JobFloor } from "./parts";
import { useJobs } from "./store";
import { JOB_STATION, LINE, segment, tagAt } from "./world";

/* Step 8 · Recap: a job contains stages; a stage contains tasks. Drop each idea onto the part of the floor it names. */

const ST = JOB_STATION;
const T = { open: 0, recap: 900, end: 1400 } as const;
const LONG_AGO = -1e6;
const JOB = PREDICT_JOB;
const N = JOB.stages.length;
const FUSED = JOB.stages.filter((s) => s.parts.length > 1).map((s) => `seg-${s.id}`);

const segIds = JOB.stages.map((s) => `seg-${s.id}`);
const tagIds = Array.from({ length: SLOTS }, (_, g) => `tag-${g}`);

const CHIPS: RecapChipRule[] = [
  { id: "job", label: "Job (one action)", objectId: "blueprint-roll", accepts: ["roll"], keepLabel: true, hint: "A job is what one action releases: drop it on the blueprint at the booth." },
  { id: "stage", label: "Stage (between two cuts)", objectId: "line-segment", accepts: segIds, keepLabel: true, hint: "A stage is one line segment: the stretch of the floor between two cuts." },
  { id: "task", label: "Task (one partition)", objectId: "work-order-tag", accepts: tagIds, keepLabel: true, hint: "A task is one work-order tag: one partition, one task." },
  { id: "shuffle", label: "Shuffle (the cut)", objectId: "sorting-hub", accepts: ["hub"], keepLabel: true, hint: "The shuffle is the sorting hub: every wide step sends its rows through it." },
  { id: "fused", label: "Fused narrow steps", objectId: "line-segment", accepts: FUSED, keepLabel: true, hint: "Fused steps share one stage. Look for a segment that holds more than one step." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { job: "roll", stage: "seg-1", task: "tag-5", shuffle: "hub", fused: "seg-0" };
/** Tags a correct drop leaves: [Factory name, Technical name]. */
const TAG: Record<string, [string, string]> = { job: ["job", "Job"], stage: ["stage", "Stage"], task: ["task", "Task"], shuffle: ["shuffle", "Shuffle"], fused: ["fused steps", "One stage"] };

const hubMid = [(ZONES.hub.c0 + ZONES.hub.c1) / 2, (ZONES.hub.r0 + ZONES.hub.r1) / 2] as const;
const TARGETS: DropTarget[] = [
  ...JOB.stages.map((s) => ({ id: `seg-${s.id}`, label: `Stage ${s.id}`, shape: { kind: "rect", rect: silhouette(ST, segment(s.id, N), 2) } as const, quiet: false })),
  { id: "hub", label: "The sorting hub", shape: { kind: "rect", rect: silhouette(ST, ZONES.hub, 3) } },
  { id: "roll", label: "The blueprint on the booth", shape: { kind: "rect", rect: silhouette(ST, { ...ZONES.booth, h: 2.5 }, 3) } },
  ...tagIds.map((id, g) => {
    const [c, r, h] = tagAt(g);
    return { id, label: `Task ${g}`, shape: { kind: "circle", c: project(ST, c, r, h), r: 8 } as const };
  }),
];

/** A world point to stand a plate on, per drop target. */
function pointOf(target: string): [number, number, number] {
  if (target === "hub") return [hubMid[0], hubMid[1], ZONES.hub.h + 0.1];
  if (target === "roll") return [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.3];
  if (target.startsWith("tag-")) return tagAt(Number(target.slice(4)));
  const f = segment(Number(target.slice(4)), N);
  return [(f.c0 + f.c1) / 2, f.r1, 0.2];
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useJobs.getState();
    const chip = CHIPS.find((c) => c.id === chipId);
    if (chip?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useJobs((s) => s.placed);
  const placedAt = useJobs((s) => s.placedAt);
  const picked = useJobs((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.flatMap((id): PlateItem[] => {
    const at = placedAt[id];
    if (!at) return [];
    return [{ id: `placed-${id}`, at: pointOf(at), dx: 8, dy: -30, ring: "var(--success-text)", factory: [TAG[id][0].toUpperCase()], technical: [TAG[id][1]] }];
  });
  return (
    <>
      <World>
        <JobFloor job={JOB} p0={LONG_AGO} jobNo={0} />
        <CheckRing f={{ c0: LINE.c0, c1: LINE.c1, r0: LINE.r0, r1: LINE.r1, h: 0 }} show={done} pad={0.3} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useJobs.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useJobs((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useJobs.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useJobs((s) => s.placed);
  const picked = useJobs((s) => s.picked);
  const hint = useJobs((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "stages", label: "Stages in the job", value: N, sub: `${JOB.shuffles} shuffles + 1` },
    { id: "tasks", label: "Tasks in the job", value: JOB.tasks, sub: JOB.stages.map((s) => s.tasks).join(" + ") },
    { id: "query", label: "The query", value: "Step 6's job", sub: "filter, join, groupBy, write" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useJobs.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Job floor",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Job done", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-roll", "line-segment", "work-order-tag", "sorting-hub", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
