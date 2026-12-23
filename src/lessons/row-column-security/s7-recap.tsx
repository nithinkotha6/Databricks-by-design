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
import { POLICY_AT, PolicyPlate, RedactionBar, TagLabel } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { Cabinets, FilterRule, SsnBar } from "./scene";
import { useRcs } from "./store";
import { BAY, CABINET, emailStrip, SCREEN, ssnColumn, ST_RECAP } from "./world";

/* Step 7 · Recap — Enforce once in the catalog, not in every report: drop each idea on the object it names. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "row", label: "Row filter", objectId: "filter-screen", keepLabel: true, accepts: ["screen"], hint: "A row filter decides which rows leave the table: that is the filter screen on the bay's exit." },
  { id: "mask", label: "Column mask", objectId: "redaction-bar", keepLabel: true, accepts: ["bar"], hint: "A column mask changes what a column's values look like: that is the redaction bar over the ssn cells." },
  { id: "fn", label: "The SQL function behind a rule", objectId: "function-cabinet", keepLabel: true, accepts: ["cabinet-filter", "cabinet-mask"], hint: "A row filter or a column mask is a SQL function kept in the catalog: that is a function cabinet." },
  { id: "tag", label: "Governed tag", objectId: "tag-label", keepLabel: true, accepts: ["tag"], hint: "A governed tag labels a column, such as email: that is the tag label." },
  { id: "abac", label: "ABAC policy", objectId: "policy-plate", keepLabel: true, accepts: ["plate"], hint: "One policy covers every tagged column in its scope: that is the policy plate." },
  { id: "table", label: "The table the rules belong to", objectId: "table-bay", keepLabel: true, accepts: ["bay"], hint: "The rules belong to the table, so every reader meets them: drop this on the employees bay." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { row: "screen", mask: "bar", fn: "cabinet-filter", tag: "tag", abac: "plate", table: "bay" };

const around = (c: number, r: number, d: number, h: number): Footprint => ({ c0: c - d, c1: c + d, r0: r - d, r1: r + d, h });
const email = emailStrip();
const emailMid = (email.r0 + email.r1) / 2;

const TARGETS: DropTarget[] = [
  { id: "bay", label: "The employees bay", shape: { kind: "rect", rect: silhouette(ST_RECAP, { ...BAY, h: 0.2 }) } },
  { id: "screen", label: "The filter screen", shape: { kind: "rect", rect: silhouette(ST_RECAP, { c0: SCREEN.c - 0.3, c1: SCREEN.c + 0.3, r0: SCREEN.r0 - 0.15, r1: SCREEN.r1 + 0.15, h: 1.1 }, 4) } },
  { id: "bar", label: "The redaction bar over ssn", shape: { kind: "rect", rect: silhouette(ST_RECAP, { ...ssnColumn, h: 0.3 }, 4) } },
  { id: "cabinet-filter", label: "The filter's function cabinet", shape: { kind: "rect", rect: silhouette(ST_RECAP, around(CABINET.filter[0], CABINET.filter[1], 0.35, 1.0), 6) } },
  { id: "cabinet-mask", label: "The mask's function cabinet", shape: { kind: "rect", rect: silhouette(ST_RECAP, around(CABINET.mask[0], CABINET.mask[1], 0.35, 1.0), 6) } },
  { id: "tag", label: "The pii tag on email", shape: { kind: "rect", rect: silhouette(ST_RECAP, around(email.c1 - 0.2, emailMid, 0.6, 0.9), 14) } },
  { id: "plate", label: "The policy plate", shape: { kind: "rect", rect: silhouette(ST_RECAP, around(POLICY_AT[0], POLICY_AT[1], 0.5, 1.6), 8) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "row":
      return { id, at: [SCREEN.c, SCREEN.r0, 1.0], dx: 14, dy: -34, ring, factory: ["ROW FILTER", "KEEPS ROWS BACK"], technical: ["row filter", "SET ROW FILTER"] };
    case "mask":
      return { id, at: [ssnColumn.c0 + 0.85, ssnColumn.r1, 0.2], dx: -120, dy: 84, ring, factory: ["COLUMN MASK", "COVERS THE SSN"], technical: ["column mask", "SET MASK"] };
    case "fn":
      return { id, at: [CABINET.mask[0], CABINET.mask[1], 1.0], dx: -170, dy: -40, ring, factory: ["SQL FUNCTION", "THE RULE'S CODE"], technical: ["SQL UDF", "CREATE FUNCTION"] };
    case "tag":
      return { id, at: [email.c1 - 0.2, emailMid, 0.5], dx: -70, dy: -80, ring, factory: ["GOVERNED TAG", "pii"], technical: ["governed tag", "SET TAGS ('pii' = …)"] };
    case "abac":
      return { id, at: [POLICY_AT[0], POLICY_AT[1], 1.6], dx: -150, dy: -26, ring, factory: ["POLICY PLATE", "ONE RULE, MANY TABLES"], technical: ["ABAC policy", "CREATE POLICY"] };
    default:
      return { id, at: [BAY.c0 + 0.3, BAY.r0 + 3.8, 0.2], dx: -150, dy: -20, ring, factory: ["THE TABLE", "OWNS ITS RULES"], technical: ["contoso.hr.employees", "rules attach to the table"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useRcs.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useRcs((s) => s.placed);
  const picked = useRcs((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map(named);
  return (
    <>
      <World>
        <FilterRule viewer="west" />
        <SsnBar viewer="west" />
        <Cabinets filter mask />
        <TagLabel c={email.c1 - 0.2} r={emailMid} h={0.06} tag="pii" />
        <RedactionBar f={email} masked cells={1} text="********" />
        <PolicyPlate c={POLICY_AT[0]} r={POLICY_AT[1]} text="mask where pii" />
        <CheckRing f={{ c0: 0.2, c1: 19.8, r0: 15.9, r1: 24.9, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST_RECAP} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useRcs.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useRcs((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useRcs.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useRcs((s) => s.placed);
  const picked = useRcs((s) => s.picked);
  const hint = useRcs((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "where", label: "Where the rule lives", value: "On the table", sub: "or on a tagged column, set from the catalog" },
    { id: "who", label: "Who meets it", value: "Every reader", sub: "SQL warehouse, notebook or job" },
    { id: "scale", label: "At scale", value: "Tag + policy", sub: "one ABAC policy covers every tagged column" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useRcs.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST_RECAP,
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
  legend: { focal: legendFromDictionary(["filter-screen", "redaction-bar", "function-cabinet", "tag-label", "policy-plate", "table-bay"]), context: [] },
  realNames: REAL_NAMES[7],
};
