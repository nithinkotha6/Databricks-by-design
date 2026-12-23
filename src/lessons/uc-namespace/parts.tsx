"use client";

import type { ReactNode } from "react";
import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { pts, W } from "@/sim/iso";
import { Box, WorldLine } from "@/sim/primitives/shapes";
import type { DropTarget } from "../kit";
import { CATALOGS, DIRECTORY_BOARD, Hovered, INK, METASTORE, NSS, OFFICES, useMark, type CatalogName, type WorkspaceId } from "../security-office";
import { REGISTRY } from "./world";

/*
 * Parts local to lesson 05.01 (variants of kit parts that needed a filter, plus the walk's pick targets):
 *   <Fade at dur? until? rest?>         fades its children in across [at, at + dur] of the playhead, and back out to `rest` after `until`
 *   <RowsPanel at title sub rows gov?>  a paper panel with a coloured header and indented rows, screen-constant size, above a world point
 *   <DirectoryTree catalogs path? />    the board's catalog → schema → object tree, listing only the catalogs that exist so far
 *   <LocalRegistry office />            a workspace's own registry before Unity Catalog (plain machine and paper: nothing indigo)
 *   <HazardMark at />                   crimson hazard stripes where a door is shut
 *   <PickTargets targets onPick />      transparent click targets over the map (keyboard: Tab and Enter)
 */

export function Fade({ at, dur = 400, until, rest = 0, children }: { at: number; dur?: number; until?: number; rest?: number; children: ReactNode }) {
  const t = useT();
  const o = useTransform(t, until === undefined ? [at, at + dur] : [at, at + dur, until, until + dur], until === undefined ? [0, 1] : [0, 1, 1, rest]);
  const events = useTransform(o, (v): "none" | "auto" => (v < 0.05 ? "none" : "auto"));
  return <motion.g style={{ opacity: o, pointerEvents: events }}>{children}</motion.g>;
}

export interface PanelRow {
  text: string;
  level: number;
  leaf?: boolean;
  mark?: "path" | "target";
}

