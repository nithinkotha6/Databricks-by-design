"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Switch — screen spec A.4 control-panel row: label left; a 36 × 20 switch right.
 * Off: `surface/sunk` track with a 1 px `border/strong` edge. On: ink track with a light thumb.
 * "On"/"Off" sits beside it in `mono-xs`, so color never carries the state alone.
 */
export function Switch({
  label,
  checked,
  onChange,
  disabled,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex h-9 items-center justify-between gap-3", disabled && "opacity-40", className)}>
      <label htmlFor={id} className="type-label text-text-primary">
        {label}
      </label>
      <span className="flex items-center gap-2">
        <span className="w-6 text-right type-mono-xs text-text-secondary" aria-hidden>
          {checked ? "On" : "Off"}
        </span>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={cn(
            "relative h-5 w-9 rounded-full border transition-colors duration-160 ease-standard",
            checked ? "border-ink bg-ink" : "border-border-strong bg-surface-sunk",
          )}
        >
          <span
            className={cn(
              "absolute left-0 top-[1px] size-4 rounded-full transition-transform duration-160 ease-standard",
              checked ? "translate-x-[17px] bg-ink-contrast" : "translate-x-[1px] bg-border-strong",
            )}
          />
        </button>
      </span>
    </div>
  );
}
