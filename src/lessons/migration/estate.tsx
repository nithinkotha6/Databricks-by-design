"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { DUR, sec } from "@/lib/tokens/motion";
import { depth, type Footprint } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Belt, Bot, Crate } from "@/sim/primitives/objects";
import { DispatchTower, LedgerBinder, SealedWarehouse, SecurityOffice, ServiceCounter, StorageYard, Turnstile } from "@/sim/primitives/yard";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { at, box, CRATE, crateSlots, D, QUEUE, S, SYN_GATES, type LotId } from "./world";

/*
 * The two lots, drawn from existing dictionary objects. Steps and lessons decide what is focal
 * (via `Dim`) and draw their moving parts on top; nothing here is lesson-specific.
 */

const info = (objectId: string | undefined, factory: string, real: string, description?: string) => ({ objectId, factory, real, description });

export const lotBounds = (lot: LotId) => box(lot, 0, 8, 0, 8, 0);

/** A highlight ring on a footprint (the 2 px focus ring), faded in and out. */
export function Spot({ f, on }: { f: Footprint; on: boolean }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: sec(DUR.base) }} style={{ pointerEvents: "none" }}>
      <Floor f={{ ...f, c0: f.c0 - 0.25, c1: f.c1 + 0.25, r0: f.r0 - 0.25, r1: f.r1 + 0.25, h: 0 }} fill="color-mix(in srgb, var(--focus-ring) 12%, transparent)" stroke="var(--focus-ring)" strokeWidth={2} />
    </motion.g>
  );
}

type Item = { key: string; f: Footprint; el: ReactNode };
const painted = (items: Item[]) => [...items].sort((a, b) => depth(a.f) - depth(b.f)).map((i) => <g key={i.key}>{i.el}</g>);

function Crates({ lot, count, fresh = 0 }: { lot: LotId; count: number; fresh?: number }) {
  const slots = crateSlots(lot);
  return (
    <>
      {slots.slice(0, count + fresh).map(([u, v], i) => {
        const [c, r] = at(lot, u, v);
        const isFresh = i >= count;
        const synapse = lot === "synapse";
        return (
          <motion.g key={i} initial={false} animate={{ opacity: 1, y: 0 }}>
            <Hoverable
              info={info(
                "crate",
                isFresh ? "NEW CRATE" : "CRATE",
                synapse ? "Data file in ADLS" : "Parquet data file",
                isFresh ? "Newly written, not yet loaded" : synapse ? "An API or external-dataset file waiting to be loaded into Replica/Bronze" : "One of the table's files",
              )}
            >
              <Crate c={c} r={r} layer="crate" size={CRATE} state="live" />
            </Hoverable>
          </motion.g>
        );
      })}
    </>
  );
}

/* ── Synapse ──────────────────────────────────────────────────────────────────────────────── */

/** Power BI users waiting in line outside the dedicated pool's door (amber light: not served yet). */
const queueItems = (count: number): Item[] =>
  QUEUE.slice(0, count).map(([u, v], i) => {
    const [c, r] = at("synapse", u, v);
    return {
      key: `queue${i}`,
      f: { c0: c, c1: c + 0.4, r0: r, r1: r + 0.4, h: 1 },
      el: (
        <Hoverable info={info("reader-bot", "POWER BI USER", "Power BI query waiting on the dedicated pool", "Stands in line until the pool has room for the query")}>
          <Bot c={c} r={r} kind="reader" light="amber" />
        </Hoverable>
      ),
    };
  });

/** The queue drawn on its own, for steps that animate its length over time. */
export function QueueBots({ count }: { count: number }) {
  return <g>{painted(queueItems(count))}</g>;
}

