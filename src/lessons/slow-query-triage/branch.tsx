"use client";

import { useTechnical } from "@/sim/context";
import type { Station } from "@/sim/iso";
import { TRIAGE, type Diagnosis, type SlowProfile } from "../repair-bay";
import { MiniTree } from "./cards";
import { MINI_TREE } from "./world";

/** The decision tree at half size under the profile card, with `branch` as the question being studied (the questions above it were answered no). Draw it inside <World>. */
export function BranchTree({ st, branch, p }: { st: Station; branch: Diagnosis; p: SlowProfile }) {
  const technical = useTechnical();
  const at = TRIAGE.findIndex((n) => n.id === branch);
  return <MiniTree st={st} x={MINI_TREE.x} y={MINI_TREE.y} scale={MINI_TREE.scale} technical={technical} title={p.title} current={branch} diagnosis={branch} path={TRIAGE.slice(0, Math.max(0, at)).map((n) => ({ id: n.id, answer: false }))} />;
}
