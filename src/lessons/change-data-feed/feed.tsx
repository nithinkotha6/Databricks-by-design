"use client";

import { Crate } from "@/sim/primitives/objects";
import { ChangeStrip, HallBase, Mover, stripAt, toBoard, toGold, type StripSpec } from "../change-desk";
import { crateToGold, FILE_SLOTS } from "./world";

/*
 * The lot of lesson 08.04. `Base` draws it quiet under every step; each step's Scene draws the zones it needs again with its own state (same geometry, so it
 * paints over Base) and puts the moving parts on top: strips posted to the board (`Strips`), copies of them read by gold (`GoldReads`), crates carried by a rescan.
 */

export function Base() {
  return <HallBase zones={["desk", "target", "bulletin"]} belt="stopped" desk={{ slots: false }} target={{ files: FILE_SLOTS, pages: [9, 10, 11] }} bulletin={{ gold: { crates: 2 } }} />;
}

/** Strips on the board, slot i = strips[i] (newest first). With `from` (ms) each one is posted by flying in from the table's ledger, `gap` ms apart. */
export function Strips({ strips, from = null, gap = 240, flight = 700 }: { strips: readonly StripSpec[]; from?: number | null; gap?: number; flight?: number }) {
  return (
    <>
      {strips.map((s, i) => {
        const key = `${s.type}-${s.version}-${s.k}-${i}`;
        if (from === null) {
          const [c, r, h] = stripAt(i);
          return <ChangeStrip key={key} c={c} r={r} h={h} type={s.type} version={s.version} k={s.k} expired={s.expired} />;
        }
        return (
          <Mover key={key} path={toBoard(i)} t0={from + i * gap} t1={from + i * gap + flight} ease>
            <ChangeStrip type={s.type} version={s.version} k={s.k} expired={s.expired} />
          </Mover>
        );
      })}
    </>
  );
}

/** Copies of the strips in `slots` ride from the board to the gold aggregator, one after another, and disappear into it (the strips stay on the board). */
export function GoldReads({ strips, slots, from, gap = 220, flight = 800 }: { strips: readonly StripSpec[]; slots: readonly number[]; from: number; gap?: number; flight?: number }) {
  return (
    <>
      {slots.map((slot, k) => {
        const s = strips[slot];
        if (!s) return null;
        return (
          <Mover key={`${slot}-${s.version}-${s.k}`} path={toGold(slot)} t0={from + k * gap} t1={from + k * gap + flight} showAfter={false}>
            <ChangeStrip type={s.type} version={s.version} k={s.k} scale={0.85} hover={false} />
          </Mover>
        );
      })}
    </>
  );
}

/** A rescan: every silver crate in `slots` is carried to the gold aggregator. */
export function CrateReads({ slots, from, gap = 140, flight = 1100 }: { slots: readonly number[]; from: number; gap?: number; flight?: number }) {
  return (
    <>
      {slots.map((i, k) => (
        <Mover key={i} path={crateToGold(i)} t0={from + k * gap} t1={from + k * gap + flight} showAfter={false}>
          <Crate c={0} r={0} layer="silver" size={0.9} slip />
        </Mover>
      ))}
    </>
  );
}
