"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { trackOverline } from "@/content/catalog";
import { TRANSITION } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import type { UpNext } from "@/content/lessons";
import type { Lesson, Step, Track } from "@/types/curriculum";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OverflowMenu } from "@/components/ui/OverflowMenu";
import { RichText } from "@/components/ui/RichText";
import { StepKindChip } from "@/components/badges/StepKindChip";
import { Stamp } from "@/components/badges/Stamp";
import { NoteCallout } from "@/components/cards/Card";
import { UpNextCard } from "@/components/cards/ActionCards";
import { MigrationBlocks, MigrationSlotContext } from "./MigrationBlocks";
import { useSynapseLens } from "@/lib/synapse-lens";
import { SynapseLensToggle } from "./SynapseLensToggle";

const chevron = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

/** Prev (secondary) and Next (primary lava) — the panel footer (Visual Bible 10.1, screen spec A.6). */
export function PanelNav({
  lesson,
  step,
  upNext,
  compact,
  nextLabel,
  nextBlocked,
  onNext,
}: {
  lesson: Lesson;
  step: Step;
  upNext: UpNext;
  compact?: boolean;
  /** Renames Next (e.g. "Rewind to Tuesday"). */
  nextLabel?: string;
  /** Next is disabled with this reason as its tooltip (e.g. "Lock in an answer first"). */
  nextBlocked?: string;
  /** Takes over the move to the next step (a lesson may play a leave sequence first). */
  onNext?: () => void;
}) {
  const count = lesson.steps.length;
  const last = step.n === count;
  const take = onNext
    ? (e: React.MouseEvent) => {
        e.preventDefault();
        onNext();
      }
    : undefined;
  const prev =
    step.n > 1 ? (
      <ButtonLink href={routes.lesson(lesson.slug, step.n - 1)} scroll={false} leading={<ChevronLeft {...chevron} />}>
        Prev
      </ButtonLink>
    ) : (
      <Button disabled leading={<ChevronLeft {...chevron} />}>
        Prev
      </Button>
    );
  const next =
    nextBlocked && !last ? (
      <span title={nextBlocked} className="inline-flex">
        <Button variant="primary" disabled trailing={<ChevronRight {...chevron} />}>
          {nextLabel ?? "Next"}
        </Button>
      </span>
    ) : !last ? (
      <ButtonLink
        href={routes.lesson(lesson.slug, step.n + 1)}
        scroll={false}
        variant="primary"
        trailing={<ChevronRight {...chevron} />}
        onClick={take}
      >
        {nextLabel ?? "Next"}
      </ButtonLink>
    ) : upNext.next ? (
      <ButtonLink href={routes.lesson(upNext.next.slug)} variant="primary" trailing={<ChevronRight {...chevron} />} onClick={take}>
        {nextLabel ?? "Next lesson"}
      </ButtonLink>
    ) : (
      <ButtonLink href={routes.home()} variant="primary" trailing={<ChevronRight {...chevron} />} onClick={take}>
        Back to campus
      </ButtonLink>
    );
  if (compact) return next;
  return (
    <>
      {prev}
      {next}
    </>
  );
}

/**
 * Teaching panel — Visual Bible 10.1 and screen spec A.6. Header (track overline, lesson title,
 * position, overflow menu), then the step block: kind chip, step title, real-name chips in
 * Technical View, body, action card, note, facts, and factory log, always in that order.
 * The footer with Prev and Next is pinned.
 */
