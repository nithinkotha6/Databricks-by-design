"use client";

import { motion } from "framer-motion";
import { useSweptView } from "@/sim/context";
import {
  cardSlot,
  CUSTOMERS_N1,
  ChangeSlip,
  fileToCard,
  HistoryCard,
  InventoryCard,
  intoDesk,
  Mover,
  useStateAt,
  type CardState,
  type Op,
} from "../change-desk";
import type { CustomerVersion } from "../change-desk";
import { cityOf, fabOf, shortName, slotOf, STAGED_SQL, verSlot } from "./model";

/* Scene parts of lesson 08.03: desk cards that overwrite or get replaced, history cards that retire or are filed, change slips on the belt, and the two screen cards. */

/** One inventory card of a customer on the desk floor. */
export function DeskCard({ id, name, value, state = "live" }: { id: number; name: string; value: string; state?: CardState }) {
  const [c, r] = cardSlot(slotOf(id));
  return <InventoryCard c={c} r={r} k={shortName(name)} value={value} state={state} />;
}

/** The customers whose card never changes in the step (everyone except `except`). */
export function Others({ except = [] }: { except?: readonly number[] }) {
  return (
    <>
      {CUSTOMERS_N1.filter((c) => !except.includes(c.customer_id)).map((c) => (
        <DeskCard key={c.customer_id} id={c.customer_id} name={c.customer_name} value={cityOf(c.address)} />
      ))}
    </>
  );
}

/** Type 1: the card keeps its place; at `at` its value is overwritten in place (a blue ring marks it). */
export function Overwrite({ id, name, from, to, at }: { id: number; name: string; from: string; to: string; at: number }) {
  const done = useStateAt<"old" | "new">([[at, "new"]], "old") === "new";
  return <DeskCard id={id} name={name} value={done ? to : from} state={done ? "changed" : "live"} />;
}

/** Type 2: at `expireAt` the old card is struck (it stands retired in the history drawer), at `insertAt` a new current card takes its place. */
export function Replace({ id, name, from, to, expireAt, insertAt }: { id: number; name: string; from: string; to: string; expireAt: number; insertAt: number }) {
  const phase = useStateAt<"live" | "gone" | "new">([[expireAt, "gone"], [insertAt, "new"]], "live");
  return <DeskCard id={id} name={name} value={phase === "new" ? to : from} state={phase === "live" ? "live" : phase === "gone" ? "deleted" : "new"} />;
}

/** A card that does not exist before `at` (a new customer). */
export function Appear({ id, name, value, at }: { id: number; name: string; value: string; at: number }) {
  const here = useStateAt<"no" | "yes">([[at, "yes"]], "no") === "yes";
  return here ? <DeskCard id={id} name={name} value={value} state="new" /> : null;
}

/** A history card: its place in the drawer's row; `retireAt` stamps the end date at that time (it was current before); `appearAt` files it in then. */
export function VersionCard({ slot, row, retireAt, appearAt, ring }: { slot: number; row: CustomerVersion; retireAt?: number; appearAt?: number; ring?: boolean }) {
  const [c, r] = verSlot(slot);
  const phase = useStateAt<"current" | "retired">(retireAt === undefined ? [] : [[retireAt, "retired"]], retireAt === undefined && row.valid_to !== null ? "retired" : "current");
  const here = useStateAt<"no" | "yes">(appearAt === undefined ? [] : [[appearAt, "yes"]], appearAt === undefined ? "yes" : "no") === "yes";
  if (!here) return null;
  const card = <HistoryCard c={c} r={r} address={row.address} from={row.valid_from} to={phase === "retired" ? row.valid_to : null} state={phase} asOf={ring} />;
  return appearAt === undefined ? card : <motion.g initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>{card}</motion.g>;
}

/** A slip riding the belt into the desk's in tray (`stay`: it keeps lying there afterwards). */
export function SlipIn({ op, k, seq, t0, t1, from = 18.5, stay = false }: { op: Op; k: string; seq: number; t0: number; t1: number; from?: number; stay?: boolean }) {
  return (
    <Mover path={intoDesk(from)} t0={t0} t1={t1} showAfter={stay}>
      <ChangeSlip op={op} k={k} seq={seq} />
    </Mover>
  );
}

