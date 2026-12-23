"use client";

import { BAY_H, fromSlot, hubToSlot, Mover, Pallet, ReferenceSheet, slotTop, toSlot, useStateAt, type PalletSize } from "../spark-floor";
import { PAD, bayCenter, copyPath, doorOut, ordersFrom, padOf, PRODUCTS_AT, resultPath, SHEET_HOME, TO_BOOTH } from "./world";
import { HashBoard, Hub, Lookup, MergeZipper, PadPallet, Trip, Window } from "./parts";

/*
 * The two choreographies of the lesson, as functions of the playhead. A run starts at `t0` and every offset is
 * scaled by `k` (1 = the pace of the Mechanism steps; Predict plays them faster). Times are ms at 1x.
 */

export interface RunProps {
  t0?: number;
  k?: number;
}

export const ORDER_PALLETS = 8;
export const REDUCERS = 4;

/* ── Broadcast hash join: copy the small side to every workstation; the orders never move ── */

export const B = {
  out: 500,
  collected: 2100,
  copy: 2500,
  copyGap: 260,
  copyDur: 1400,
  orders: 3000,
  orderGap: 180,
  orderDur: 1300,
  run: 5600,
  runEnd: 7000,
  res: 7000,
  resGap: 140,
  resDur: 1400,
  end: 9800,
} as const;
/** When copy i (0–3) lands on its workstation. */
export const copyDone = (i: number) => B.copy + i * B.copyGap + B.copyDur;
const orderIn = (i: number) => B.orders + i * B.orderGap;
const resultAt = (i: number) => B.res + i * B.resGap;

export function BroadcastRun({ t0 = 0, k = 1 }: RunProps) {
  const T = (ms: number) => t0 + ms * k;
  return (
    <>
      <Mover path={TO_BOOTH} t0={T(B.out)} t1={T(B.collected)} showBefore showAfter={false}>
        <Pallet c={0} r={0} size="small" state="queued" scale={0.7} />
      </Mover>
      <Window from={T(B.collected)}>
        <ReferenceSheet c={SHEET_HOME[0]} r={SHEET_HOME[1]} h={SHEET_HOME[2]} hover={{ factory: "ORIGINAL SHEET", real: "The small table, collected by the driver" }} />
      </Window>
      {Array.from({ length: 4 }, (_, i) => (
        <Mover key={`copy${i}`} path={copyPath(i)} t0={T(B.copy + i * B.copyGap)} t1={T(copyDone(i))} arc={70} showBefore={false}>
          <ReferenceSheet c={0} r={0} scale={0.9} />
        </Mover>
      ))}
      {Array.from({ length: ORDER_PALLETS }, (_, i) => {
        const { bay, pad } = padOf(i);
        const [c, r, h] = slotTop(bay, pad);
        const [bc, br] = bayCenter(bay);
        return (
          <g key={`o${i}`}>
            <Trip path={toSlot(bay, pad, ordersFrom(i))} t0={T(orderIn(i))} t1={T(orderIn(i) + B.orderDur)} size="large" showBefore showAfter={false} />
            <PadPallet bay={bay} pad={pad} from={T(orderIn(i) + B.orderDur)} to={T(resultAt(i))} runAt={T(B.run)} size="large" />
            <Lookup a={[c, r, h + 0.15]} b={[bc, br, BAY_H + 0.1]} from={T(B.run)} to={T(B.runEnd)} />
            <Trip path={resultPath(bay, pad)} t0={T(resultAt(i))} t1={T(resultAt(i) + B.resDur)} size="large" state="done" />
          </g>
        );
      })}
    </>
  );
}

/* ── Sort-merge and shuffle hash join: shuffle both sides by the key, then zip or probe ───── */

export const S = {
  in0: 400,
  inGap: 170,
  inDur: 1300,
  prod0: 600,
  prodGap: 250,
  hub0: 3200,
  hubGap: 110,
  hubDur: 1300,
  write: 3300,
  fetch: 5800,
  out0: 6200,
  outGap: 140,
  outDur: 1300,
  post0: 8500,
  res0: 10200,
  resGap: 200,
  resDur: 1500,
  idle: 8600,
  end: 12900,
} as const;
const ordersIn = (i: number) => S.in0 + i * S.inGap;
const productsIn = (j: number) => S.prod0 + j * S.prodGap;
const ordersHub = (i: number) => S.hub0 + i * S.hubGap;
const productsHub = (j: number) => S.hub0 + (ORDER_PALLETS + j) * S.hubGap;
const sortedOrdersOut = (q: number) => S.out0 + q * 2 * S.outGap;
const sortedProductsOut = (q: number) => S.out0 + (q * 2 + 1) * S.outGap;
const shuffleResult = (q: number) => S.res0 + q * S.resGap;
/** The playhead span in which the shuffle's bytes cross the network (pallets travelling into the hub). */
export const SHUFFLE_BYTES = { from: S.hub0, to: productsHub(REDUCERS - 1) + S.hubDur } as const;

