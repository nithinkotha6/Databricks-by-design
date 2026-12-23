"use client";

import { motion, useTransform } from "framer-motion";
import { usePassed, useT } from "@/sim/context";
import { W, type Station } from "@/sim/iso";
import { Bot, Crate } from "@/sim/primitives/objects";
import { Page } from "@/sim/primitives/yard";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { AnchoredPlates, type PlateItem } from "../kit";
import { at, A_FILES, B_FILES, CRATE, GATE, LANE_V, LEDGER, OLD_FILES, PAGE_A, PAGE_B, READER_HOME, slot, TOTALS, VERSION_FILES, WRITER_A, WRITER_B, YARD, type FileDef, type LotId } from "./world";

/**
 * The shared scenario of Steps 4–6: two writers add files to one table while a reader lists it.
 * `plan()` is a pure function of the configuration, so the world, the plates, and the panel facts
 * all read one deterministic timeline — scrubbing and replay stay exact.
 */

export interface ScenarioConfig {
  lot: LotId;
  /** The ledger is on: drafts stay invisible to readers until a page is sealed. */
  ledger: boolean;
  /** Both writers run (B also rewrites the totals); otherwise only A. */
  twoWriters: boolean;
  reader: boolean;
  /** When the scenario starts on the step's timeline (ms). */
  t0: number;
}

const A_AT = { files: [600, 1000, 1500], totals: 1900 };
const B_AT = { files: [900, 1400, 1800], totals: 2300 };
const SEAL_A = 2300;
const CONFLICT_B = 2700;
const REREAD_B = 3000;
const SEAL_B = 3600;
const READ_1 = 950;

export interface Plan {
  cfg: ScenarioConfig;
  files: Array<{ def: FileDef; appear: number; sealAt?: number }>;
  /** Totals rewrites (lake) or page seals (ledger), absolute ms. */
  totalsA: number;
  totalsB?: number;
  sealA?: number;
  conflictB?: number;
  rereadB?: number;
  sealB?: number;
  /** Absolute ms at which each reader lists the table. */
  reads: number[];
  end: number;
}

export function plan(cfg: ScenarioConfig): Plan {
  const { t0, ledger, twoWriters } = cfg;
  const sealA = ledger ? t0 + SEAL_A : undefined;
  const sealB = ledger && twoWriters ? t0 + SEAL_B : undefined;
  const files = [
    ...A_FILES.map((def, k) => ({ def, appear: t0 + A_AT.files[k], sealAt: sealA })),
    ...(twoWriters ? B_FILES.map((def, k) => ({ def, appear: t0 + B_AT.files[k], sealAt: sealB })) : []),
  ];
  const reads = cfg.reader ? [t0 + READ_1, ...(ledger ? [t0 + (twoWriters ? 4200 : 3000)] : [])] : [];
  return {
    cfg,
    files,
    totalsA: t0 + A_AT.totals,
    totalsB: twoWriters ? t0 + B_AT.totals : undefined,
    sealA,
    conflictB: ledger && twoWriters ? t0 + CONFLICT_B : undefined,
    rereadB: ledger && twoWriters ? t0 + REREAD_B : undefined,
    sealB,
    reads,
    end: t0 + (ledger ? (twoWriters ? 4800 : 3600) : 3400),
  };
}

export interface Snapshot {
  count: number;
  /** How many of A's and B's three files the reader saw. */
  a: number;
  b: number;
  /** The sealed version the reader read (ledger only). */
  version?: "v6" | "v7" | "v8";
  torn: boolean;
}

/** What a reader listing the table at absolute time `when` sees. */
export function snapshotAt(p: Plan, when: number): Snapshot {
  if (p.cfg.ledger) {
    const version = p.sealB !== undefined && when >= p.sealB ? "v8" : p.sealA !== undefined && when >= p.sealA ? "v7" : "v6";
    const count = VERSION_FILES[version];
    return { count, a: version === "v6" ? 0 : 3, b: version === "v8" ? 3 : 0, version, torn: false };
  }
  const a = p.files.filter((f) => f.def.who === "A" && f.appear <= when).length;
  const b = p.files.filter((f) => f.def.who === "B" && f.appear <= when).length;
  return { count: 7 + a + b, a, b, torn: (a > 0 && a < 3) || (b > 0 && b < 3) };
}

