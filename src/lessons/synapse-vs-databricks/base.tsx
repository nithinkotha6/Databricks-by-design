"use client";

import { Fragment } from "react";
import { Envelope } from "@/sim/primitives/objects";
import { Crate } from "@/sim/primitives/objects";
import { DatabricksLot, SynapseLot } from "../migration/estate";
import { at, crateSlots, D } from "../migration/world";
import { useArch, type Layout } from "./store";

/** Files in the lakehouse yard for a layout: crates when files are large, envelopes when they are tiny. */
export const LEVELS = {
  1: { keys: "1,000", files: 1000, mb: "500 MB", envelopes: 0, crates: 6 },
  2: { keys: "50,000", files: 50000, mb: "10 MB", envelopes: 14, crates: 0 },
  3: { keys: "2,000,000", files: 2000000, mb: "0.25 MB", envelopes: 30, crates: 0 },
} as const;
export const CLUSTERED = { files: 2000, mb: "256 MB", crates: 9, read: 6 };

const ENV_SLOTS: Array<readonly [number, number]> = Array.from({ length: 30 }, (_, i) => [D.yard.u0 + 0.35 + (i % 6) * 0.62, D.yard.v0 + 0.4 + Math.floor(i / 6) * 0.62] as const);

/** The lakehouse yard's files for steps 6–8, drawn from the store: nothing here is lesson-specific logic. */
export function LayoutFiles({ layout, level }: { layout: Layout; level: 1 | 2 | 3 }) {
  const lv = LEVELS[level];
  const crates = layout === "clustered" ? CLUSTERED.crates : lv.crates;
  const envelopes = layout === "clustered" ? 0 : lv.envelopes;
  const slots = crateSlots("databricks");
  return (
    <g>
      {slots.slice(0, crates).map(([u, v], i) => {
        const [c, r] = at("databricks", u, v);
        return (
          <Fragment key={`c${i}`}>
            <Crate c={c} r={r} layer="crate" size={0.7} />
          </Fragment>
        );
      })}
      {ENV_SLOTS.slice(0, envelopes).map(([u, v], i) => {
        const [c, r] = at("databricks", u, v);
        return <Envelope key={`e${i}`} c={c} r={r} />;
      })}
    </g>
  );
}

/** 00.02's base: both lots, with the Databricks yard's files supplied by the layout steps (6–8). */
export function Base({ n }: { n: number }) {
  const layout = useArch((s) => s.layout);
  const level = useArch((s) => s.level);
  const layoutStep = n >= 6 && n <= 8;
  return (
    <g>
      <SynapseLot lakeCrates={6} beltRunning={n === 4} />
      <DatabricksLot crates={layoutStep ? 0 : 9}>{layoutStep && n !== 6 && <LayoutFiles layout={layout} level={level} />}</DatabricksLot>
    </g>
  );
}
