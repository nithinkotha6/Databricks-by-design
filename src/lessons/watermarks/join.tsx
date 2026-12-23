"use client";

import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { Hovered, info, Plaque, useMark } from "../security-office/parts";
import { BELT_H, clock, ConveyorBelt, EventRecord, HoldingArea, JOIN_OUT, ORDERS_BELT, SHIPMENTS_BELT, ZONES, type HoldItem } from "../conveyor-hall";
import type { JoinRow } from "./data";

/* The join zone of lesson 06.03: a local VARIANT of the kit's `JoinBase` with a wider holding area (up to ten rows wait on one side in the captured run), plus the rows arriving on the belts. */

export const HOLD: Footprint = { c0: 8.5, c1: 29, r0: 36.2, r1: 39.8, h: 0 };

export function JoinScene({ items, arrivals }: { items: readonly HoldItem[]; arrivals: readonly JoinRow[] }) {
  const { px } = useMark();
  const tray: Footprint = { c0: JOIN_OUT[0] - 1, c1: JOIN_OUT[0] + 1, r0: JOIN_OUT[1] - 1, r1: JOIN_OUT[1] + 1, h: 0 };
  const [ox, oy] = W(JOIN_OUT[0] - 0.8, JOIN_OUT[1] + 1, 0);
  const [ax, ay] = W(ORDERS_BELT.c0 + 0.2, ORDERS_BELT.r - 0.9);
  const [bx, by] = W(SHIPMENTS_BELT.c0 + 0.2, SHIPMENTS_BELT.r + 0.9);
  const seen = { order: 0, shipment: 0 };
  return (
    <>
      <Floor f={ZONES.join} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      <ConveyorBelt c0={ORDERS_BELT.c0} c1={ORDERS_BELT.c1} r={ORDERS_BELT.r} state="running" beacon={false} />
      <ConveyorBelt c0={SHIPMENTS_BELT.c0} c1={SHIPMENTS_BELT.c1} r={SHIPMENTS_BELT.r} state="running" beacon={false} />
      <Plaque x={ax} y={ay} text="ORDERS · contoso.bronze.orders" size={px(7)} anchor="start" />
      <Plaque x={bx} y={by} text="SHIPMENTS · contoso.bronze.shipments" size={px(7)} anchor="start" />
      <HoldingArea f={HOLD} state="waiting" items={items} label="STATE: BOTH SIDES BUFFERED" />
      <Hovered i={info("result-tray", "OUTPUT TRAY", "Join output", "Matched order-and-shipment pairs leave here")}>
        <g>
          <Floor f={tray} tint="paper" stroke="var(--scene-lane)" strokeWidth={1} />
          <polygon points={pts(boxFaces(WORLD_SPACE, { ...tray, h: 0.04 }).top)} fill="var(--mat-paper-top)" opacity={0.7} />
          <Plaque x={ox} y={oy + px(8)} text="MATCHED" size={px(7)} anchor="start" />
        </g>
      </Hovered>
      {arrivals.map((a) => {
        const k = seen[a.side]++;
        const belt = a.side === "order" ? ORDERS_BELT : SHIPMENTS_BELT;
        return <EventRecord key={a.id} c={4.5 + k * 1.9} r={belt.r} h={BELT_H} time={clock(a.min)} state="onTime" scale={0.9} hover={{ real: `${a.side === "order" ? "Order" : "Shipment"} ${a.key} · event time ${clock(a.min)}` }} />;
      })}
    </>
  );
}
