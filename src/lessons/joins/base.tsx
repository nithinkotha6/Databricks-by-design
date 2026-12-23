"use client";

import { Hoverable } from "@/sim/primitives/Hoverable";
import { Belt } from "@/sim/primitives/objects";
import { Floor } from "@/sim/primitives/shapes";
import { FloorBase } from "../spark-floor";
import { CORES, WORKERS } from "./model";
import { ORDERS_BELT, ORDERS_LOT, ORDERS_R, PRODUCTS_BELT, PRODUCTS_LOT, PRODUCTS_R } from "./world";

/*
 * The base world, drawn once under every step: the shared Spark floor (4 workstations of 8 cores, the booth,
 * the lanes) with the yard fence turned off, and the two lines of goods: the big orders line and the small
 * products line. Everything that moves, and the sorting hub and the tray, belong to each step's scene.
 */
export function Base() {
  return (
    <>
      <FloorBase executors={WORKERS} cores={CORES} yard={false} />
      <Floor f={ORDERS_LOT} tint="machine" stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
      <Floor f={PRODUCTS_LOT} tint="machine" stroke="var(--scene-lane)" dash="4 3" strokeWidth={1} />
      <Hoverable info={{ objectId: "conveyor-belt", factory: "ORDERS LINE", real: "contoso.silver.orders", description: "The big side of the join: its partitions ride in on this line" }}>
        <Belt c0={ORDERS_BELT.c0} c1={ORDERS_BELT.c1} r={ORDERS_R} running />
      </Hoverable>
      <Hoverable info={{ objectId: "conveyor-belt", factory: "PRODUCTS LINE", real: "products (illustrative table)", description: "The small side of the join" }}>
        <Belt c0={PRODUCTS_BELT.c0} c1={PRODUCTS_BELT.c1} r={PRODUCTS_R} running />
      </Hoverable>
    </>
  );
}
