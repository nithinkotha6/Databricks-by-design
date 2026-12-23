"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ZONES, bayAt } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_ALL } from "./world";

/* Step 8 · Recap: one copy of the data, one codebase. Drop each idea on the part of the three blueprints it names. */

const ST = ST_ALL;
const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "drift", label: "Lambda keeps two codebases, and they drift", objectId: "workstation", keepLabel: true, accepts: ["lcode"], hint: "The speed layer's code is a separate copy of the logic: that is the one that drifts. Look in the Lambda bay." },
  { id: "merge", label: "A merge station reconciles two answers", objectId: "workstation", keepLabel: true, accepts: ["lmerge"], hint: "Only Lambda has two answers to reconcile: the merge station at the east end of its two lines." },
  { id: "log", label: "Kappa's log keeps the events so they can be replayed", objectId: "message-rail", keepLabel: true, accepts: ["klog"], hint: "The numbered wagons along the north edge of the Kappa bay." },
  { id: "replay", label: "A Kappa backfill replays the log through the same code", objectId: "conveyor-belt", keepLabel: true, accepts: ["kreplay"], hint: "The second belt of the Kappa bay: the replay line." },
  { id: "tables", label: "Delta tables are both stream sources and sinks", objectId: "table-bay", keepLabel: true, accepts: ["ltables"], hint: "The three tables above the lakehouse's line: the same table is read and written." },
  { id: "trigger", label: "The trigger sets how fresh and how costly", objectId: "trigger-gate", keepLabel: true, accepts: ["lgate"], hint: "The gate at the west end of the lakehouse line: continuous, or availableNow on a schedule." },
  { id: "one", label: "One copy of the data, one codebase", objectId: "workstation", keepLabel: true, accepts: ["lone"], hint: "The single code sheet of the lakehouse bay." },
];
const SHOW_ME: Record<string, string> = { drift: "lcode", merge: "lmerge", log: "klog", replay: "kreplay", tables: "ltables", trigger: "lgate", one: "lone" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const at = (p: "lambda" | "kappa" | "lakehouse", u: number, v: number): [number, number] => {
  const [c, r] = bayAt(p, u, v);
  return [c, r];
};
const F = {
  lcode: around(...at("lambda", 5.8, 10.0), 0.7, 0.6, 0.4),
  lmerge: around(...at("lambda", 10, 6.4), 0.8, 2.8, 0.8),
  klog: around(...at("kappa", 7.7, 1.9), 5.4, 0.7, 0.2),
  kreplay: around(...at("kappa", 5.8, 9.2), 3.5, 0.6, 0.2),
  ltables: around(...at("lakehouse", 8, 3.4), 3.6, 0.9, 0.5),
  lgate: around(...at("lakehouse", 3.6, 6.2), 0.8, 1.0, 1.2),
  lone: around(...at("lakehouse", 9.5, 9.8), 0.8, 0.7, 0.4),
};
const LABEL: Record<keyof typeof F, string> = {
  lcode: "Lambda's second codebase",
  lmerge: "Lambda's merge station",
  klog: "Kappa's replayable log",
  kreplay: "Kappa's replay line",
  ltables: "The lakehouse's Delta tables",
  lgate: "The lakehouse's trigger gate",
  lone: "The lakehouse's one codebase",
};
const TARGETS: DropTarget[] = (Object.keys(F) as Array<keyof typeof F>).map((id) => ({ id, label: LABEL[id], shape: { kind: "rect", rect: silhouette(ST, F[id], 14) } }));

function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "drift":
      return { id, at: bayAt("lambda", 5.8, 10.0, 0.4), dx: -40, dy: 56, ring, factory: ["TWO CODEBASES", "ONE RULE, TWO COPIES"], technical: ["Batch + speed code", "kept in step by hand"] };
    case "merge":
      return { id, at: bayAt("lambda", 10, 3.6, 0.8), dx: 10, dy: -34, ring, factory: ["MERGE STATION", "RECONCILES TWO ANSWERS"], technical: ["Serving layer", "batch view + speed view"] };
    case "log":
      return { id, at: bayAt("kappa", 7.7, 1.9, 0.4), dx: -56, dy: -34, ring, factory: ["REPLAYABLE LOG", "THE HISTORY LIVES HERE"], technical: ["Event Hubs / Kafka", "retention bounds the replay"] };
    case "replay":
      return { id, at: bayAt("kappa", 5.8, 9.2, 0.3), dx: -70, dy: 50, ring, factory: ["REPLAY", "SAME CODE, REWOUND"], technical: ["Backfill", "offsets rewound, same job"] };
    case "tables":
      return { id, at: bayAt("lakehouse", 8, 3.4, 0.7), dx: -56, dy: -34, ring, factory: ["DELTA TABLES", "SOURCE AND SINK"], technical: ["readStream / writeStream", "on Delta tables"] };
    case "trigger":
      return { id, at: bayAt("lakehouse", 3.6, 6.2, 1.3), dx: -90, dy: 40, ring, factory: ["TRIGGER", "FRESHNESS IS A SETTING"], technical: ["availableNow or default", "chosen per need"] };
    default:
      return { id, at: bayAt("lakehouse", 9.5, 9.8, 0.4), dx: -30, dy: 56, ring, factory: ["ONE CODEBASE", "ONE COPY OF THE DATA"], technical: ["Same code", "any trigger"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useBsp.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useBsp((s) => s.placed);
  const picked = useBsp((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <CheckRing f={ZONES.patterns} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useBsp.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useBsp((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useBsp.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useBsp((s) => s.placed);
  const picked = useBsp((s) => s.picked);
  const hint = useBsp((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "lambda", label: "Lambda", value: "Two codebases", sub: "a merge station, drift" },
    { id: "kappa", label: "Kappa", value: "One stream", sub: "replay the log to backfill" },
    { id: "lake", label: "Lakehouse", value: "One copy, one code", sub: "the trigger sets freshness" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useBsp.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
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
  legend: { focal: legendFromDictionary(["conveyor-belt", "message-rail", "table-bay", "trigger-gate"]), context: [] },
  realNames: REAL_NAMES[8],
};
