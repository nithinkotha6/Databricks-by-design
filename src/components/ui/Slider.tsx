"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Slider — screen spec A.4 control-panel row (48 high): label left and a `mono-s` readout
 * right on one 16 px row; 8 px gap; a 4 px `border/strong` track with a `progress/fill` fill,
 * a 16 px light thumb with a 1 px `border/strong` edge, and a tick at each integer stop.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(v),
  disabled,
  className,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const fraction = (value - min) / (max - min || 1);
  const ticks = step >= 1 && max - min <= 24 ? Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => i / ((max - min) / step || 1)) : [];
  return (
    <div className={cn("flex h-12 flex-col justify-center gap-2", disabled && "opacity-40", className)}>
      <div className="flex h-4 items-center justify-between">
        <label htmlFor={id} className="type-label text-text-primary">
          {label}
        </label>
        <output htmlFor={id} className="type-mono-s text-text-primary">
          {format(value)}
        </output>
      </div>
      <div className="relative h-4">
        <div className="absolute inset-x-0 top-1.5 h-1 rounded-full bg-border-strong" />
        <div className="absolute left-0 top-1.5 h-1 rounded-full bg-progress-fill" style={{ width: `${fraction * 100}%` }} />
        {ticks.map((t) => (
          <span key={t} className="absolute top-[11px] h-1.5 w-px bg-border-strong" style={{ left: `calc(8px + ${t} * (100% - 16px))` }} />
        ))}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={format(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className={cn(
            "absolute inset-0 m-0 h-4 w-full cursor-pointer appearance-none bg-transparent",
            "[&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-border-strong [&::-webkit-slider-thumb]:bg-oat-0",
            "[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border",
            "[&::-moz-range-thumb]:border-border-strong [&::-moz-range-thumb]:bg-oat-0",
          )}
        />
      </div>
    </div>
  );
}
