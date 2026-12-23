"use client";

import { Hoverable } from "@/sim/primitives/Hoverable";
import { Floor } from "@/sim/primitives/shapes";
import type { Footprint } from "@/sim/iso";
import { CSV_MB, FILE_MB } from "./data";
import { LidCrate, type Num } from "./crate";
import { CSV_BIG, CSV_TWIN, PQ, crateBox } from "./world";

/*
 * The crates on the reading bench: the silver Parquet crate, its kraft CSV twin (step 2), and the
 * long kraft crate the same rows fill as CSV (step 6). Clicking or pressing Enter on a crate opens
 * its Inspect lens.
 */

export const PQ_BOX: Footprint = crateBox(PQ);
export const CSV_TWIN_BOX: Footprint = crateBox(CSV_TWIN);

const ring = (f: Footprint): Footprint => ({ c0: f.c0 - 0.22, c1: f.c1 + 0.22, r0: f.r0 - 0.22, r1: f.r1 + 0.22, h: 0 });

export function ParquetCrate({ lid = 0, slip = 1, glow = 0, ghost = false, pruned = false, selected = false, onOpen, focusable = true }: { lid?: Num; slip?: Num; glow?: Num; ghost?: boolean; pruned?: boolean; selected?: boolean; onOpen?: () => void; focusable?: boolean }) {
  return (
    <g>
      {selected && <Floor f={ring(PQ_BOX)} stroke="var(--focus-ring)" strokeWidth={2} />}
      <Hoverable
        info={{ objectId: "crate", factory: "CRATE", real: "A Parquet file", description: "One day of orders. Open its Inspect lens to look inside", metrics: [FILE_MB] }}
        focusable={focusable}
        onActivate={onOpen}
        label="The Parquet crate: open the Inspect lens"
      >
        <LidCrate f={PQ_BOX} lid={lid} slip={slip} glow={glow} ghost={ghost} pruned={pruned} />
      </Hoverable>
    </g>
  );
}

/** The kraft CSV twin: the same orders as text, with no packing slip (a CSV file has no footer). */
export function CsvTwin({ selected = false, ghost = false }: { selected?: boolean; ghost?: boolean }) {
  return (
    <g>
      {selected && <Floor f={ring(CSV_TWIN_BOX)} stroke="var(--focus-ring)" strokeWidth={2} />}
      <Hoverable info={{ objectId: "raw-delivery", factory: "RAW DELIVERY", real: "The same orders as a CSV file", description: "Rows of text, one after another. No footer, no statistics" }}>
        <LidCrate f={CSV_TWIN_BOX} mat="raw" slip={0} ghost={ghost} />
      </Hoverable>
    </g>
  );
}

/** The CSV file of step 6: one long kraft crate, scanned end to end. */
export function CsvCrate({ lid = 0 }: { lid?: Num }) {
  return (
    <Hoverable info={{ objectId: "raw-delivery", factory: "RAW DELIVERY", real: "The same rows as a CSV file", description: "No footer and no statistics: every byte is read", metrics: [CSV_MB] }}>
      <LidCrate f={CSV_BIG} mat="raw" slip={0} lid={lid} />
    </Hoverable>
  );
}
