"use client";

import { motion, useTransform } from "framer-motion";
import { useSim, useT, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Bot, Crate, type BeaconState } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Dim, Page } from "@/sim/primitives/yard";
import type { PlateItem } from "../kit";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { commit, file, span, type FileId } from "../ledger-room/story";
import { at, box, CRATE, crateSlot, LOTS, pageSlot, standAt } from "../delta-log/world";
import { usePassedEach, type Key } from "../delta-log/parts";
import { COMMIT_MS, fmtUtc, infoOf } from "./model";

/*
 * Moving and resting parts for lesson 02.05: crates that know whether they are in a version, the numbered pages,
 * the version scrubber (a rail under the ledger with a handle and a reader), and the scrap crew (VACUUM).
 * The yard and the ledger room themselves come from ../delta-log (world.ts, base.tsx).
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;
const PAGE_FONT = 9.5;

/* ── Crates ───────────────────────────────────────────────────────────────────────────────── */

/** `live`: in the version being read · `removed`: a page removed it (ghost) · `later`: added after that version (dim) · `gone`: hauled away by VACUUM. */
export type CrateKind = "live" | "removed" | "later" | "gone";

export function kindAt(id: FileId, version: number, gone: readonly FileId[] = []): CrateKind {
  const f = file(id);
  if (gone.includes(id)) return "gone";
  if (f.addedAt > version) return "later";
  if (f.removedAt !== null && f.removedAt <= version) return "removed";
  return "live";
}

const crateAt = (id: FileId): [number, number] => {
  const s = crateSlot(file(id).slot);
  return [LOTS.yard.c0 + s.u, LOTS.yard.r0 + s.v];
};

/** The world point above a crate, for plates and marks. */
export const crateTop = (id: FileId, h = 0.9): readonly [number, number, number] => {
  const [c, r] = crateAt(id);
  return [c + CRATE / 2, r + CRATE / 2, h];
};

export function GroundRing({ c, r, w, d, color }: { c: number; r: number; w: number; d: number; color: string }) {
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.1, c1: c + w + 0.1, r0: r - 0.1, r1: r + d + 0.1, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke={color} strokeWidth={2} style={NSS} />;
}

const crateNote = (id: FileId, kind: CrateKind): string => {
  const f = file(id);
  if (kind === "live") return "In this version of the table";
  if (kind === "removed") return f.removedAt === null ? "Removed from the table; it stays in the yard until VACUUM" : `Removed at v${f.removedAt}: out of the table, still in the yard until VACUUM`;
  if (kind === "later") return `Added at v${f.addedAt}, after the version being read`;
  return "Hauled away by VACUUM: pages that name it now point at nothing";
};

/** One data file as a crate in its yard slot. */
export function FileCrate({ id, kind, ring, note }: { id: FileId; kind: CrateKind; ring?: string; note?: string }) {
  const f = file(id);
  const [c, r] = crateAt(id);
  const info: HoverInfo = { objectId: "crate", factory: `CRATE ${id}`, real: f.short, description: note ?? crateNote(id, kind), metrics: [`${fmtInt(f.rows)} rows · ${fmtMB(f.bytes)}`, span(id)] };
  return (
    <g>
      <Hoverable info={info}>
        {kind === "gone" ? (
          <Floor f={{ c0: c, c1: c + CRATE, r0: r, r1: r + CRATE, h: 0 }} fill="color-mix(in srgb, var(--mat-machine-base) 8%, transparent)" stroke="var(--scene-lane)" dash="2 3" />
        ) : (
          <Dim on={kind === "later"}>
            <g opacity={kind === "later" ? 0.55 : undefined}>
              <Crate c={c} r={r} layer="silver" state={kind === "removed" ? "ghost" : "live"} size={CRATE} />
            </g>
          </Dim>
        )}
      </Hoverable>
      {ring && <GroundRing c={c} r={r} w={CRATE} d={CRATE} color={ring} />}
    </g>
  );
}

export type MarkKind = "in" | "out" | "fail";

