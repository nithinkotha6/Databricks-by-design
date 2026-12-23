import { Cog, Compass, Crosshair, Hammer, ListChecks, Scale, Search, Wrench, type LucideIcon } from "lucide-react";
import type { StepKind } from "@/types/curriculum";

export interface StepKindMeta {
  label: string;
  /** Tone name from the learning map (chips use the Visual Bible 2.10 colors). */
  tone: "sand" | "blue" | "violet" | "teal" | "red" | "green" | "amber" | "ink";
  /** Visual Bible 6.4 step-kind icon. */
  icon: LucideIcon;
  /** What happens on screen (learning map, Step kinds). */
  description: string;
}

export const STEP_KINDS: Record<StepKind, StepKindMeta> = {
  setup: { label: "Setup", tone: "sand", icon: Compass, description: "Sets the scene and poses the question" },
  mechanism: { label: "Mechanism", tone: "blue", icon: Cog, description: "Animates what Databricks does internally" },
  inspect: {
    label: "Inspect",
    tone: "violet",
    icon: Search,
    description: "Opens the real artifact: a _delta_log commit, an EXPLAIN plan, a Spark UI table, a system-table row",
  },
  predict: { label: "Predict", tone: "teal", icon: Crosshair, description: "The learner commits to an answer before the animation runs" },
  "break-it": { label: "Break it", tone: "red", icon: Hammer, description: "Injects a fault or bad setting and shows the failure" },
  "fix-it": { label: "Fix it", tone: "green", icon: Wrench, description: "Applies the remedy and shows the counters recover" },
  "trade-off": { label: "Trade-off", tone: "amber", icon: Scale, description: "Shows what it costs and when not to use it" },
  recap: { label: "Recap", tone: "ink", icon: ListChecks, description: "One screen: the rule of thumb and its factory mapping" },
};

export const STEP_KIND_ORDER: StepKind[] = ["setup", "mechanism", "inspect", "predict", "break-it", "fix-it", "trade-off", "recap"];

/** Icon stroke per Visual Bible 6.2: 1.5 at 16 px, 1.75 at 20 and 24 px. */
export const iconStroke = (size: number) => (size <= 16 ? 1.5 : size <= 24 ? 1.75 : 2);
