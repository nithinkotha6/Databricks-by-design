/**
 * The name printed on the completion record. It is chosen by the learner, kept in this browser only, and never
 * verified, so every place that shows it says so. Pure functions, no imports.
 */

/** What a record says when the learner has not entered a name. */
export const UNNAMED_LEARNER = "A learner";

export const MAX_LEARNER_NAME = 60;

/** A name safe to store and print: no control or invisible characters, single spaces, at most 60 characters. Empty when nothing usable was entered. */
export function cleanLearnerName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const spaced = raw.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
  return Array.from(spaced).slice(0, MAX_LEARNER_NAME).join("").trim();
}