export function ShuffleRun({ t0 = 0, k = 1, kind, productsSize = "small" }: RunProps & { kind: "merge" | "hash"; productsSize?: PalletSize }) {
  const T = (ms: number) => t0 + ms * k;
  return (
    <>
      <Hub writeAt={T(S.write)} fetchAt={T(S.fetch)} doneAt={T(S.idle)} />
      {Array.from({ length: ORDER_PALLETS }, (_, i) => {
        const { bay, pad } = padOf(i);
        return (
          <g key={`o${i}`}>
            <Trip path={toSlot(bay, pad, ordersFrom(i))} t0={T(ordersIn(i))} t1={T(ordersIn(i) + S.inDur)} size="large" showBefore showAfter={false} />
            <PadPallet bay={bay} pad={pad} from={T(ordersIn(i) + S.inDur)} to={T(ordersHub(i))} size="large" />
            <Trip path={fromSlot(bay, pad, bay)} t0={T(ordersHub(i))} t1={T(ordersHub(i) + S.hubDur)} size="large" state="idle" showAfter={false} />
          </g>
        );
      })}
      {Array.from({ length: REDUCERS }, (_, j) => (
        <g key={`p${j}`}>
          <Trip path={toSlot(j, PAD.products, PRODUCTS_AT)} t0={T(productsIn(j))} t1={T(productsIn(j) + S.inDur)} size={productsSize} showBefore showAfter={false} />
          <PadPallet bay={j} pad={PAD.products} from={T(productsIn(j) + S.inDur)} to={T(productsHub(j))} size={productsSize} />
          <Trip path={fromSlot(j, PAD.products, j)} t0={T(productsHub(j))} t1={T(productsHub(j) + S.hubDur)} size={productsSize} state="idle" showAfter={false} />
        </g>
      ))}
      {Array.from({ length: REDUCERS }, (_, q) => {
        const [bc, br] = bayCenter(q);
        const [oc, orr, oh] = slotTop(q, PAD.orders);
        return (
          <g key={`r${q}`}>
            <Trip path={hubToSlot(q, PAD.orders, doorOut(q))} t0={T(sortedOrdersOut(q))} t1={T(sortedOrdersOut(q) + S.outDur)} size="large" state="idle" tab={q} showAfter={false} />
            <Trip path={hubToSlot(q, PAD.products, doorOut(q))} t0={T(sortedProductsOut(q))} t1={T(sortedProductsOut(q) + S.outDur)} size={productsSize} state="idle" tab={q} showAfter={false} />
            <PadPallet bay={q} pad={PAD.orders} from={T(sortedOrdersOut(q) + S.outDur)} to={T(shuffleResult(q))} runAt={T(S.post0)} size="large" tab={q} />
            <PadPallet bay={q} pad={PAD.products} from={T(sortedProductsOut(q) + S.outDur)} to={T(shuffleResult(q))} size={productsSize} tab={q} />
            {kind === "merge" ? (
              <Window from={T(S.post0)} to={T(shuffleResult(q))}>
                <MergeZipper c={bc} r={br} zipping />
              </Window>
            ) : (
              <>
                <BoardAt c={bc} r={br} t={[T(S.post0), T(S.post0 + 500), T(S.post0 + 1000)]} to={T(shuffleResult(q))} />
                <Lookup a={[oc, orr, oh + 0.15]} b={[bc, br, BAY_H + 0.1]} from={T(S.post0 + 1000)} to={T(shuffleResult(q))} />
              </>
            )}
            <Trip path={resultPath(q, PAD.orders)} t0={T(shuffleResult(q))} t1={T(shuffleResult(q) + S.resDur)} size="large" state="done" />
          </g>
        );
      })}
    </>
  );
}

/** A hash board that fills in three steps (building) and then probes. */
function BoardAt({ c, r, t, to }: { c: number; r: number; t: readonly [number, number, number]; to: number }) {
  const fill = useStateAt<"a" | "b" | "c">(
    [
      [t[1], "b"],
      [t[2], "c"],
    ],
    "a",
  );
  const f = fill === "a" ? 0.34 : fill === "b" ? 0.67 : 1;
  return (
    <Window from={t[0]} to={to}>
      <HashBoard c={c} r={r} fill={f} probing={fill === "c"} />
    </Window>
  );
}
