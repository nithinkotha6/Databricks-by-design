"use client";

import type { ReactNode } from "react";
import { WorldLine } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { ConceptCard } from "@/components/cards/ConceptCard";
import { parityHint } from "@/components/badges/ParityBadge";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { getConcept } from "@/content/synapse-concepts";
import type { Station } from "@/sim/iso";
import type { StepDef } from "./types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "./kit";
import { MigPanel } from "./migration/panel";
import type { PanelSpec } from "./kit";

/** A world point: (c, r, h). */
type Pt = readonly [number, number, number];

/** One Synapse concept the learner can pick, with where it sits in each campus. */
export interface MapPick {
  /** A concept id from docs/synapse-map.md. */
  id: string;
  /** Short control label (the control is narrow). */
  label: string;
  /** The Synapse object, and its plate text (factory, then real names). */
  from: Pt;
  fromPlate: { factory: string; technical: string[] };
  /** The Databricks counterpart; absent when Synapse needs it and Databricks does not (parity "Gone"). */
  to?: Pt;
  toPlate?: { factory: string; technical: string[] };
}

/**
 * A mapping inspector step: the learner picks a Synapse concept, a line is drawn to its Databricks
 * counterpart, and the concept card (similar, different, migration, misreading) fills the action
 * slot. Everything in it is data (`picks` and the concept map), so a new lesson adds a step by
 * listing concept ids and two points each. The lesson supplies its store through `usePick`.
 */
export function makeMapStep({
  n,
  station,
  zone,
  picks,
  specs,
  usePick,
  legend,
  realNames,
}: {
  n: number;
  station: Station;
  zone: string;
  picks: MapPick[];
  specs: Record<number, PanelSpec>;
  usePick: () => { pick: string; setPick: (id: string) => void };
  legend: string[];
  realNames: string[];
}): StepDef {
  const current = (id: string) => picks.find((p) => p.id === id) ?? picks[0];

  function Scene() {
    const { pick } = usePick();
    const p = current(pick);
    const items: PlateItem[] = [
      { id: "from", at: p.from, dx: -60, dy: -34, ring: "var(--focus-ring)", factory: [p.fromPlate.factory], technical: p.fromPlate.technical },
      ...(p.to && p.toPlate ? [{ id: "to", at: p.to, dx: -20, dy: -34, ring: "var(--focus-ring)", factory: [p.toPlate.factory], technical: p.toPlate.technical } satisfies PlateItem] : []),
    ];
    return (
      <>
        {p.to && (
          <World>
            <WorldLine points={[p.from, p.to]} stroke="var(--token-lava)" width={2.5} dash="7 5" />
          </World>
        )}
        <AnchoredPlates station={station} items={items} />
      </>
    );
  }

  function Overlays() {
    const { pick, setPick } = usePick();
    const concept = getConcept(current(pick).id);
    const showMe = () => picks.forEach((p, i) => window.setTimeout(() => setPick(p.id), i * 2200));
    return (
      <>
        <MiniOverlay label="Parity" value={concept?.parity ?? "—"} />
        <ControlsOverlay>
          <ControlSegmented<string> label="Synapse concept" value={current(pick).id} onChange={setPick} options={picks.map((p) => ({ value: p.id, label: p.label }))} />
          <ShowMeLink onClick={showMe} />
        </ControlsOverlay>
      </>
    );
  }

  function Panel(): ReactNode {
    const { pick } = usePick();
    const p = current(pick);
    const concept = getConcept(p.id);
    const facts: Fact[] = concept
      ? [
          { id: "concept", label: "Synapse concept", value: concept.name, sub: parityHint(concept.parity) },
          { id: "parity", label: "Parity", value: concept.parity, sub: p.to ? "a counterpart exists" : "nothing to map: plan it as design" },
        ]
      : [];
    return <MigPanel specs={specs} n={n} facts={facts} times={[0]} action={concept ? <ConceptCard concept={concept} /> : undefined} />;
  }

  return {
    station,
    zone,
    script: { duration: 1200, speeds: [1], beats: [{ id: "map", label: "Map", at: 0 }] },
    Scene,
    Overlays,
    Panel,
    legend: { focal: legendFromDictionary(legend), context: [] },
    realNames,
  };
}
