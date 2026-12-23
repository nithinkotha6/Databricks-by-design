"use client";

import { motion } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { depth } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Bot, Crate } from "@/sim/primitives/objects";
import { Dim, LedgerBinder, SealedWarehouse, SecurityOffice, StorageYard, Turnstile } from "@/sim/primitives/yard";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { useLake } from "./store";
import { at, box, ENGINES, GATE_FRACTION, LEDGER, LOT_ORDER, OFFICE, OLD_FILES, CRATE, SHELL, slot, TOTALS, TURNSTILE, YARD, type LotId } from "./world";

/*
 * The base world — three lots drawn once under every step (it never remounts, so nothing blinks
 * as the camera flies). Each step's scene draws its moving parts on top. Lots that a step is not
 * about recede to 40% saturation (Visual Bible 2.11).
 */

const ALL: LotId[] = ["warehouse", "lake", "lakehouse"];
const FOCAL: Record<number, LotId[]> = {
  1: ALL,
  2: ["warehouse"],
  3: ["lake"],
  4: ["lake"],
  5: ["lake"],
  6: ["lakehouse"],
  7: ["warehouse", "lakehouse"],
  8: ALL,
};

/** Steps whose scene draws a lot's crates itself (writers landing files, yard blocks). */
const SCENE_DRAWS_CRATES = (n: number, lot: LotId) => (lot === "lake" && (n === 4 || n === 5)) || (lot === "lakehouse" && (n === 6 || n === 7));
const SHOW_ENGINES = (n: number) => n === 1 || n === 3 || n === 8;

const lotBounds = (lot: LotId) => box(lot, 0, 8, 0, 8, 0);

function RestingCrates({ lot }: { lot: LotId }) {
  return (
    <>
      {[...OLD_FILES, TOTALS].map((f) => {
        const s = slot(f.slot);
        const [c, r] = at(lot, s.u, s.v);
        return (
          <Hoverable key={f.id} info={{ objectId: "crate", factory: "CRATE", real: "Parquet data file", description: f.who === "T" ? "The shared totals file" : "One of the table's files" }}>
            <Crate c={c} r={r} layer="crate" size={CRATE} />
          </Hoverable>
        );
      })}
    </>
  );
}

function Warehouse({ n, nodes }: { n: number; nodes: number }) {
  const k = 1 + (nodes - 1) * 0.16;
  return (
    <Hoverable info={{ objectId: "sealed-warehouse", factory: "SEALED WAREHOUSE", real: "Traditional data warehouse", description: "Storage and engine sealed in one shell" }} focusable={n === 2}>
      <motion.g initial={false} animate={{ scale: k }} transition={{ duration: sec(DUR.base), ease: EASE.standard }} style={{ originX: 0.5, originY: 1 }}>
        <SealedWarehouse f={box("warehouse", SHELL.u0, SHELL.u1, SHELL.v0, SHELL.v1, SHELL.h)} />
      </motion.g>
    </Hoverable>
  );
}

function YardLot({ lot, n }: { lot: LotId; n: number }) {
  const ledgerOn = useLake((s) => s.ledgerOn);
  const officeOn = useLake((s) => s.officeOn);
  const house = lot === "lakehouse";
  const governed = house && !(n === 6 && !officeOn);
  const ledgered = house && !(n === 6 && !ledgerOn);
  const items: Array<{ key: string; depth: number; el: React.ReactNode }> = [];
  if (!SCENE_DRAWS_CRATES(n, lot)) items.push({ key: "crates", depth: 0, el: <RestingCrates lot={lot} /> });
  if (SHOW_ENGINES(n)) {
    for (const e of ENGINES) {
      const [c, r] = at(lot, e.u, e.v);
      items.push({
        key: e.id,
        depth: c * 2 + r * 2,
        el: (
          <Hoverable info={{ objectId: "worker-bot", factory: e.factory, real: e.real, description: "An engine that reads and writes the open files" }}>
            <Bot c={c} r={r} kind="worker" light="green" />
          </Hoverable>
        ),
      });
    }
  }
  if (house) {
    const lf = box(lot, LEDGER.u0, LEDGER.u1, LEDGER.v0, LEDGER.v1, LEDGER.h);
    const of = box(lot, OFFICE.u0, OFFICE.u1, OFFICE.v0, OFFICE.v1, OFFICE.h);
    items.push({
      key: "ledger",
      depth: depth(lf),
      el: (
        <motion.g initial={false} animate={{ opacity: ledgered ? 1 : 0.25 }} transition={{ duration: sec(DUR.base) }}>
          <Hoverable info={{ objectId: "ledger", factory: "LEDGER", real: "Delta log (_delta_log)", description: "Every change is a numbered, sealed page" }}>
            <LedgerBinder f={lf} />
          </Hoverable>
        </motion.g>
      ),
    });
    items.push({
      key: "office",
      depth: depth(of),
      el: (
        <motion.g initial={false} animate={{ opacity: governed ? 1 : 0.25 }} transition={{ duration: sec(DUR.base) }}>
          <Hoverable info={{ objectId: "security-office", factory: "SECURITY OFFICE", real: "Unity Catalog", description: "Checks every badge at the gate" }}>
            <SecurityOffice f={of} />
          </Hoverable>
        </motion.g>
      ),
    });
    const tf = box(lot, TURNSTILE.u0, TURNSTILE.u1, TURNSTILE.v0, TURNSTILE.v1, TURNSTILE.h);
    items.push({
      key: "turnstile",
      depth: depth(tf),
      el: (
        <motion.g initial={false} animate={{ opacity: governed ? 1 : 0.25 }} transition={{ duration: sec(DUR.base) }}>
          <Turnstile f={tf} />
        </motion.g>
      ),
    });
  }
  items.sort((a, b) => a.depth - b.depth);
  return (
    <g>
      <StorageYard f={box(lot, YARD.u0, YARD.u1, YARD.v0, YARD.v1, 0)} gate={GATE_FRACTION} />
      {items.map((i) => (
        <g key={i.key}>{i.el}</g>
      ))}
    </g>
  );
}

/** The warehouse's size: the whole building grows with capacity, whether the learner added it or Step 7's workload demands it. */
function useWarehouseNodes(n: number) {
  const added = useLake((s) => s.added);
  const clerks = useLake((s) => s.clerks);
  const data = useLake((s) => s.data);
  return n === 7 ? Math.max(data, Math.ceil(clerks / 2)) : n === 2 ? 1 + added : 1;
}

export function Base({ n }: { n: number }) {
  const inspect = useLake((s) => s.inspect);
  const nodes = useWarehouseNodes(n);
  const focal = FOCAL[n] ?? ALL;
  return (
    <g>
      {LOT_ORDER.map((lot) => (
        <Dim key={lot} on={!focal.includes(lot)}>
          <Floor f={lotBounds(lot)} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke={n === 1 && inspect === lot ? "var(--ink)" : "var(--scene-lane)"} strokeWidth={n === 1 && inspect === lot ? 2.5 : 1.25} dash={n === 1 && inspect === lot ? undefined : "6 4"} />
          {lot === "warehouse" ? <Warehouse n={n} nodes={nodes} /> : <YardLot lot={lot} n={n} />}
        </Dim>
      ))}
    </g>
  );
}