/** Live facts for the panel and the mini overlay, derived from the playhead. */
export function useScenarioFacts(p: Plan) {
  const readsDone = usePassed(p.reads);
  const lostPassed = usePassed([p.totalsB ?? Infinity]) > 0;
  const lastRead = readsDone > 0 ? snapshotAt(p, p.reads[readsDone - 1]) : null;
  return { read: lastRead, lost: lostPassed && !p.cfg.ledger ? 1 : 0, reads: readsDone };
}

/* ── The world ────────────────────────────────────────────────────────────────────────────── */

const lotPoint = (lot: LotId, u: number, v: number, h = 0) => W(...at(lot, u, v, h));

/** A new file: tossed from its writer to its slot at `appear`; dashed until its page is sealed. */
function NewCrate({ lot, def, appear, sealAt, from }: { lot: LotId; def: FileDef; appear: number; sealAt?: number; from: { u: number; v: number } }) {
  const t = useT();
  const s = slot(def.slot);
  const [c, r] = at(lot, s.u, s.v);
  const [fx, fy] = lotPoint(lot, from.u, from.v);
  const [tx, ty] = lotPoint(lot, s.u, s.v);
  const dx = fx - tx;
  const dy = fy - ty;
  const x = useTransform(t, [appear - 360, appear], [dx, 0], { clamp: true });
  const y = useTransform(t, [appear - 360, appear - 180, appear], [dy, dy * 0.4 - 26, 0], { clamp: true });
  const opacity = useTransform(t, [appear - 360, appear - 300], [0, 1], { clamp: true });
  const sealed = usePassed(sealAt !== undefined ? [sealAt] : []) > 0;
  const [lx, ly] = W(c + CRATE / 2, r + CRATE / 2, 0.75 * CRATE);
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={{ objectId: "crate", factory: `CRATE ${def.id}`, real: "Parquet data file", description: sealAt !== undefined && !sealed ? "Drafted: not part of the table until its page is sealed" : "Written by writer " + def.who }}>
        <Crate c={c} r={r} layer="crate" size={CRATE} state={sealAt !== undefined && !sealed ? "dashed" : "live"} />
        <text x={lx} y={ly + 1} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={8} fontWeight={700} fill="#1B3139">
          {def.who}
        </text>
      </Hoverable>
    </motion.g>
  );
}

/** The shared totals file: its owner changes as writers rewrite it; a lost update ghosts the first writer's version. */
function Totals({ p }: { p: Plan }) {
  const t = useT();
  const lot = p.cfg.lot;
  const s = slot(TOTALS.slot);
  const [c, r] = at(lot, s.u, s.v);
  const ledger = p.cfg.ledger;
  const marks = ledger ? [p.sealA ?? Infinity, p.sealB ?? Infinity] : [p.totalsA, p.totalsB ?? Infinity];
  const phase = usePassed(marks);
  const label = phase === 0 ? "T" : ledger ? (phase === 1 ? "A" : "A+B") : phase === 1 ? "A" : "B";
  const lost = !ledger && p.totalsB !== undefined;
  const tB = p.totalsB ?? 0;
  const ghostY = useTransform(t, [tB, tB + 900], [0, -36], { clamp: true });
  const ghostOpacity = useTransform(t, [tB, tB + 900], [0.9, 0], { clamp: true });
  const hazard = useTransform(t, [tB, tB + 150, tB + 1300, tB + 1600], [0, 1, 1, 0], { clamp: true });
  const [lx, ly] = W(c + CRATE / 2, r + CRATE / 2, 0.75 * CRATE);
  const top = [W(c + 0.25, r + 0.3, 0.75 * CRATE), W(c + CRATE - 0.25, r + 0.3, 0.75 * CRATE), W(c + CRATE - 0.25, r + CRATE - 0.3, 0.75 * CRATE), W(c + 0.25, r + CRATE - 0.3, 0.75 * CRATE)];
  return (
    <g>
      <Hoverable info={{ objectId: "crate", factory: "TOTALS FILE", real: "A file both writers rewrite", description: lost ? "Last writer wins: the other update is silently lost" : "Shared by both writers" }}>
        <Crate c={c} r={r} layer="crate" size={CRATE} />
        <text x={lx} y={ly + 1} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={label.length > 1 ? 6.5 : 8} fontWeight={700} fill="#1B3139">
          {label}
        </text>
      </Hoverable>
      {lost && (
        <>
          <motion.g style={{ y: ghostY, opacity: ghostOpacity }} pointerEvents="none">
            <Crate c={c} r={r} layer="crate" size={CRATE} state="ghost" />
          </motion.g>
          <motion.polygon points={top.map((q) => q.join(",")).join(" ")} fill="url(#lf-hazard)" style={{ opacity: hazard }} pointerEvents="none" />
        </>
      )}
    </g>
  );
}

