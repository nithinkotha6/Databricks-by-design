"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { framePoint } from "../Stage";
import { useSim, type HoverInfo } from "../context";

/**
 * Hover and focus card target (screen spec A.7): pointer hover opens the card 8 px above and
 * right of the pointer; keyboard focus opens it beside the object. Both names show in either view.
 */
export function Hoverable({
  info,
  children,
  focusable,
  onActivate,
  label,
  className,
}: {
  info: HoverInfo;
  children: ReactNode;
  /** In the Tab order (data-flow order is the caller's job). */
  focusable?: boolean;
  /** Click / Enter. */
  onActivate?: () => void;
  label?: string;
  className?: string;
}) {
  const { showHover, hideHover, svgRef } = useSim();
  const at = (x: number, y: number) => framePoint(svgRef.current, x, y);
  return (
    <g
      className={className}
      style={{ cursor: onActivate ? "pointer" : undefined, outline: "none" }}
      tabIndex={focusable ? 0 : undefined}
      role={onActivate ? "button" : focusable ? "img" : undefined}
      aria-label={focusable || onActivate ? (label ?? `${info.factory} (${info.real})`) : undefined}
      onPointerEnter={(e) => showHover(info, at(e.clientX, e.clientY))}
      onPointerMove={(e) => showHover(info, at(e.clientX, e.clientY))}
      onPointerLeave={hideHover}
      onFocus={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        showHover(info, at(r.right, r.top));
      }}
      onBlur={hideHover}
      onClick={onActivate}
      onKeyDown={(e: KeyboardEvent) => {
        if (onActivate && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onActivate();
        }
      }}
    >
      {children}
    </g>
  );
}
