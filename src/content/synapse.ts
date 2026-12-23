import { BRIDGES, SYNAPSE_LENS } from "./generated/synapse";
import type { Bridge, LensEntry } from "@/types/synapse";

/*
 * The Synapse migration layer's lookups. Small and client-safe: bridges and lens names only.
 * The full concept map (`@/content/synapse-concepts`) ships only with the lessons that show it.
 */

export const getBridge = (slug: string): Bridge | undefined => BRIDGES[slug];

/** The one-sentence "Synapse" note for a step, if the lesson has one. */
export const getSynapseNote = (slug: string, n: number): string | undefined => BRIDGES[slug]?.notes[String(n)];

/** The Synapse lens name for a dictionary object, if it has one (docs/synapse-map.md). */
export const lensFor = (objectId?: string): LensEntry | undefined => (objectId ? SYNAPSE_LENS[objectId] : undefined);

/** Unique Synapse terms for a set of dictionary objects, in order (panel chips). */
export const lensTerms = (objectIds: string[]): string[] => [...new Set(objectIds.flatMap((id) => (SYNAPSE_LENS[id] ? [SYNAPSE_LENS[id].term] : [])))];

/**
 * How much a lesson's Synapse comparison matters (the UX audit of the Synapse lens):
 * A is essential (the toggle is offered whenever there is anything to show), B is useful (offered only
 * when the lesson has notes or at least three mappings), C adds little (never offered; a Bridge card, if
 * the lesson has one, still shows). Hand-maintained: change a tier here, not in a component.
 */
export type LensTier = "A" | "B" | "C";

const TIER_A = [
  "why-moving", "synapse-vs-databricks", "lakehouse", "medallion", "delta-concurrency", "delta-dml", "uc-namespace",
  "access-check", "privileges", "external-locations", "row-column-security", "ingestion-patterns", "cdc-basics",
  "merge-upserts", "jobs-dag", "job-compute", "data-layout", "warehouse-anatomy", "warehouse-scaling", "bi-serving",
  "reference-architecture",
];
const TIER_C = [
  "jobs-stages-tasks", "query-lifecycle", "catalyst-rules", "aqe", "photon", "streaming-checkpoints", "watermarks",
  "change-data-feed", "expectations", "oom-spill", "error-signatures",
];

export const lensTier = (slug: string): LensTier => (TIER_A.includes(slug) ? "A" : TIER_C.includes(slug) ? "C" : "B");

export interface LensAvailability {
  /** The lens toggle is offered in this lesson. */
  available: boolean;
  /** Per-step Synapse notes in the lesson. */
  notes: number;
  /** Distinct Synapse names for the objects in the lesson's legends. */
  mappings: number;
  /** What the toggle's badge shows: notes plus mappings. */
  count: number;
}

/** Whether a lesson offers the Synapse lens, from its tier, its notes, and the objects its scenes show. */
export function lensAvailability(slug: string, objectIds: string[]): LensAvailability {
  const notes = Object.keys(BRIDGES[slug]?.notes ?? {}).length;
  const mappings = lensTerms(objectIds).length;
  const tier = lensTier(slug);
  const count = notes + mappings;
  const available = tier === "C" ? false : tier === "A" ? count > 0 : notes > 0 || mappings >= 3;
  return { available, notes, mappings, count };
}
