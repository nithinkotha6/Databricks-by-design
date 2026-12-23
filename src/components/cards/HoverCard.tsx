import { cn } from "@/lib/cn";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";

/**
 * Hover and focus card — screen spec A.7: 240 wide, `surface/raised` + `e2`, `radius-3`,
 * 12 px padding. Rows: 16 px glyph with the factory name (`label` 600); the real name
 * (`mono-s`, secondary); one line of description (`body-s`); current metrics (`mono-s`).
 * Both names show in either view.
 */
export function HoverCard({
  objectId,
  glyph,
  factoryName,
  realName,
  description,
  metrics,
  className,
  style,
}: {
  objectId?: string;
  glyph?: React.ReactNode;
  factoryName: string;
  realName: string;
  description?: string;
  metrics?: Array<{ label: string; value: string }>;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div role="tooltip" style={style} className={cn("w-60 rounded-3 bg-surface-raised p-3 shadow-e2", className)}>
      <div className="flex items-center gap-2">
        <span className="text-text-primary">{glyph ?? (objectId ? <ObjectGlyph id={objectId} size={16} /> : null)}</span>
        <span className="type-label font-semibold text-text-primary">{factoryName}</span>
      </div>
      <p className="mt-1 type-mono-s text-text-secondary">{realName}</p>
      {description && <p className="mt-1 type-body-s text-text-primary">{description}</p>}
      {metrics && metrics.length > 0 && (
        <dl className="mt-2 flex flex-col gap-0.5">
          {metrics.map((m) => (
            <div key={m.label} className="flex justify-between gap-2 type-mono-s">
              <dt className="text-text-secondary">{m.label}</dt>
              <dd className="text-text-primary">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
