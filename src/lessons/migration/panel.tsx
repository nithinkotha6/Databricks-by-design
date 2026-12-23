"use client";

import type { ReactNode } from "react";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { PanelBody, useLog, type PanelSpec } from "../kit";

/**
 * A migration lesson's teaching-panel content: its copy, live facts, and the factory log. Fixed
 * stories pass `times` (copy rows appear as the playhead passes them); steps that depend on the
 * learner's toggles pass `log` rows computed from what actually ran. The Synapse note and the
 * Bridge card are added by the panel itself (generated from the learning map), not here.
 */
export function MigPanel({
  specs,
  n,
  facts,
  times = [],
  extra,
  log,
  action,
}: {
  specs: Record<number, PanelSpec>;
  n: number;
  facts: Fact[];
  times?: number[];
  extra?: FactoryEvent[];
  log?: FactoryEvent[];
  action?: ReactNode;
}) {
  const fixed = useLog(specs[n], `m${n}`, times, extra);
  return <PanelBody spec={specs[n]} action={action} facts={facts} log={log ?? fixed} />;
}
