"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { AndonBeacon, RCA_AT, RCA_F, RcaCard, STATIONS, type RcaFieldId } from "../repair-bay";
import { RCA_CHIPS, type RcaField } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useIncident } from "./store";

/* Step 10 · Recap: write the RCA. Each line is dropped onto the field of the RCA card it belongs to; the field fills with the learner's lines, and the card is filed when every line is placed. */

const ST = STATIONS.rca;
const T = { recap: 1000, end: 1800 } as const;
const FIELDS: readonly RcaField[] = ["detect", "diagnose", "fix", "prevent"];
const GLYPH: Record<RcaField, string> = { detect: "alarm-bell", diagnose: "event-roll", fix: "repair-wrench", prevent: "rca-card" };

const CHIPS: RecapChipRule[] = RCA_CHIPS.map((c) => ({ id: c.id, label: c.label, objectId: GLYPH[c.field], keepLabel: true, accepts: [c.field], hint: c.hint }));

/** The RCA card's own layout (from the kit's RcaCard: 372 px wide, each field 24 px + 10 px a line + 6, or 38 px empty), to put the drop targets on the fields. */
const CARD_W = 372;
function layout(counts: Record<RcaField, number>) {
  const heights = FIELDS.map((f) => 24 + (counts[f] > 0 ? counts[f] * 10 + 6 : 14));
  const total = 34 + heights.reduce((a, v) => a + v, 0) + 12;
  const tops = heights.map((_, i) => 34 + heights.slice(0, i).reduce((a, v) => a + v, 0));
  return { heights, total, tops };
}

function countsOf(placed: readonly string[]): Record<RcaField, number> {
  const out: Record<RcaField, number> = { detect: 0, diagnose: 0, fix: 0, prevent: 0 };
  RCA_CHIPS.filter((c) => placed.includes(c.id)).forEach((c) => (out[c.field] += 1));
  return out;
}

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useIncident.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useIncident((s) => s.placed);
  const picked = useIncident((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const counts = countsOf(placed);
  const { heights, total, tops } = layout(counts);
  const [fx, fy] = project(ST, RCA_AT[0], RCA_AT[1], RCA_AT[2]);
  const targets: DropTarget[] = FIELDS.map((f, i) => ({ id: f, label: `RCA field ${f}`, shape: { kind: "rect", rect: [fx - CARD_W / 2 + 4, fy - total + tops[i], fx + CARD_W / 2 - 4, fy - total + tops[i] + heights[i]] } }));
  const progress = Object.fromEntries(FIELDS.map((f) => [f, counts[f] > 0 ? "filled" : "empty"])) as Record<RcaFieldId, "empty" | "filled">;
  const text = Object.fromEntries(FIELDS.map((f) => [f, RCA_CHIPS.filter((c) => c.field === f && placed.includes(c.id)).map((c) => c.line)])) as Record<RcaFieldId, string[]>;
  const items: PlateItem[] = done ? [{ id: "filed", at: [RCA_F.c0 + 1, RCA_F.r1, 0.8], dx: -190, dy: 30, ring: "var(--success-text)", factory: ["RCA FILED", "THE INCIDENT IS CLOSED"], technical: ["detect · diagnose · fix · prevent", "all four fields written"] }] : [];
  return (
    <>
      <World>
        <RcaCard c={RCA_AT[0]} r={RCA_AT[1]} h={RCA_AT[2]} progress={progress} text={text} filed={done} title="RCA · gold dashboard stale since 01:10" />
        <AndonBeacon c={RCA_F.c0 - 1.6} r={(RCA_F.r0 + RCA_F.r1) / 2} state={done ? "green" : "crimson"} label={done ? "CLOSED" : "OPEN"} />
        <CheckRing f={RCA_F} show={done} pad={0.3} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={targets} picked={picked} onPick={(chip) => useIncident.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useIncident((s) => s.placed);
  const showMe = () => {
    RCA_CHIPS.filter((c) => !useIncident.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.field, placed: useIncident.getState().placed, patch: useIncident.getState().set, release: () => player.release("recap") }), 500 + i * 500),
    );
  };
  return (
    <>
      <MiniOverlay label="RCA lines" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useIncident((s) => s.placed);
  const picked = useIncident((s) => s.picked);
  const hint = useIncident((s) => s.hint);
  const { waiting } = useGate("recap");
  const counts = countsOf(placed);
  const filled = FIELDS.filter((f) => counts[f] > 0).length;
  const facts: Fact[] = [
    { id: "fields", label: "RCA fields written", value: `${filled} of 4`, sub: "detect, diagnose, fix, prevent" },
    { id: "chain", label: "Faults in the chain", value: 6, unit: "faults", sub: "column, stream, retries, gold, skew, idle cluster" },
    { id: "fixes", label: "Fixes made", value: 4, unit: "fixes", sub: "each restored part of the factory" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={10}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[10])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useIncident.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step10: StepDef = {
  station: ST,
  zone: "RCA desk",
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
  legend: { focal: legendFromDictionary(["rca-card", "andon-beacon", "alarm-bell"]), context: [] },
  realNames: REAL_NAMES[10],
};