/** A writer waiting outside the gate; it carries a crate until its last file has landed. */
function Writer({ lot, who, pos, lastAppear }: { lot: LotId; who: "A" | "B"; pos: { u: number; v: number }; lastAppear: number }) {
  const [c, r] = at(lot, pos.u, pos.v);
  const done = usePassed([lastAppear + 1]) > 0;
  return (
    <Hoverable info={{ objectId: "worker-bot", factory: `WRITER ${who}`, real: "A Spark job writing the table", description: "Adds three files and rewrites the totals" }}>
      <Bot c={c} r={r} kind="worker" light={done ? "off" : "green"} carry={done ? undefined : "crate"} />
    </Hoverable>
  );
}

/** The reader: walks in to the gate, lists the table at `when`, walks the lane, and goes home. */
function Reader({ lot, when, ghost }: { lot: LotId; when: number; ghost?: boolean }) {
  const t = useT();
  const home = lotPoint(lot, READER_HOME.u, READER_HOME.v);
  const gate = lotPoint(lot, GATE.u, GATE.v + 0.35);
  const l0 = lotPoint(lot, YARD.u0 + 0.5, LANE_V);
  const l1 = lotPoint(lot, YARD.u1 - 0.5, LANE_V);
  const times = [when - 600, when, when + 400, when + 1000, when + 1300, when + 1700];
  const pts = [home, gate, l0, l1, gate, home];
  const x = useTransform(t, times, pts.map((q) => q[0]), { clamp: true });
  const y = useTransform(t, times, pts.map((q) => q[1]), { clamp: true });
  return (
    <motion.g style={{ x, y, opacity: ghost ? 0.5 : 1 }}>
      <Hoverable info={{ objectId: "reader-bot", factory: "READER", real: "A query reading the table", description: "Lists the files that are there, then reads them" }}>
        <Bot c={0} r={0} kind="reader" light="blue" />
      </Hoverable>
    </motion.g>
  );
}

/** A ledger page: drafted beside the lectern, sealed onto it, or hazard-striped when its number was taken. */
function LedgerPage({ lot, who, draftAt, sealAt, conflictAt, retryAt }: { lot: LotId; who: "A" | "B"; draftAt: number; sealAt: number; conflictAt?: number; retryAt?: number }) {
  const t = useT();
  const home = who === "A" ? PAGE_A : PAGE_B;
  const [c, r] = at(lot, home.u, home.v);
  const lectern = at(lot, LEDGER.u0 + 0.1 + (who === "B" ? 0.05 : 0), LEDGER.v0 + 0.05, LEDGER.h + (who === "B" ? 0.06 : 0.02));
  const [gx, gy] = W(c, r, 0);
  const [lx, ly] = W(lectern[0], lectern[1], lectern[2]);
  const x = useTransform(t, [sealAt, sealAt + 450], [0, lx - gx], { clamp: true });
  const y = useTransform(t, [sealAt, sealAt + 450], [0, ly - gy], { clamp: true });
  const drafted = usePassed([draftAt]) > 0;
  const conflicted = usePassed([conflictAt ?? Infinity]) > 0;
  const retried = usePassed([retryAt ?? Infinity]) > 0;
  const sealed = usePassed([sealAt]) > 0;
  if (!drafted) return null;
  const n = retried ? 8 : 7;
  const state = sealed ? "sealed" : conflicted && !retried ? "conflict" : "draft";
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={{ objectId: "ledger-page", factory: `PAGE v${n}`, real: "A commit", description: state === "conflict" ? "Another writer took this page number: re-read and retry" : state === "draft" ? "Drafted: not real until sealed" : "Sealed: the table is now this version" }}>
        <Page c={c} r={r} n={n} state={state} />
      </Hoverable>
    </motion.g>
  );
}

