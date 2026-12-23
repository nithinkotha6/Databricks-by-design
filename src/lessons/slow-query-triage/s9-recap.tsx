"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim, useTechnical } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AndonBeacon, CONSOLE_AT, CONSOLE_F, DIAGNOSIS_LABEL, IncidentConsole, TRIAGE, type Diagnosis } from "../repair-bay";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage } from "./store";
import { ST } from "./world";

/* Step 9 · Recap — the triage tree: drop each fix on the question of the incident console that it answers (the five rows are the drop targets; a placed fix lights its row). */

const STATION = ST.bay;
const T = { recap: 600, end: 1400 } as const;
const BEACON_AT = [36.5, 14.6, 0] as const;
const SCALE = 0.85;

const CHIPS: RecapChipRule[] = [
  { id: "waiting", label: "More clusters, or keep the warehouse running", objectId: "queue-lane", keepLabel: true, accepts: ["waiting"], hint: "That adds capacity: it answers the question about queueing and start-up." },
  { id: "skewed", label: "Split the hot key: AQE skew join or salting", objectId: "salt-splitter", keepLabel: true, accepts: ["skewed"], hint: "A hot key leaves one long task: the question about the longest task." },
  { id: "spilling", label: "More partitions, or more memory per core", objectId: "spill-puddle", keepLabel: true, accepts: ["spilling"], hint: "Less data per task, or more memory per task: the question about spill." },
  { id: "shuffle-bound", label: "Broadcast the small side of the join", objectId: "reference-sheet", keepLabel: true, accepts: ["shuffle-bound"], hint: "It avoids the Exchange of the big side: the question about the biggest operator." },
  { id: "scan-bound", label: "Compact small files and cluster by the filter column", objectId: "packing-slip", keepLabel: true, accepts: ["scan-bound"], hint: "It reads fewer files: the last question, reading too much." },
];

/* The tree stands on its table: the card's bottom centre is the frame point of CONSOLE_AT; rows follow IncidentConsole's own layout (top 44, rows 38 + 12 gap, width 540, units × SCALE). */
const FOOT = project(STATION, CONSOLE_AT[0], CONSOLE_AT[1], CONSOLE_AT[2]);
const CARD_H = 44 + TRIAGE.length * 50 + 8;
const X0 = FOOT[0] - (540 * SCALE) / 2;
const Y0 = FOOT[1] - CARD_H * SCALE;
const TARGETS: DropTarget[] = TRIAGE.map((n, i) => {
  const y = Y0 + (44 + i * 50) * SCALE;
  return { id: n.id, label: `${DIAGNOSIS_LABEL[n.id]}: ${n.question}`, shape: { kind: "rect", rect: [X0 + 6 * SCALE, y - 2, X0 + 530 * SCALE, y + 38 * SCALE + 2] } };
});
const SHOW_ME: Record<string, string> = Object.fromEntries(CHIPS.map((c) => [c.id, c.id]));

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useTriage.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const technical = useTechnical();
  const placed = useTriage((s) => s.placed);
  const picked = useTriage((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <AndonBeacon c={BEACON_AT[0]} r={BEACON_AT[1]} h={BEACON_AT[2]} state={done ? "green" : "amber"} scale={1.7} hover={{ real: "Query status", description: "Green once every fix is on its question" }} />
        <IncidentConsole c={CONSOLE_AT[0]} r={CONSOLE_AT[1]} h={CONSOLE_AT[2]} scale={SCALE} technical={technical} title="The triage tree" path={placed.map((id) => ({ id: id as Diagnosis, answer: true }))} />
        <CheckRing f={CONSOLE_F} show={done} pad={0.3} />
      </World>
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useTriage.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useTriage((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useTriage.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useTriage((s) => s.placed);
  const picked = useTriage((s) => s.picked);
  const hint = useTriage((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "first", label: "Ask first", value: "Is it waiting?", sub: "queue, start-up and compile need capacity, not a data fix" },
    { id: "tasks", label: "Then the tasks", value: "Skew · spill", sub: "the longest task, and tasks that write to disk" },
    { id: "ops", label: "Then the operators", value: "Shuffle · scan", sub: "the Exchange, then the files read" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useTriage.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: STATION,
  zone: "Triage",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[9],
};
