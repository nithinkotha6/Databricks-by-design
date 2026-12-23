import { ParityBadge } from "@/components/badges/ParityBadge";
import { Card } from "@/components/cards/Card";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { StepKind } from "@/types/curriculum";
import type { SynapseConcept } from "@/types/synapse";

/**
 * Concept card: one Synapse concept from the concept map (docs/synapse-map.md): what it becomes in
 * Databricks, what is similar, what is different, how to migrate it, and the common misreading.
 * The mapping inspector steps put it in the action slot; the Field Guide can reuse it.
 */
export function ConceptCard({ concept, kind = "mechanism", className }: { concept: SynapseConcept; kind?: StepKind; className?: string }) {
  const rows: Array<[string, string]> = [
    ["Similar", concept.similar],
    ["Different", concept.different],
    ["Migrating it", concept.migration],
    ["Common misreading", concept.misread],
  ];
  return (
    <Card as="section" aria-label={`Synapse concept: ${concept.name}`} data-kind={kind} className={className}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="type-overline text-tone">Synapse concept</h3>
          <p className="mt-1 type-label font-semibold text-text-primary">{concept.name}</p>
        </div>
        <ParityBadge parity={concept.parity} />
      </div>
      <p className="mt-2 type-body-s text-text-primary">
        <span className="type-overline text-text-secondary">In Databricks </span>
        <InlineMarkdown text={concept.databricks} />
      </p>
      <dl className="mt-3 flex flex-col gap-2">
        {rows.map(([label, text]) => (
          <div key={label}>
            <dt className="type-overline text-text-secondary">{label}</dt>
            <dd className="mt-0.5 type-body-s text-text-primary">{text}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
