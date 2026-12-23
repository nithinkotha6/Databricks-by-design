"use client";

import { useTransform, type MotionValue } from "framer-motion";
import { useSim, useT, type HoverInfo } from "@/sim/context";
import type { StepScript } from "@/sim/player";
import { World } from "@/sim/Stage";
import { Box } from "@/sim/primitives/shapes";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { fmtInt, fmtMB, fmtSize, plural } from "../ledger-room/artifacts";
import { FILES, file, LAST_VERSION, span, type FileId } from "../ledger-room/story";
import { Actor, FilingPage, RestingPage, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, pageSlot, SHELF_PAGE, standAt } from "../delta-log/world";
import { DV_BYTES, fmtAmp, landAt, LIVE, NEXT_VERSION, outcome, pluralUp, T, tagAt, type NewFile, type Outcome, type Scenario } from "./model";
import { DmlCrate, SMALL, Slip, SlotMark, SlotRing, type CrateLife } from "./parts";
import { LEFT, plateAt, RIGHT, slotTop, STATIONS } from "./world";
import { useDml, type DmlFields } from "./store";

/*
 * The generic run: one statement, constructed from the real table, played on one clock (the beats in
 * `model.T`): statistics rule files out, the candidates are read, new files are written (or, with deletion
 * vectors, tagged), the page is drafted and sealed. Steps 2, 3, 5, 6, and 7 are this scene with different inputs.
 */

const START = standAt("yard", 5.6, 6.3);
const WALK = route(500, 1.8, [START, [11.2, 16.95]]);
const WRITER: Key[] = [[0, START[0], START[1]], ...WALK.keys];
/** The change set's tray, on the ground just outside the yard's gate side. */
const TRAY = { c: 7.7, r: 17.2 } as const;

export const PAGE_INFO: HoverInfo = {
  objectId: "ledger-page",
  factory: `PAGE v${NEXT_VERSION}`,
  real: `${String(NEXT_VERSION).padStart(20, "0")}.json`,
  description: `Constructed: this table's real history ends at v${LAST_VERSION}`,
};

export const originalInfo = (id: FileId, description: string): HoverInfo => {
  const f = file(id);
  return { objectId: "crate", factory: `CRATE ${id}`, real: f.short, description, metrics: [`${fmtInt(f.rows)} rows · ${fmtMB(f.bytes)}`, span(id)] };
};

export const newInfo = (w: NewFile): HoverInfo => ({
  objectId: "crate",
  factory: `NEW FILE ${w.letter}`,
  real: "Parquet file (name illustrative)",
  description: w.from ? `Constructed: a copy of ${w.from} with the change. Its size is assumed to match ${w.from}.` : "Constructed: the new rows. Its size is assumed.",
  metrics: [`${fmtInt(w.rows)} rows · ${fmtSize(w.bytes)} (assumed)`],
});

