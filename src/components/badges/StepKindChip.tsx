import { cn } from "@/lib/cn";
import { STEP_KINDS } from "@/lib/step-kinds";
import { StepKindIcon } from "@/components/icons/StepKindIcon";
import type { StepKind } from "@/types/curriculum";

/**
 * Step-kind chip — Visual Bible 2.10 and 4.3: 24 px high, `radius-1`, 8 px horizontal padding,
 * a 16 px step-kind icon and the kind in `label`, in the kind's tone. Chrome only.
 */
export function StepKindChip({ kind, className }: { kind: StepKind; className?: string }) {
  return (
    <span
      data-kind={kind}
      className={cn("inline-flex h-6 items-center gap-1.5 rounded-1 bg-tone-bg px-2 type-label text-tone", className)}
    >
      <StepKindIcon kind={kind} size={16} />
      {STEP_KINDS[kind].label}
    </span>
  );
}

/**
 * Real-name chip — Technical View only (Visual Bible 10.1): one per Databricks term in the
 * scene; 24 px, `radius-1`, 8 px padding, `mono-s`, in the step-kind tone.
 */
export function RealNameChip({ kind, children, className }: { kind: StepKind; children: React.ReactNode; className?: string }) {
  return (
    <span data-kind={kind} className={cn("inline-flex h-6 items-center rounded-1 bg-tone-bg px-2 type-mono-s text-tone", className)}>
      {children}
    </span>
  );
}
