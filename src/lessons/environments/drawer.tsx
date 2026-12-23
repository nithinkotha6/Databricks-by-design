"use client";

import { cn } from "@/lib/cn";
import { InlineMarkdown } from "@/components/ui/RichText";
import { BUNDLE_YAML, ENV_IDS, ENVIRONMENTS, bundleLines } from "../campus-blueprint";
import { KEY_DOC, KEY_IDS, KEY_LINES, keyAtLine, type KeyId } from "./model";

/*
 * The Inspect drawer of lesson 13.02: the sample `databricks.yml` (BUNDLE_YAML from the Campus Blueprint kit, shown in a text viewer; a key line is a button that
 * lights its place on the campus) and a table of what each target sets. The keys, nesting and values were checked against the Azure Databricks docs (bundle
 * configuration, deployment modes, run identity, variables); the file itself was NOT run through `databricks bundle validate`. Hosts and ids are placeholders.
 */

export const YAML_CAPTION = "Sample, shape from the Azure Databricks docs. Hosts and ids are placeholders. Not run through `databricks bundle validate`; compute settings are left out.";

export function YamlPanel({ sel, onSelect }: { sel: KeyId; onSelect: (k: KeyId) => void }) {
  const lines = bundleLines();
  const selLine = KEY_LINES[sel];
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        <InlineMarkdown text={YAML_CAPTION} />
      </p>
      <div className="rounded-2 border border-border-subtle bg-surface-raised p-2 type-body-s text-text-primary">
        <span className="font-mono type-mono-xs font-semibold">{sel}</span>
        <span className="text-text-secondary">: </span>
        <InlineMarkdown text={KEY_DOC[sel]} />
      </div>
      <div role="listbox" aria-label="databricks.yml" className="flex flex-col rounded-2 bg-surface-sunk p-1">
        {lines.map((text, i) => {
          const key = keyAtLine(i);
          const active = i === selLine;
          const row = (
            <>
              <span className="w-6 shrink-0 select-none text-right text-text-secondary">{i + 1}</span>
              <span className="whitespace-pre">{text || " "}</span>
            </>
          );
          return key ? (
            <button
              key={i}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(key)}
              className={cn("flex gap-3 rounded-1 px-2 py-px text-left font-mono type-mono-xs text-text-primary hover:bg-surface-hover", active && "bg-surface-hover ring-1 ring-focus-ring")}
            >
              {row}
            </button>
          ) : (
            <div key={i} className="flex gap-3 px-2 py-px font-mono type-mono-xs text-text-primary">
              {row}
            </div>
          );
        })}
      </div>
      <p className="type-mono-xs text-text-secondary">
        {lines.length} lines · click a key to light its place on the campus: {KEY_IDS.join(", ")}.
      </p>
    </div>
  );
}

const HOSTS = Object.fromEntries(
  ENV_IDS.map((e) => [e, (BUNDLE_YAML.match(new RegExp(`${e}:[\\s\\S]*?host: (\\S+)`))?.[1] ?? "").replace("https://", "")]),
) as Record<(typeof ENV_IDS)[number], string>;

export function TargetsPanel() {
  const head = ["target", "workspace host", "mode", "catalog", "run_as"];
  const cols = "repeat(5, minmax(0, 1fr))";
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">What each target of the sample sets. Same bundle, three results. Hosts and ids are placeholders.</p>
      <div className="flex flex-col rounded-2 bg-surface-sunk p-1">
        <div className="grid gap-2 px-2 py-1 font-mono type-mono-xs text-text-secondary" style={{ gridTemplateColumns: cols }}>
          {head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        {ENV_IDS.map((e) => {
          const env = ENVIRONMENTS[e];
          const cells = [e, HOSTS[e], env.mode ?? "(not set)", env.catalog, e === "dev" ? "(not set: the deployer)" : "service_principal_name: sp-nightly-etl"];
          return (
            <div key={e} className="grid gap-2 px-2 py-0.5 font-mono type-mono-xs text-text-primary" style={{ gridTemplateColumns: cols }}>
              {cells.map((c, i) => (
                <span key={i} className="min-w-0 break-words">
                  {c}
                </span>
              ))}
            </div>
          );
        })}
      </div>
      <p className="type-mono-xs text-text-secondary">
        <InlineMarkdown text="In the sample, `run_as` names the service principal by application ID; the name is shown here for reading." />
      </p>
    </div>
  );
}
