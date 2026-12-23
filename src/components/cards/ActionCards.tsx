"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SignalBadge } from "@/components/badges/SignalBadge";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { useSynapseLens } from "@/lib/synapse-lens";
import { lensFor } from "@/content/synapse";
import type { LessonMeta } from "@/types/curriculum";
import { Card } from "./Card";

/* Action cards — Visual Bible 10.1 and screen spec A.6. One per step, on `surface/raised`. */

export interface PredictOption {
  id: string;
  label: string;
}

/**
 * Predict: the question, 2–4 options as 40 px radio rows, and Lock in (disabled until chosen).
 * After lock-in the Reveal appears; the correct option gets a success badge and the learner's
 * choice a neutral "Your answer" tag. No scores and no ✕ (Visual Bible 12.3).
 */
export function PredictCard({
  question,
  options,
  correctId,
  reveal,
  onLockIn,
  className,
}: {
  question: string;
  options: PredictOption[];
  correctId: string;
  reveal: React.ReactNode;
  onLockIn?: (optionId: string) => void;
  className?: string;
}) {
  const name = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  return (
    <Card as="section" aria-label="Predict" data-kind="predict" data-action-card="predict" tabIndex={-1} className={className}>
      <h3 className="type-overline text-tone">Predict</h3>
      <p className="mt-2 type-body font-semibold text-text-primary">{question}</p>
      <fieldset className="mt-3" disabled={locked}>
        <legend className="sr-only">{question}</legend>
        {options.map((option) => (
          <label key={option.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-2 px-1 hover:bg-surface-hover">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={selected === option.id}
              onChange={() => setSelected(option.id)}
              className="size-4 accent-[var(--ink)]"
            />
            <span className="flex-1 type-body text-text-primary">{option.label}</span>
            {locked && option.id === correctId && <SignalBadge signal="success" variant="fill" />}
            {locked && option.id === selected && <span className="type-mono-xs text-text-secondary">Your answer</span>}
          </label>
        ))}
      </fieldset>
      {!locked ? (
        <Button
          variant="primary"
          className="mt-3"
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            setLocked(true);
            onLockIn?.(selected);
          }}
        >
          Lock in
        </Button>
      ) : (
        <div className="mt-4 border-t border-border-subtle pt-3">
          <h4 className="type-overline text-text-secondary">Reveal</h4>
          <div className="mt-1 type-body text-text-primary">{reveal}</div>
        </div>
      )}
    </Card>
  );
}

/** Inspect: a button that opens the Inspect drawer (screen spec A.6). */
export function InspectCard({ label, onOpen, className }: { label: string; onOpen: () => void; className?: string }) {
  return (
    <Card as="section" aria-label="Inspect" data-kind="inspect" className={className}>
      <h3 className="type-overline text-tone">Inspect</h3>
      <Button className="mt-3" onClick={onOpen}>
        {label}
      </Button>
    </Card>
  );
}

export interface RecapChip {
  id: string;
  label: string;
  objectId: string;
  /** The label is not a Databricks name (for example a Synapse limit), so the Synapse lens leaves it alone. */
  keepLabel?: boolean;
}

/**
 * Recap check: chips to drop onto their objects in the scene. A wrong drop sends the chip back
 * with a one-line hint (never hazard stripes); the counter reads "0/6 placed".
 * Placement is owned by the lesson; the card renders the tray and the keyboard pick-up state.
 */
