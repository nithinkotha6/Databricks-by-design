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
 * (⌘K / Ctrl+K), theme toggle (moon in light, sun in dark), progress ring.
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
      </div>
    </header>
  );
}