export function TeachingPanel({
  lesson,
  track,
  step,
  upNext,
  complete,
  realNames = [],
  synapseNames = [],
  view,
  stepContent,
  nextLabel,
  nextBlocked,
  onNext,
  peek,
  className,
}: {
  lesson: Lesson;
  track: Track;
  step: Step;
  upNext: UpNext;
  complete: boolean;
  /** Technical View: one chip per Databricks term in the scene (from the lesson's simulation). */
  realNames?: string[];
  /** Synapse lens: the Synapse equivalents of the objects in the scene (from the dictionary map). */
  synapseNames?: string[];
  view: "factory" | "technical";
  /** The step's own content (body, action card, note, facts, log) from the lesson's module. */
  stepContent?: React.ReactNode;
  nextLabel?: string;
  nextBlocked?: string;
  onNext?: () => void;
  /** Small-screen bottom-sheet header (step chip, label, and Next). */
  peek?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const lens = useSynapseLens();
  const count = lesson.steps.length;
  const copyLink = () => void navigator.clipboard?.writeText(window.location.href);

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-4 border border-border-default bg-surface-panel", className)}>
      {peek}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-6">
        <header>
          <div className="flex h-4 items-center justify-between gap-2">
            <p className="truncate type-overline text-text-secondary">{trackOverline(track)}</p>
            <OverflowMenu
              label="Lesson options"
              items={[
                { label: "Restart lesson", onSelect: () => router.push(routes.lesson(lesson.slug, 1), { scroll: false }) },
                { label: "Copy link to this step", onSelect: copyLink },
                { label: "Keyboard shortcuts", onSelect: () => useUiStore.getState().setShortcutsOpen(true) },
                { label: "Settings", onSelect: () => useUiStore.getState().setSettingsOpen(true) },
              ]}
            />
          </div>
          <h1 className="mt-1 type-h2 text-text-primary">{lesson.title}</h1>
          <div className="mt-1 flex min-h-7 items-center justify-between gap-2">
            <p className="type-body-s text-text-secondary">
              Step {step.n} of {count}
            </p>
            <SynapseLensToggle />
          </div>
        </header>
        <hr className="mt-4 border-0 border-t border-border-subtle" />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step.n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={TRANSITION.quick}>
            <div className="mt-4 flex items-center justify-between gap-2">
              <StepKindChip kind={step.kind} />
              {complete && step.kind === "recap" && <Stamp />}
            </div>
            <h2 className="mt-2 type-h3 text-text-primary">
              <RichText text={step.title} />
            </h2>
            {view === "technical" && realNames.length > 0 && (
              <ul className="mt-3 flex max-h-[56px] flex-wrap gap-2 overflow-hidden" aria-label="Real names in this scene">
                {realNames.map((name) => (
                  <li key={name} data-kind={step.kind} className="inline-flex h-6 items-center rounded-1 bg-tone-bg px-2 type-mono-s text-tone">
                    {name}
                  </li>
                ))}
              </ul>
            )}
            {lens && synapseNames.length > 0 && (
              <ul className="mt-2 flex max-h-[56px] flex-wrap items-center gap-2 overflow-hidden" aria-label="Synapse equivalents of the objects in this scene">
                <li className="type-overline text-text-secondary">Synapse</li>
                {synapseNames.map((name) => (
                  <li key={name} className="inline-flex h-6 items-center rounded-1 border border-border-strong px-2 type-mono-s text-text-secondary">
                    {name}
                  </li>
                ))}
              </ul>
            )}
            {stepContent !== undefined ? (
              <div className="mt-5">
                <MigrationSlotContext.Provider value={<MigrationBlocks slug={lesson.slug} n={step.n} kind={step.kind} />}>{stepContent}</MigrationSlotContext.Provider>
              </div>
            ) : (
              <div className="mt-5 type-body-l text-text-primary">
                <NoteCallout kind={step.kind} title="Note">
                  The narrative and simulation for this step arrive when lesson {lesson.code} is built. Steps, views, progress, and
                  navigation already work.
                </NoteCallout>
              </div>
            )}
            {step.kind === "recap" && (
              <UpNextCard className="mt-8" next={upNext.next} related={upNext.related} replayHref={routes.lesson(lesson.slug, 1)} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <footer className="flex h-18 shrink-0 items-center justify-between gap-2 border-t border-border-subtle px-6 max-sm:hidden">
        <PanelNav lesson={lesson} step={step} upNext={upNext} nextLabel={nextLabel} nextBlocked={nextBlocked} onNext={onNext} />
      </footer>
    </div>
  );
}
