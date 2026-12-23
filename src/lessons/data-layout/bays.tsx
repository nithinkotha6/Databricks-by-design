"use client";

import { Crate } from "@/sim/primitives/objects";
import type { Footprint } from "@/sim/iso";
import { PartitionRoom, RoomField, ShelvingRack, ZPath, roomCell } from "../tuning-shop";
import { SAMPLE_ROOMS, openRooms, roomLabel, type QueryId } from "./model";
import { FIELD, RACK, RackLights, ZF, ZLights, litCount, zTiles, type LightOrder } from "./parts";

/*
 * The three bays of the lesson as scene pieces (all pure functions of their props; Scenes put them in <World>):
 *   DateRooms     the rooms bay laid out by date: 12 of the 730 date rooms, each with a crate or two; a filter opens some and prunes the rest
 *   CustomerRooms the rooms bay laid out by customer_id: a dense field of tiny rooms (a sample of the million)
 *   ZBay          the Z-path (applied / stale) with the tiles a query read lit
 *   RackBay       the shelving rack (sorted / resorting / auto) with the crates a query read lit
 */

export const queryOrder = (q: QueryId | null): LightOrder => (q === "customerOne" ? "customer" : "date");

export function DateRooms({ q }: { q: QueryId | null }) {
  const open = q ? openRooms(q) : null;
  return (
    <>
      {Array.from({ length: SAMPLE_ROOMS }, (_, i) => {
        const f = roomCell(i);
        const state = open && !open.includes(i) ? "pruned" : "scanned";
        return (
          <g key={i}>
            <PartitionRoom f={f} label={roomLabel(i)} state={state} />
            {[0, 1].map((k) => (
              <Crate key={k} c={f.c0 + 0.4 + k * 1.1} r={f.r0 + 0.75} layer="silver" size={0.7} state={state === "pruned" ? "pruned" : "live"} slip={false} />
            ))}
          </g>
        );
      })}
    </>
  );
}

/** `scanned` is the share (0 to 1) of the drawn rooms a query opens. */
export function CustomerRooms({ scanned, rooms = 1_000_000, f = FIELD }: { scanned: number; rooms?: number; f?: Footprint }) {
  return <RoomField f={f} rooms={rooms} shown={288} scanned={scanned} label={`${rooms.toLocaleString("en-US")} rooms`} />;
}

export function ZBay({ frac = 0, order = "date", stale = 0, lit = true, axes }: { frac?: number; order?: LightOrder; stale?: number; lit?: boolean; axes?: readonly [string, string] }) {
  return (
    <>
      <ZPath f={ZF} state={stale > 0 ? "stale" : "applied"} staleCount={Math.max(1, Math.round(stale * 16))} axes={axes} />
      {lit && <ZLights tiles={zTiles(frac, order)} />}
    </>
  );
}

export const RACK_RANGES: Record<"date" | "customer", readonly string[]> = {
  date: ["2025 H1", "2025 H2", "2026 H1", "2026 H2"],
  customer: ["0–250k", "250–500k", "500–750k", "750k–1M"],
};

export function RackBay({ frac = 0, order = "date", state = "sorted", keys, rangesBy, lit = true }: { frac?: number; order?: LightOrder; state?: "sorted" | "resorting" | "auto"; keys?: readonly string[]; rangesBy?: "date" | "customer"; lit?: boolean }) {
  const first = rangesBy ?? (keys?.[0] === "customer_id" ? "customer" : "date");
  return (
    <>
      <ShelvingRack c={RACK.c} r={RACK.r} length={RACK.length} depth={RACK.depth} height={RACK.height} shelves={RACK.shelves} slots={RACK.slots}       ranges={RACK_RANGES[first]} state={state} keys={keys} />
      {lit && <RackLights lit={litCount(frac, RACK.shelves * RACK.slots)} order={order} />}
    </>
  );
}
