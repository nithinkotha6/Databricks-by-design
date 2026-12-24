"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, BookOpen, ChevronDown, Compass, Keyboard, Map as MapIcon, Settings } from "lucide-react";
import { cn } from "@/lib/cn";
import { routes, type RouteContext } from "@/lib/routes";
import { getLessonMeta, lessonsOfTrack, sidebarLabel, TRACKS } from "@/content/catalog";
import { lessonProgressLabel, lessonStatus, trackCompletion, visitedCount } from "@/lib/progress";
import { useCompletion } from "@/lib/completion/useCompletion";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";
import { useRoute } from "@/hooks/use-route";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { StatusRing } from "@/components/metrics/ProgressRing";
import type { Track } from "@/types/curriculum";

const closeOverlay = () => useUiStore.getState().setOverlaySidebarOpen(false);

function TrackGroup({
  track,
  expanded,
  onToggle,
  route,
}: {
  track: Track;
  expanded: boolean;
  onToggle: () => void;
  route: RouteContext;
}) {
  const lessons = useProgressStore((s) => s.lessons);
  const done = trackCompletion(lessons, track.id);
  const listId = `sidebar-track-${track.id}`;
  return (
    <li>
      <div className="flex items-center gap-1 pr-2">
        <Link
          href={routes.track(track.id)}
          onClick={closeOverlay}
          className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-2 px-2 text-text-primary hover:bg-surface-hover"
        >
          <TrackIcon trackId={track.id} size={16} className="shrink-0 text-text-secondary" />
          <span className="truncate type-label">{sidebarLabel(track)}</span>
          <span className="ml-auto type-mono-xs text-text-secondary" aria-label={`${done.complete} of ${done.total} lessons complete`}>
            {done.complete}/{done.total}
          </span>
        </Link>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${sidebarLabel(track)}`}
          onClick={onToggle}
          className="flex size-7 shrink-0 items-center justify-center rounded-2 text-text-secondary hover:bg-surface-hover"
        >
          <ChevronDown size={16} strokeWidth={1.5} absoluteStrokeWidth className={cn("transition-transform duration-160", expanded && "rotate-180")} />
        </button>
      </div>
      {expanded && (
        <ol id={listId} className="mt-0.5 mb-2 flex flex-col">
          {lessonsOfTrack(track.id).map((lesson) => {
            const progress = lessons[lesson.slug];
            const current = route.kind === "lesson" && route.slug === lesson.slug;
            return (
              <li key={lesson.slug}>
                <Link
                  href={routes.lesson(lesson.slug, progress && !progress.completedAt ? progress.lastStep : 1)}
                  onClick={closeOverlay}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-10 items-center gap-2 py-1.5 pr-3 pl-8 hover:bg-surface-hover",
                    current && "bg-surface-selected hover:bg-surface-selected",
                  )}
                >
                  {current && <span className="absolute inset-y-0 left-0 w-[3px] bg-surface-selected-bar" aria-hidden />}
                  <span className="w-9 shrink-0 type-mono-xs text-text-secondary">{lesson.code}</span>
                  <span className={cn("min-w-0 flex-1 type-body-s text-text-primary", current && "font-semibold")}>{lesson.title}</span>
                  <StatusRing
                    status={lessonStatus(progress)}
                    visited={visitedCount(progress)}
                    total={lesson.stepCount}
                    size={16}
                    label={lessonProgressLabel(lesson, progress)}
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </li>
  );
}

function SidebarContent({ route }: { route: RouteContext }) {
  const currentTrackId =
    route.kind === "lesson" ? getLessonMeta(route.slug)?.trackId : route.kind === "track" ? route.trackId : undefined;
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isExpanded = (id: string) => toggled[id] ?? id === currentTrackId;
  const toggle = (id: string) => setToggled((t) => ({ ...t, [id]: !isExpanded(id) }));
  const current = TRACKS.find((t) => t.id === currentTrackId);
  const others = TRACKS.filter((t) => t.id !== currentTrackId);
  const completionState = useCompletion().state;
  const pathname = usePathname().replace(/\/+$/, "");
  const onStart = pathname === routes.start();
  const onCompletion = pathname === routes.completion();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <nav aria-label="Campus" className="border-b border-border-subtle p-2">
        <Link
          href={routes.start()}
          onClick={closeOverlay}
          aria-current={onStart ? "page" : undefined}
          className="flex h-9 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover aria-[current=page]:bg-surface-sunk"
        >
          <Compass size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
          Start here
        </Link>
        <Link
          href={routes.home()}
          onClick={closeOverlay}
          aria-current={route.kind === "home" ? "page" : undefined}
          className="flex h-9 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover aria-[current=page]:bg-surface-sunk"
        >
          <MapIcon size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
          Course Map
        </Link>
        <Link
          href={routes.guide()}
          onClick={closeOverlay}
          aria-current={route.kind === "guide" ? "page" : undefined}
          className="flex h-9 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover aria-[current=page]:bg-surface-sunk"
        >
          <BookOpen size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
          Reference Guide
        </Link>
        {completionState !== "locked" && (
          <Link
            href={routes.completion()}
            onClick={closeOverlay}
            aria-current={onCompletion ? "page" : undefined}
            className="flex h-9 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover aria-[current=page]:bg-surface-sunk"
          >
            <BadgeCheck size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
            Completion record
          </Link>
        )}
      </nav>
      <nav aria-label="Curriculum" className="min-h-0 flex-1 overflow-y-auto py-3">
        {current && (
          <>
            <h2 className="px-4 pb-1 type-overline text-text-secondary">This track</h2>
            <ul className="pl-2">
              <TrackGroup track={current} route={route} expanded={isExpanded(current.id)} onToggle={() => toggle(current.id)} />
            </ul>
          </>
        )}
        <h2 className={cn("px-4 pb-1 type-overline text-text-secondary", current && "mt-3")}>{current ? "Other tracks" : "Tracks"}</h2>
        <ul className="pl-2">
          {others.map((track) => (
            <TrackGroup key={track.id} track={track} route={route} expanded={isExpanded(track.id)} onToggle={() => toggle(track.id)} />
          ))}
        </ul>
      </nav>
      <div className="flex gap-1 border-t border-border-subtle p-2">
        <button
          type="button"
          onClick={() => useUiStore.getState().setSettingsOpen(true)}
          className="flex h-9 flex-1 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover"
        >
          <Settings size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
          Settings
        </button>
        <button
          type="button"
          onClick={() => useUiStore.getState().setShortcutsOpen(true)}
          className="flex h-9 flex-1 items-center gap-2 rounded-2 px-2 type-label text-text-primary hover:bg-surface-hover"
        >
          <Keyboard size={16} strokeWidth={1.5} absoluteStrokeWidth className="text-text-secondary" aria-hidden />
          Shortcuts
        </button>
      </div>
    </div>
  );
}

/**
 * Sidebar frame — Visual Bible 4.4 and 11.4. 280 px; in "auto" it is collapsed on lesson
 * screens below xl and docked elsewhere at lg; below lg it opens as an overlay with a scrim.
 */
export function SidebarFrame({ route }: { route: RouteContext }) {
  const mode = useUiStore((s) => s.sidebar);
  const overlayOpen = useUiStore((s) => s.overlaySidebarOpen);
  const onLesson = route.kind === "lesson";
  const docked = mode === "closed" ? "hidden" : mode === "open" || !onLesson ? "hidden lg:flex" : "hidden xl:flex";

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeOverlay();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlayOpen]);

  return (
    <>
      <aside
        aria-label="Course navigation"
        className={cn(docked, "sticky top-14 h-[calc(100dvh-56px)] w-[280px] shrink-0 flex-col border-r border-border-default bg-surface-panel")}
      >
        <SidebarContent route={route} />
      </aside>
      {overlayOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-scrim" onClick={closeOverlay} aria-hidden />
          <aside aria-label="Course navigation" className="relative flex h-full w-[280px] max-w-[85vw] flex-col bg-surface-panel shadow-e3">
            <SidebarContent route={route} />
          </aside>
        </div>
      )}
    </>
  );
}

export function Sidebar() {
  const route = useRoute();
  return <SidebarFrame route={route} />;
}
