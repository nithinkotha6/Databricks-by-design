import { PRODUCT_NAME } from "../brand.ts";
import { cleanLearnerName, UNNAMED_LEARNER } from "./learner.ts";
import { deriveCompletion, type Completion, type CourseManifest, type Lessons } from "./model.ts";

export interface CompletionRecord {
  id: string;
  /** The name the learner chose to print on the record, or "A learner" when none was entered. Nothing verifies it. */
  learner: string;
  /** Whether the learner entered a name. */
  named: boolean;
  completedAt: string;
  courseVersion: string;
  lessons: number;
  lessonsTotal: number;
  tracks: number;
  tracksTotal: number;
  steps: number;
  stepsTotal: number;
}

export const DISCLAIMER = "Recognizes completion of course content. It is not an assessment or certification.";
/** Printed on the record and in the summary wherever the name appears. */
export const SELF_DECLARED_NOTE = "Name entered by the learner; not verified.";

/** "DBD-" plus 8 hex digits, derived from the course version and the dates the lessons were completed. */
export function localRecordId(manifest: CourseManifest, lessons: Lessons): string {
  const canonical = [manifest.version, ...manifest.lessons.map((l) => `${l.slug}@${lessons[l.slug]?.completedAt ?? ""}`)].join("|");
  let h = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `DBD-${h.toString(16).toUpperCase().padStart(8, "0")}`;
}

/**
 * The record to show: built from real lesson progress, and only once every lesson is complete. The learner's name
 * is whatever they entered, cleaned; it is never looked up or verified, and may be empty.
 */
export function buildRecord(manifest: CourseManifest, lessons: Lessons, learnerName: string, completion: Completion = deriveCompletion(manifest, lessons)): CompletionRecord | null {
  if (!completion.complete || !completion.completedAt) return null;
  const name = cleanLearnerName(learnerName);
  return {
    id: localRecordId(manifest, lessons),
    learner: name || UNNAMED_LEARNER,
    named: name !== "",
    completedAt: completion.completedAt,
    courseVersion: manifest.version,
    lessons: completion.lessons,
    lessonsTotal: completion.lessonsTotal,
    tracks: completion.tracks,
    tracksTotal: completion.tracksTotal,
    steps: completion.steps,
    stepsTotal: completion.stepsTotal,
  };
}

/** "Dec 12, 2026" as in the approved record. `timeZone` is for tests; the learner's own zone is the default. */
export function formatDate(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", ...(timeZone ? { timeZone } : {}) }).format(new Date(iso));
}

/** "DEC 12 2026", for the stamp. */
export const stampDate = (iso: string, timeZone?: string) => formatDate(iso, timeZone).replace(",", "").toUpperCase();

const ofTotal = (n: number, total: number) => `${n} of ${total}`;

/** Plain text for email, a chat message or a review system. */
export function summaryText(record: CompletionRecord, timeZone?: string): string {
  return [
    `${PRODUCT_NAME} · Learning Completion Record`,
    record.named ? `Learner: ${record.learner} (self-declared, not verified)` : "Learner: not named",
    `Lessons completed: ${ofTotal(record.lessons, record.lessonsTotal)}`,
    `Tracks completed: ${ofTotal(record.tracks, record.tracksTotal)}`,
    `Completed: ${formatDate(record.completedAt, timeZone)}`,
    `Record ID: ${record.id}`,
    DISCLAIMER,
  ].join("\n");
}

/** The PDF's file name. */
export const recordFileName = (record: CompletionRecord) => `Databricks-by-Design-Completion-Record-${record.id}.pdf`;
