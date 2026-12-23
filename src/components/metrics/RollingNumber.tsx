"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";

/**
 * Numbers that change are always DM Mono, with comma thousands; above 10,000 they abbreviate
 * (`12.4K`, `3.1M`) and the full value shows on hover (Visual Bible 3.2).
 */
export function formatCount(n: number): string {
  const abs = Math.abs(n);
  const short = (v: number, suffix: string) => `${v.toFixed(1).replace(/\.0$/, "")}${suffix}`;
  if (abs >= 1e9) return short(n / 1e9, "B");
  if (abs >= 1e6) return short(n / 1e6, "M");
  if (abs > 1e4) return short(n / 1e3, "K");
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** Counter roll over `dur-count` (7.1); instant under reduced motion (7.6). */
export function RollingNumber({
  value,
  format = formatCount,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  const reduced = useReducedMotion();

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    const node = ref.current;
    if (!node || from === value) return;
    if (reduced) {
      node.textContent = format(value);
      return;
    }
    const integral = Number.isInteger(value) && Number.isInteger(from);
    const controls = animate(from, value, {
      duration: sec(DUR.count),
      ease: EASE.standard,
      onUpdate: (v) => {
        node.textContent = format(integral ? Math.round(v) : v);
      },
    });
    return () => controls.stop();
  }, [value, reduced, format]);

  return (
    <span ref={ref} className={className} title={Math.abs(value) > 1e4 ? value.toLocaleString("en-US") : undefined}>
      {format(value)}
    </span>
  );
}
