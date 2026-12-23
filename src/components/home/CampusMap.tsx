"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { project, pts, type Station } from "@/lib/iso";
import { getTrack, lessonsOfTrack } from "@/content/catalog";
import { trackCompletion } from "@/lib/progress";
import { useHasHydrated } from "@/stores/hydration";
import { usePreferencesStore } from "@/stores/preferences";
import { useProgressStore } from "@/stores/progress";
import { DifficultyBadge } from "@/components/badges/DifficultyBadge";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { CampusMeter } from "@/components/metrics/ProgressRing";
import { ViewToggle } from "@/components/lesson/ViewToggle";
import { CAMPUS_BUILDINGS, IsoDefs, MachineBlock, TrackBuilding } from "@/components/track/TrackBuilding";

/**
 * Campus map (L0) — Visual Bible 5.5 and 11.2, composed exactly as screen spec 9b ("whole
 * factory"): station s = 0.25 focused on (22.812, 18.688) at the reference viewport center.
 * Each building is lit to match progress. Plates are links, so keyboard and screen-reader users
 * get the same content as a list, in track order.
 */
const ST: Station = { fc: 22.812, fr: 18.688, s: 0.25, cx: 487, cy: 438 };
/** The 9b composition cropped to the campus, its plates, and the view-toggle band (frame coordinates). */
const VIEW = { x: 52, y: 140, w: 860, h: 496 };
const MAX_SCALE = 14 / 11;

const FIXTURES = [
  { id: "head-office", f: { c0: -8, c1: -5, r0: 1, r1: 4, h: 2 } },
  { id: "turnkey-hall", f: { c0: -8, c1: -4, r0: 6, r1: 9, h: 2 } },
  { id: "source-depot-1", f: { c0: -7, c1: -5, r0: 16, r1: 18, h: 1 } },
  { id: "source-depot-2", f: { c0: -7, c1: -5, r0: 23, r1: 25, h: 1 } },
];

interface Plate {
  key: string;
  trackId?: string;
  factory?: string;
  technical?: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  /** Plate edge point → object point; omitted where the plate touches its object. */
  leader?: [number, number, number, number];
}

/** Screen spec S9.4, "9b plates". */
const PLATES: Plate[] = [
  { key: "head-office", factory: "Head office", technical: ["Control plane", "(Databricks-managed)"], x: 246, y: 200, w: 144, h: 34, leader: [382, 234, 382, 240] },
  { key: "06", trackId: "06", x: 412, y: 197, w: 144, h: 34, leader: [412, 231, 402, 338] },
  { key: "07", trackId: "07", x: 420, y: 236, w: 164, h: 34, leader: [454, 270, 454, 288] },
  { key: "08", trackId: "08", x: 162, y: 260, w: 146, h: 34, leader: [308, 294, 364, 353] },
  { key: "10", trackId: "10", x: 517, y: 280, w: 178, h: 34 },
  { key: "04", trackId: "04", x: 548, y: 325, w: 178, h: 34, leader: [548, 359, 534, 372] },
  { key: "01", trackId: "01", x: 65, y: 356, w: 178, h: 34, leader: [218, 390, 218, 422] },
  { key: "09", trackId: "09", x: 576, y: 367, w: 238, h: 34, leader: [594, 401, 594, 434] },
  { key: "storage-yard", factory: "Storage yard", technical: ["ADLS Gen2"], x: 268, y: 378, w: 164, h: 20, leader: [414, 398, 414, 484] },
  { key: "13", trackId: "13", x: 744, y: 433, w: 154, h: 34, leader: [744, 433, 714, 426] },
  { key: "05", trackId: "05", x: 154, y: 480, w: 184, h: 34, leader: [326, 480, 326, 448] },
  { key: "11", trackId: "11", x: 560, y: 505, w: 172, h: 34, leader: [560, 505, 550, 452] },
  { key: "02", trackId: "02", x: 210, y: 520, w: 192, h: 34, leader: [386, 520, 386, 490] },
  { key: "12", trackId: "12", x: 528, y: 549, w: 134, h: 34, leader: [618, 549, 618, 470] },
  { key: "03", trackId: "03", x: 319, y: 564, w: 126, h: 34, leader: [445, 564, 478, 410] },
  { key: "14", trackId: "14", x: 450, y: 588, w: 112, h: 34, leader: [490, 588, 490, 542] },
];

