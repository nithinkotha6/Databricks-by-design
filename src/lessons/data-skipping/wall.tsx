"use client";

import { useSim } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import { Plate, type Rect } from "@/sim/primitives/plates";
import { FileWall, STATIONS, ShopBase, WALL_AT, frameAt, type SkipFile } from "../tuning-shop";

/*
 * The shop of lesson 11.02, written locally on the kit's `ShopBase` / `FileWall` / `PackingSlip`: the wall zone (steps 1 to 6 and 8) and the control screen (step 7).
 * The kit's FileWall and PackingSlip are screen-aligned and keep their size ON SCREEN, so every frame position here (plates, drop targets, the slip's rows) is
 * computed from the SAME constants the kit uses (label 54 × 23 px, gap 2 px, 10 across; slip 190 px wide, rows 12 px) at the wall station. Only valid there.
 */

export const ST = STATIONS.wall;
const [CW, CH, GAP, COLS] = [54, 23, 2, 10];
const PITCH_X = CW + GAP;
const PITCH_Y = CH + GAP;

export function Base() {
  return <ShopBase zones={["wall", "screen"]} />;
}

/** The file board in frame coordinates at the wall station: [x0, y0, x1, y1]. */
export function boardRect(n = 100): Rect {
  const [x, y] = frameAt(ST, WALL_AT[0], WALL_AT[1], WALL_AT[2]);
  const rows = Math.max(1, Math.ceil(n / COLS));
  const bw = COLS * PITCH_X + GAP;
  const bh = rows * PITCH_Y + GAP;
  return [x - bw / 2, y - GAP - bh, x + bw / 2, y - GAP];
}

/** One file's label in frame coordinates. */
export function labelRect(i: number, n = 100): Rect {
  const [bx0, by0] = boardRect(n);
  const x0 = bx0 + GAP + (i % COLS) * PITCH_X;
  const y0 = by0 + GAP + Math.floor(i / COLS) * PITCH_Y;
  return [x0, y0, x0 + CW, y0 + CH];
}

/** The centre of a label's right edge (where a leader from a plate on the right can end) and of its left edge. */
export const labelEdge = (i: number, side: "left" | "right"): readonly [number, number] => {
  const [x0, y0, x1, y1] = labelRect(i);
  return [side === "left" ? x0 : x1, (y0 + y1) / 2];
};

/** The counter plaque above the board. */
export function counterRect(n = 100): Rect {
  const [bx0, by0, bx1] = boardRect(n);
  const cx = (bx0 + bx1) / 2;
  return [cx - 85, by0 - 24, cx + 85, by0 - 5];
}

/* ── The packing slip beside the board ───────────────────────────────────────────────────────── */

/** Where the slip stands: south of the pedestal, below the board. */
export const SLIP_AT = [WALL_AT[0] + 3, WALL_AT[1] + 3, 0] as const;
export const SLIP_W = 190;
export const SLIP_ROWS = 3;
const SLIP_H = 34 + SLIP_ROWS * 12;

export function slipRect(): Rect {
  const [x, y] = frameAt(ST, SLIP_AT[0], SLIP_AT[1], SLIP_AT[2]);
  return [x - SLIP_W / 2, y - SLIP_H, x + SLIP_W / 2, y];
}

/** Row i of the slip (0 = customer_id, 1 = order_date, 2 = loyalty_tier). */
export function slipRow(i: number): Rect {
  const [x0, y0, x1] = slipRect();
  const cy = y0 + 34 + i * 12 - 1.2;
  return [x0, cy - 6, x1, cy + 6];
}

/* ── Plates in frame coordinates ─────────────────────────────────────────────────────────────── */

export interface FramePlate {
  id: string;
  side: "left" | "right";
  /** Vertical centre of the plate. */
  y: number;
  to: readonly [number, number];
  factory: string[];
  technical: string[];
  ring?: string;
  /** Beside this board edge (default the board); a plate can also sit relative to the slip. */
  edgeX?: number;
}

const PLATE_W = { left: 140, right: 200 } as const;

/** Plates beside the board; leaders run from the plate's inner edge to `to`. The left of the board has about 150 px free: keep left plates to 14 characters a line. */
export function FramePlates({ items }: { items: FramePlate[] }) {
  const [bx0, , bx1] = boardRect();
  const shaped = items.map((p) => {
    const lines = Math.max(p.factory.length, p.technical.length, 1);
    const h = 24 + 16 * (lines - 1);
    const w = PLATE_W[p.side];
    const x0 = p.side === "right" ? (p.edgeX ?? bx1) + 14 : (p.edgeX ?? bx0) - 14 - w;
    const rect: Rect = [x0, p.y - h / 2, x0 + w, p.y + h / 2];
    const from = [p.side === "right" ? rect[0] : rect[2], p.y] as const;
    return { p, rect, from };
  });
  return (
    <Screen>
      {shaped.map(({ p, rect, from }) => (
        <Plate key={`l-${p.id}`} part="leader" rect={rect} factory={p.factory} technical={p.technical} from={from} to={p.to} />
      ))}
      {shaped.map(({ p, rect, from }) => (
        <Plate key={`p-${p.id}`} part="plate" rect={rect} factory={p.factory} technical={p.technical} from={from} to={p.to} ring={p.ring} />
      ))}
    </Screen>
  );
}

/** A plate beside file i's label (on the side nearer to it), at the label's own height, with a leader to the label's edge. */
export function labelPlate(id: string, i: number, factory: string[], technical: string[], ring?: string): FramePlate {
  const side = i % COLS < COLS / 2 ? "left" : "right";
  const to = labelEdge(i, side);
  return { id, side, y: to[1], to, factory, technical, ring };
}

/** Restart the step's playhead with the learner's choice (reset wipes the step's slice, so the choice is set after it). */
export function useRestart() {
  const { player } = useSim();
  return (apply?: () => void) => {
    player.reset();
    apply?.();
    player.play();
  };
}

type Col = "customer_id" | "order_date" | "loyalty_tier";

/** The wall of a layout: `kept` null shows every file as unevaluated. Default columns: order_date (d) and customer_id (c). */
export function Wall({ files, kept, focus, noStats, columns = ["order_date", "customer_id"], counter }: { files: readonly SkipFile[]; kept: readonly number[] | null; focus?: number | null; noStats?: readonly Col[]; columns?: readonly [Col, Col]; counter?: boolean | string }) {
  return <FileWall files={files} kept={kept} focus={focus ?? null} noStats={noStats} columns={columns} counter={counter ?? true} />;
}
