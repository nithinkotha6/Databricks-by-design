"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Segmented control — the view toggle's style (screen spec A.4): `radius-2`, 1 px `border/strong`,
 * selected segment in ink (navy-800 fill, oat-100 text, weight 600; inverted in dark),
 * unselected transparent with secondary text. Radio-group semantics with arrow-key movement.
 */
export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Accessible name when the label is an icon. */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** 36 for the view toggle, 32 inside the control panel. */
  height?: 32 | 36;
  segmentWidth?: number;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  height = 36,
  segmentWidth,
  className,
}: SegmentedControlProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex rounded-2 border border-border-strong bg-surface-raised",
        height === 36 ? "h-9" : "h-8",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        const none = !options.some((o) => o.value === value);
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected || (none && index === 0) ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            style={segmentWidth ? { width: segmentWidth } : undefined}
            className={cn(
              "rounded-[5px] type-label whitespace-nowrap transition-colors duration-160 ease-standard",
              height === 36 ? "px-3" : "px-2",
              !segmentWidth && (height === 36 ? "flex-1" : "min-w-0 flex-auto"),
              selected ? "bg-ink text-ink-contrast font-semibold!" : "text-text-secondary hover:text-text-primary",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