export function RowsPanel({ at, width = 172, title, sub, rows, gov = true, dx = 0, dy = 0 }: { at: readonly [number, number, number]; width?: number; title: string; sub: string; rows: PanelRow[]; gov?: boolean; dx?: number; dy?: number }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], at[2]);
  const w = px(width);
  const rowH = px(12);
  const head = px(30);
  const hh = head + rows.length * rowH + px(6);
  const fs = px(7.5);
  const edge = gov ? "var(--gov-base)" : "var(--mat-machine-edge)";
  return (
    <g transform={`translate(${x + px(dx)} ${y - px(10) - hh + px(dy)})`} pointerEvents="none">
      <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke={edge} strokeWidth={1.5} style={NSS} />
      <rect x={-w / 2} y={0} width={w} height={head} rx={px(3)} fill={gov ? "var(--gov-base)" : "var(--mat-machine-base)"} />
      <text x={-w / 2 + px(7)} y={px(10)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="white">
        {title}
      </text>
      <text x={-w / 2 + px(7)} y={px(22)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.9} fill="white" opacity={0.9}>
        {sub}
      </text>
      {rows.map((row, i) => {
        const ry = head + px(3) + i * rowH;
        const target = row.mark === "target";
        return (
          <g key={`${i}-${row.text}`}>
            {row.mark && <rect x={-w / 2 + px(3)} y={ry} width={w - px(6)} height={rowH - px(1)} rx={px(2)} fill={target ? "var(--gov-base)" : "var(--gov-tint)"} />}
            <text x={-w / 2 + px(8) + row.level * px(9)} y={ry + rowH / 2} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={row.mark ? 700 : 500} fill={target ? "white" : row.mark ? "var(--gov-tint-text)" : INK}>
              {`${row.level === 0 ? "" : row.leaf ? "· " : "▸ "}${row.text}`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The kit's directory tree, restricted to the catalogs that exist so far. */
export function DirectoryTree({ catalogs, path = [], dx = 0, dy = 0 }: { catalogs: readonly CatalogName[]; path?: readonly string[]; dx?: number; dy?: number }) {
  const f = DIRECTORY_BOARD;
  const open = path[0] ?? "contoso";
  const rows: PanelRow[] = [{ text: METASTORE.name, level: 0 }];
  const on = (key: readonly string[]) => key.every((k, j) => path[j] === k);
  const markOf = (key: readonly string[]): PanelRow["mark"] => (on(key) ? (key.length === path.length ? "target" : "path") : undefined);
  for (const cat of CATALOGS.filter((c) => catalogs.includes(c.name))) {
    rows.push({ text: cat.kind === "foreign" ? `${cat.name} (foreign)` : cat.name, level: 1, mark: markOf([cat.name]) });
    if (cat.name !== open) continue;
    for (const s of cat.schemas) {
      rows.push({ text: s.name, level: 2, mark: markOf([cat.name, s.name]) });
      if (path.length >= 3 && path[1] === s.name) for (const o of s.objects) rows.push({ text: o.name, level: 3, leaf: true, mark: markOf([cat.name, s.name, o.name]) });
    }
  }
  return <RowsPanel at={[(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h]} title="CAMPUS DIRECTORY" sub={`metastore ${METASTORE.name}`} rows={rows} dx={dx} dy={dy} />;
}

/** A workspace's own registry: the list of names only that workspace can use. Illustrative contents. */
export function LocalRegistry({ office, tables }: { office: WorkspaceId; tables: readonly string[] }) {
  const f = REGISTRY[office];
  const c = (f.c0 + f.c1) / 2;
  const rows: PanelRow[] = [{ text: "silver", level: 1 }, ...tables.map((t): PanelRow => ({ text: t, level: 2, leaf: true }))];
  return (
    <Hovered i={{ factory: `LOCAL REGISTRY · ${office.toUpperCase()}`, real: "hive_metastore (legacy Hive metastore)", description: "A workspace-level registry: only its own workspace uses it. Its tables are illustrative." }}>
      <g>
        <WorldLine points={[[c, OFFICES[office].r0], [c, f.r1]]} width={1.5} />
        <Box f={f} mat="paper" />
        <RowsPanel at={[c, (f.r0 + f.r1) / 2, f.h]} width={104} title="LOCAL REGISTRY" sub={`hive_metastore · ${office}`} rows={rows} gov={false} dx={office === "prod" ? -22 : 22} />
      </g>
    </Hovered>
  );
}

/** Crimson hazard stripes on the ground where a door is shut (failure only). */
export function HazardMark({ at }: { at: readonly [number, number] }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], 0.35);
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-px(11)} y={-px(4)} width={px(22)} height={px(8)} fill="url(#lf-hazard)" stroke="var(--danger-text)" strokeWidth={0.75} style={NSS} />
    </g>
  );
}

/** A dashed wall between two things that cannot see each other. */
export function Wall({ c, r0, r1 }: { c: number; r0: number; r1: number }) {
  const [x0, y0] = W(c, r0, 0);
  const [x1, y1] = W(c, r1, 0);
  return <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--danger-text)" strokeWidth={1.5} strokeDasharray="5 4" style={NSS} pointerEvents="none" />;
}

export type PickTarget = DropTarget & { pick: string };

/** Transparent click targets over the map: the walk's way to pick a building, a floor or a room without the control panel. */
export function PickTargets({ targets, onPick }: { targets: PickTarget[]; onPick: (pick: string) => void }) {
  return (
    <g>
      {targets.map((t) => {
        const common = {
          role: "button",
          tabIndex: 0,
          "aria-label": `Pick ${t.label}`,
          fill: "transparent",
          stroke: "var(--focus-ring)",
          strokeWidth: 1.5,
          strokeDasharray: "4 3",
          strokeOpacity: 0.55,
          style: { outline: "none", cursor: "pointer" },
          onClick: () => onPick(t.pick),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onPick(t.pick);
            }
          },
        } as const;
        const s = t.shape;
        if (s.kind === "poly") return <polygon key={t.id} points={pts(s.points)} {...common} />;
        if (s.kind === "rect") {
          const [x0, y0, x1, y1] = s.rect;
          return <rect key={t.id} x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={6} {...common} />;
        }
        return <circle key={t.id} cx={s.c[0]} cy={s.c[1]} r={s.r ?? 15} {...common} />;
      })}
    </g>
  );
}
