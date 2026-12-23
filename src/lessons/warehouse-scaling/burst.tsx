"use client";

import { World } from "@/sim/Stage";
import { cn } from "@/lib/cn";
import { AUTOSCALE_STEPS, WarehouseBay, warehouseFrameAt, type WarehouseFrame, type WarehouseResult, type WarehouseType } from "../service-counter";
import { BURST_AT, BURST_PACE, SIZE, bandOf } from "./model";
import { ArrivalStream, useMin } from "./parts";

/*
 * Shared by steps 3 to 5: the burst of dashboards on one warehouse. `useBurstFrames` gives the simulation frame at the playhead; `BurstWorld` draws the whole warehouse from it (the kit's
 * `WarehouseBay`) and sends a few query tokens in from the report screens; `AutoscaleTable` is the docs' scale-up table with the row the backlog is in lit; `scaleRows` writes the factory log
 * from the run's own events. Everything is modelled.
 */

export function useBurstFrames(run: WarehouseResult) {
  const min = useMin(BURST_PACE);
  const frame = warehouseFrameAt(run, min);
  const previous = warehouseFrameAt(run, Math.max(0, min - 0.25));
  return { min, frame, previous };
}

export function BurstWorld({ frame, previous, type, maxC }: { frame: WarehouseFrame; previous: WarehouseFrame; type: WarehouseType; maxC: number }) {
  const t0 = BURST_AT * BURST_PACE;
  return (
    <World>
      <WarehouseBay frame={frame} previous={previous} type={type} size={SIZE} maxClusters={maxC} />
      {[0, 1, 2].map((k) => (
        <ArrivalStream key={k} k={k} count={4} t0={t0 + k * 120} gap={330} dur={1500} />
      ))}
    </World>
  );
}

/** The autoscaling thresholds of classic and pro warehouses (Azure Databricks docs), with the row the current backlog estimate is in lit. */
export function AutoscaleTable({ loadMin }: { loadMin: number }) {
  const band = bandOf(loadMin);
  return (
    <table className="w-full border-separate border-spacing-0 text-left type-body-s">
      <thead>
        <tr>
          <th className="border-b border-border-default px-2 py-1 font-semibold text-text-secondary">Minutes of query load</th>
          <th className="border-b border-border-default px-2 py-1 font-semibold text-text-secondary">Clusters added</th>
        </tr>
      </thead>
      <tbody>
        {AUTOSCALE_STEPS.map((s, i) => (
          <tr key={s.fromMin} className={cn(band === i && "bg-surface-hover outline outline-1 outline-focus-ring")}>
            <td className="border-b border-border-subtle px-2 py-1 text-text-primary">{s.toMin === Infinity ? `over ${s.fromMin}` : `${s.fromMin} to ${s.toMin}`}</td>
            <td className="border-b border-border-subtle px-2 py-1 text-text-primary">{s.toMin === Infinity ? "3, plus 1 for every further 15" : s.add}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Log rows from a run's own scale events (ms on the playhead), plus the burst arriving. */
export function scaleRows(run: WarehouseResult, burstLine: string): Array<{ at: number | undefined; line: string }> {
  const rows: Array<{ at: number | undefined; line: string }> = [{ at: 1, line: `● ${run.config.type} warehouse, ${run.config.minClusters} to ${run.config.maxClusters} clusters, Medium` }, { at: BURST_AT * BURST_PACE, line: burstLine }];
  for (const e of run.events) {
    if (e.type === "SCALED_UP") rows.push({ at: Math.round(e.min * BURST_PACE), line: `▲ Scaled up: ${e.clusters} clusters now serving` });
    else if (e.type === "SCALED_DOWN") rows.push({ at: Math.round(e.min * BURST_PACE), line: `● Scaled down to ${e.clusters} after quiet time` });
  }
  const gone = run.frames.find((f) => f.min > BURST_AT + 3 && f.queued === 0);
  if (gone) rows.push({ at: Math.round(gone.min * BURST_PACE), line: "✓ The queue is empty" });
  return rows.slice(0, 9);
}
