import { cn } from "@/lib/cn";
import type { Parity } from "@/types/synapse";

/**
 * Parity badge (Visual Bible 10.1, Bridge card): how closely a Synapse concept and its Databricks
 * counterpart match. A glyph and a word, never color alone. It reuses the signal tones: Same is
 * success, Similar and New are info, Different is warning (a change, not a fault), Gone is neutral.
 */
const PARITY: Record<Parity, { signal: "success" | "info" | "warning" | "skipped"; glyph: string; hint: string }> = {
  Same: { signal: "success", glyph: "=", hint: "The same engine or concept" },
  Similar: { signal: "info", glyph: "≈", hint: "The same job, with different mechanics" },
  Different: { signal: "warning", glyph: "≠", hint: "The same goal, with a different model" },
  New: { signal: "info", glyph: "+", hint: "Databricks adds something Synapse does not have" },
  Gone: { signal: "skipped", glyph: "−", hint: "Synapse needs it; Databricks removes the need" },
};

export const parityHint = (parity: Parity) => PARITY[parity].hint;

export function ParityBadge({ parity, className }: { parity: Parity; className?: string }) {
  const p = PARITY[parity];
  return (
    <span
      data-signal={p.signal}
      title={p.hint}
      className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-1 border border-tone bg-tone-bg px-2 type-mono-s text-tone", className)}
    >
      <span aria-hidden className="font-semibold">
        {p.glyph}
      </span>
      {parity}
    </span>
  );
}
