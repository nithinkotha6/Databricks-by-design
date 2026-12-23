import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LessonStatus } from "@/lib/progress";

/**
 * Progress ring — screen spec A.3: `radius-full`, 3 px stroke, a `progress/fill` arc on the
 * `progress/track`, center text in `mono-xs`; a ✓ replaces the text when complete. Never color
 * alone: the fraction or the ✓ is always drawn, plus a text equivalent (Visual Bible 12.6).
 */
export function ProgressRing({
  value,
  max,
  size = 32,
  stroke = 3,
  complete,
  showText = true,
  text,
  label,
  className,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  complete?: boolean;
  showText?: boolean;
  /** Center text override; defaults to "value/max". */
  text?: string;
  /** Text equivalent, e.g. "4 of 9 steps visited". */
  label: string;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const fraction = complete ? 1 : max > 0 ? Math.min(1, value / max) : 0;
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--progress-track)" strokeWidth={stroke} />
        {fraction > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--progress-fill)"
            strokeWidth={stroke}
            strokeLinecap={fraction < 1 ? "round" : "butt"}
            strokeDasharray={`${circumference * fraction} ${circumference}`}
            className="transition-[stroke-dasharray] duration-400 ease-standard"
          />
        )}
      </svg>
      {showText && (
        <span className="absolute inset-0 flex items-center justify-center type-mono-xs text-text-primary" aria-hidden>
          {complete ? <Check size={Math.round(size * 0.45)} strokeWidth={2} absoluteStrokeWidth /> : (text ?? `${value}/${max}`)}
        </span>
      )}
    </span>
  );
}

/**
 * Lesson status ring — Visual Bible 12.2: empty ring (not started), partial arc with `4/9`
 * (in progress), filled ring with ✓ (complete). Below 32 px the fraction sits beside the ring.
 */
export function StatusRing({
  status,
  visited,
  total,
  size = 20,
  label,
  className,
}: {
  status: LessonStatus;
  visited: number;
  total: number;
  size?: number;
  label: string;
  className?: string;
}) {
  const inside = size >= 32;
  const complete = status === "complete";
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <ProgressRing
        value={status === "not-started" ? 0 : visited}
        max={total}
        size={size}
        stroke={size >= 32 ? 3 : 2}
        complete={complete}
        showText={(inside && status === "in-progress") || complete}
        label={label}
      />
      {!inside && status === "in-progress" && (
        <span className="type-mono-xs text-text-secondary" aria-hidden>
          {visited}/{total}
        </span>
      )}
    </span>
  );
}

/** Campus power meter — Visual Bible 12.2: `37 / 59 lessons` with a slim lava meter. */
export function CampusMeter({ complete, total, className }: { complete: number; total: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} role="group" aria-label={`${complete} of ${total} lessons complete`}>
      <span className="flex items-baseline gap-1.5" aria-hidden>
        <span className="type-mono-m text-text-primary">
          {complete} / {total}
        </span>
        <span className="type-body-s text-text-secondary">lessons</span>
      </span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-progress-track" aria-hidden>
        <span
          className="block h-full rounded-full bg-progress-fill transition-[width] duration-400 ease-standard"
          style={{ width: `${total ? (complete / total) * 100 : 0}%` }}
        />
      </span>
    </div>
  );
}