export function SynapseLot({ lakeCrates = 6, fresh = 0, gates = false, beltRunning = false, sparkBusy = false, queued = 0 }: { lakeCrates?: number; fresh?: number; gates?: boolean; beltRunning?: boolean; sparkBusy?: boolean; queued?: number }) {
  const lot: LotId = "synapse";
  const yard = box(lot, S.yard.u0, S.yard.u1, S.yard.v0, S.yard.v1, 0);
  const pool = box(lot, S.pool.u0, S.pool.u1, S.pool.v0, S.pool.v1, S.pool.h);
  const items: Item[] = [
    {
      key: "pool",
      f: pool,
      el: (
        <Hoverable info={info("sealed-warehouse", "SEALED WAREHOUSE", "Dedicated SQL pool", "Holds Replica/Bronze, Silver, Gold and Views; Qlik Replicate and Synapse ETL write into it")}>
          <SealedWarehouse f={pool} />
        </Hoverable>
      ),
    },
    ...S.spark.map(([u, v], i) => {
      const [c, r] = at(lot, u, v);
      return {
        key: `spark${i}`,
        f: { c0: c, c1: c + 0.4, r0: r, r1: r + 0.4, h: 1 },
        el: (
          <Hoverable info={info("worker-bot", "WORKER BOT", "Spark pool node", "Runs the notebooks that pull APIs and external datasets")}>
            <Bot c={c} r={r} kind="worker" light={sparkBusy ? "blue" : "green"} />
          </Hoverable>
        ),
      };
    }),
    ...queueItems(queued),
  ];
  if (gates) {
    for (const g of SYN_GATES) {
      const f = box(lot, g.f.u0, g.f.u1, g.f.v0, g.f.v1, g.f.h);
      items.push({
        key: g.id,
        f,
        el: (
          <Hoverable info={info("turnstile-gate", g.factory, g.real, "One of three places a Synapse access grant lives")}>
            <Turnstile f={f} />
          </Hoverable>
        ),
      });
    }
  }
  const [bc0, br] = at(lot, S.lane.u0, (S.lane.v0 + S.lane.v1) / 2);
  const [bc1] = at(lot, S.lane.u1, 0);
  return (
    <g>
      <Floor f={lotBounds(lot)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" strokeWidth={1.25} dash="6 4" />
      <StorageYard f={yard} />
      <Hoverable info={info("conveyor-belt", "SYNAPSE ETL LANE", "Synapse ETL: copy activities, SQL scripts, stored procedures", "Runs against the dedicated pool, which Power BI shares")}>
        <Belt c0={bc0} c1={bc1} r={br} running={beltRunning} />
      </Hoverable>
      <Crates lot={lot} count={lakeCrates} fresh={fresh} />
      {painted(items)}
    </g>
  );
}

/* ── Databricks ───────────────────────────────────────────────────────────────────────────── */

export function DatabricksLot({ computeBusy = false, crates = 9, children }: { computeBusy?: boolean; crates?: number; children?: ReactNode }) {
  const lot: LotId = "databricks";
  const yard = box(lot, D.yard.u0, D.yard.u1, D.yard.v0, D.yard.v1, 0);
  const lf = box(lot, D.ledger.u0, D.ledger.u1, D.ledger.v0, D.ledger.v1, D.ledger.h);
  const of = box(lot, D.office.u0, D.office.u1, D.office.v0, D.office.v1, D.office.h);
  const cf = box(lot, D.counter.u0, D.counter.u1, D.counter.v0, D.counter.v1, D.counter.h);
  const tf = box(lot, D.tower.u0, D.tower.u1, D.tower.v0, D.tower.v1, D.tower.h);
  const gf = box(lot, D.gate.u0, D.gate.u1, D.gate.v0, D.gate.v1, D.gate.h);
  const items: Item[] = [
    { key: "ledger", f: lf, el: <Hoverable info={info("ledger", "LEDGER", "Delta log (_delta_log)", "Every change is a numbered, sealed page")}><LedgerBinder f={lf} /></Hoverable> },
    { key: "office", f: of, el: <Hoverable info={info("security-office", "SECURITY OFFICE", "Unity Catalog", "One access check for every engine")}><SecurityOffice f={of} /></Hoverable> },
    { key: "counter", f: cf, el: <Hoverable info={info("service-counter", "SERVICE COUNTER", "SQL warehouse", "Answers Power BI queries over Views; holds no data")}><ServiceCounter f={cf} /></Hoverable> },
    { key: "tower", f: tf, el: <Hoverable info={info("dispatch-tower", "DISPATCH TOWER", "Lakeflow Jobs", "Schedules and orchestrates the work")}><DispatchTower f={tf} /></Hoverable> },
    { key: "gate", f: gf, el: <Hoverable info={info("turnstile-gate", "TURNSTILE", "Unity Catalog privilege check", "The only place an access grant lives")}><Turnstile f={gf} /></Hoverable> },
    ...D.compute.map(([u, v], i) => {
      const [c, r] = at(lot, u, v);
      return {
        key: `compute${i}`,
        f: { c0: c, c1: c + 0.4, r0: r, r1: r + 0.4, h: 1 },
        el: (
          <Hoverable info={info("worker-bot", "WORKER BOT", "Databricks compute", "Starts when there is work and stops when there is not")}>
            <Bot c={c} r={r} kind="worker" light={computeBusy ? "blue" : "green"} />
          </Hoverable>
        ),
      };
    }),
  ];
  return (
    <g>
      <Floor f={lotBounds(lot)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" strokeWidth={1.25} dash="6 4" />
      <StorageYard f={yard} />
      <Crates lot={lot} count={crates} />
      {children}
      {painted(items)}
    </g>
  );
}
