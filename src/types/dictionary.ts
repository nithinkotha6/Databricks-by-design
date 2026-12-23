/**
 * Visual dictionary model — mirrors Visual Bible section 15.
 * The same object always looks the same in all 59 lessons.
 */

export interface FieldGuideCategory {
  /** Visual Bible subsection number, e.g. "15.4". */
  section: string;
  title: string;
  slug: string;
}

export interface FieldGuideObject {
  /** Stable dictionary ID, e.g. "ledger-page". */
  id: string;
  /** Factory name shown in Factory View, e.g. "Ledger page". */
  factoryName: string;
  /** Databricks concept (real name) shown in Technical View. May contain `inline code`. */
  concept: string;
  looksLike: string;
  materialSize: string;
  states: string[];
  category: string;
  /** Lesson slugs whose storyboard uses this object. */
  seenIn: string[];
}

export interface GlossaryTerm {
  /** Databricks concept, e.g. "ADLS Gen2". May contain `inline code`. */
  concept: string;
  /** Factory element, e.g. "The storage yard". */
  factory: string;
  /** Where the term is first taught, when the curriculum names it. */
  href?: string;
}

export type SearchGroup = "lesson" | "step" | "object" | "term";

export interface SearchDoc {
  group: SearchGroup;
  title: string;
  subtitle: string;
  href: string;
  /** Lower-cased haystack: names, real names, codes. */
  keywords: string;
  /** Step kind or track id used to pick the result glyph. */
  glyph?: string;
}