/** A pop-in mark above a crate: ✓ in the table, ⦸ not in it, ✕ the file is missing. */
export function CrateMark({ id, kind }: { id: FileId; kind: MarkKind }) {
  const [x, y] = W(...crateTop(id, 1.15));
  return (
    <motion.g initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }} style={{ x, y }}>
      {kind === "in" && (
        <>
          <circle r={8} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} />
          <path d="m-3.5 0 2.4 2.5 4.6-5" fill="none" stroke="white" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === "out" && (
        <>
          <circle r={8} fill="var(--surface-raised)" stroke="var(--skipped-text)" strokeWidth={1.5} />
          <line x1={-5} y1={5} x2={5} y2={-5} stroke="var(--skipped-text)" strokeWidth={1.5} />
        </>
      )}
      {kind === "fail" && (
        <>
          <circle r={8} fill="var(--danger-fill)" stroke="var(--danger-text)" strokeWidth={1} />
          <path d="m-3 -3 6 6m0 -6 -6 6" fill="none" stroke="white" strokeWidth={1.7} strokeLinecap="round" />
        </>
      )}
    </motion.g>
  );
}

/* ── Pages ────────────────────────────────────────────────────────────────────────────────── */

export const pagePos = (v: number): [number, number] => {
  const s = pageSlot(v);
  return [LOTS.room.c0 + s.u, LOTS.room.r0 + s.v];
};

/** The hover card of a page: the real commit time, or a note that the page is constructed (the real history ends at v12). */
export function pageHover(v: number): HoverInfo {
  if (v >= COMMIT_MS.length) {
    return { objectId: "ledger-page", factory: `PAGE v${v}`, real: `${String(v).padStart(20, "0")}.json`, description: "RESTORE · constructed for this lesson: the real history has no RESTORE", metrics: ["not in the real log"] };
  }
  const c = commit(v);
  return { objectId: "ledger-page", factory: `PAGE v${v}`, real: c.name, description: `${infoOf(v).operation} · committed ${fmtUtc(COMMIT_MS[v], true)} UTC`, metrics: [`${fmtInt(c.bytes)} bytes`] };
}

/** A sealed page in its slot; `lift` raises it, `dim` recedes it (a page after the version being read), `onActivate` makes it selectable. */
export function TtPage({ v, lift = 0, dim = false, ring, onActivate }: { v: number; lift?: number; dim?: boolean; ring?: string; onActivate?: () => void }) {
  const [c, r] = pagePos(v);
  return (
    <g>
      <Hoverable info={pageHover(v)} onActivate={onActivate} focusable={!!onActivate} label={`Page v${v}`}>
        <Dim on={dim}>
          <Page c={c} r={r} h={lift} n={v} state="sealed" fontSize={PAGE_FONT} />
        </Dim>
      </Hoverable>
      {ring && <polygon points={pts(boxFaces(WORLD_SPACE, { c0: c - 0.08, c1: c + 0.68, r0: r - 0.08, r1: r + 0.88, h: 0 }).ground)} fill="none" stroke={ring} strokeWidth={2} style={NSS} />}
    </g>
  );
}

/* ── The version scrubber ─────────────────────────────────────────────────────────────────── */

/** The reader's lane and the rail beneath it, in lot-local room coordinates. */
export const READER_V = 4.0;
export const RAIL_V = 4.45;
export const railU = (v: number) => 0.9 + 0.35 * v;
export const readerStand = (v: number): [number, number] => standAt("room", railU(v), READER_V);

const SCRUBBER_INFO: HoverInfo = { objectId: "version-scrubber", factory: "VERSION SCRUBBER", real: "Time travel (VERSION AS OF)", description: "The handle sits on the page a query reads up to" };
const PROBE_INFO: HoverInfo = { objectId: "reader-bot", factory: "READER", real: "A time-travel query", description: "Replays the ledger up to the handle's page, then opens the files it names" };

/** The rail under the page rack: one tick per version. */
export function Rail({ last }: { last: number }) {
  const c0 = LOTS.room.c0;
  const r0 = LOTS.room.r0;
  return (
    <g>
      <Floor f={box("room", railU(0) - 0.15, railU(last) + 0.15, RAIL_V - 0.05, RAIL_V + 0.05, 0)} fill="color-mix(in srgb, var(--mat-machine-edge) 45%, transparent)" />
      {Array.from({ length: last + 1 }, (_, v) => (
        <WorldLine key={v} points={[[c0 + railU(v), r0 + RAIL_V - 0.1], [c0 + railU(v), r0 + RAIL_V + 0.1]]} stroke="var(--mat-machine-edge)" width={1} />
      ))}
    </g>
  );
}