export const WRITER_HOVER: HoverInfo = { objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Checks the statistics, reads the candidates, writes, then drafts the page" };

/* ── The world layer ──────────────────────────────────────────────────────────────────────── */

export function RunWorld({ sc, out, resting = false, alarm = false, slips = false }: { sc: Scenario; out: Outcome; resting?: boolean; alarm?: boolean; slips?: boolean }) {
  const n = out.written.length;
  const skipped = LIVE.filter((id) => !sc.candidates.includes(id));
  const ring = alarm ? "var(--danger-text)" : "var(--focus-ring)";
  // One slip per touched file, and one for rows no file holds (they go into the new file).
  const targets: Array<{ kind: "update" | "insert"; to: readonly [number, number, number]; goAt: number }> = [
    ...sc.hits.map((h, i) => ({ kind: "update" as const, to: slotTop(file(h.id).slot, 1, 0.45), goAt: T.stats + 150 + i * Math.min(140, 900 / sc.hits.length) })),
    ...out.written.filter((w) => w.from === null && sc.inserted > 0).map((w) => ({ kind: "insert" as const, to: slotTop(w.slot, SMALL, 0.4), goAt: T.write })),
  ];
  return (
    <>
      {slips && !resting && <Box f={{ c0: TRAY.c - 0.3, c1: TRAY.c + 0.3, r0: TRAY.r - 0.3, r1: TRAY.r + 0.3, h: 0.08 }} mat="paper" />}
      {FILES.map((f) => {
        const k = out.tagged.indexOf(f.id);
        const hit = sc.hits.find((h) => h.id === f.id);
        const life: CrateLife =
          f.removedAt !== null
            ? { removeAt: -1 }
            : out.removed.includes(f.id)
              ? { removeAt: resting ? -1 : T.seal }
              : k >= 0
                ? { tagAt: resting ? -1 : tagAt(k, out.tagged.length), marks: Math.min(hit?.rows ?? 1, 12) }
                : {};
        const description = f.removedAt !== null ? "Removed at v4; it stays in the yard until VACUUM" : "In the table";
        return <DmlCrate key={f.id} slot={f.slot} info={originalInfo(f.id, description)} life={life} />;
      })}
      {out.written.map((w, k) => (
        <DmlCrate
          key={w.slot}
          slot={w.slot}
          scale={w.from === null ? SMALL : 1}
          info={newInfo(w)}
          life={resting ? { sealAt: -1 } : { landAt: landAt(k, n), from: w.from ? file(w.from).slot : undefined, sealAt: T.seal }}
        />
      ))}
      {!resting && skipped.map((id) => <SlotMark key={id} slot={file(id).slot} kind="skip" at={T.stats} until={T.write} />)}
      {!resting && sc.candidates.map((id) => <SlotRing key={id} slot={file(id).slot} color={ring} from={T.stats} until={T.seal + 600} />)}
      {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
        <RestingPage key={v} v={v} />
      ))}
      {!resting && <FilingPage v={NEXT_VERSION} draftAt={T.draft} sealAt={T.seal} info={PAGE_INFO} />}
      {!resting && <Actor keys={WRITER} hover={WRITER_HOVER} />}
      {slips && !resting && targets.map((s, i) => <Slip key={i} kind={s.kind} from={[TRAY.c + (i % 3) * 0.04, TRAY.r, 0.12 + i * 0.03]} to={s.to} goAt={s.goAt} fadeAt={T.seal + 200} />)}
    </>
  );
}

/* ── Plates ───────────────────────────────────────────────────────────────────────────────── */

const names = (ids: readonly FileId[]) => (ids.length <= 3 ? ids.join(", ") : `${ids.length} files`);

