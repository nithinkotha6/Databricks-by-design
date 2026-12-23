"use client";

import { createContext } from "react";
import { useSynapseLens } from "@/lib/synapse-lens";
import { getBridge, getSynapseNote } from "@/content/synapse";
import { BridgeCard } from "@/components/cards/BridgeCard";
import { NoteCallout } from "@/components/cards/Card";
import type { StepKind } from "@/types/curriculum";

/**
 * The migration slot: the teaching panel provides it, and a lesson's `PanelBody` places it after the
 * step's own note and before the facts. A lesson needs no Synapse code: everything here comes from
 * the generated bridge for its slug (docs/learning-map.md, "Synapse bridge" and "Synapse note").
 */
export const MigrationSlotContext = createContext<React.ReactNode>(null);

/** A one-sentence Synapse note when the step has one (lens on), and the Bridge card on Setup and Recap. */
export function MigrationBlocks({ slug, n, kind }: { slug: string; n: number; kind: StepKind }) {
  const lens = useSynapseLens();
  const bridge = getBridge(slug);
  if (!bridge) return null;
  const note = lens ? getSynapseNote(slug, n) : undefined;
  const card = kind === "setup" || kind === "recap";
  if (!note && !card) return null;
  return (
    <>
      {note && (
        <NoteCallout kind={kind} title="Synapse" className="mt-8">
          {note}
        </NoteCallout>
      )}
      {card && <BridgeCard key={`${slug}-${n}`} bridge={bridge} defaultExpanded={kind === "recap"} className="mt-8" />}
    </>
  );
}
