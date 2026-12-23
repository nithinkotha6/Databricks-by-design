"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";
import { TRANSITION } from "@/lib/tokens/motion";
import { SignalGlyph, type Signal } from "@/components/badges/SignalBadge";

/**
 * Factory log — Visual Bible 10.3: an activity feed generated from simulation events. Each row:
 * a `mono-s` sim time, a 16 px signal glyph in its signal color, and one sentence. It records
 * what the machine did; it never paraphrases the narrative. Shows the last three, newest last.
 */
export interface FactoryEvent {
  id: string;
  time: string;
  signal: Signal | "hold";
  text: string;
}

export function FactoryLog({ events, className }: { events: FactoryEvent[]; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  if (!events.length) return null;
  const shown = expanded ? events : events.slice(-3);

  return (
    <section aria-label="Factory log" className={className}>
      <div className="flex items-center justify-between">
        <h3 className="type-overline text-text-secondary">Factory log</h3>
        {events.length > 3 && (
          <button type="button" className="type-label text-text-link hover:underline" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Show latest" : `Show all (${events.length})`}
          </button>
        )}
      </div>
      <ol className="mt-3 flex flex-col gap-1.5" aria-live="polite">
        <AnimatePresence initial={false}>
          {shown.map((event) => (
            <motion.li
              key={event.id}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.quick}
              className="grid grid-cols-[72px_16px_1fr] items-start gap-2"
            >
              <span className="type-mono-s leading-5 text-text-secondary">{event.time}</span>
              <span
                data-signal={event.signal === "hold" ? undefined : event.signal}
                className={cn("mt-0.5", event.signal === "hold" ? "text-text-secondary" : "text-tone")}
              >
                <SignalGlyph signal={event.signal} />
              </span>
              <span className="type-body-s text-text-primary">{event.text}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
