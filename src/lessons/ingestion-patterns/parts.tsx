"use client";

import type { ReactNode } from "react";
import { Crate } from "@/sim/primitives/objects";
import { BRONZE_BAY, CARRY_H, FileEnvelope, fmtUnits, LANE_R, MAIN_R, Mover, slotOfFile, STUB_C1, SupplierTruck, truckPath, usePassedEach, WALL, type FeedFile, type LanePath } from "../receiving-docks";
import { fmtShare, type DockRow } from "./model";

/*
 * Parts local to lesson 07.01 (the kit has no HTML cost meter, no "appear at t" and no whole truck run):
 *   <At t>                    draws its children once the playhead has passed t (ms)
 *   <Between t0 t1>           draws its children from t0 until t1
 *   <LaneFile f appear checked at>  a file in its yard slot: it appears at `appear` (null = always there), is ticked from the start when `checked`
 *                             or once the playhead passes `at`
 *   <TruckRun go arrive crates small? />  the supplier truck drives from the SQL Server building to dock door 3 (go → arrive), unloads, crates ride
 *                             the intake belt to bronze, and the truck drives home (it returns TRUCK_UNLOAD ms after arriving and takes TRUCK_HOME ms)
 *   <CostCard title rows note>  an HTML card of modelled cost bars (one per dock), top left of the scene; every number on it is MODELLED
 */

export function At({ t, children }: { t: number; children: ReactNode }) {
  const [on] = usePassedEach([t]);
  return on ? <>{children}</> : null;
}

export function Between({ t0, t1, children }: { t0: number; t1: number; children: ReactNode }) {
  const [from, to] = usePassedEach([t0, t1]);
  return from && !to ? <>{children}</> : null;
}

export function LaneFile({ f, appear, checked, at }: { f: FeedFile; appear: number | null; checked: boolean; at: number | null }) {
  const [shown, now] = usePassedEach([appear ?? 0, at ?? Infinity]);
  if (!shown) return null;
  const [c, r] = slotOfFile(f);
  return <FileEnvelope c={c} r={r} name={f.name} format={f.format} bytes={f.bytes} state={checked || now ? "checked" : "waiting"} />;
}

const OUT = truckPath("door");
const BACK_PATH: LanePath = [...OUT].reverse();
const END_AT = OUT[OUT.length - 1];
const LOAD_PATH: LanePath = [[WALL.c1 + 0.8, LANE_R[3], CARRY_H], [STUB_C1 + 0.7, LANE_R[3], CARRY_H], [STUB_C1 + 0.7, MAIN_R, CARRY_H], [BRONZE_BAY.c0 + 0.4, MAIN_R, BRONZE_BAY.h]];

export const TRUCK_UNLOAD = 1400;
export const TRUCK_HOME = 3400;
export const CRATE_STAGGER = 300;
export const CRATE_TRAVEL = 2400;
const TRUCK_HOVER = { description: "Runs on a schedule and pulls the source's changes into streaming tables, with no landing files for you to manage" };

export function TruckRun({ go, arrive, crates, small = false }: { go: number; arrive: number; crates: number; small?: boolean }) {
  const back = arrive + TRUCK_UNLOAD;
  return (
    <>
      <Mover path={OUT} t0={go} t1={arrive} showAfter={false}>
        <SupplierTruck state="scheduled" label="SQL Server" hover={TRUCK_HOVER} />
      </Mover>
      <Between t0={arrive} t1={back}>
        <SupplierTruck c={END_AT[0]} r={END_AT[1]} state="unloading" label="SQL Server" hover={TRUCK_HOVER} />
      </Between>
      <Mover path={BACK_PATH} t0={back} t1={back + TRUCK_HOME} showAfter={false}>
        <SupplierTruck state="scheduled" label="SQL Server" hover={false} />
      </Mover>
      {Array.from({ length: crates }, (_, i) => (
        <Mover key={i} path={LOAD_PATH} t0={arrive + 200 + i * CRATE_STAGGER} t1={arrive + 200 + i * CRATE_STAGGER + CRATE_TRAVEL} showAfter={false}>
          <Crate c={-0.2} r={-0.2} layer="raw" size={small ? 0.36 : 0.5} />
        </Mover>
      ))}
    </>
  );
}

export function CostCard({ title, rows, note }: { title: string; rows: readonly DockRow[]; note: string }) {
  return (
    <div className="absolute top-20 left-4 z-10 w-60 rounded-3 border border-border-default bg-surface-raised p-3 shadow-e1 max-md:hidden" aria-label="Modelled cost per day">
      <p className="type-overline text-text-secondary">{title}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="type-mono-xs text-text-primary">{r.label}</span>
              <span className="type-mono-xs text-text-secondary">{r.applies ? `${fmtUnits(r.units)} · ${fmtShare(r.ratio)}` : "not files"}</span>
            </div>
            <span className="mt-1 block h-2 rounded-full bg-surface-sunk" aria-hidden>
              <span
                className="block h-full rounded-full transition-[width] duration-300"
                style={{ width: r.applies ? `${Math.max(2, Math.min(100, r.ratio * 100))}%` : "0%", background: r.keepsUp ? "var(--success-fill)" : "var(--danger-fill)" }}
              />
            </span>
            {r.applies && !r.keepsUp && <span className="type-mono-xs text-danger-text">BEHIND: over the day&apos;s budget</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 type-mono-xs text-text-secondary">{note}</p>
    </div>
  );
}
