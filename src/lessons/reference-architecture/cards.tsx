"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { useTechnical } from "@/sim/context";
import type { LessonLink } from "./model";

/* Cards drawn in the scene's Screen layer through `Callout` (HTML in a foreignObject), and the panel's list of earlier lessons. */

export function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("h-full overflow-hidden rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2", className)}>
      <p className="type-overline text-text-secondary">{title}</p>
      {children}
    </div>
  );
}

export interface Row {
  /** Factory View text and Technical View text: the rows differ only in words. */
  factory: string;
  technical: string;
  mono?: boolean;
  /** Dimmed until what it describes is built. */
  off?: boolean;
}

/** A card of rows: plain words in Factory View, the real names and code in Technical View. */
export function RowsCard({ title, rows, note }: { title: string; rows: readonly Row[]; note?: string }) {
  const tech = useTechnical();
  return (
    <Card title={title}>
      <div className="mt-2 flex flex-col gap-1.5">
        {rows.map((r, i) => (
          <p key={i} className={cn("whitespace-pre-wrap", tech || r.mono ? "type-mono-xs" : "type-body-s", "text-text-primary", r.off && "opacity-35")}>
            {tech ? r.technical : r.factory}
          </p>
        ))}
      </div>
      {note && <p className="mt-2 type-body-s text-text-secondary">{note}</p>}
    </Card>
  );
}

/** The panel's "taught earlier" list: each lesson that explains the zone, as a link. */
export function LessonLinks({ links }: { links: readonly LessonLink[] }) {
  return (
    <div className="rounded-3 border border-border-default bg-surface-raised p-4">
      <p className="type-overline text-text-secondary">Explained earlier</p>
      <ul className="mt-2 flex flex-col gap-1">
        {links.map((l) => (
          <li key={l.slug}>
            <Link href={routes.lesson(l.slug)} className="type-label text-text-link hover:underline">
              <span className="type-mono-s">{l.id}</span> · {l.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
