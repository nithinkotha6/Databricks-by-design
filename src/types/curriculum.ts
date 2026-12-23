/**
 * Curriculum model — mirrors docs/learning-map.md.
 * Track → Lesson → Step, exactly as Algo Lab's chapters → lessons → steps.
 */

export type StepKind =
  | "setup"
  | "mechanism"
  | "inspect"
  | "predict"
  | "break-it"
  | "fix-it"
  | "trade-off"
  | "recap";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced" | "expert";

export interface Difficulty {
  from: DifficultyLevel;
  to?: DifficultyLevel;
  /** As written in the learning map, e.g. "Beginner → Intermediate". */
  label: string;
}

export type PartId = "I" | "II" | "III" | "IV";

export interface Part {
  id: PartId;
  name: string;
  summary: string;
  trackIds: string[];
}

export interface Prerequisites {
  /** Solid arrows in the learning map. Shown as "Recommended first" — never locked. */
  required: string[];
  /** Dotted arrows in the learning map. */
  recommended: string[];
}

export interface Track {
  /** Two-digit track number, e.g. "02". */
  id: string;
  number: number;
  /** Heading name, e.g. "The Ledger Room" — used for the panel overline. */
  name: string;
  /** Heading subject, e.g. "Delta Lake & the Transaction Log". */
  subject: string;
  /** Track-table topic (learning map 5), e.g. "Factory Orientation — The Lakehouse". */
  topic: string;
  /** Visual Bible 6.5 building name, e.g. "Ledger Room" — used in breadcrumbs. */
  building: string;
  /** Visual Bible 6.5 track icon description, e.g. "Ring binder". */
  icon: string;
  /** Short zone name from the track table, e.g. "Ledger room". */
  zone: string;
  zoneDescription: string;
  objective: string;
  difficulty: Difficulty;
  prerequisites: Prerequisites;
  prerequisitesNote: string;
  partId: PartId;
  lessonSlugs: string[];
  stepCount: number;
}

export interface Step {
  /** 1-based step number. */
  n: number;
  kind: StepKind;
  /** Stepper label: a one-word label ("Arrival") or the step-kind name. */
  label: string;
  /** Panel step title (h3). May contain `inline code`. */
  title: string;
}

/** Lean, client-safe lesson record (no steps). */
export interface LessonMeta {
  /** "TT.LL", e.g. "02.02". */
  code: string;
  slug: string;
  title: string;
  trackId: string;
  /** 1-based position inside the track. */
  index: number;
  /** 1-based position across the whole course (1–59). */
  order: number;
  stepCount: number;
}

export interface Lesson extends LessonMeta {
  steps: Step[];
}

export interface LessonDetail {
  objective: string;
  simulation: string;
  analogy: string;
  /** Related lesson slugs from the learning map's coverage matrix (section 7), best first. */
  related: string[];
}

export interface CourseInfo {
  title: string;
  subtitle: string;
  /** The learning map's opening promise. */
  summary: string;
  version: string;
  trackCount: number;
  lessonCount: number;
  stepCount: number;
}