/** A slip lifted from the in tray onto its card (it vanishes there: the card now carries the change). `t1` is when it arrives; it may travel slowly. */
export function SlipOnCard({ op, k, seq, slot, t0, t1 }: { op: Op; k: string; seq: number; slot: number; t0: number; t1: number }) {
  return (
    <Mover path={fileToCard(slot)} t0={t0} t1={t1} showAfter={false}>
      <ChangeSlip op={op} k={k} seq={seq} />
    </Mover>
  );
}

/* ── Screen cards ─────────────────────────────────────────────────────────────────────────── */

const day = (iso: string): number => Date.parse(iso);
const AXIS = [day("2026-02-01"), day("2026-06-01")] as const;
const pct = (iso: string): number => Math.min(100, Math.max(0, ((day(iso) - AXIS[0]) / (AXIS[1] - AXIS[0])) * 100));
const MONTHS: ReadonlyArray<readonly [string, string]> = [["2026-02-01", "Feb"], ["2026-03-01", "Mar"], ["2026-04-01", "Apr"], ["2026-05-01", "May"]];

/** Fabrikam's validity ranges as bars on a date axis (Feb to May 2026): a crimson overlay where two ranges overlap, a line at the asked date. Factory shows the city, Technical the dates. */
export function RangesCard({ rows, date, title = "VALIDITY RANGES · FABRIKAM" }: { rows: readonly CustomerVersion[]; date: string; title?: string }) {
  const tech = useSweptView(180) === "technical";
  const shown = fabOf(rows).filter((r) => r.valid_to === null || r.valid_to > "2026-02-01");
  const answers = new Set(shown.filter((r) => r.valid_from <= date && (r.valid_to === null || date < r.valid_to)));
  const overlaps = shown.flatMap((a, i) =>
    shown.slice(i + 1).flatMap((b) => {
      const from = a.valid_from > b.valid_from ? a.valid_from : b.valid_from;
      const toA = a.valid_to ?? "9999";
      const toB = b.valid_to ?? "9999";
      const to = toA < toB ? toA : toB;
      return from < to ? [[from, to === "9999" ? "2026-06-01" : to] as const] : [];
    }),
  );
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{title}</p>
      <div className="mt-2 flex flex-col gap-1.5">
        {shown.map((r) => (
          <div key={r.valid_from} className="flex items-center gap-2">
            <span className="w-24 shrink-0 truncate text-[10px] leading-3 text-text-primary font-mono">{tech ? `${r.valid_from} →` : cityOf(r.address)}</span>
            <div className="relative h-3.5 flex-1">
              <div
                className="absolute top-0 h-full rounded-1"
                style={{
                  left: `${pct(r.valid_from)}%`,
                  width: `${pct(r.valid_to ?? "2026-06-01") - pct(r.valid_from)}%`,
                  background: "var(--info-fill)",
                  opacity: r.is_current ? 1 : 0.5,
                  outline: answers.has(r) ? "2px solid var(--text-primary)" : undefined,
                }}
              />
              {overlaps.map(([a, b], i) => (
                <div key={i} className="absolute top-0 h-full" style={{ left: `${pct(a)}%`, width: `${pct(b) - pct(a)}%`, background: "var(--danger-fill)", opacity: 0.85 }} />
              ))}
              <div className="absolute -top-0.5 h-4.5 w-0.5" style={{ left: `${pct(date)}%`, background: "var(--text-primary)" }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <span className="w-24 shrink-0" />
        <div className="relative h-3 flex-1">
          {MONTHS.map(([d, label]) => (
            <span key={d} className="absolute text-[10px] leading-3 text-text-secondary font-mono" style={{ left: `${pct(d)}%` }}>
              {label}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-1 type-label text-text-primary">
        {answers.size === 0 ? `No row answers ${date}` : answers.size === 1 ? `${date}: one row answers` : `${date}: ${answers.size} rows answer`}
      </p>
    </div>
  );
}

/** The staged-union MERGE as a card; `hot` lists the line numbers that are lit. */
export function SqlCard({ hot }: { hot: ReadonlySet<number> }) {
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">SCD TYPE 2 · ONE MERGE</p>
      <pre className="mt-1.5 font-mono text-[9.5px] leading-[12.5px] text-text-primary">
        {STAGED_SQL.map((line, i) => (
          <span key={i} className="block rounded-1 px-1" style={{ background: hot.has(i) ? "color-mix(in srgb, var(--info-fill) 24%, transparent)" : undefined }}>
            {line || " "}
          </span>
        ))}
      </pre>
    </div>
  );
}