/** The handle on the rail, sliding to the page a query reads up to. */
export function Handle({ version }: { version: number }) {
  const { reduced } = useSim();
  const [x, y] = W(LOTS.room.c0 + railU(version), LOTS.room.r0 + RAIL_V);
  return (
    <motion.g initial={false} animate={{ x, y }} transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}>
      <Hoverable info={SCRUBBER_INFO}>
        <Box f={{ c0: -0.11, c1: 0.11, r0: -0.16, r1: 0.16, h: 0.26 }} mat="gov" />
      </Hoverable>
    </motion.g>
  );
}

/** The handle and a reader beside it, both sliding to the version (a time-travel probe: no replay animation). */
export function Probe({ version, light = "green" }: { version: number; light?: BeaconState }) {
  const { reduced } = useSim();
  const [rc, rr] = readerStand(version);
  const [x, y] = W(rc, rr);
  return (
    <>
      <Handle version={version} />
      <motion.g initial={false} animate={{ x, y }} transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}>
        <Hoverable info={PROBE_INFO}>
          <Bot c={0} r={0} kind="reader" light={light} />
        </Hoverable>
      </motion.g>
    </>
  );
}

/* ── Actors ───────────────────────────────────────────────────────────────────────────────── */

/** Strictly increasing times (Framer needs a monotonic input range). */
const increasing = (times: readonly number[]) => times.reduce<number[]>((acc, x) => [...acc, acc.length > 0 && x <= acc[acc.length - 1] ? acc[acc.length - 1] + 1 : x], []);

const CREW_INFO: HoverInfo = { objectId: "scrap-crew", factory: "SCRAP CREW", real: "VACUUM", description: "Hauls away crates no version inside the retention period needs" };

/** The scrap crew's cart: it carries a ghosted crate once the crew has picked one up. */
function Cart({ loaded }: { loaded: boolean }) {
  return (
    <g>
      <Box f={{ c0: 0.16, c1: 0.74, r0: -0.24, r1: 0.26, h: 0.26 }} mat="machine" />
      {loaded && (
        <g transform={`translate(0 ${-0.26 * 32})`}>
          <Crate c={0.22} r={-0.18} layer="silver" state="ghost" size={0.46} slip={false} />
        </g>
      )}
    </g>
  );
}

/** The scrap crew (VACUUM): a bot pushing a cart along its waypoints; from `carryFrom` the cart holds a hauled crate. */
export function Crew({ keys, carryFrom = Infinity, lights = [] }: { keys: readonly Key[]; carryFrom?: number; lights?: ReadonlyArray<readonly [number, BeaconState]> }) {
  const t = useT();
  const times = increasing(keys.map((k) => k[0]));
  const x = useTransform(t, times, keys.map((k) => W(k[1], k[2])[0]), { clamp: true });
  const y = useTransform(t, times, keys.map((k) => W(k[1], k[2])[1]), { clamp: true });
  const [carrying, ...passed] = usePassedEach([carryFrom, ...lights.map((l) => l[0])]);
  const light = lights.reduce<BeaconState>((acc, l, i) => (passed[i] ? l[1] : acc), "green");
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={CREW_INFO}>
        <Cart loaded={carrying} />
        <Bot c={0} r={0} kind="worker" light={light} />
      </Hoverable>
    </motion.g>
  );
}

/** The crew standing still (Recap): same drawing, no route. */
export function CrewAt({ c, r }: { c: number; r: number }) {
  const [x, y] = W(c, r);
  return (
    <g transform={`translate(${x} ${y})`}>
      <Hoverable info={CREW_INFO}>
        <Cart loaded={false} />
        <Bot c={0} r={0} kind="worker" />
      </Hoverable>
    </g>
  );
}

/* ── Plates every step shares ─────────────────────────────────────────────────────────────── */

export const yardPlate = (technical: string[] = ["contoso.silver.orders"]): PlateItem => ({ id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical });
export const roomPlate: PlateItem = { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] };
