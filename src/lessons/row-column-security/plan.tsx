"use client";

import { useMemo } from "react";
import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { parseExplain, PlanText } from "../query-engine";
import { PLAN_TEXT, type PlanId } from "./model";

/*
 * The two plans behind step 4's Inspect drawer, in the shared EXPLAIN viewer. They are ILLUSTRATIVE and say so on screen: no real
 * Databricks plan is available here, so the rewritten plan is drawn from the docs' description (see model.ts).
 */

export const PLAN_TITLE: Record<PlanId, string> = { typed: "As typed", rewritten: "As the engine runs it" };

const CAPTION: Record<PlanId, string> = {
  typed: "Illustrative: not a captured plan. What the analyst's SELECT * asks for, before the table's rules are added.",
  rewritten:
    "Illustrative: not a captured plan. Drawn from the Azure Databricks docs: the rules sit in a secure view over the scan (the SecureView name is from the docs' EXPLAIN examples; the lines inside it are not captured). Pick a line to ring its part of the floor.",
};

function Plan({ id, selected, onSelect }: { id: PlanId; selected: string | null; onSelect: (node: string | null) => void }) {
  const root = useMemo(() => parseExplain(PLAN_TEXT[id]), [id]);
  return <PlanText text={PLAN_TEXT[id]} root={root} selected={selected} onSelect={(node) => onSelect(node)} caption={CAPTION[id]} label={`${PLAN_TITLE[id]}: illustrative plan`} />;
}

/** A drawer tab for one plan; `selected` is the picked node of the plan on show (null for the other tab). */
export function planTab(id: PlanId, selected: string | null, onSelect: (node: string | null) => void): DrawerTab {
  return { id, label: PLAN_TITLE[id], content: <Plan id={id} selected={selected} onSelect={onSelect} /> };
}
