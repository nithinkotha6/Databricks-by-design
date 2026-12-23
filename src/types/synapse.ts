/**
 * Synapse migration layer — mirrors docs/learning-map.md (Synapse bridge, Synapse notes) and
 * docs/synapse-map.md (the concept map). Generated; see src/content/generated/synapse.ts.
 */

/** How closely a Synapse concept and its Databricks counterpart match (docs/synapse-map.md). */
export type Parity = "Same" | "Similar" | "Different" | "New" | "Gone";

/** A lesson's Synapse bridge: the six questions, in order, plus an optional "keep in mind". */
export interface Bridge {
  parity: Parity;
  /** 1. What exists in Synapse today? */
  today?: string;
  /** 2. What is the Databricks equivalent? */
  databricks: string;
  /** 3. What does Synapse limit? */
  limit?: string;
  /** 4. How does Databricks address that? */
  answer?: string;
  /** 5. What is the practical advantage? */
  gain?: string;
  /** 6. How should engineers think differently? */
  shift: string;
  /** Where Synapse is still the right tool. */
  keep?: string;
  /** One-sentence notes by step number (`Synapse note (step N)`). */
  notes: Record<string, string>;
}

export interface SynapseConcept {
  id: string;
  name: string;
  databricks: string;
  parity: Parity;
  similar: string;
  different: string;
  migration: string;
  misread: string;
  /** Lesson slugs that carry this concept. */
  teachIn: string[];
  /** Dictionary objects: `is` = the object is the Synapse thing, `maps` = the Databricks counterpart. */
  objects: Array<{ id: string; role: "is" | "maps" }>;
}

/** The Synapse lens name for one dictionary object. */
export interface LensEntry {
  conceptId: string;
  term: string;
  parity: Parity;
  role: "is" | "maps";
}
