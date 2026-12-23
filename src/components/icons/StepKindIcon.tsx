import { STEP_KINDS, iconStroke } from "@/lib/step-kinds";
import type { StepKind } from "@/types/curriculum";

/** Step-kind icon — Visual Bible 6.4. */
export function StepKindIcon({ kind, size = 16, className }: { kind: StepKind; size?: number; className?: string }) {
  const Icon = STEP_KINDS[kind].icon;
  return <Icon size={size} strokeWidth={iconStroke(size)} absoluteStrokeWidth className={className} aria-hidden />;
}
