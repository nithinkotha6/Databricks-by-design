"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Small-screen panel — Visual Bible 10.5: below 600 px the teaching panel becomes a bottom
 * sheet with three snap points (Peek 96 px · Half · Full). The scene stays visible above it at
 * Peek and Half. From 600 px up the sheet is an ordinary block in the layout.
 */
type Snap = "peek" | "half" | "full";
const ORDER: Snap[] = ["peek", "half", "full"];
const HEIGHT: Record<Snap, string> = {
  peek: "96px",
  half: "50dvh",
  full: "calc(100dvh - 56px)",
};

export function PanelSheet({ children, className }: { children: React.ReactNode; className?: string }) {
  const [snap, setSnap] = useState<Snap>("peek");
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const cycle = () => setSnap((s) => ORDER[(ORDER.indexOf(s) + 1) % ORDER.length]);

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, moved: false };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const start = drag.current;
    drag.current = null;
    if (!start) return;
    const dy = e.clientY - start.y;
    if (Math.abs(dy) < 8) return cycle();
    const i = ORDER.indexOf(snap) + (dy < 0 ? 1 : -1);
    setSnap(ORDER[Math.max(0, Math.min(ORDER.length - 1, i))]);
  };

  return (
    <div
      data-snap={snap}
      style={{ "--sheet-h": HEIGHT[snap] } as React.CSSProperties}
      className={cn(
        "min-h-0",
        "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-20 max-sm:h-(--sheet-h) max-sm:transition-[height] max-sm:duration-240 max-sm:ease-standard",
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Panel: ${snap}. Tap to resize`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), cycle())}
        className="absolute top-0 left-1/2 z-10 hidden h-4 w-16 -translate-x-1/2 touch-none items-center justify-center max-sm:flex"
      >
        <span className="h-1.5 w-10 rounded-full bg-border-strong" aria-hidden />
      </button>
      {children}
    </div>
  );
}
