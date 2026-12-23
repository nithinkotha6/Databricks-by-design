"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { isTypingTarget, modalOpen } from "@/lib/keyboard";
import { STEP_KINDS } from "@/lib/step-kinds";
import { useHasHydrated } from "@/stores/hydration";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { usePreferencesStore } from "@/stores/preferences";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";
import type { UpNext } from "@/content/lessons";
import type { Lesson, Track } from "@/types/curriculum";
import { LessonRuntime, OverlayHost, SceneHost, StepPanelContent, useLessonRuntime } from "@/lessons/runtime";
import { hasLessonModule } from "@/lessons/registry";
import { StepKindChip } from "@/components/badges/StepKindChip";
import { plainText } from "@/components/ui/RichText";
import { SceneGround } from "./SceneGround";
import { ViewToggle, ViewToggleCoachMark, XraySweep, switchView } from "./ViewToggle";
import { toggleSynapseLens } from "./SynapseLensToggle";
import { lensAvailability, lensTerms } from "@/content/synapse";
import { SynapseLensContext, useLensAvailability } from "@/lib/synapse-lens";
import { CompactStepper, LessonStepper, Transport } from "./BottomBar";
import { PanelNav, TeachingPanel } from "./TeachingPanel";
import { PanelSheet } from "./PanelSheet";
import { SheetControlsContext } from "./SceneOverlays";

const ARROW_OWNERS = 'input[type="range"], [role="radio"], [role="slider"], [role="tab"], [role="menuitem"]';

/**
 * Lesson shell — the frame every lesson runs in (Visual Bible 9, screen spec Part A).
 * It lives in the `[lesson]` layout, so it persists across steps: the current step comes from
 * the URL, and stepping re-renders in place instead of remounting the scene.
 * A lesson with a simulation module plugs its scene, overlays, and panel copy into this frame
 * through the lesson runtime; a lesson without one shows the bare ground.
 */
export function LessonShell({
  lesson,
  track,
  upNext,
  children,
}: {
  lesson: Lesson;
  track: Track;
  upNext: UpNext;
  children: React.ReactNode;
}) {
  const params = useParams<{ step?: string }>();
  const count = lesson.steps.length;
  const parsed = Number(params.step ?? "1");
  const n = Number.isInteger(parsed) && parsed >= 1 && parsed <= count ? parsed : 1;
  return (
    <LessonRuntime slug={lesson.slug} n={n}>
      <SynapseLensProvider slug={lesson.slug}>
        <LessonFrame lesson={lesson} track={track} upNext={upNext} n={n}>
          {children}
        </LessonFrame>
      </SynapseLensProvider>
    </LessonRuntime>
  );
}

/** Decides, once per lesson, whether the Synapse annotation layer is offered: from its tier, its notes, and the objects its scenes show. */
function SynapseLensProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const steps = useLessonRuntime().lessonModule?.steps;
  const availability = useMemo(
    () => lensAvailability(slug, steps?.flatMap((s) => [...s.legend.focal, ...s.legend.context].map((i) => i.objectId)) ?? []),
    [slug, steps],
  );
  return <SynapseLensContext.Provider value={availability}>{children}</SynapseLensContext.Provider>;
}

