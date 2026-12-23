"use client";

import { Belt, Bot } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim, LedgerBinder, Page, StorageYard } from "@/sim/primitives/yard";
import { W, type Footprint } from "@/sim/iso";
import { Hovered, info, Plaque, useMark } from "../security-office/parts";
import { ControlScreen } from "./parts";
import {
  BAYS,
  CARD_AT,
  EXEC_AT,
  IN_LANE,
  LEDGER_F,
  OUT_F,
  OUT_LANE,
  READER_AT,
  SIDE_TRAY_AT,
  SMALL_AT,
  STAGE_F,
  SWARM_F,
  TOWER_AT,
  ZONES,
  box,
  pageAt,
  type BayId,
  type ZoneId,
} from "./world";

/*
 * Persistent Bases of the Tuning Shop: draw the zone(s) your lesson needs in its `Base` (drawn once under every step: drive them from store state only;
 * everything that changes is a Scene part from parts.tsx on top). Every Base takes `dim` (context at 40% saturation).
 *
 *   <YardBase dim />                  the landing yard: fence, the reader forklift (a reader bot) and the heap's footprint (put an EnvelopeSwarm on SWARM_F)
 *   <PressBase pages? dim />          the press zone: in lane, out lane, the crate landing pad, the Delta ledger (`pages` = version numbers, each a sealed page `v213`)
 *   <WallBase dim />                  the wall zone's floor and sign (the FileWall part draws its own plinth and board)
 *   <LayoutBase bays? dim />          the three bays (`rooms` | `z` | `rack`, default all) with their signs; put RoomField / PartitionRoom, ZPath, ShelvingRack on them
 *   <DockBase lanes? dim />           the dock: floor, the tower's pad, the side tray, the small side's table and 4 executor pads (draw SkewDock on top)
 *   <ScreenBase dim />                the control screen on its wall (put QueryProfileCard / TaskHistogram on CARD_AT)
 *   <ShopBase zones? dim />           the whole shop or any subset (default all), drawn back to front
 */

const ZoneFloor = ({ zone }: { zone: ZoneId }) => <Floor f={ZONES[zone]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

function Sign({ zone, text, u = 0.6, v = 0.8 }: { zone: ZoneId; text: string; u?: number; v?: number }) {
  const { px } = useMark();
  const [x, y] = W(ZONES[zone].c0 + u, ZONES[zone].r0 + v, 0);
  return <Plaque x={x} y={y - px(2)} text={text} size={px(7.5)} anchor="start" />;
}

/* ── Yard ─────────────────────────────────────────────────────────────────────────────────── */

export function YardBase({ dim = false }: { dim?: boolean }) {
  const fence: Footprint = { c0: SWARM_F.c0 - 1, c1: SWARM_F.c1 + 5, r0: SWARM_F.r0 - 1, r1: SWARM_F.r1 + 4.5, h: 0 };
  return (
    <Dim on={dim}>
      <ZoneFloor zone="yard" />
      <StorageYard f={fence} gate={[0.5, 0.75]} />
      <Hovered i={info("reader-bot", "READER FORKLIFT", "A query reading the table", "It makes one trip per file: list it, open it, read it")}>
        <Bot c={READER_AT[0]} r={READER_AT[1]} kind="reader" light="green" scale={1.5} />
      </Hovered>
      <Sign zone="yard" text="LANDING YARD · contoso.bronze.orders" />
    </Dim>
  );
}

/* ── Press ────────────────────────────────────────────────────────────────────────────────── */

export interface PressBaseProps {
  /** Version numbers of the sealed ledger pages shown (the OPTIMIZE commit is the last). */
  pages?: readonly number[];
  dim?: boolean;
}

export function PressBase({ pages = [], dim = false }: PressBaseProps) {
  const { px } = useMark();
  const [ox, oy] = W(OUT_F.c0, OUT_F.r0 - 0.2, 0);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="press" />
      <Belt c0={IN_LANE.c0} c1={IN_LANE.c1} r={IN_LANE.r} running={false} />
      <Belt c0={OUT_LANE.c0} c1={OUT_LANE.c1} r={OUT_LANE.r} running={false} />
      <Floor f={{ ...OUT_F, h: 0 }} tint="paper" stroke="var(--mat-paper-edge)" dash="4 3" />
      <Plaque x={ox} y={oy - px(4)} text="FULL CRATES" size={px(7)} anchor="start" />
      <Hovered i={info("ledger", "LEDGER", "Delta log (_delta_log)", "Every OPTIMIZE is one commit: many remove actions and a few add actions")}>
        <LedgerBinder f={LEDGER_F} />
      </Hovered>
      {pages.map((v, i) => {
        const [pc, pr] = pageAt(i);
        return <Page key={v} c={pc} r={pr} n={v} state="sealed" fontSize={6} />;
      })}
      <Sign zone="press" text="PRESS BAY · OPTIMIZE" />
    </Dim>
  );
}

/* ── Wall ─────────────────────────────────────────────────────────────────────────────────── */

export function WallBase({ dim = false }: { dim?: boolean }) {
  return (
    <Dim on={dim}>
      <ZoneFloor zone="wall" />
      <Sign zone="wall" text="FILE WALL · statistics in the log" />
    </Dim>
  );
}

/* ── Layout bays ──────────────────────────────────────────────────────────────────────────── */

const BAY_SIGN: Record<BayId, string> = {
  rooms: "PARTITION ROOMS",
  z: "Z-PATH",
  rack: "SHELVING RACK",
};

