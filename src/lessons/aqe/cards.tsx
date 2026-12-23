"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/cards/Card";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { PanelBody } from "../kit";
import { PLANS } from "../query-engine";
import { PLAN_ID, settingsOf, sqlOf, SPARK, type CaseId } from "./data";
import { PANELS } from "./panels";

export const CASE_LABEL: Record<CaseId, string> = { coalesce: "Group by", broadcast: "Join", skew: "Skewed join" };

/**
 * The teaching panel of every step. The facts header says where the numbers come from: the generic "Contoso" label would
 * suggest the real orders table, but these are a real local Spark run on a small copy of its schema (or, in step 7, illustrative).
 */
export function AqePanel({ n, facts, log, action, dataset = "A real run, small data" }: { n: number; facts: Fact[]; log: FactoryEvent[]; action?: ReactNode; dataset?: string }) {
  return <PanelBody spec={PANELS[n]} action={action} facts={facts} log={log} dataset={dataset} />;
}

/** The panel card of the mechanism steps: the query that was run, and the settings that run changed from the defaults. */
export function SqlCard({ kase }: { kase: CaseId }) {
  const changed = Object.entries(settingsOf(kase));
  return (
    <Card as="section" aria-label="The query and the settings of its run">
      <h3 className="type-overline text-tone">The query · a real run of open-source Spark {SPARK}</h3>
      <pre className="mt-2 overflow-x-auto rounded-2 bg-code-bg p-3 type-mono-xs whitespace-pre text-code-fg">{sqlOf(kase)}</pre>
      <p className="mt-2 type-mono-xs text-text-secondary">
        {changed.length === 0 ? "Default settings." : `Settings changed for this run: ${changed.map(([k, v]) => `${k.replace("spark.sql.", "")}=${v}`).join(", ")}.`} {PLANS[PLAN_ID[kase]].extra.resultRows} result rows.
      </p>
    </Card>
  );
}
