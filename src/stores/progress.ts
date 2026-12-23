import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getLessonMeta } from "@/content/catalog";
import { MANIFEST } from "@/lib/completion/course";
import { cleanLessons, type LessonProgress, type Lessons } from "@/lib/completion/model";
import { localJSONStorage } from "@/lib/storage";
import { PROGRESS_STORAGE_KEY } from "@/lib/theme";

/** Visual Bible 12.1: a step is visited when shown; a lesson is complete when its Recap step is reached. */
export type { LessonProgress };

/** Shift log: completed lessons, as an activity feed (12.3). */
export interface ShiftLogEntry {
  slug: string;
  completedAt: string;
  stepCount: number;
}

/** Inspection log: every Predict answer next to its outcome, as neutral ticks (12.3). */
export interface InspectionLogEntry {
  slug: string;
  step: number;
  question: string;
  answer: string;
  outcome: string;
  matched: boolean;
  at: string;
}

export interface ProgressData {
  lessons: Lessons;
  shiftLog: ShiftLogEntry[];
  inspectionLog: InspectionLogEntry[];
  last?: { slug: string; step: number; at: string };
}

interface ProgressState extends ProgressData {
  visitStep: (slug: string, step: number, stepCount: number, isRecap: boolean) => void;
  recordPrediction: (entry: Omit<InspectionLogEntry, "at">) => void;
  exportProgress: () => string;
  importProgress: (json: string) => { ok: true } | { ok: false; error: string };
  resetProgress: () => void;
}

const EMPTY: ProgressData = { lessons: {}, shiftLog: [], inspectionLog: [] };
const EXPORT_KIND = "databricks-by-design/progress";
/** Files exported before the platform was renamed still import. */
const ACCEPTED_KINDS = [EXPORT_KIND, "lakehouse-factory/progress"];

/** Keeps only known lessons and in-range steps, so an imported file can't corrupt the campus. */
function sanitize(input: unknown): ProgressData | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<ProgressData>;
  if (!raw.lessons || typeof raw.lessons !== "object") return null;
  const lessons = cleanLessons(MANIFEST, raw.lessons);
  const shiftLog = Array.isArray(raw.shiftLog) ? raw.shiftLog.filter((e) => e && getLessonMeta(e.slug)) : [];
  const inspectionLog = Array.isArray(raw.inspectionLog) ? raw.inspectionLog.filter((e) => e && getLessonMeta(e.slug)) : [];
  const last = raw.last && getLessonMeta(raw.last.slug) ? raw.last : undefined;
  return { lessons, shiftLog, inspectionLog, ...(last ? { last } : {}) };
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...EMPTY,

      visitStep: (slug, step, stepCount, isRecap) =>
        set((s) => {
          const now = new Date().toISOString();
          const prev = s.lessons[slug];
          const alreadyVisited = prev?.visited.includes(step) ?? false;
          const completesNow = isRecap && !prev?.completedAt;
          if (prev && alreadyVisited && prev.lastStep === step && !completesNow && s.last?.slug === slug && s.last.step === step) {
            return s;
          }
          const visited = alreadyVisited ? prev!.visited : [...(prev?.visited ?? []), step].sort((a, b) => a - b);
          const lesson: LessonProgress = {
            visited,
            lastStep: step,
            startedAt: prev?.startedAt ?? now,
            updatedAt: now,
            ...(prev?.completedAt || completesNow ? { completedAt: prev?.completedAt ?? now } : {}),
          };
          return {
            lessons: { ...s.lessons, [slug]: lesson },
            last: { slug, step, at: now },
            shiftLog: completesNow ? [...s.shiftLog, { slug, completedAt: now, stepCount }] : s.shiftLog,
          };
        }),

      recordPrediction: (entry) =>
        set((s) => ({ inspectionLog: [...s.inspectionLog, { ...entry, at: new Date().toISOString() }] })),

      exportProgress: () => {
        const { lessons, shiftLog, inspectionLog, last } = get();
        return JSON.stringify(
          { kind: EXPORT_KIND, version: 1, exportedAt: new Date().toISOString(), data: { lessons, shiftLog, inspectionLog, last } },
          null,
          2,
        );
      },

      importProgress: (json) => {
        try {
          const parsed = JSON.parse(json) as { kind?: string; data?: unknown };
          if (typeof parsed.kind !== "string" || !ACCEPTED_KINDS.includes(parsed.kind)) return { ok: false, error: "This file isn't a Databricks by Design progress export." };
          const data = sanitize(parsed.data);
          if (!data) return { ok: false, error: "The progress file is damaged or empty." };
          set({ ...EMPTY, ...data });
          return { ok: true };
        } catch {
          return { ok: false, error: "The progress file couldn't be read." };
        }
      },

      resetProgress: () => set({ ...EMPTY, last: undefined }),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      version: 1,
      storage: localJSONStorage<ProgressData>(),
      skipHydration: true,
      partialize: ({ lessons, shiftLog, inspectionLog, last }): ProgressData => ({ lessons, shiftLog, inspectionLog, last }),
      merge: (persisted, current) => ({ ...current, ...(sanitize(persisted) ?? EMPTY) }),
    },
  ),
);
