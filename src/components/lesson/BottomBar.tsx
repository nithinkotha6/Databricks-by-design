"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, StepBack, StepForward } from "lucide-react";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { STEP_KINDS, iconStroke } from "@/lib/step-kinds";
import { beatStartsOf, useLessonSessionStore } from "@/stores/lesson-session";
import { IconButton } from "@/components/ui/IconButton";
import { Dialog } from "@/components/ui/Dialog";
import { RichText } from "@/components/ui/RichText";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { StepKindIcon } from "@/components/icons/StepKindIcon";
import type { Lesson } from "@/types/curriculum";

/**
 * Transport — screen spec A.5: step back, play / pause, step forward, speed, reset. Disabled
 * (40%) when the step has no timeline or while a Predict is unanswered.
 */
export function Transport({ className }: { className?: string }) {
  const timeline = useLessonSessionStore((s) => s.timeline);
  const playback = useLessonSessionStore((s) => s.playback);
  const speed = useLessonSessionStore((s) => s.speed);
  const predictPending = useLessonSessionStore((s) => s.predictPending);
  const session = useLessonSessionStore.getState;
  const disabled = !timeline || predictPending;
  const playing = playback === "playing";
  const reason = predictPending ? "Lock in an answer first" : !timeline ? "This step has no simulation yet" : undefined;

  return (
    <div role="group" aria-label="Playback" className={cn("flex items-center gap-1", className)} title={reason}>
      <IconButton icon={StepBack} label="Step back" className="text-text-primary" disabled={disabled} onClick={() => session().stepBeat(-1)} />
      <IconButton
        icon={playing ? Pause : Play}
        label={playing ? "Pause" : "Play"}
        aria-keyshortcuts="Space"
        className="text-text-primary"
        disabled={disabled}
        onClick={() => session().togglePlay()}
      />
      <IconButton icon={StepForward} label="Step forward" className="text-text-primary" disabled={disabled} onClick={() => session().stepBeat(1)} />
      <button
        type="button"
        aria-label={`Speed ${speed}×`}
        disabled={disabled}
        onClick={() => session().cycleSpeed()}
        className="h-9 w-12 rounded-2 type-mono-s text-text-primary hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40"
      >
        {speed}×
      </button>
      <IconButton
        icon={RotateCcw}
        label="Reset the step"
        aria-keyshortcuts="R"
        className="text-text-primary"
        disabled={disabled}
        onClick={() => session().reset()}
      />
    </div>
  );
}

type SegmentState = "visited" | "current" | "upcoming";

/** An element's content width, kept current with a ResizeObserver (null until measured). */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function StepThumbnail() {
  return (
    <span
      className="block h-25 w-40 rounded-2 border border-border-subtle bg-bg-scene"
      style={{
        backgroundImage:
          "linear-gradient(26.57deg, transparent calc(50% - 0.5px), var(--scene-grid) 50%, transparent calc(50% + 0.5px)), linear-gradient(-26.57deg, transparent calc(50% - 0.5px), var(--scene-grid) 50%, transparent calc(50% + 0.5px))",
        backgroundSize: "32px 16px",
      }}
      aria-hidden
    />
  );
}

/**
 * Lesson stepper — Visual Bible 11.7 and screen spec A.5: one segment per step with its glyph
 * ring, label, optional sim time, and a progress line; the current step's line widens into a
 * scrubber with beat ticks and a playhead. Nothing is ever locked.
 */
