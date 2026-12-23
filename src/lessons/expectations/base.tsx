"use client";

import { LineBase, PanelBase, QcBase } from "../pipeline-line";

/*
 * The base world, drawn once under every step: the silver line (the bronze bay, the belt with the gate's footprint, the silver bay) and the
 * control panel. The gold bay is not built in this lesson. Step 7 adds a closed quarantine cage; step 6 draws its own, with a live count.
 * Everything that moves (rows, the gate's counters, the event roll, the update strip) is drawn by each step's Scene.
 */
export function Base({ n }: { n: number }) {
  return (
    <>
      <PanelBase roll={false} strip={false} />
      <LineBase progress={{ gold: 0 }} caseState={false} fed={false} />
      <QcBase gate={false} cage={n === 7 ? { state: "holding", count: 5 } : false} />
    </>
  );
}
