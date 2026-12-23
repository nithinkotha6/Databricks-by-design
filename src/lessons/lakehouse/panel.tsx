"use client";

import type { ReactNode } from "react";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { learnerEvent, PanelBody, useLog, useTimedLog, type PanelSpec } from "../kit";
import { PANELS } from "./panels";

export { learnerEvent, useTimedLog };

/**
 * A step's teaching-panel content: its copy, live facts, and the factory log. Steps with a fixed
 * story pass `times` (copy rows appear as the playhead passes them); steps whose story depends on
 * the learner's toggles pass `log` rows computed from what actually ran.
 */
export function LakePanel({ n, facts, times = [], extra, log, action }: { n: number; facts: Fact[]; times?: number[]; extra?: FactoryEvent[]; log?: FactoryEvent[]; action?: ReactNode }) {
  const spec: PanelSpec = PANELS[n];
  const fixed = useLog(spec, `l${n}`, times, extra);
  return <PanelBody spec={spec} action={action} facts={facts} log={log ?? fixed} />;
}
