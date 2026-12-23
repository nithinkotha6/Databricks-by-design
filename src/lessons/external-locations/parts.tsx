"use client";

import { useView } from "@/sim/context";
import { depth, W } from "@/sim/iso";
import { Crate, Envelope } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { GHOST, Hovered, info, LOCKERS, LOTS, Plaque, useMark, VolumeLocker, type LotId } from "../security-office";
import { FOLDERS } from "./model";
import { ENVELOPES, inLot, LEGACY_SLOTS, MANAGED_SLOTS, SMALL_SLOTS } from "./world";

/* Local scene parts of lesson 05.04: table signs (the catalog entry), and the files in each lot, drawn from the lesson's state. */

const crateInfo = (managed: boolean) =>
  info("crate", "CRATE", "Data file", managed ? "Managed: Unity Catalog chose this path and keeps the files" : "External: you chose this path and you keep the files");

/** The catalog entry of a table: a sign on a post next to its files. `DROP TABLE` takes the sign down and leaves the question of the files. */
export function TableSign({ c, r, name, full, state = "live" }: { c: number; r: number; name: string; full: string; state?: "live" | "ghost" | "gone" }) {
  const { px } = useMark();
  const view = useView();
  if (state === "gone") return null;
  const [x, y] = W(c, r, 1.0);
  const text = view === "technical" ? full : name;
  return (
    <Hovered i={info("table-bay", `TABLE SIGN · ${name}`, full, "The catalog entry: a name that points at the files. DROP TABLE takes the sign down")}>
      <g style={state === "ghost" ? GHOST : undefined}>
        <Box f={{ c0: c - 0.05, c1: c + 0.05, r0: r - 0.05, r1: r + 0.05, h: 1.0 }} mat="machine" shadow={false} />
        <Plaque x={x} y={y - px(8)} text={text} size={px(7)} />
      </g>
    </Hovered>
  );
}

export type SilverState = "live" | "ghost" | "small" | "none";

interface Item {
  key: string;
  c: number;
  r: number;
  layer: "bronze" | "silver" | "gold" | "crate";
  size: number;
  ghost?: boolean;
  managed: boolean;
}

function Crates({ items }: { items: Item[] }) {
  const sorted = [...items].sort((a, b) => depth({ c0: a.c, c1: a.c, r0: a.r, r1: a.r, h: 0 }) - depth({ c0: b.c, c1: b.c, r0: b.r, r1: b.r, h: 0 }));
  return (
    <>
      {sorted.map((it) => (
        <Hovered key={it.key} i={crateInfo(it.managed)}>
          <Crate c={it.c} r={it.r} layer={it.layer} size={it.size} state={it.ghost ? "ghost" : "live"} slip={it.size > 0.6} />
        </Hovered>
      ))}
    </>
  );
}

/** The managed lot's crates. The silver table (`contoso.silver.orders`) is the one the lesson plays with. */
export function ManagedCrates({ silver = "live", small = 4 }: { silver?: SilverState; small?: number }) {
  const items: Item[] = MANAGED_SLOTS.filter((s) => s.layer !== "silver" || silver === "live" || silver === "ghost").map((s) => {
    const [c, r] = inLot("managed", s.u, s.v);
    return { key: `${s.u}-${s.v}`, c, r, layer: s.layer, size: 0.9, ghost: s.layer === "silver" && silver === "ghost", managed: true };
  });
  if (silver === "small") {
    SMALL_SLOTS.slice(0, small).forEach(([u, v]) => {
      const [c, r] = inLot("managed", u, v);
      items.push({ key: `s-${u}`, c, r, layer: "silver", size: 0.45, managed: true });
    });
  }
  return <Crates items={items} />;
}

/** The legacy lot's crates: five from the start, `count` of up to six. */
export function LegacyCrates({ count = 5 }: { count?: number }) {
  const items: Item[] = LEGACY_SLOTS.slice(0, count).map(([u, v]) => {
    const [c, r] = inLot("legacy", u, v);
    return { key: `${u}-${v}`, c, r, layer: "crate", size: 0.9, managed: false };
  });
  return <Crates items={items} />;
}

/** The landing lot: the volume's three lockers (one door per folder) and the files that arrived. `lit` rings one door. */
export function LandingContents({ lit = null, lockers = true }: { lit?: number | null; lockers?: boolean }) {
  return (
    <>
      {lockers &&
        LOCKERS.map(([c, r], i) => <VolumeLocker key={FOLDERS[i]} c={c} r={r} name={FOLDERS[i]} full={`/Volumes/contoso/bronze/landing/${FOLDERS[i]}`} lit={lit === i} />)}
      {ENVELOPES.map(([c, r]) => (
        <Envelope key={`${c}-${r}`} c={c} r={r} />
      ))}
    </>
  );
}

/** A ring on the floor around a whole lot. */
export function LotRing({ lot, stroke = "var(--focus-ring)" }: { lot: LotId; stroke?: string }) {
  const f = LOTS[lot];
  return <Floor f={{ c0: f.c0 - 0.2, c1: f.c1 + 0.2, r0: f.r0 - 0.2, r1: f.r1 + 0.2, h: 0 }} stroke={stroke} strokeWidth={2.5} />;
}

/** A ring around the silver table's files in the managed lot. */
export function SilverRing({ stroke }: { stroke: string }) {
  const [c0, r0] = inLot("managed", 3.7, 0.95);
  const [c1, r1] = inLot("managed", 6.5, 2.3);
  return <Floor f={{ c0, c1, r0, r1, h: 0 }} stroke={stroke} strokeWidth={2} dash="5 3" />;
}

/** A dashed outline around the legacy lot's files (nobody's table any more). */
export function OrphanRing() {
  const [c0, r0] = inLot("legacy", 1.7, 1.3);
  const [c1, r1] = inLot("legacy", 5.7, 4.4);
  return <Floor f={{ c0, c1, r0, r1, h: 0 }} stroke="var(--warning-text)" strokeWidth={2} dash="5 3" />;
}

/** A thin line from a table sign to its files. */
export function SignLink({ from, to }: { from: readonly [number, number]; to: readonly [number, number] }) {
  return <WorldLine points={[from, to]} stroke="var(--scene-lane)" width={1} dash="2 3" opacity={0.8} />;
}

/** The files of the lots a step is not about, at rest (no table signs), so no lot is ever drawn empty. */
export function Ambient({ skip = [] }: { skip?: ReadonlyArray<"managed" | "legacy" | "landing"> }) {
  return (
    <>
      {!skip.includes("managed") && <ManagedCrates />}
      {!skip.includes("legacy") && <LegacyCrates />}
      {!skip.includes("landing") && <LandingContents />}
    </>
  );
}
