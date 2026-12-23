"use client";

import { PARTS, tracksOfPart } from "@/content/catalog";
import { TrackRow } from "@/components/cards/TrackRow";

/**
 * List view — Visual Bible 11.2: an Algo Lab-style index grouped by part. Each track row shows
 * its icon, number, name, difficulty, lessons, and a progress ring; its lessons expand beneath.
 */
export function TrackIndex({ className }: { className?: string }) {
  return (
    <div className={className}>
      {PARTS.map((part) => (
        <section key={part.id} aria-labelledby={`part-${part.id}`} className="mt-8 first:mt-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 id={`part-${part.id}`} className="type-overline text-text-secondary">
              Part {part.id} · {part.name}
            </h3>
            <p className="type-body-s text-text-secondary">{part.summary}</p>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {tracksOfPart(part).map((track) => (
              <TrackRow key={track.id} track={track} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