export function RecapCheckCard({
  instruction,
  chips,
  placed,
  pickedUp,
  onPickUp,
  hint,
  disabledReason,
  synapseMatching = false,
  className,
}: {
  instruction: string;
  chips: RecapChip[];
  placed: string[];
  pickedUp?: string | null;
  onPickUp?: (chipId: string | null) => void;
  hint?: string;
  /** Chips can't be placed yet (e.g. "See the whole factory first"). */
  disabledReason?: string;
  /** The lesson supports a Synapse matching mode: with the Synapse annotations on, chips show Synapse names. Off by default. */
  synapseMatching?: boolean;
  className?: string;
}) {
  const lens = useSynapseLens() && synapseMatching;
  return (
    <Card as="section" aria-label="Recap check" data-kind="recap" className={className}>
      <div className="flex items-baseline justify-between">
        <h3 className="type-overline text-tone">Recap</h3>
        <span className="type-mono-s text-text-secondary">
          {placed.length}/{chips.length} placed
        </span>
      </div>
      <p className="mt-2 type-body text-text-primary">{instruction}</p>
      {lens && chips.some((c) => !c.keepLabel && lensFor(c.objectId)) && (
        <p className="mt-1 type-body-s text-text-secondary">Synapse annotations on: each chip is the Synapse name. Drop it on its Databricks counterpart.</p>
      )}
      <ul className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => {
          const isPlaced = placed.includes(chip.id);
          const synapse = lens && !chip.keepLabel ? lensFor(chip.objectId) : undefined;
          return (
            <li key={chip.id}>
              <button
                type="button"
                draggable={!isPlaced && !disabledReason}
                disabled={isPlaced}
                aria-disabled={disabledReason ? true : undefined}
                title={disabledReason}
                aria-pressed={pickedUp === chip.id}
                onClick={() => !disabledReason && onPickUp?.(pickedUp === chip.id ? null : chip.id)}
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/x-recap-chip", chip.id);
                  e.dataTransfer.setData("text/plain", chip.label);
                  e.dataTransfer.effectAllowed = "move";
                  onPickUp?.(chip.id);
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-1 border border-border-default bg-surface-panel px-2 type-label text-text-primary",
                  "hover:bg-surface-hover aria-pressed:ring-2 aria-pressed:ring-focus-ring",
                  isPlaced && "opacity-40",
                  disabledReason && "cursor-not-allowed opacity-60",
                  !isPlaced && !disabledReason && "cursor-grab",
                )}
              >
                <ObjectGlyph id={chip.objectId} size={16} />
                {synapse ? synapse.term : chip.label}
              </button>
            </li>
          );
        })}
      </ul>
      {(hint || disabledReason) && (
        <p className="mt-2 type-body-s text-text-secondary" role="status">
          {hint ?? disabledReason}
        </p>
      )}
    </Card>
  );
}

/**
 * Up next — at the Recap step (Visual Bible 11.4): the next lesson in the track, then the first
 * lesson of the next track, plus up to two related lessons from the coverage matrix.
 */
export function UpNextCard({
  next,
  related,
  replayHref,
  className,
}: {
  next?: LessonMeta;
  related: LessonMeta[];
  replayHref: string;
  className?: string;
}) {
  return (
    <Card as="section" aria-label="Up next" className={className}>
      <h3 className="type-overline text-text-secondary">Up next</h3>
      {next ? (
        <>
          <Link href={routes.lesson(next.slug)} className="mt-3 flex items-center gap-3 rounded-2 hover:bg-surface-hover">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2 bg-surface-sunk text-text-primary">
              <TrackIcon trackId={next.trackId} size={20} />
            </span>
            <span className="flex flex-col">
              <span className="type-body font-semibold text-text-primary">
                {next.code} · {next.title}
              </span>
              <span className="type-body-s text-text-secondary">{next.stepCount} steps</span>
            </span>
          </Link>
          <Link href={routes.lesson(next.slug)} className="mt-3 inline-flex items-center gap-1 type-label text-text-link hover:underline">
            Next lesson: {next.title}
            <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          </Link>
        </>
      ) : (
        <p className="mt-2 type-body text-text-primary">That was the last machine on the campus.</p>
      )}
      {related.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 border-t border-border-subtle pt-3">
          {related.map((lesson) => (
            <li key={lesson.slug}>
              <Link href={routes.lesson(lesson.slug)} className="type-label text-text-link hover:underline">
                Related: {lesson.code} · {lesson.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ButtonLink
        href={replayHref}
        className="mt-4"
        leading={<RotateCcw size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
      >
        Replay this lesson
      </ButtonLink>
    </Card>
  );
}
