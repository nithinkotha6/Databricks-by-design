"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, List, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { SegmentedControl, type SegmentOption } from "@/components/ui/SegmentedControl";
import { useSynapseLens } from "@/lib/synapse-lens";
import { lensFor } from "@/content/synapse";

/* Scene overlays — Visual Bible 9.2 and screen spec A.4. They float in the viewport's corners
   on `surface/raised` with a 1 px `border/default` edge, `radius-3`, and `e1`. */

const overlay = "rounded-3 border border-border-default bg-surface-raised shadow-e1";

/** Zone sign (`zone-sign`): building name in `sign-l`, lesson slug in `mono-s`. 160–240 wide. */
export function ZoneSign({ zone, slug, className }: { zone: string; slug: string; className?: string }) {
  return (
    <div className={cn(overlay, "flex h-14 max-w-60 min-w-40 flex-col justify-center px-3 py-2", className)}>
      <span className="truncate type-sign-l text-text-primary">{zone}</span>
      <span className="truncate type-mono-s text-text-secondary">{slug}</span>
    </div>
  );
}

/** Sim clock (`sim-clock`): `mono-m`; a timed operation adds a second pill (⏱ 00:05). */
export function SimClock({ time, timer, className }: { time: string; timer?: string; className?: string }) {
  return (
    <div className={cn("flex gap-2", className)} role="timer" aria-label={`Simulation time ${time}`}>
      <span className={cn(overlay, "flex h-8 items-center px-3 py-1.5 type-mono-m text-text-primary")}>{time}</span>
      {timer && <span className={cn(overlay, "flex h-8 items-center px-3 py-1.5 type-mono-m text-text-primary")}>⏱ {timer}</span>}
    </div>
  );
}

export interface LegendItem {
  objectId: string;
  factoryName: string;
  realName: string;
}

/**
 * Legend — collapsed pill "Legend · N" (136 wide); expanded, a 280-wide card growing upward
 * (at most 640 tall) with one 28 px row per focal object type and a collapsed "Also in view" group.
 */
export function Legend({ focal, context = [], className }: { focal: LegendItem[]; context?: LegendItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const lens = useSynapseLens();
  if (!focal.length) return null;
  const row = (item: LegendItem) => {
    const synapse = lens ? lensFor(item.objectId) : undefined;
    return (
      <li key={item.objectId} className="grid min-h-7 grid-cols-[16px_auto_1fr] items-center gap-x-2">
        <ObjectGlyph id={item.objectId} size={16} className="text-text-primary" />
        <span className="type-label text-text-primary">{item.factoryName}</span>
        <span className="truncate text-right type-mono-s text-text-secondary">{item.realName}</span>
        {synapse && (
          <span className="col-span-2 col-start-2 -mt-0.5 pb-1 type-mono-s text-text-secondary">
            Synapse: {synapse.term} · {synapse.parity}
          </span>
        )}
      </li>
    );
  };
  return (
    <div className={cn("flex flex-col-reverse items-start gap-2", className)} style={open ? { zIndex: 30 } : undefined}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(overlay, "flex h-9 w-34 items-center gap-2 px-3 type-label text-text-primary hover:bg-surface-hover")}
      >
        <List size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        Legend · {focal.length}
      </button>
      {open && (
        <div className={cn(overlay, "max-h-160 w-70 overflow-y-auto p-2")}>
          <ul className="flex flex-col">{focal.map(row)}</ul>
          {context.length > 0 && (
            <div className="mt-1 border-t border-border-subtle pt-1">
              <button
                type="button"
                aria-expanded={contextOpen}
                onClick={() => setContextOpen((v) => !v)}
                className="flex h-7 w-full items-center justify-between type-overline text-text-secondary"
              >
                Also in view · {context.length}
                <ChevronDown size={16} strokeWidth={1.5} absoluteStrokeWidth className={cn(contextOpen && "rotate-180")} aria-hidden />
              </button>
              {contextOpen && <ul className="flex flex-col">{context.map(row)}</ul>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Control panel — 256 wide, "CONTROLS" header, rows 232 wide with 8 px gaps, at most four controls. */
export function ControlPanel({ children, className, docked = false }: { children: React.ReactNode; className?: string; docked?: boolean }) {
  return (
    <section aria-label="Controls" className={cn(docked ? "px-4 py-3" : cn(overlay, "w-64 p-3"), className)}>
      <h3 className="type-overline text-text-secondary">Controls</h3>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </section>
  );
}

const XS = "(max-width: 599.98px)";
const subscribeXs = (onChange: () => void) => {
  const media = window.matchMedia(XS);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** The bottom sheet's control slot, provided by the lesson frame. */
export const SheetControlsContext = createContext<HTMLElement | null>(null);

/**
 * The scene's control panel: in the viewport's bottom-right corner; at `xs` it moves into the
 * bottom sheet, under the peek row (Visual Bible 9.2 row 15), so it never covers the scene.
 */
export function SceneControls({ children, className }: { children: React.ReactNode; className?: string }) {
  const slot = useContext(SheetControlsContext);
  const xs = useSyncExternalStore(subscribeXs, () => window.matchMedia(XS).matches, () => false);
  if (xs && slot) return createPortal(<ControlPanel docked>{children}</ControlPanel>, slot);
  return <ControlPanel className={cn("absolute right-4 bottom-4 z-10", className)}>{children}</ControlPanel>;
}

/** Segmented row (52 high): `overline` label, then a 32 px segmented control. What-ifs name both settings. */
export function ControlSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex h-13 flex-col gap-1">
      <span className="type-overline text-text-secondary">{label}</span>
      <SegmentedControl label={label} options={options} value={value} onChange={onChange} height={32} className="w-full" />
    </div>
  );
}

/** Tray row (64 high): `overline` label and a 44 px sunk well holding 32 px draggable items. */
export function ControlTray({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex h-16 flex-col gap-1">
      <span className="type-overline text-text-secondary">{label}</span>
      <div className="flex h-11 items-center gap-2 rounded-2 bg-surface-sunk px-1.5">{children}</div>
    </div>
  );
}

/** "▷ Show me" — plays the step's hands-on task for the learner (Visual Bible 9.2 row 18). */
export function ShowMeLink({ onClick, children = "Show me" }: { onClick: () => void; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-5 items-center gap-1 type-label text-text-link hover:underline">
      <Play size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
      {children}
    </button>
  );
}