function LessonFrame({ lesson, track, upNext, n, children }: { lesson: Lesson; track: Track; upNext: UpNext; n: number; children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const runtime = useLessonRuntime();
  const simulated = hasLessonModule(lesson.slug);
  const count = lesson.steps.length;
  const step = lesson.steps[n - 1];
  const def = runtime.def;
  const lensAvailable = useLensAvailability().available;
  const view = usePreferencesStore((s) => s.view);
  const progress = useProgressStore((s) => s.lessons[lesson.slug]);
  const visited = hydrated ? (progress?.visited ?? []) : [];
  const complete = hydrated && !!progress?.completedAt;
  const nextBlocked = def?.predictGate && !runtime.predictLocked ? "Lock in an answer first" : undefined;
  const { beforeNavigate } = runtime;

  const go = useCallback(
    async (target: number) => {
      if (target < 1 || target > count || target === n) return;
      if (target === n + 1 && nextBlocked) return;
      if (await beforeNavigate(target)) router.push(routes.lesson(lesson.slug, target), { scroll: false });
    },
    [count, n, router, lesson.slug, beforeNavigate, nextBlocked],
  );

  // A step is visited when it's shown; the lesson completes at its Recap (Visual Bible 12.1).
  useEffect(() => {
    if (hydrated) useProgressStore.getState().visitStep(lesson.slug, n, count, step.kind === "recap");
  }, [hydrated, lesson.slug, n, count, step.kind]);

  // Each step gets a fresh session. A simulated lesson's runtime enters the step with its timeline.
  useEffect(() => {
    if (!simulated) useLessonSessionStore.getState().enterStep(`${lesson.slug}/${n}`, null);
    useUiStore.getState().announce(`Step ${n} of ${count}, ${step.label}`);
  }, [simulated, lesson.slug, n, count, step.label]);

  // Lesson shortcuts (Visual Bible 11.6). Search, ?, and G then M are global.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || modalOpen()) return;
      const target = e.target instanceof Element ? e.target : null;
      const session = useLessonSessionStore.getState();
      switch (e.key) {
        case "ArrowLeft":
        case "ArrowRight":
          if (target?.closest(ARROW_OWNERS)) return;
          e.preventDefault();
          void go(e.key === "ArrowLeft" ? n - 1 : n + 1);
          return;
        case " ":
          if (target?.closest("button, a, [role='button']")) return;
          e.preventDefault();
          session.togglePlay();
          return;
        case "r":
        case "R":
          session.reset();
          return;
        case "t":
        case "T":
          switchView();
          return;
        case "s":
        case "S":
          if (lensAvailable) toggleSynapseLens();
          return;
        case "p":
        case "P":
          document.querySelector<HTMLElement>("[data-action-card='predict']")?.focus();
          return;
        default:
          if (/^[0-9]$/.test(e.key)) {
            const target = e.key === "0" ? 10 : Number(e.key);
            if (target <= count) void go(target);
          }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, n, count, lensAvailable]);

  const stepper = runtime.lessonModule?.stepper;
  const [sheetControls, setSheetControls] = useState<HTMLElement | null>(null);
  // Past the last step, Next leaves the lesson; a leave sequence may finish the step on the way out.
  const onNext = () => {
    if (n < count) return void go(n + 1);
    const href = upNext.next ? routes.lesson(upNext.next.slug) : routes.home();
    void beforeNavigate(n + 1).then((ok) => ok && router.push(href));
  };

  return (
    <SheetControlsContext.Provider value={sheetControls}>
      <div className="mx-auto grid w-full max-w-[1600px] gap-3 px-4 py-4 sm:gap-4 sm:px-6 md:h-[calc(100dvh-56px)] md:min-h-[640px] md:grid-cols-12 md:grid-rows-[minmax(0,1fr)] md:py-6 lg:gap-6 lg:px-8 max-sm:pb-[112px]">
        {/* Scene card: viewport + bottom bar (Visual Bible 9.5) */}
        <section
          aria-label="Scene"
          className="flex min-h-0 flex-col overflow-hidden rounded-4 border border-border-default md:col-span-7 lg:col-span-8"
        >
          <div
            data-view={view}
            className="lf-viewport relative aspect-[16/10] shrink-0 overflow-hidden bg-bg-scene max-sm:aspect-auto max-sm:h-[56dvh] md:aspect-auto md:min-h-0 md:flex-1"
          >
            {runtime.lessonModule ? <SceneHost /> : <SceneGround />}
            {!simulated && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                <div className="pointer-events-auto rounded-1 border border-plate-border bg-plate-bg px-3 py-2 text-center shadow-e1">
                  <span className="grid">
                    <span className={cn("col-start-1 row-start-1 type-sign-m text-plate-text", view === "technical" && "invisible")}>
                      Scene in production
                    </span>
                    <span className={cn("col-start-1 row-start-1 type-mono-s text-plate-text", view === "factory" && "invisible")}>
                      simulation: not built yet
                    </span>
                  </span>
                  <span className="mt-0.5 block type-mono-s text-plate-mono">
                    {lesson.code} · step {n} of {count}
                  </span>
                </div>
              </div>
            )}
            <XraySweep />
            <OverlayHost slug={lesson.slug} fallbackZone={track.building} />
            <div className="absolute top-4 left-1/2 z-20 -translate-x-1/2 max-sm:top-3">
              <ViewToggle />
              <ViewToggleCoachMark />
            </div>
          </div>
          <div className="relative z-20 flex h-20 shrink-0 items-start border-t border-border-default bg-surface-panel px-4">
            <Transport className="pt-[22px] max-md:hidden" />
            <span className="mx-3 mt-2.5 h-15 w-px shrink-0 bg-border-default max-md:hidden" aria-hidden />
            <LessonStepper
              lesson={lesson}
              current={n}
              visited={visited}
              glyphs={stepper?.glyphs}
              simTimes={stepper?.simTimes}
              rewindBefore={stepper?.rewindBefore}
              className="flex-1 max-md:hidden"
            />
            <CompactStepper lesson={lesson} current={n} visited={visited} className="h-full flex-1 md:hidden" />
          </div>
        </section>

        {/* Teaching panel (Visual Bible 10); a bottom sheet below 600 px (10.5) */}
        <PanelSheet className="md:col-span-5 lg:col-span-4">
          <TeachingPanel
            lesson={lesson}
            track={track}
            step={step}
            upNext={upNext}
            complete={complete}
            view={view}
            realNames={def?.realNames}
            synapseNames={def ? lensTerms(def.legend.focal.map((i) => i.objectId)) : undefined}
            stepContent={simulated ? <StepPanelContent /> : undefined}
            nextLabel={def?.nextLabel}
            nextBlocked={nextBlocked}
            onNext={simulated ? onNext : undefined}
            className="h-full max-sm:rounded-b-none max-sm:border-b-0 max-sm:pt-4 max-sm:shadow-e3"
            peek={
              <>
                <div className="hidden h-20 shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-4 max-sm:flex">
                  <span className="flex min-w-0 items-center gap-2">
                    <StepKindChip kind={step.kind} />
                    <span className="truncate type-label text-text-primary">
                      {step.label === STEP_KINDS[step.kind].label ? plainText(step.title) : step.label}
                    </span>
                  </span>
                  <PanelNav
                    lesson={lesson}
                    step={step}
                    upNext={upNext}
                    compact
                    nextLabel={def?.nextLabel}
                    nextBlocked={nextBlocked}
                    onNext={simulated ? onNext : undefined}
                  />
                </div>
                {/* At xs the scene's control panel docks here (Visual Bible 9.2 row 15) */}
                <div ref={setSheetControls} className="hidden shrink-0 border-b border-border-subtle max-sm:block max-sm:empty:hidden" />
              </>
            }
          />
        </PanelSheet>
        {children}
      </div>
    </SheetControlsContext.Provider>
  );
}
