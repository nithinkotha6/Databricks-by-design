"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { IconButton } from "@/components/ui/IconButton";

export interface DrawerTab {
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * Inspect drawer — Visual Bible 10.4, screen spec A.7: rises over the bottom 40% of the scene
 * (resizable 25–80% by its handle), `surface/panel`, `e3`, `radius-4` top corners, a 40 px tab
 * row with the current tab underlined in lava, and the viewer below. Esc closes it. While it is
 * open the scene's ambient motion pauses (the session's `drawerOpen`).
 */
export function InspectDrawer({ title, tabs, className }: { title: string; tabs: DrawerTab[]; className?: string }) {
  const open = useLessonSessionStore((s) => s.drawerOpen);
  const setOpen = useLessonSessionStore((s) => s.setDrawerOpen);
  const reduced = useReducedMotion();
  const [tab, setTab] = useState(tabs[0]?.id);
  const [height, setHeight] = useState(40);
  const [resizing, setResizing] = useState<{ y: number; h: number; box: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={ref}
          role="dialog"
          aria-label={title}
          aria-modal={false}
          initial={reduced ? { opacity: 0 } : { y: "100%" }}
          animate={reduced ? { opacity: 1 } : { y: 0 }}
          exit={reduced ? { opacity: 0 } : { y: "100%" }}
          transition={{ duration: sec(DUR.base), ease: EASE.enter }}
          style={{ height: `${height}%` }}
          className={cn("absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-4 bg-surface-panel shadow-e3", className)}
        >
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize the drawer"
            aria-valuemin={25}
            aria-valuemax={80}
            aria-valuenow={Math.round(height)}
            tabIndex={0}
            className="flex h-4 shrink-0 cursor-ns-resize touch-none items-center justify-center"
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") setHeight((h) => Math.min(80, h + 5));
              if (e.key === "ArrowDown") setHeight((h) => Math.max(25, h - 5));
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const box = ref.current?.parentElement?.getBoundingClientRect().height ?? 1;
              setResizing({ y: e.clientY, h: height, box });
            }}
            onPointerMove={(e) => {
              if (!resizing) return;
              const dy = ((resizing.y - e.clientY) / resizing.box) * 100;
              setHeight(Math.min(80, Math.max(25, resizing.h + dy)));
            }}
            onPointerUp={() => setResizing(null)}
          >
            <span className="h-1.5 w-10 rounded-full bg-border-strong" aria-hidden />
          </div>
          <div className="flex h-10 shrink-0 items-end justify-between border-b border-border-subtle px-4">
            <div role="tablist" aria-label={title} className="flex gap-4">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`${id}-${t.id}`}
                  aria-selected={t.id === current?.id}
                  aria-controls={`${id}-panel`}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "relative h-10 type-label",
                    t.id === current?.id ? "font-semibold text-text-primary" : "text-text-secondary hover:text-text-primary",
                  )}
                >
                  {t.label}
                  {t.id === current?.id && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-lava-500" aria-hidden />}
                </button>
              ))}
            </div>
            <IconButton icon={X} label="Close the drawer" className="mb-1 text-text-primary" onClick={() => setOpen(false)} />
          </div>
          <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${current?.id}`} className="min-h-0 flex-1 overflow-auto p-4">
            {current?.content}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
