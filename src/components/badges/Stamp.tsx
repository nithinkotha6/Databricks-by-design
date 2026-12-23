"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";
import { TRANSITION } from "@/lib/tokens/motion";

/**
 * Stamp — Visual Bible 7.3 and 12.5; screen spec S9: `sign-s`, `maroon-800`, rotated −6°,
 * 2 px border, `radius-1`. Stamps scale 1.12 → 1 over `dur-stamp`. Track complete uses `sign-l`.
 * The dark theme inks it in its brand color so the stamp stays legible on navy.
 */
export function Stamp({ children = "Complete", size = "s", className }: { children?: React.ReactNode; size?: "s" | "l"; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      initial={reduced ? false : { scale: 1.12, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={TRANSITION.stamp}
      className={cn(
        "inline-flex -rotate-6 items-center rounded-1 border-2 border-current text-maroon-800 dark:text-text-brand",
        size === "s" ? "h-6 px-2 type-sign-s" : "h-10 px-3 type-sign-l",
        className,
      )}
    >
      {children}
    </motion.span>
  );
}