/** Frame px → length in the card: k = card height / 452, capped so plate text stays ≤ 14 px. */
const u = (n: number) => `calc(${n} * var(--u))`;
const fenceLine = (points: Array<[number, number]>) => pts(points.map(([c, r]) => project(ST, c, r)));

function Ground() {
  const origin = project(ST, 0, 0);
  const yard = [project(ST, 0, 0), project(ST, 44, 0), project(ST, 44, 40), project(ST, 0, 40)];
  const showroom = [project(ST, 39, 11), project(ST, 43, 11), project(ST, 43, 19), project(ST, 39, 19)];
  return (
    <>
      <defs>
        <pattern id="lf-campus-grid" x={origin[0] - 8} y={origin[1]} width="16" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 4 8 0 16 4 8 8Z" fill="none" stroke="var(--scene-grid)" strokeWidth="0.75" />
        </pattern>
      </defs>
      <rect x={VIEW.x - 2000} y={VIEW.y - 200} width={VIEW.w + 4000} height={VIEW.h + 400} fill="var(--bg-scene)" />
      <rect x={VIEW.x - 2000} y={VIEW.y - 200} width={VIEW.w + 4000} height={VIEW.h + 400} fill="url(#lf-campus-grid)" />
      <polygon points={pts(yard)} fill="color-mix(in srgb, var(--mat-machine-base) 3%, transparent)" />
      <polygon points={pts(showroom)} fill="color-mix(in srgb, var(--mat-machine-base) var(--zone-tint), transparent)" stroke="var(--scene-lane)" strokeWidth="1" strokeDasharray="3 2" />
      {/* campus-fence with the west gate (c 0, r 19.5–22.5) and the main gate (r 40, c 4–7) */}
      <polyline points={fenceLine([[0, 19.5], [0, 0], [44, 0], [44, 40], [7, 40]])} fill="none" stroke="var(--mat-machine-edge)" strokeWidth="1.25" />
      <polyline points={fenceLine([[4, 40], [0, 40], [0, 22.5]])} fill="none" stroke="var(--mat-machine-edge)" strokeWidth="1.25" />
      {/* relay-line: Head Office → fence → slab corner (dimmed, as in 9b) */}
      <polyline
        points={fenceLine([[-5, 3.5], [0, 6.5], [11, 12]])}
        fill="none"
        stroke="#90A5B1"
        strokeWidth="1.25"
        strokeDasharray="4 3"
        opacity="0.6"
      />
    </>
  );
}