export function LessonStepper({
  lesson,
  current,
  visited,
  glyphs,
  simTimes,
  rewindBefore = [],
  className,
}: {
  lesson: Lesson;
  current: number;
  visited: number[];
  /** Per-step object glyphs (dictionary IDs) for lessons that declare them; step-kind icons otherwise. */
  glyphs?: string[];
  /** Per-step sim times for lessons with a sim clock. */
  simTimes?: string[];
  /** Steps preceded by a ⟲ rewind notch. */
  rewindBefore?: number[];
  className?: string;
}) {
  const timeline = useLessonSessionStore((s) => s.timeline);
  const progress = useLessonSessionStore((s) => s.progress);
  const predictPending = useLessonSessionStore((s) => s.predictPending);
  const count = lesson.steps.length;
  const starts = timeline ? beatStartsOf(timeline) : [];
  // Sim times hide together when the narrowest segment can't fit the longest one (mono-xs ≈ 6.6 px a character).
  const [navRef, width] = useElementWidth<HTMLElement>();
  const longest = Math.max(0, ...(simTimes ?? []).map((s) => s.length));
  const showTimes = width === null || (width - rewindBefore.length * 15) / count >= longest * 6.6 + 8;

  return (
    <nav ref={navRef} aria-label="Lesson steps" className={cn("min-w-0", className)}>
      <ol className="flex h-20">
        {lesson.steps.map((step, i) => {
          const state: SegmentState = step.n === current ? "current" : visited.includes(step.n) ? "visited" : "upcoming";
          const alignEnd = i >= count - 2;
          return (
            <li key={step.n} className="relative flex min-w-0 flex-1">
              {rewindBefore.includes(step.n) && (
                <span className="flex w-[15px] shrink-0 justify-center pt-[14px] text-text-secondary" aria-label="Rewind">
                  <RotateCcw size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
                </span>
              )}
              <div className="relative flex min-w-0 flex-1">
              {state === "current" && (
                <Scrubber progress={progress} starts={starts} disabled={!timeline || predictPending} beats={timeline?.beats ?? []} />
              )}
              <Link
                href={routes.lesson(lesson.slug, step.n)}
                scroll={false}
                aria-current={state === "current" ? "step" : undefined}
                aria-label={`Step ${step.n} of ${count}, ${step.label}${state === "visited" ? ", visited" : ""}`}
                className="group relative flex min-w-0 flex-1 flex-col items-center pt-2 outline-offset-[-2px]"
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full",
                    state === "visited" && "bg-progress-fill text-oat-0",
                    state === "current" && "border-2 border-lava-500 text-text-primary",
                    state === "upcoming" && "border border-border-strong text-text-secondary",
                  )}
                >
                  {state === "visited" ? (
                    <Check size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden />
                  ) : glyphs?.[i] ? (
                    <ObjectGlyph id={glyphs[i]} size={16} />
                  ) : (
                    <StepKindIcon kind={step.kind} size={16} />
                  )}
                </span>
                <span
                  className={cn(
                    "relative mt-1 h-4 max-w-full truncate px-0.5 type-label",
                    state === "current" ? "font-semibold text-text-primary" : state === "visited" ? "text-text-primary" : "text-text-secondary",
                  )}
                >
                  {step.label}
                  {state === "current" && <span className="absolute inset-x-0.5 -bottom-[3px] h-0.5 bg-lava-500" aria-hidden />}
                </span>
                <span className={cn("mt-1 h-3.5 whitespace-nowrap type-mono-xs max-sm:hidden", !showTimes && "invisible", state === "current" ? "text-text-primary" : "text-text-secondary")}>
                  {simTimes?.[i] ?? ""}
                </span>

                {/* Progress line (the current step's scrubber sits outside the link, below) */}
                {state !== "current" && (
                  <span
                    className={cn("absolute inset-x-0.5 bottom-1 h-0.5", state === "visited" ? "bg-progress-fill" : "bg-progress-track")}
                    aria-hidden
                  />
                )}

                {/* Hover: end-state thumbnail plus the step title */}
                <span
                  role="presentation"
                  className={cn(
                    "pointer-events-none absolute bottom-full z-30 mb-2 w-44 rounded-3 bg-surface-raised p-2 text-left opacity-0 shadow-e2",
                    "transition-opacity duration-160 ease-standard group-hover:opacity-100 group-focus-visible:opacity-100",
                    alignEnd ? "right-0" : i === 0 ? "left-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  <StepThumbnail />
                  <span className="mt-2 block type-overline text-text-secondary">
                    Step {step.n} · {STEP_KINDS[step.kind].label}
                  </span>
                  <RichText text={step.title} className="mt-0.5 line-clamp-2 block type-body-s text-text-primary" />
                </span>
              </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * The current step's scrubber (screen spec A.5): a 4 px line with 1 × 6 px beat ticks and a
 * 10 px lava playhead. Click or drag to scrub; ← / → step between beats when focused.
 */
function Scrubber({ progress, starts, beats, disabled }: { progress: number; starts: number[]; beats: string[]; disabled: boolean }) {
  const seekTo = (el: HTMLElement, clientX: number) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0) useLessonSessionStore.getState().seek((clientX - r.left) / r.width);
  };
  const beat = starts.reduce((b, s, k) => (s <= progress + 1e-6 ? k : b), -1);
  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Step timeline"
      aria-disabled={disabled || undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={beat >= 0 && beats[beat] ? `${beats[beat]}, ${Math.round(progress * 100)}%` : `${Math.round(progress * 100)}%`}
      className={cn("absolute inset-x-0.5 bottom-0 z-10 h-3 touch-none outline-offset-0", disabled ? "pointer-events-none" : "cursor-pointer")}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        seekTo(e.currentTarget, e.clientX);
      }}
      onPointerMove={(e) => {
        if (!disabled && e.currentTarget.hasPointerCapture(e.pointerId)) seekTo(e.currentTarget, e.clientX);
      }}
      onKeyDown={(e) => {
        if (disabled || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        useLessonSessionStore.getState().stepBeat(e.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <span className="absolute inset-x-0 bottom-[3px] h-1 rounded-full bg-progress-track" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-progress-fill" style={{ width: `${progress * 100}%` }} />
        {starts.map((s, b) => (
          <span key={b} className="absolute -top-px h-1.5 w-px bg-border-strong" style={{ left: `${s * 100}%` }} />
        ))}
        <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lava-600" style={{ left: `${progress * 100}%` }} />
      </span>
    </div>
  );
}

/**
 * Below 900 px the stepper collapses to "4/9 · Label" with prev and next (Visual Bible 11.7);
 * tapping the label opens a sheet listing every step.
 */
export function CompactStepper({ lesson, current, visited, className }: { lesson: Lesson; current: number; visited: number[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const count = lesson.steps.length;
  const step = lesson.steps[current - 1];
  const nav = (n: number, label: string, Icon: typeof ChevronLeft) =>
    n >= 1 && n <= count ? (
      <Link href={routes.lesson(lesson.slug, n)} scroll={false} aria-label={label} className="flex size-9 items-center justify-center rounded-2 text-text-primary hover:bg-surface-hover">
        <Icon size={20} strokeWidth={iconStroke(20)} absoluteStrokeWidth aria-hidden />
      </Link>
    ) : (
      <span className="flex size-9 items-center justify-center text-text-disabled" aria-hidden>
        <Icon size={20} strokeWidth={iconStroke(20)} absoluteStrokeWidth />
      </span>
    );

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      {nav(current - 1, "Previous step", ChevronLeft)}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-2 px-2 hover:bg-surface-hover"
        aria-haspopup="dialog"
      >
        <span className="type-mono-s text-text-secondary">
          {current}/{count}
        </span>
        <span className="truncate type-label font-semibold text-text-primary">· {step.label}</span>
      </button>
      {nav(current + 1, "Next step", ChevronRight)}
      <Dialog open={open} onClose={() => setOpen(false)} title={`${lesson.title}: steps`} placement="sheet">
        <ol className="p-2">
          {lesson.steps.map((s) => {
            const isCurrent = s.n === current;
            const isVisited = visited.includes(s.n);
            return (
              <li key={s.n}>
                <Link
                  href={routes.lesson(lesson.slug, s.n)}
                  scroll={false}
                  onClick={() => setOpen(false)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn("flex min-h-11 items-center gap-3 rounded-2 px-3", isCurrent ? "bg-surface-selected" : "hover:bg-surface-hover")}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full",
                      isCurrent ? "border-2 border-lava-500" : isVisited ? "bg-progress-fill text-oat-0" : "border border-border-strong text-text-secondary",
                    )}
                  >
                    {isVisited && !isCurrent ? <Check size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden /> : <StepKindIcon kind={s.kind} size={16} />}
                  </span>
                  <span className="w-6 type-mono-s text-text-secondary">{s.n}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block type-label text-text-secondary">{s.label}</span>
                    <RichText text={s.title} className="block truncate type-body-s text-text-primary" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Dialog>
    </div>
  );
}