export function ScenarioWorld({ p }: { p: Plan }) {
  const { lot, twoWriters, ledger } = p.cfg;
  const lastA = p.files.filter((f) => f.def.who === "A").at(-1)?.appear ?? 0;
  const lastB = p.files.filter((f) => f.def.who === "B").at(-1)?.appear ?? 0;
  return (
    <g>
      {OLD_FILES.map((f) => {
        const s = slot(f.slot);
        const [c, r] = at(lot, s.u, s.v);
        return (
          <Hoverable key={f.id} info={{ objectId: "crate", factory: `CRATE ${f.id}`, real: "Parquet data file", description: "One of the table's original files" }}>
            <Crate c={c} r={r} layer="crate" size={CRATE} />
          </Hoverable>
        );
      })}
      <Totals p={p} />
      {p.files.map((f) => (
        <NewCrate key={f.def.id} lot={lot} def={f.def} appear={f.appear} sealAt={f.sealAt} from={f.def.who === "A" ? WRITER_A : WRITER_B} />
      ))}
      <Writer lot={lot} who="A" pos={WRITER_A} lastAppear={lastA} />
      {twoWriters && <Writer lot={lot} who="B" pos={WRITER_B} lastAppear={lastB} />}
      {ledger && p.sealA !== undefined && <LedgerPage lot={lot} who="A" draftAt={p.files[0].appear} sealAt={p.sealA} />}
      {ledger && twoWriters && p.sealB !== undefined && p.conflictB !== undefined && p.rereadB !== undefined && (
        <LedgerPage lot={lot} who="B" draftAt={p.files[3].appear} conflictAt={p.conflictB} retryAt={p.rereadB} sealAt={p.sealB} />
      )}
      {p.reads.map((when, i) => (
        <Reader key={when} lot={lot} when={when} ghost={i > 0} />
      ))}
    </g>
  );
}

/* ── The plates ───────────────────────────────────────────────────────────────────────────── */

/** Screen-layer plates for the scenario at the given station. */
export function ScenarioPlates({ p, station }: { p: Plan; station: Station }) {
  const { lot, twoWriters, ledger } = p.cfg;
  const passed = usePassed(p.reads);
  const snap = passed > 0 ? snapshotAt(p, p.reads[passed - 1]) : null;
  const pt = (u: number, v: number, h = 0) => at(lot, u, v, h);
  const items: PlateItem[] = [
    { id: "yard", at: pt((YARD.u0 + YARD.u1) / 2, YARD.v0, 0), dx: 12, dy: -20, factory: [ledger ? "THE YARD" : "OPEN YARD"], technical: ["ADLS Gen2 · Parquet files"] },
    { id: "wa", at: pt(WRITER_A.u, WRITER_A.v, 0.7), dx: -118, dy: 6, factory: ["WRITER A"], technical: ["Spark job A", "3 files + totals"] },
    ...(twoWriters ? [{ id: "wb", at: pt(WRITER_B.u, WRITER_B.v, 0.7), dx: 18, dy: 6, factory: ["WRITER B"], technical: ["Spark job B", "3 files + totals"] }] : []),
    ...(p.cfg.reader
      ? [
          {
            id: "reader",
            at: pt(GATE.u, GATE.v, 0.2),
            dx: 70,
            dy: 64,
            ring: snap ? (snap.torn ? "var(--warning-text)" : "var(--success-text)") : undefined,
            factory: snap ? [snap.torn ? `READER SEES ${snap.count} FILES · TORN` : `READER SEES ${snap.count} FILES`] : ["READER"],
            technical: snap
              ? [snap.version ? `Read ${snap.version} · ${snap.count} files` : `Listed ${snap.count} files`, snap.torn ? `A ${snap.a}/3 · B ${snap.b}/3: no real version` : "a complete version"]
              : ["SQL query", "lists, then reads"],
          } satisfies PlateItem,
        ]
      : []),
    ...(ledger ? [{ id: "ledger", at: pt((LEDGER.u0 + LEDGER.u1) / 2, LEDGER.v0, LEDGER.h), dx: -40, dy: -26, factory: ["LEDGER"], technical: ["Delta log", "_delta_log/*.json"] }] : []),
  ];
  return <AnchoredPlates station={station} items={items} />;
}
