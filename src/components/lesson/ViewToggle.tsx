"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE, REDUCED, DUR, sec } from "@/lib/tokens/motion";
import { usePreferencesStore, type ViewMode } from "@/stores/preferences";
import { useUiStore } from "@/stores/ui";
import { useHasHydrated } from "@/stores/hydration";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

const COACH_ID = "view-toggle";

/** Switches Factory ↔ Technical (Visual Bible 3.2): persists, sweeps, and announces. Keyboard `T`. */
export function switchView(to?: ViewMode) {
  const prefs = usePreferencesStore.getState();
  const next = to ?? (prefs.view === "factory" ? "technical" : "factory");
  if (next === prefs.view) return;
  prefs.setView(next);
  prefs.markCoachMarkSeen(COACH_ID);
  const ui = useUiStore.getState();
  ui.startSweep(next);
  ui.announce(next === "technical" ? "Technical View: real Azure Databricks names" : "Factory View");
}

/** View toggle — screen spec A.4: 196 × 36, two 97 px segments, top center of the scene. */
export function ViewToggle({ className }: { className?: string }) {
  const view = usePreferencesStore((s) => s.view);
  return (
    <SegmentedControl<ViewMode>
      label="Scene view"
      value={view}
      onChange={(v) => switchView(v)}
      segmentWidth={97}
      className={className}
      options={[
        { value: "factory", label: "Factory" },
        { value: "technical", label: "Technical" },
      ]}
    />
  );
}

/**
 * X-ray sweep (`xray-sweep`) — Visual Bible 7.8: a 2 px ink line with a 24 px soft trail crosses
 * the scene west → east into Technical View and east → west back (`dur-sweep`). Nothing moves or
 * changes state. Reduced motion: a 120 ms crossfade.
 */
export function XraySweep() {
  const sweep = useUiStore((s) => s.sweep);
  const endSweep = useUiStore((s) => s.endSweep);
  const reduced = useReducedMotion();
  if (!sweep) return null;
  const east = sweep.to === "technical";

  if (reduced) {
    return (
      <motion.div
        key={sweep.id}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 bg-ink"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.08, 0] }}
        transition={{ duration: sec(REDUCED.sweepCrossfade) }}
        onAnimationComplete={endSweep}
      />
    );
  }
  return (
    <motion.div
      key={sweep.id}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10"
      initial={{ x: east ? "-100%" : "100%" }}
      animate={{ x: "0%" }}
      transition={{ duration: sec(DUR.sweep), ease: EASE.standard }}
      onAnimationComplete={endSweep}
    >
      <div
        className="absolute inset-y-0 w-[26px]"
        style={
          east
            ? { right: 0, background: "linear-gradient(to right, transparent, color-mix(in srgb, var(--ink) 16%, transparent) 92%, var(--ink) 92%)" }
            : { left: 0, background: "linear-gradient(to left, transparent, color-mix(in srgb, var(--ink) 16%, transparent) 92%, var(--ink) 92%)" }
        }
      />
    </motion.div>
  );
}

/**
 * Coach mark — Visual Bible 11.4 and screen spec A.7: an ink bubble ("Flip me anytime") pointing
 * at the view toggle. Shows once per learner and dismisses on any input.
 */
export function ViewToggleCoachMark() {
  const hydrated = useHasHydrated();
  const seen = usePreferencesStore((s) => !!s.coachMarksSeen[COACH_ID]);
  const markSeen = usePreferencesStore((s) => s.markCoachMarkSeen);
  const show = hydrated && !seen;

  useEffect(() => {
    if (!show) return;
    const dismiss = () => markSeen(COACH_ID);
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    const timer = window.setTimeout(() => events.forEach((e) => window.addEventListener(e, dismiss, { once: true, passive: true })), 400);
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, dismiss));
    };
  }, [show, markSeen]);

  if (!show) return null;
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: sec(DUR.base), ease: EASE.enter, delay: 0.6 }}
      className="pointer-events-none absolute top-full left-1/2 z-20 mt-2 -translate-x-1/2"
    >
      <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-ink" aria-hidden />
      <span className="relative block rounded-2 bg-ink px-3 py-2 type-body-s font-semibold whitespace-nowrap text-ink-contrast">Flip me anytime</span>
    </motion.div>
  );
}
