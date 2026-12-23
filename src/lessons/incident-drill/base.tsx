"use client";

import { W } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { AllPurposeBay, bayOf, meterAt } from "../dispatch-tower";
import { BayBase, LineBase, PowerMeter, WallBase, Plaque, useMark } from "../repair-bay";
import { GenealogyBase, type LineageNodeId } from "../security-office";
import { fixedAtEntry, IDLE_DBU_PER_HOUR, stripOf } from "./model";
import { useIncident } from "./store";

/*
 * The persistent world under every step, driven by store state only (the learner's choices); everything that follows the playhead is a step's Scene.
 *   1, 2, 3, 5  the factory strip (step 1 and 2: only what the learner has found is lit)   4  nothing: the step's Scene draws the strip so the chain can light it station by station
 *   6           the Security Office's genealogy zone (lineage)   7, 8  the monitor wall, the strip dimmed   9  the Dispatch Tower's all-purpose bay   10  the repair bay (the RCA desk)
 */

const IDLE_MIN = 607;

function IdleBay({ stopped, autoTerm }: { stopped: boolean; autoTerm: boolean }) {
  const { px } = useMark();
  const f = bayOf(2);
  const [mc, mr, mh] = meterAt(2);
  const [x, y] = W(f.c0 + 0.2, f.r1 + 0.05, 0);
  if (!stopped) return <AllPurposeBay i={2} busy={0} users={0} idleMin={IDLE_MIN} meter={`${IDLE_DBU_PER_HOUR} DBU/h`} />;
  return (
    <g>
      <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <Plaque x={x + px(2)} y={y + px(7)} text={autoTerm ? "ALL-PURPOSE · terminated, auto-terminate on" : "ALL-PURPOSE · terminated"} size={px(6.6)} anchor="start" />
      <PowerMeter c={mc} r={mr} h={mh} state="idle" readout="0.0 DBU/h" />
    </g>
  );
}

export function Base({ n }: { n: number }) {
  const fixedStore = useIncident((s) => s.fixed);
  const found = useIncident((s) => s.found);
  const marked = useIncident((s) => s.marked);
  const stopped = useIncident((s) => s.stopped);
  const autoTerm = useIncident((s) => s.autoTerm);
  const fixed = n === 5 || n === 8 || n === 9 ? fixedStore : fixedAtEntry(n);
  const strip = stripOf(n, fixed, n <= 2 ? found : []);
  if (n === 4) return <g />;
  if (n === 6) return <GenealogyBase highlight={["t_bronze_orders", ...marked] as LineageNodeId[]} board={false} outside />;
  if (n === 9) return <IdleBay stopped={stopped} autoTerm={autoTerm === "on"} />;
  if (n === 10) return <BayBase />;
  if (n === 7 || n === 8)
    return (
      <g>
        <WallBase />
        <LineBase state={strip} dim />
      </g>
    );
  return <LineBase state={strip} />;
}