/** The plates a run shows, by phase. Hover names stay in the scene; plates carry the numbers. */
export function useRunPlates(sc: Scenario, out: Outcome): PlateItem[] {
  const [stats, read, write, draft, seal] = usePassedEach([T.stats, T.read, T.write, T.draft, T.seal]);
  const skipped = LIVE.length - sc.candidates.length;
  const first = file(sc.candidates[0] ?? LIVE[0]);
  const hitsRows = sc.hits.reduce((s, h) => s + h.rows, 0);
  const firstNew = out.written[0];
  const tag = out.tagged[0];
  const page = pageSlot(NEXT_VERSION);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
  ];
  if (stats && !read) {
    items.push({
      id: "stats",
      ...plateAt(slotTop(3, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]),
      factory: [skipped > 0 ? `${skipped} OF ${LIVE.length} FILES SKIPPED` : "NO FILE CAN BE SKIPPED"],
      technical: ["data skipping", `min/max of ${sc.column}`],
    });
  }
  if (read && !write) {
    items.push({
      id: "read",
      ...plateAt(slotTop(first.slot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]),
      ring: sc.assumed ? "var(--warning-text)" : "var(--focus-ring)",
      factory: [`${sc.candidates.length} ${pluralUp(sc.candidates.length, "FILE")} READ`, sc.assumed ? "ASSUMED: A MATCH IN EACH" : `${fmtInt(hitsRows)} ${pluralUp(hitsRows, "ROW")} MATCH`],
      technical: [`read ${names(sc.candidates)}`, sc.assumed ? "match in each file: assumed" : `${fmtInt(hitsRows)} ${plural(hitsRows, "row")} match`],
    });
  }
  if (write && !draft) {
    const small = firstNew && firstNew.from === null;
    items.push({
      id: "write",
      ...(firstNew ? plateAt(slotTop(firstNew.slot, small ? SMALL : 1, 0.1), LEFT.x0, LEFT.bottoms[0]) : plateAt(slotTop(first.slot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0])),
      factory: firstNew ? (small ? ["SMALL FILE: NEW ROWS ONLY"] : ["WHOLE FILE REWRITTEN"]) : tag ? ["BITMAP, NO REWRITE"] : ["NOTHING TO REWRITE"],
      technical: firstNew ? [small ? "new rows only" : "copy-on-write", `${fmtSize(out.bytes)} written (assumed)`] : tag ? ["deletion vector only", "no new data file"] : ["every row matches", "remove only"],
    });
  }
  if (draft && !seal) {
    items.push({
      id: "draft",
      at: at("room", SHELF_PAGE.u + 0.3, SHELF_PAGE.v + 0.4, SHELF_PAGE.h + 0.1),
      dx: 34,
      dy: 40,
      factory: [`DRAFT PAGE ${NEXT_VERSION}`],
      technical: [`remove ×${out.removes}`, `add ×${out.adds}`],
    });
  }
  if (seal) {
    items.push({
      id: "page",
      at: at("room", page.u + 0.3, page.v + 0.4, 0.2),
      dx: 30,
      dy: 38,
      ring: "var(--success-text)",
      factory: [`PAGE ${NEXT_VERSION}`, "CONSTRUCTED"],
      technical: [`…0${NEXT_VERSION}.json`, "constructed, not real"],
    });
    if (!out.dv && out.removed.length > 0) {
      const gone = file(out.removed[0]);
      items.push({ id: "ghost", ...plateAt(slotTop(gone.slot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]), ring: "var(--skipped-text)", factory: ["REMOVED, NOT DELETED"], technical: ["remove · tombstone", "stays until VACUUM"] });
    } else if (tag) {
      const rows = Math.min(sc.hits.find((h) => h.id === tag)?.rows ?? 1, 12);
      items.push({
        id: "tag",
        ...plateAt(slotTop(file(tag).slot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[1]),
        ring: "var(--success-text)",
        factory: ["VOID TAG: ROWS MARKED"],
        technical: ["add · deletionVector", `storageType u · offset 1 · ${DV_BYTES} bytes`, `cardinality ${rows} · illustrative`],
      });
    }
  }
  return items;
}

/* ── Facts, log, meter ────────────────────────────────────────────────────────────────────── */

/** A byte count as a Facts value and unit. */
export const bytesFact = (bytes: number): { value: number; unit: string } =>
  bytes >= 1e6 ? { value: Number((bytes / 1e6).toFixed(1)), unit: "MB" } : bytes >= 1e3 ? { value: Number((bytes / 1e3).toFixed(1)), unit: "KB" } : { value: bytes, unit: "bytes" };

/** The four tiles of a run; `other` fills each tile's what-if with the outcome of the setting the learner did not pick. */
export function useRunFacts(sc: Scenario, out: Outcome, other?: Outcome): Fact[] {
  const [stats, , write, written, sealed] = usePassedEach([T.stats, T.read, T.write, T.writeEnd, T.seal]);
  const b = bytesFact(out.bytes);
  return [
    { id: "candidates", label: "Files that can match", value: stats ? sc.candidates.length : "—", unit: stats ? `of ${LIVE.length}` : undefined, sub: stats ? `statistics on ${sc.column}` : "reading the statistics", live: !stats },
    { id: "bytes", label: "Bytes written", value: written ? b.value : "—", unit: written ? b.unit : undefined, sub: "assumed sizes", whatIf: other ? fmtSize(other.bytes) : undefined, better: "lower", live: write && !written },
    { id: "amp", label: "Rows written per row changed", value: written ? fmtAmp(out) : "—", sub: written ? `${fmtInt(out.rowsWritten)} for ${fmtInt(out.rowsChanged)}` : "writing", whatIf: other ? fmtAmp(other) : undefined, better: "lower" },
    { id: "files", label: "Live files after", value: sealed ? out.liveAfter : "—", unit: sealed ? plural(out.liveAfter, "file") : undefined, sub: `was ${LIVE.length}`, whatIf: other ? other.liveAfter : undefined },
  ];
}

