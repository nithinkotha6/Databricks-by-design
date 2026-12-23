"use client";

import type { ReactNode } from "react";
import { easeInOut, motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { W } from "@/sim/iso";
import { BUILDINGS, GHOST, GrantBadge, GroupStack, Lift, OwnerDeed, ServiceBadge, TableBay, TurnstileGate, UserPuck, USERS, type GrantState, type LampState } from "../security-office";
import { FIN_AT, floorBadgeAt, FLOORS, GROUP, NEW_ROOM, NEW_TABLE, READABLE, roomBadgeAt, ANALYSTS, type BadgeSpec, type Stop } from "./model";

/* Scene parts shared by the nine steps (everything here is a pure function of its props or of store state). */

export const MAYA = USERS.find((u) => u.id === "mchen")!;
export const RAJ = USERS.find((u) => u.id === "rpatel")!;

/** A token that walks through stops as the playhead passes their times (equal points make it wait); draw the child at c = 0, r = 0. Times must increase. */
export function Walker({ stops, children }: { stops: readonly Stop[]; children: ReactNode }) {
  const t = useT();
  const times = stops.map((s) => s.at);
  const x = useTransform(t, times, stops.map((s) => W(...s.p)[0]), { clamp: true, ease: easeInOut });
  const y = useTransform(t, times, stops.map((s) => W(...s.p)[1]), { clamp: true, ease: easeInOut });
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

/** The grant flood: filled badges where a grant is written, outlined ones wherever it flows down to, cascading from the top floor. `run` remounts them so a new grant floods again. */
export function Flood({ specs, run = 0 }: { specs: readonly BadgeSpec[]; run?: number }) {
  return (
    <>
      {specs.map((s) => (
        <motion.g key={`${run}-${s.key}-${s.state}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: s.delay, duration: 0.3 }}>
          <GrantBadge c={s.at[0]} r={s.at[1]} h={s.at[2]} privilege={s.privilege} state={s.state} on={s.on} bare={s.bare} scale={s.scale} />
        </motion.g>
      ))}
    </>
  );
}

/** finance-analysts, with the badges clipped to it stacked beside it. */
export function FinanceGroup({ badges = [] }: { badges?: ReadonlyArray<{ privilege: string; on: string; state?: GrantState }> }) {
  return (
    <>
      <GroupStack c={FIN_AT[0]} r={FIN_AT[1]} name={GROUP} members={ANALYSTS} />
      {badges.map((b, k) => (
        <GrantBadge key={`${b.privilege}-${b.on}`} c={FIN_AT[0] + 1.0} r={FIN_AT[1]} h={0.1 + k * 0.62} privilege={b.privilege} state={b.state ?? "granted"} on={b.on} />
      ))}
    </>
  );
}

export function Maya({ c = 0, r = 0, h = 0, badge }: { c?: number; r?: number; h?: number; badge?: boolean }) {
  return <UserPuck c={c} r={r} h={h} initials={MAYA.initials} name={MAYA.name} email={MAYA.email} badge={badge} />;
}

export function Raj({ c = 0, r = 0, h = 0, gone = false }: { c?: number; r?: number; h?: number; gone?: boolean }) {
  return <UserPuck c={c} r={r} h={h} initials={RAJ.initials} name={RAJ.name} email={RAJ.email} state={gone ? "removed" : "active"} />;
}

export { ServiceBadge };

/** A turnstile on the ground or on a floor: the passage runs west, into the building. */
export function Door({ at, lamp, label }: { at: readonly [number, number, number]; lamp: LampState; label: string }) {
  return (
    <Lift h={at[2]}>
      <TurnstileGate c={at[0]} r={at[1]} lamp={lamp} label={label} />
    </Lift>
  );
}

/** The new silver table of step 2 (illustrative); the base draws it so it never blinks. */
export function NewTable() {
  const { c, r, z } = NEW_ROOM;
  return (
    <TableBay
      f={{ c0: c - 0.4, c1: c + 0.4, r0: r - 0.31, r1: r + 0.31, h: 0.1 }}
      z={z}
      name="RETURNS"
      full={NEW_TABLE}
      layer="silver"
      crates={2}
      compact
      hover={{ description: "A table created after the grant (illustrative name)" }}
    />
  );
}

export interface DeedSet {
  owner: string;
  kind: "person" | "group";
  /** The owner is gone: the deeds are ghosted. */
  ghost?: boolean;
  rooms?: boolean;
}

/** Owner deeds: one on the building's door, one on each floor, and (optionally) a small one on every table and view. */
export function Deeds({ owner, kind, ghost, rooms = true }: DeedSet) {
  const door = [BUILDINGS.contoso.c0 + 0.5, BUILDINGS.contoso.r1 + 0.3, 0] as const;
  return (
    <g style={ghost ? GHOST : undefined}>
      <OwnerDeed c={door[0]} r={door[1]} h={door[2]} owner={owner} kind={kind} />
      {FLOORS.map((f) => {
        const [c, r, h] = floorBadgeAt(f);
        return <OwnerDeed key={f.name} c={c} r={r} h={h} owner={owner} kind={kind} scale={0.8} />;
      })}
      {rooms &&
        READABLE.map((room) => {
          const [c, r, h] = roomBadgeAt(room);
          return <OwnerDeed key={room.full} c={c} r={r} h={h - 0.05} owner={owner} kind={kind} scale={0.5} />;
        })}
    </g>
  );
}
