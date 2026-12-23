/**
 * Client-safe curriculum accessors (tracks, parts, and the lean lesson index).
 * Step lists and lesson details live in ./lessons.ts, which only server components import.
 */
import { COURSE, LESSON_INDEX, PARTS, TRACKS } from "./generated/curriculum";
import type { LessonMeta, Part, Track } from "@/types/curriculum";

export { COURSE, LESSON_INDEX, PARTS, TRACKS };

const trackById = new Map(TRACKS.map((t) => [t.id, t]));
const lessonBySlug = new Map(LESSON_INDEX.map((l) => [l.slug, l]));

export const getTrack = (trackId: string): Track | undefined => trackById.get(trackId);
export const getLessonMeta = (slug: string): LessonMeta | undefined => lessonBySlug.get(slug);

export const lessonsOfTrack = (trackId: string): LessonMeta[] => LESSON_INDEX.filter((l) => l.trackId === trackId);
export const tracksOfPart = (part: Part): Track[] => part.trackIds.map((id) => trackById.get(id)).filter((t): t is Track => !!t);

/** Panel overline: "02 · The Ledger Room" (rendered uppercase by `type-overline`). */
export const trackOverline = (track: Track) => `${track.id} · ${track.name}`;
/** Breadcrumb and campus label: "02 Ledger Room" (Visual Bible 6.5 building name). */
export const buildingLabel = (track: Track) => `${track.id} ${track.building}`;

/** Next lesson in course order: the next one in the track, then the first lesson of the next track. */
export function nextLessonAfter(slug: string): LessonMeta | undefined {
  const current = lessonBySlug.get(slug);
  return current ? LESSON_INDEX[current.order] : undefined;
}

export function previousLessonBefore(slug: string): LessonMeta | undefined {
  const current = lessonBySlug.get(slug);
  return current && current.order > 1 ? LESSON_INDEX[current.order - 2] : undefined;
}
