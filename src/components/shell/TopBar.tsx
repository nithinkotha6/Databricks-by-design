"use client";

import { Suspense } from "react";
import Link from "next/link";
import { Moon, PanelLeft, Search, Sun } from "lucide-react";
import { parseRoute, routes } from "@/lib/routes";
import { PRODUCT_NAME } from "@/lib/brand";
import { useSearchShortcutLabel } from "@/hooks/use-platform";
import { usePreferencesStore } from "@/stores/preferences";
import { useUiStore } from "@/stores/ui";
import { Mark, Wordmark } from "@/components/brand/Mark";
import { IconButton } from "@/components/ui/IconButton";
import { Kbd } from "@/components/ui/Kbd";
import { ProgressRing } from "@/components/metrics/ProgressRing";
import { Breadcrumb } from "./Breadcrumb";
import { TopBarProgress } from "./TopBarProgress";

const LG = "(min-width: 1280px)";
const XL = "(min-width: 1600px)";
const AUTHOR_URL = "https://github.com/nithinkotha6";
const AUTHOR_HANDLE = "@nithinkotha6";

/** Docked sidebar at lg and up; an overlay below (Visual Bible 4.4). */
function toggleSidebar() {
  const ui = useUiStore.getState();
  if (!window.matchMedia(LG).matches) {
    ui.setOverlaySidebarOpen(!ui.overlaySidebarOpen);
    return;
  }
  const onLesson = parseRoute(window.location.pathname).kind === "lesson";
  const visible = ui.sidebar === "open" || (ui.sidebar === "auto" && (!onLesson || window.matchMedia(XL).matches));
  ui.setSidebar(visible ? "closed" : "open");
}

function toggleTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  usePreferencesStore.getState().setTheme(dark ? "light" : "dark");
}

/**
 * Top bar — screen spec A.3: sidebar toggle, mark and wordmark (home link), breadcrumb, search
 * (⌘K / Ctrl+K), theme toggle (moon in light, sun in dark), progress ring, author link.
 */
export function TopBar() {
  const shortcut = useSearchShortcutLabel();
  const openSearch = () => useUiStore.getState().setSearchOpen(true);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center border-b border-border-default bg-surface-panel px-4 md:px-6 lg:px-8">
      <IconButton icon={PanelLeft} label="Toggle sidebar" onClick={toggleSidebar} />
      <Link href={routes.home()} className="ml-3 flex items-center gap-2 rounded-2" aria-label={`${PRODUCT_NAME} — campus`}>
        <Mark size={24} />
        <Wordmark className="hidden sm:inline" />
      </Link>
      <div className="ml-4 hidden min-w-0 flex-1 md:flex">
        <Suspense fallback={null}>
          <Breadcrumb />
        </Suspense>
      </div>
      <div className="ml-auto flex items-center gap-2 md:ml-4">
        <button
          type="button"
          onClick={openSearch}
          aria-keyshortcuts="Meta+K Control+K"
          className="hidden h-9 w-60 items-center gap-2 rounded-2 border border-border-default bg-surface-sunk px-3 text-left text-text-secondary hover:border-border-strong md:flex"
        >
          <Search size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          <span className="flex-1 truncate type-body-s">Search lessons, objects, terms</span>
          <Kbd>{shortcut}</Kbd>
        </button>
        <IconButton icon={Search} label="Search" className="md:hidden" onClick={openSearch} />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Switch theme"
          title="Switch theme"
          className="inline-flex size-9 items-center justify-center rounded-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary"
        >
          <Moon size={20} strokeWidth={1.75} absoluteStrokeWidth className="dark:hidden" aria-hidden />
          <Sun size={20} strokeWidth={1.75} absoluteStrokeWidth className="hidden dark:block" aria-hidden />
        </button>
        <Suspense fallback={<ProgressRing value={0} max={1} showText={false} label="Progress" />}>
          <TopBarProgress />
        </Suspense>
        <div className="ml-0.5 flex items-center border-l border-border-subtle pl-2.5">
          <a
            href={AUTHOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Designed by ${AUTHOR_HANDLE} on GitHub (opens in a new tab)`}
            className="group flex items-center gap-2 rounded-2 px-1.5 py-1 transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-2 bg-ink text-ink-contrast shadow-e1 motion-safe:transition-transform motion-safe:group-hover:scale-[1.03]">
              <svg viewBox="0 0 16 16" width={16} height={16} fill="currentColor" aria-hidden>
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
            </span>
            <span className="hidden flex-col sm:flex">
              <span className="type-mono-xs text-text-secondary">designed by</span>
              <span className="w-fit rounded-1 bg-[linear-gradient(to_top,var(--surface-selected)_48%,transparent_48%)] px-0.5 font-sans text-[13px] leading-4 font-semibold tracking-[-0.005em] text-text-primary transition-colors group-hover:text-text-brand">
                {AUTHOR_HANDLE}
              </span>
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
