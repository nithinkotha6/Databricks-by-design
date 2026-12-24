"use client";

import Link from "next/link";
import { COURSE } from "@/content/catalog";
import { NOTICE, WELCOME_TEXT } from "@/lib/brand";
import { campusCompletion } from "@/lib/progress";
import { routes } from "@/lib/routes";
import { useHasHydrated } from "@/stores/hydration";
import { usePreferencesStore, type HomeView as HomeViewMode } from "@/stores/preferences";
import { useProgressStore } from "@/stores/progress";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CampusMeter } from "@/components/metrics/ProgressRing";
import { ContinueCard } from "@/components/cards/ContinueCard";
import { CompletionCard } from "@/components/cards/CompletionCard";
import { CampusMap } from "./CampusMap";
import { TrackIndex } from "./TrackIndex";

/**
 * Home — Visual Bible 11.2: the campus map (default) or the list view, with the Continue card
 * above both whenever a lesson is in progress, and the campus power meter (12.2).
 */
export function HomeView() {
  const hydrated = useHasHydrated();
  const homeView = usePreferencesStore((s) => s.homeView);
  const setHomeView = usePreferencesStore((s) => s.setHomeView);
  const lessons = useProgressStore((s) => s.lessons);
  const campus = campusCompletion(hydrated ? lessons : {});

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-[760px]">
          <p className="type-overline text-text-brand">{COURSE.subtitle}</p>
          <h1 className="mt-2 type-display text-text-primary">See what Azure Databricks is actually doing.</h1>
          <p className="mt-3 type-body-l text-text-secondary">{COURSE.summary}</p>
          <p className="mt-3 type-body text-text-secondary">{WELCOME_TEXT}</p>
          <p className="mt-2 type-body-s text-text-secondary">
            New here?{" "}
            <Link href={routes.start()} className="text-text-link hover:underline">
              Start here: the Contoso story and where to begin →
            </Link>
          </p>
          <p className="mt-3 type-mono-s text-text-secondary">
            {COURSE.trackCount} tracks · {COURSE.lessonCount} lessons · {COURSE.stepCount} steps
          </p>
        </div>
        <div className="w-full max-w-72">
          <p className="mb-2 type-overline text-text-secondary">Campus power</p>
          <CampusMeter complete={campus.complete} total={campus.total} />
        </div>
      </header>

      <CompletionCard className="mt-8" />
      <ContinueCard className="mt-8" />

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-h2 text-text-primary">The campus</h2>
        <SegmentedControl<HomeViewMode>
          label="Home view"
          value={homeView}
          onChange={setHomeView}
          options={[
            { value: "campus", label: "Campus map" },
            { value: "list", label: "List" },
          ]}
        />
      </div>

      {homeView === "campus" ? (
        <>
          <CampusMap className="mt-4" />
          <TrackIndex className="mt-8 md:hidden" />
        </>
      ) : (
        <TrackIndex className="mt-4" />
      )}

      <p className="mt-12 max-w-[760px] type-body-s text-text-secondary">{NOTICE}</p>
    </div>
  );
}
