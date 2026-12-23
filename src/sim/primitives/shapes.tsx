"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint, type Point } from "../iso";

/** Scene materials (Visual Bible 2.4–2.7, 14.4). Each maps to four face tokens in tokens.css. */
export type Material = "machine" | "crate" | "paper" | "belt" | "raw" | "bronze" | "silver" | "gold" | "photon" | "gov" | "glass";

export const faceVar = (m: Material, face: "top" | "base" | "right" | "edge") =>
  m === "photon"
    ? `var(--photon-${face})`
    : m === "gov"
      ? `var(--gov-${face})`
      : m === "glass"
        ? face === "edge"
          ? "var(--mat-glass-edge)"
          : "var(--mat-glass)"
        : `var(--mat-${m}-${face})`;

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

export interface BoxProps {
  f: Footprint;
  mat?: Material;
  /** `dashed-outline`: not yet real (uncommitted, planned). */
  dashed?: boolean;
  /** Ghosted: skipped or removed (30%; 35% in dark). */
  ghost?: boolean;
  opacity?: number;
  shadow?: boolean;
  /** Medallion lids carry a two-stop sheen, 8% lighter at the near corner (2.4). */
  sheen?: boolean;
  className?: string;
  children?: ReactNode;
}

/** A flat-shaded volume: top, left (south), and right (east) faces from the material table (5.1). */
export function Box({ f, mat = "machine", dashed, ghost, opacity, shadow = true, sheen, className, children }: BoxProps) {
  const faces = boxFaces(WORLD_SPACE, f);
  const dash = dashed ? "4 3" : undefined;
  return (
    <g
      className={cn("lf-iso", className)}
      opacity={ghost ? undefined : opacity}
      style={{ ["--edge" as string]: faceVar(mat, "edge"), opacity: ghost ? "var(--ghost-opacity)" : undefined }}
    >
      {shadow && f.h > 0 && <polygon points={pts(faces.ground)} fill="var(--shadow-contact)" filter="url(#lf-contact)" />}
      {f.h > 0 && (
        <>
          <polygon className="lf-side" points={pts(faces.left)} fill={dashed ? "transparent" : faceVar(mat, "base")} strokeDasharray={dash} style={NSS} />
          <polygon className="lf-side" points={pts(faces.right)} fill={dashed ? "transparent" : faceVar(mat, "right")} strokeDasharray={dash} style={NSS} />
        </>
      )}
      <polygon className="lf-top" points={pts(faces.top)} fill={dashed ? "transparent" : faceVar(mat, "top")} strokeDasharray={dash} style={NSS} />
      {sheen && !dashed && <polygon points={pts(faces.top)} fill="white" opacity={0.08} style={{ mixBlendMode: "soft-light" }} />}
      {children}
    </g>
  );
}

/** A floor region: zone tint (6%, 8% in dark), optional outline. */
export function Floor({
  f,
  fill,
  tint,
  stroke,
  dash,
  strokeWidth = 1.25,
  opacity,
}: {
  f: Footprint;
  fill?: string;
  /** Tint a material at the zone-floor percentage. */
  tint?: Material;
  stroke?: string;
  dash?: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  const g = boxFaces(WORLD_SPACE, { ...f, h: 0 }).ground;
  const paint = fill ?? (tint ? `color-mix(in srgb, ${faceVar(tint, "base")} var(--zone-tint), transparent)` : "none");
  return <polygon points={pts(g)} fill={paint} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} opacity={opacity} style={NSS} />;
}

/** A polyline through world points (lanes, threads, routes, fences). */
export function WorldLine({
  points,
  stroke = "var(--scene-lane)",
  width = 1.25,
  dash,
  opacity,
  className,
}: {
  points: ReadonlyArray<readonly [number, number] | readonly [number, number, number]>;
  stroke?: string;
  width?: number;
  dash?: string;
  opacity?: number;
  className?: string;
}) {
  return (
    <polyline
      className={className}
      points={pts(points.map((p) => W(p[0], p[1], p[2] ?? 0)))}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
      style={NSS}
    />
  );
}

/** World point → SVG coordinates inside a World group. */
export const at = (c: number, r: number, h = 0): Point => W(c, r, h);
