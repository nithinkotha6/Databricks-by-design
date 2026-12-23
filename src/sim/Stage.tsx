"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";
import { DUR, sec } from "@/lib/tokens/motion";
import { cameraTransform, W } from "./iso";
import { useCameraMoving, useSim } from "./context";
import { useHoverStore } from "./hover";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { useSynapseLens } from "@/lib/synapse-lens";
import { lensFor } from "@/content/synapse";

/** The reference viewport in frame coordinates (Visual Bible 9.5): every spec position lands 1:1. */
export const VIEWBOX = { x: 32, y: 80, w: 910, h: 716 } as const;

/** A group drawn in world space and carried by the camera. `schematic` groups go 25% saturation in Technical View. */
export function World({ children, schematic = true, className }: { children: ReactNode; schematic?: boolean; className?: string }) {
  const { camera } = useSim();
  const ref = useRef<SVGGElement>(null);
  useEffect(() => camera.subscribe((st) => ref.current?.setAttribute("transform", cameraTransform(st))), [camera]);
  return (
    <g ref={ref} className={cn(schematic && "lf-world", className)}>
      {children}
    </g>
  );
}

/** Screen-space layer (plates, callouts, markers): positioned in frame coordinates; hidden while the camera flies. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  const moving = useCameraMoving();
  return (
    <motion.g className={className} initial={false} animate={{ opacity: moving ? 0 : 1 }} transition={{ duration: sec(DUR.quick) }}>
      {children}
    </motion.g>
  );
}

/** The iso ground grid in screen space: one 1 px `scene/grid` line per tile at the current zoom (A.8). */
function GroundGrid({ id }: { id: string }) {
  const { camera } = useSim();
  const pattern = useRef<SVGPatternElement>(null);
  const path = useRef<SVGPathElement>(null);
  useEffect(
    () =>
      camera.subscribe((st) => {
        const tw = 64 * st.s;
        const th = 32 * st.s;
        const [ox, oy] = W(st.fc, st.fr);
        const x0 = st.cx - st.s * ox - tw / 2;
        const y0 = st.cy - st.s * oy;
        pattern.current?.setAttribute("x", (((x0 % tw) + tw) % tw).toFixed(3));
        pattern.current?.setAttribute("y", (((y0 % th) + th) % th).toFixed(3));
        pattern.current?.setAttribute("width", tw.toFixed(3));
        pattern.current?.setAttribute("height", th.toFixed(3));
        path.current?.setAttribute("d", `M0 ${th / 2} ${tw / 2} 0 ${tw} ${th / 2} ${tw / 2} ${th}Z`);
      }),
    [camera],
  );
  return (
    <pattern ref={pattern} id={id} patternUnits="userSpaceOnUse" width="64" height="32">
      <path ref={path} fill="none" stroke="var(--scene-grid)" strokeWidth="1" />
    </pattern>
  );
}

function HoverCardLayer() {
  const info = useHoverStore((s) => s.info);
  const at = useHoverStore((s) => s.at);
  const lens = useSynapseLens();
  if (!info || !at) return null;
  const synapse = lens ? lensFor(info.objectId) : undefined;
  const w = 240;
  const h = 40 + (info.description ? 40 : 0) + (info.metrics?.length ?? 0) * 16 + (synapse ? 20 : 0) + 16;
  const flipX = at.x + 8 + w > VIEWBOX.x + VIEWBOX.w - 8;
  const flipY = at.y - 8 - h < VIEWBOX.y + 8;
  const x = flipX ? at.x - 8 - w : at.x + 8;
  const y = flipY ? at.y + 12 : at.y - 8 - h;
  return (
    <foreignObject x={x} y={y} width={w} height={h} className="pointer-events-none overflow-visible">
      <div className="rounded-3 bg-surface-raised p-3 shadow-e2">
        <div className="flex items-center gap-2">
          {info.objectId && <ObjectGlyph id={info.objectId} size={16} className="text-text-primary" />}
          <span className="type-label font-semibold text-text-primary">{info.factory}</span>
        </div>
        <p className="mt-1 truncate type-mono-s text-text-secondary">{info.real}</p>
        {synapse && (
          <p className="mt-0.5 truncate type-mono-s text-text-secondary">
            Synapse: <span className="text-text-primary">{synapse.term}</span> · {synapse.parity}
          </p>
        )}
        {info.description && <p className="mt-1 type-body-s text-text-primary">{info.description}</p>}
        {info.metrics?.map((m) => (
          <p key={m} className="type-mono-s text-text-primary">
            {m}
          </p>
        ))}
      </div>
    </foreignObject>
  );
}

/** Shared filters: contact shadow (5.1), Technical schematic (3.2), lava and Photon glows (2.5, 13.3). */
export function StageDefs() {
  return (
    <defs>
      <filter id="lf-contact" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <filter id="lf-schematic">
        <feColorMatrix type="saturate" values="0.25" />
      </filter>
      <filter id="lf-dim">
        <feColorMatrix type="saturate" values="0.4" />
      </filter>
      <filter id="lf-glow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      {/* Caution stripes (2.3): held, quarantined, or torn — amber and ink at 45° */}
      <pattern id="lf-caution" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)">
        <rect width="10" height="10" fill="var(--warning-fill)" />
        <rect width="5" height="10" fill="#1B3139" />
      </pattern>
      {/* Hazard stripes (2.3, 15.14): failure only — crimson and ink at 45° */}
      <pattern id="lf-hazard" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)">
        <rect width="10" height="10" fill="var(--danger-fill)" />
        <rect width="5" height="10" fill="#1B3139" />
      </pattern>
      {/* Wire mesh for cages */}
      <pattern id="lf-mesh" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
        <path d="M0 0H6M0 0V6" fill="none" stroke="var(--mat-machine-edge)" strokeWidth="0.6" opacity="0.7" />
      </pattern>
    </defs>
  );
}

export function Stage({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const { svgRef } = useSim();
  const gridId = `lf-grid-${useId().replace(/:/g, "")}`;
  const reduced = useReducedMotion();
  return (
    <svg
      ref={svgRef}
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn("absolute inset-0 h-full w-full select-none", className)}
      role="img"
      aria-label={label}
      data-reduced={reduced ? "" : undefined}
    >
      <StageDefs />
      <defs>
        <GroundGrid id={gridId} />
      </defs>
      <rect x={VIEWBOX.x - 2000} y={VIEWBOX.y - 2000} width={VIEWBOX.w + 4000} height={VIEWBOX.h + 4000} fill="var(--bg-scene)" />
      <rect x={VIEWBOX.x - 2000} y={VIEWBOX.y - 2000} width={VIEWBOX.w + 4000} height={VIEWBOX.h + 4000} fill={`url(#${gridId})`} />
      {children}
      <HoverCardLayer />
    </svg>
  );
}

/** Frame coordinates of a pointer event (for hover cards and drops). */
export function framePoint(svg: SVGSVGElement | null, clientX: number, clientY: number) {
  if (!svg) return { x: 0, y: 0 };
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