/** The factory log of a run, row by row as the playhead passes it. */
export function useRunLog(step: string, sc: Scenario, out: Outcome) {
  const n = out.written.length;
  return useTimedLog(step, [
    { at: 200, line: `● ${sc.stmt} started: ${sc.plain.toLowerCase()}` },
    { at: T.stats, line: `● Statistics: ${sc.candidates.length} of ${LIVE.length} files can match` },
    { at: T.read, line: `● Read ${names(sc.candidates)}: ${fmtInt(out.rowsChanged)} ${plural(out.rowsChanged, "row")} to change` },
    {
      at: T.write,
      line: n ? `● Writing ${n} new ${plural(n, "file")}: ${fmtSize(out.bytes)} (assumed)` : out.tagged.length ? `● Marking ${out.tagged.length} ${plural(out.tagged.length, "file")} with a deletion vector` : "● Nothing to rewrite",
    },
    { at: T.seal, line: `✓ Page ${NEXT_VERSION} sealed: ${out.removes} remove, ${out.adds} add (constructed)` },
  ]);
}

/** The "bytes written" counter climbing through the write window. */
export function useBytesMeter(out: Outcome): MotionValue<string> {
  const t = useT();
  const bytes = useTransform(t, [T.write, T.writeEnd], [0, out.bytes], { clamp: true });
  return useTransform(bytes, (v): string => fmtSize(Math.round(v)));
}

/** The facts mini at the top right: bytes written, climbing as the run writes. */
export function BytesMini({ out }: { out: Outcome }) {
  return <MiniOverlay label="Bytes written · assumed" value={useBytesMeter(out)} />;
}

/**
 * Restart the step with a new choice. Reset wipes the step's slice, so keep the learner's other choices: take
 * them before the reset and put them back with the new one, then play.
 */
export function useRestart() {
  const { player } = useSim();
  return (patch: Partial<DmlFields>) => {
    const current = Object.fromEntries(Object.entries(useDml.getState()).filter(([, v]) => typeof v !== "function")) as Partial<DmlFields>;
    player.reset();
    useDml.getState().set({ ...current, ...patch });
    player.play();
  };
}

/** The scene's one clock as a step script: the beats are the same for every statement the learner picks. */
export const RUN_SCRIPT: StepScript = {
  duration: T.end,
  speeds: [0.5, 1, 2],
  beats: [
    { id: "start", label: "Start", at: 0 },
    { id: "stats", label: "Statistics", at: T.stats },
    { id: "read", label: "Read", at: T.read },
    { id: "write", label: "Write", at: T.write },
    { id: "draft", label: "Draft", at: T.draft },
    { id: "seal", label: "Seal", at: T.seal },
  ],
};

/* ── The scene ────────────────────────────────────────────────────────────────────────────── */

export function RunScene({ sc, dv, alarm = false, slips = false }: { sc: Scenario; dv: boolean; alarm?: boolean; slips?: boolean }) {
  const out = outcome(sc, dv);
  const items = useRunPlates(sc, out);
  return (
    <>
      <World>
        <g key={`${sc.key}-${dv}`}>
          <RunWorld sc={sc} out={out} alarm={alarm} slips={slips} />
        </g>
      </World>
      <AnchoredPlates station={STATIONS.rest} items={items} />
    </>
  );
}