export function CampusMap({ className }: { className?: string }) {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const view = usePreferencesStore((s) => s.view);
  const lessons = useProgressStore((s) => s.lessons);
  const [hover, setHover] = useState<string | null>(null);
  const hovered = hover ? getTrack(hover) : undefined;

  const litFor = (trackId: string) => lessonsOfTrack(trackId).map((l) => hydrated && !!lessons[l.slug]?.completedAt);
  const blocks = [
    ...FIXTURES.map((x) => ({ key: x.id, depth: x.f.c0 + x.f.c1 + x.f.r0 + x.f.r1, el: <MachineBlock key={x.id} st={ST} f={x.f} /> })),
    ...CAMPUS_BUILDINGS.map((b) => ({
      key: b.trackId,
      depth: b.f.c0 + b.f.c1 + b.f.r0 + b.f.r1,
      el: (
        <g
          key={b.trackId}
          className="cursor-pointer"
          onPointerEnter={() => setHover(b.trackId)}
          onPointerLeave={() => setHover((h) => (h === b.trackId ? null : h))}
          onClick={() => router.push(routes.track(b.trackId))}
        >
          <TrackBuilding st={ST} spec={b} lessons={lessonsOfTrack(b.trackId).length} lit={litFor(b.trackId)} highlighted={hover === b.trackId} />
        </g>
      ),
    })),
  ].sort((a, b) => a.depth - b.depth);

  return (
    <section aria-label="Campus map" className={cn("relative", className)}>
      <div
        data-view={view}
        className="lf-campus relative w-full overflow-hidden rounded-4 border border-border-default bg-bg-scene"
        style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}`, maxHeight: VIEW.h * MAX_SCALE, containerType: "size" }}
      >
        <svg
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
          aria-hidden
        >
          <IsoDefs />
          <Ground />
          <g className="lf-world">{blocks.map((b) => b.el)}</g>
          <g className="max-md:hidden">
            {PLATES.filter((p) => p.leader).map((p) => {
              const [x1, y1, x2, y2] = p.leader!;
              return (
                <g key={p.key}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border-strong)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  <circle cx={x2} cy={y2} r="1.5" fill="var(--border-strong)" />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Plates (label-plate at L0): sign-s in Factory View, mono-xs in Technical View; track order for keyboard users */}
        <ul className="absolute inset-0 max-md:hidden" style={{ ["--u" as string]: `calc(100cqh / ${VIEW.h})` }}>
          {[...PLATES].sort((a, b) => (a.trackId ?? "99").localeCompare(b.trackId ?? "99")).map((p) => {
            const track = p.trackId ? getTrack(p.trackId) : undefined;
            const left = `calc(50% + (${p.x} - ${VIEW.x + VIEW.w / 2}) * var(--u))`;
            const top = u(p.y - VIEW.y);
            const style = { left, top, width: u(p.w), minHeight: u(p.h), fontSize: `clamp(11px, ${u(11)}, 14px)` };
            const factory = track ? `${track.id} ${track.building}` : p.factory;
            const technical = track ? [track.topic] : (p.technical ?? []);
            const count = track ? `${lessonsOfTrack(track.id).length} lessons` : undefined;
            const body = (
              <>
                <span className={cn("block font-sign font-semibold tracking-[0.06em] uppercase", view === "technical" && "hidden")}>{factory}</span>
                <span className={cn("block font-mono leading-[1.3] font-medium", view === "factory" && "hidden")}>
                  {technical.map((line, i) => (
                    <span key={line} className={cn(track ? "inline" : "block", i > 0 && "text-plate-mono")}>
                      {line}
                    </span>
                  ))}
                  {count && <span className="whitespace-nowrap text-plate-mono"> · {count}</span>}
                </span>
              </>
            );
            const plate = "absolute flex flex-col justify-center rounded-1 border border-plate-border bg-plate-bg px-1.5 py-1 leading-[1.1] text-plate-text";
            if (!track) {
              return (
                <li key={p.key} className={plate} style={style} aria-hidden>
                  {body}
                </li>
              );
            }
            const done = trackCompletion(lessons, track.id);
            return (
              <li key={p.key} className="contents">
                <Link
                  href={routes.track(track.id)}
                  className={cn(plate, "hover:border-border-strong focus-visible:z-10", hover === track.id && "border-border-strong")}
                  style={style}
                  onPointerEnter={() => setHover(track.id)}
                  onPointerLeave={() => setHover((h) => (h === track.id ? null : h))}
                  onFocus={() => setHover(track.id)}
                  onBlur={() => setHover((h) => (h === track.id ? null : h))}
                  aria-label={`${track.id} ${track.building}: ${track.topic}. ${track.difficulty.label}. ${done.total} lessons, ${hydrated ? done.complete : 0} complete.`}
                >
                  {body}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="absolute top-4 left-1/2 z-10 -translate-x-1/2 max-sm:top-2">
          <ViewToggle />
        </div>

        {hovered && <BuildingCard trackId={hovered.id} className="absolute top-4 right-4 z-10 max-md:hidden" />}
      </div>
    </section>
  );
}

/** Building hover card — Visual Bible 11.2: number, name, topic, difficulty, lessons, progress. */
function BuildingCard({ trackId, className }: { trackId: string; className?: string }) {
  const hydrated = useHasHydrated();
  const lessons = useProgressStore((s) => s.lessons);
  const track = getTrack(trackId);
  if (!track) return null;
  const done = trackCompletion(lessons, track.id);
  return (
    <div role="status" className={cn("w-64 rounded-3 bg-surface-raised p-3 shadow-e2", className)}>
      <div className="flex items-center gap-2">
        <TrackIcon trackId={track.id} size={16} className="text-text-primary" />
        <span className="type-label font-semibold text-text-primary">
          {track.id} {track.building}
        </span>
      </div>
      <p className="mt-1 type-body-s text-text-primary">{track.topic}</p>
      <div className="mt-2 flex items-center gap-2">
        <DifficultyBadge difficulty={track.difficulty} />
        <span className="type-mono-s text-text-secondary">{done.total} lessons</span>
      </div>
      <CampusMeter complete={hydrated ? done.complete : 0} total={done.total} className="mt-3" />
    </div>
  );
}
