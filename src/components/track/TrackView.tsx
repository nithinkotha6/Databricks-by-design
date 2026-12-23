"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { routes } from "@/lib/routes";
import { boxFaces, type Station } from "@/lib/iso";
import { buildingLabel, getTrack, lessonsOfTrack } from "@/content/catalog";
import { trackCompletion } from "@/lib/progress";
import { useHasHydrated } from "@/stores/hydration";
import { useProgressStore } from "@/stores/progress";
import { ButtonLink } from "@/components/ui/Button";
import { DifficultyBadge } from "@/components/badges/DifficultyBadge";
import { Stamp } from "@/components/badges/Stamp";
import { CampusMeter } from "@/components/metrics/ProgressRing";
import { LessonCard } from "@/components/cards/LessonCard";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { RichText } from "@/components/ui/RichText";
import type { Track } from "@/types/curriculum";
import { CAMPUS_BUILDINGS, IsoDefs, TrackBuilding } from "./TrackBuilding";

/** The building's exterior at L1, lit to match progress (Visual Bible 11.3). */
function BuildingExterior({ track }: { track: Track }) {
  const hydrated = useHasHydrated();
  const lessons = useProgressStore((s) => s.lessons);
  const spec = CAMPUS_BUILDINGS.find((b) => b.trackId === track.id);
  if (!spec) return null;
  const s = spec.slab ? 0.4375 : 0.75;
  const st: Station = { fc: (spec.f.c0 + spec.f.c1) / 2, fr: (spec.f.r0 + spec.f.r1) / 2, s, cx: 0, cy: 0 };
  const faces = boxFaces(st, spec.f);
  const all = [...faces.top, ...faces.ground];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const pad = 24;
  const box = { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad - 12, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 + 12 };
  const trackLessons = lessonsOfTrack(track.id);
  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="h-full max-h-56 w-full" aria-hidden>
      <IsoDefs />
      <TrackBuilding st={st} spec={spec} lessons={trackLessons.length} lit={trackLessons.map((l) => hydrated && !!lessons[l.slug]?.completedAt)} />
    </svg>
  );
}

/**
 * Track page — Visual Bible 11.3: the building at L1, the track objective, a difficulty badge,
 * prerequisite chips ("Recommended first" — never "Locked"), Start or Continue, and lesson cards.
 */
export function TrackView({ track }: { track: Track }) {
  const hydrated = useHasHydrated();
  const progress = useProgressStore((s) => s.lessons);
  const lessons = lessonsOfTrack(track.id);
  const done = trackCompletion(hydrated ? progress : {}, track.id);
  const inProgress = hydrated ? lessons.find((l) => progress[l.slug] && !progress[l.slug].completedAt) : undefined;
  const firstOpen = hydrated ? lessons.find((l) => !progress[l.slug]?.completedAt) : undefined;
  const started = hydrated && lessons.some((l) => progress[l.slug]);
  const target = inProgress ?? firstOpen ?? lessons[0];
  const targetStep = inProgress ? progress[inProgress.slug].lastStep : 1;
  const prerequisites = [...track.prerequisites.required, ...track.prerequisites.recommended]
    .map((id) => getTrack(id))
    .filter((t): t is Track => !!t);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="grid items-center gap-8 rounded-4 border border-border-default bg-surface-panel p-6 md:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] lg:p-8">
        <div className="min-w-0">
          <p className="flex items-center gap-2 type-overline text-text-secondary">
            <TrackIcon trackId={track.id} size={16} />
            Track {track.id} · {track.building}
          </p>
          <h1 className="mt-2 type-display text-text-primary">{track.name}</h1>
          <p className="mt-1 type-h3 text-text-secondary">{track.subject}</p>
          <p className="mt-4 max-w-[68ch] type-body-l text-text-primary">
            <RichText text={track.objective} />
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={track.difficulty} />
            <span className="type-mono-s text-text-secondary">
              {lessons.length} lessons · {track.stepCount} steps
            </span>
          </div>
          {prerequisites.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="type-label text-text-secondary">Recommended first:</span>
              {prerequisites.map((p) => (
                <Link
                  key={p.id}
                  href={routes.track(p.id)}
                  className="inline-flex h-7 items-center gap-1.5 rounded-1 border border-border-default bg-surface-raised px-2 type-label text-text-primary hover:bg-surface-hover"
                >
                  <TrackIcon trackId={p.id} size={16} className="text-text-secondary" />
                  {buildingLabel(p)}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink
              href={routes.lesson(target.slug, targetStep)}
              variant="primary"
              size="lg"
              trailing={<ArrowRight size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
            >
              {started && done.complete < done.total ? "Continue" : done.complete === done.total && hydrated ? "Revisit" : "Start"}
            </ButtonLink>
            {hydrated && done.complete === done.total && <Stamp size="l">Track complete</Stamp>}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex h-56 items-center justify-center rounded-3 bg-bg-scene">
            <BuildingExterior track={track} />
          </div>
          <CampusMeter complete={done.complete} total={done.total} />
        </div>
      </header>

      <section aria-labelledby="track-lessons" className="mt-10">
        <h2 id="track-lessons" className="type-h2 text-text-primary">
          Lessons
        </h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lessons.map((lesson) => (
            <li key={lesson.slug}>
              <LessonCard lesson={lesson} className="h-full" />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