export interface LayoutBaseProps {
  bays?: readonly BayId[];
  dim?: boolean;
}

export function LayoutBase({ bays = ["rooms", "z", "rack"], dim = false }: LayoutBaseProps) {
  const { px } = useMark();
  return (
    <Dim on={dim}>
      <ZoneFloor zone="layout" />
      {bays.map((b) => {
        const [x, y] = W((BAYS[b].c0 + BAYS[b].c1) / 2, BAYS[b].r0 - 0.2, 0);
        return (
          <g key={b}>
            <Floor f={BAYS[b]} tint="silver" stroke="var(--mat-silver-edge)" strokeWidth={1.5} />
            <Plaque x={x} y={y - px(2)} text={BAY_SIGN[b]} size={px(7.5)} />
          </g>
        );
      })}
    </Dim>
  );
}

/* ── Dock ─────────────────────────────────────────────────────────────────────────────────── */

export interface DockBaseProps {
  /** Show the fix lanes' guide lines (default true). */
  lanes?: boolean;
  dim?: boolean;
}

export function DockBase({ lanes = true, dim = false }: DockBaseProps) {
  const { px } = useMark();
  const [sx, sy] = W(SIDE_TRAY_AT[0], SIDE_TRAY_AT[1] + 0.9, 0);
  const [tx, ty] = W(SMALL_AT[0], SMALL_AT[1] + 0.9, 0);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="dock" />
      <Floor f={{ c0: TOWER_AT[0] - 1.3, c1: TOWER_AT[0] + 1.3, r0: TOWER_AT[1] - 1.3, r1: TOWER_AT[1] + 1.3, h: 0 }} stroke="var(--scene-lane)" dash="4 3" />
      {lanes && <WorldLine points={[[TOWER_AT[0] + 1.3, TOWER_AT[1], 0.01], [ZONES.dock.c0 + 31.5, TOWER_AT[1], 0.01]]} stroke="var(--scene-lane)" width={1.25} dash="4 4" />}
      <Hovered i={info("result-tray", "SIDE TRAY", "Rows handled outside the shuffle", "Rows diverted before the shuffle (NULL or placeholder keys) wait here on their own path")}>
        <Box f={{ c0: SIDE_TRAY_AT[0] - 0.8, c1: SIDE_TRAY_AT[0] + 0.8, r0: SIDE_TRAY_AT[1] - 0.6, r1: SIDE_TRAY_AT[1] + 0.6, h: 0.1 }} mat="paper" />
      </Hovered>
      <Plaque x={sx} y={sy + px(8)} text="SIDE TRAY" size={px(7)} />
      <Box f={{ c0: SMALL_AT[0] - 0.7, c1: SMALL_AT[0] + 0.7, r0: SMALL_AT[1] - 0.5, r1: SMALL_AT[1] + 0.5, h: 0.3 }} mat="machine" />
      <Plaque x={tx} y={ty + px(8)} text="SMALL SIDE" size={px(7)} />
      {[0, 1, 2, 3].map((i) => (
        <Floor key={i} f={{ c0: EXEC_AT(i)[0] - 0.8, c1: EXEC_AT(i)[0] + 0.8, r0: EXEC_AT(i)[1] - 0.6, r1: EXEC_AT(i)[1] + 0.6, h: 0 }} tint="machine" stroke="var(--mat-machine-edge)" strokeWidth={1} />
      ))}
      <Floor f={{ ...STAGE_F, h: 0 }} stroke="var(--scene-lane)" dash="2 4" strokeWidth={0.75} />
      <Sign zone="dock" text="THE DOCK · shuffle on customer_id" u={11} />
    </Dim>
  );
}

/* ── Screen ───────────────────────────────────────────────────────────────────────────────── */

export function ScreenBase({ dim = false }: { dim?: boolean }) {
  const tableF = box("screen", 3.5, 14.5, 4.4, 8, 0.45);
  return (
    <Dim on={dim}>
      <ZoneFloor zone="screen" />
      <ControlScreen />
      <Box f={{ ...tableF, c0: CARD_AT[0] - 5.5, c1: CARD_AT[0] + 5.5 }} mat="machine" />
      <Sign zone="screen" text="CONTROL ROOM" />
    </Dim>
  );
}

/* ── The whole shop ───────────────────────────────────────────────────────────────────────── */

export type ShopZone = "yard" | "press" | "wall" | "layout" | "dock" | "screen";
const ORDER: readonly ShopZone[] = ["yard", "press", "wall", "layout", "dock", "screen"];

export interface ShopBaseProps {
  zones?: readonly ShopZone[];
  pages?: readonly number[];
  bays?: readonly BayId[];
  dim?: boolean;
}

/** The whole Tuning Shop (or a subset of its zones), drawn back to front. */
export function ShopBase({ zones = ORDER, pages, bays, dim = false }: ShopBaseProps) {
  const draw = {
    yard: <YardBase dim={dim} />,
    press: <PressBase pages={pages} dim={dim} />,
    wall: <WallBase dim={dim} />,
    layout: <LayoutBase bays={bays} dim={dim} />,
    dock: <DockBase dim={dim} />,
    screen: <ScreenBase dim={dim} />,
  } satisfies Record<ShopZone, React.ReactNode>;
  return (
    <g>
      {ORDER.filter((z) => zones.includes(z)).map((z) => (
        <g key={z}>{draw[z]}</g>
      ))}
    </g>
  );
}
