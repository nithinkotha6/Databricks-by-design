"use client";

import { motion, useTransform } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { ExplodedCrate } from "@/components/lesson/ExplodedCrate";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { W } from "@/sim/iso";
import { Bot } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COLUMNS, CSV_BYTES, FOOTER, GROUPS, QUERY, fmtMB, fmtSize } from "../ledger-room/artifacts";
import { CsvCrate, ParquetCrate, PQ_BOX } from "./bench";
import { ResultTray, ScanWave } from "./crate";
import { CsvScan } from "./csv";
import { chunkTitle, EX_COLUMNS, EX_FOOTER, EX_TRAYS } from "./crate-data";
import { clock, clockHM, COL, CSV_MB, FILE_MB, QFULL, QPLAN, QSHARE, shortSize } from "./data";
import { CrateLens, frameAt, PauseAmbient, useLens } from "./lens";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { useParquet, type Format } from "./store";
import { CSV_BIG, KIOSK, LENS, READER_HOME, STATIONS } from "./world";

/* Step 6 · Predict — which compartments does this query open? A real query against the real footer, then the same question against the CSV file. */

const ST = STATIONS.bench;
/** The story starts after the Predict gate, so the learner answers before anything moves. Times after it run from the lock-in. */
const P = 900;
const T = {
  lid: P + 400,
  wave: P + 500,
  footer: P + 1100,
  lens: P + 1600,
  skip: P + 2400,
  read: P + 3400,
  readEnd: P + 5600,
  ret: P + 6000,
  walkEnd: P + 7600,
  end: P + 8300,
} as const;
const OPEN_AT = [P + 3400, P + 3900, P + 4400] as const;
const CORRECT = "2";
const LAST = GROUPS - 1;
const chunk = (name: string) => FOOTER.rowGroups[LAST].chunks[COL[name]].compressed;
const CHUNK_BYTES = QUERY.columns.map(chunk);
const TOTAL_CHUNKS = GROUPS * COLUMNS.length;

const REQUESTER = [32.4, 11.75] as const;
const WAY = [33.4, 12.3] as const;
const CSV_FROM = [CSV_BIG.c0 + 0.2, 12.3] as const;
const CSV_TO = [CSV_BIG.c1 - 0.2, 12.3] as const;

const TRAY_INFO = { objectId: "result-tray", factory: "RESULT TRAY", real: "The query result", description: "The average price, on its way back to the requester" } as const;
const KEYWORDS = /\b(SELECT|FROM|WHERE|AND)\b/;
function Sql() {
  return (
    <>
      {QUERY.sql.split("\n").map((line, i) => (
        <span key={i} className="block">
          {line.split(KEYWORDS).map((part, j) => (j % 2 ? <span key={j} style={{ color: "var(--code-keyword)" }}>{part}</span> : part))}
        </span>
      ))}
    </>
  );
}

/** The question, as a card hanging from the requester: plain words in Factory View, the SQL in Technical View. */
function QueryCard() {
  const tech = useSweptView(188) === "technical";
  return tech ? (
    <div className="h-full rounded-3 bg-code-bg p-3 shadow-e2">
      <p className="type-overline text-code-comment">SQL · asked of this file</p>
      <pre className="mt-1.5 type-mono-xs whitespace-pre text-code-fg">
        <Sql />
      </pre>
    </div>
  ) : (
    <div className="h-full rounded-3 border border-[var(--mat-paper-edge)] bg-[#F9F5ED] p-3 shadow-e2 dark:bg-[#E9E1D1]">
      <p className="type-overline text-[#5A6F77]">The question</p>
      <p className="mt-1 type-body text-[#1B3139]">What is the {QUERY.plain}?</p>
    </div>
  );
}

/** What has happened so far (from the playhead) and what the learner chose. */
function useRun() {
  const csv = useParquet((s) => s.format) === "csv";
  const t = useT();
  const [lid, footer, lens, skip, ret] = [usePassed([T.lid]) > 0, usePassed([T.footer]) > 0, usePassed([T.lens]) > 0, usePassed([T.skip]) > 0, usePassed([T.ret]) > 0];
  const opened = usePassed(OPEN_AT);
  const done = usePassed([T.walkEnd]) > 0;
  const scan = useTransform(t, [T.read, T.readEnd], [0, 1], { clamp: true });
  // Bytes read: the footer, then each compartment as it opens (Parquet), or the file from its first byte (CSV).
  const f = FOOTER.footerBytes;
  const bytes = useTransform(
    t,
    csv ? [T.read, T.readEnd] : [T.footer, T.footer + 300, T.read, OPEN_AT[1], OPEN_AT[2], T.readEnd],
    csv ? [0, CSV_BYTES] : [0, f, f, f + CHUNK_BYTES[0], f + CHUNK_BYTES[0] + CHUNK_BYTES[1], QPLAN.bytes],
    { clamp: true },
  );
  return { csv, lid, footer, lens, skip, ret, opened, done, scan, bytes };
}

/** The reader: reads the slip beside the crate, then carries the result tray to the requester. */
function Reader({ csv }: { csv: boolean }) {
  const t = useT();
  const pts = csv ? [CSV_FROM, CSV_FROM, CSV_TO, CSV_TO, WAY, REQUESTER] : [READER_HOME, READER_HOME, READER_HOME, READER_HOME, WAY, REQUESTER];
  const times = [0, T.read, T.readEnd, T.ret, T.ret + 800, T.walkEnd];
  const x = useTransform(t, times, pts.map((p) => W(p[0], p[1])[0]), { clamp: true });
  const y = useTransform(t, times, pts.map((p) => W(p[0], p[1])[1]), { clamp: true });
  const carrying = useTransform(t, (v): number => (v >= T.ret && v < T.walkEnd + 1 ? 1 : 0));
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={{ objectId: "reader-bot", factory: "READER", real: "A query reading the file", description: "Reads the footer, opens only the compartments the query names, and carries the answer back" }}>
        <Bot c={0} r={0} kind="reader" light="blue" bob={false} />
      </Hoverable>
      <motion.g style={{ opacity: carrying }}>
        <Hoverable info={TRAY_INFO}>
          <ResultTray c={-0.7} r={-0.35} h={0.55} />
        </Hoverable>
      </motion.g>
    </motion.g>
  );
}

function Scene() {
  const t = useT();
  const run = useRun();
  const { waiting } = useGate("predict");
  const lens = useLens(run.lens);
  const technical = useSweptView(LENS.cx) === "technical";
  const lid = useTransform(t, [T.lid, T.lid + 500], [0, 1], { clamp: true });
  const scanK = useTransform(t, [T.wave, T.wave + 600], [0, 1], { clamp: true });
  const scanOn = useTransform(t, (v): number => (v >= T.wave && v <= T.wave + 700 ? 1 : 0));
  const glow = useTransform(t, [T.wave + 500, T.wave + 800], [0, 1], { clamp: true });
  const box = run.csv ? CSV_BIG : PQ_BOX;
  const mid = [(box.c0 + box.c1) / 2, (box.r0 + box.r1) / 2] as const;
  const top = frameAt(ST, mid[0], mid[1], box.h);
  const [x0, y0] = W(PQ_BOX.c0, PQ_BOX.r1, 0);
  const [x1] = W(PQ_BOX.c1, PQ_BOX.r0, 0);
  const [, yTop] = W(mid[0], mid[1], PQ_BOX.h + 0.2);
  const kiosk = frameAt(ST, (KIOSK.c0 + KIOSK.c1) / 2, (KIOSK.r0 + KIOSK.r1) / 2, KIOSK.h);
  const items: PlateItem[] = [
    run.csv
      ? { id: "csv", at: [mid[0], mid[1], box.h], dx: -50, dy: -34, factory: ["KRAFT CRATE"], technical: ["CSV file", CSV_MB] }
      : { id: "pq", at: [mid[0], mid[1], box.h], dx: -50, dy: -34, factory: ["SILVER CRATE"], technical: ["Parquet file", FILE_MB] },
  ];
  const state = (g: number) => (run.skip && g < LAST ? { ghost: true, note: technical ? `max ${clock(FOOTER.rowGroups[g].chunks[COL.order_ts].max)} < ${clockHM(QUERY.cutoff)}` : `skipped: latest order ${clockHM(FOOTER.rowGroups[g].chunks[COL.order_ts].max)}` } : {});
  const caption = run.skip
    ? technical
      ? [`row groups read ${GROUPS - QPLAN.skipped.length} / skipped ${QPLAN.skipped.length}`, `predicate pushed down: order_ts >= ${clockHM(QUERY.cutoff)}`]
      : [`${QPLAN.skipped.length} of ${GROUPS} trays skipped`, `${run.opened} of ${TOTAL_CHUNKS} compartments opened`]
    : [run.footer ? `footer read: ${fmtSize(FOOTER.footerBytes)}` : "reading the packing slip"];
  return (
    <>
      <World>
        <PauseAmbient on={lens.open}>
          {run.csv ? <CsvCrate lid={lid} /> : <ParquetCrate lid={lid} glow={glow} onOpen={run.lid ? lens.show : undefined} focusable={run.lid} />}
          {!run.csv && <ScanWave x0={x0 - 30} x1={x1 + 30} y0={yTop - 10} y1={y0 + 16} k={scanK} on={scanOn} />}
          {run.done && (
            <Hoverable info={TRAY_INFO}>
              <ResultTray c={31.85} r={11.3} />
            </Hoverable>
          )}
          <Reader csv={run.csv} />
        </PauseAmbient>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the crate in question, which holds a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s6-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={top[0]} cy={top[1] + 8} rx={70} ry={50} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s6-veil)" />
          <motion.ellipse cx={top[0]} cy={top[1] + 8} rx={70} ry={50} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
        <Callout rect={[48, 168, 328, 292]} leader={{ from: [188, 292], to: [kiosk[0], kiosk[1] - 6] }}>
          <QueryCard />
        </Callout>
        <CrateLens open={lens.open} onClose={lens.close} target={top} label={run.csv ? "Inside the CSV file: nothing to rule out, so every byte is read" : "Inside the crate: row groups 1 and 2 skipped, three compartments opened in row group 3"}>
          {run.csv ? (
            <CsvScan scan={run.scan} technical={technical} />
          ) : (
            <ExplodedCrate
              columns={EX_COLUMNS}
              trays={EX_TRAYS}
              footer={EX_FOOTER}
              technical={technical}
              trayState={state}
              chunkState={(g, c) => {
                const i = g === LAST ? QUERY.columns.indexOf(COLUMNS[c] as (typeof QUERY.columns)[number]) : -1;
                return i >= 0 && run.opened > i ? { open: true, label: shortSize(CHUNK_BYTES[i]) } : {};
              }}
              footerHot={run.footer && !run.skip}
              chunkTitle={(g, c) => chunkTitle(g, c, technical)}
              caption={caption}
            />
          )}
        </CrateLens>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { csv, bytes } = useRun();
  const set = useParquet((s) => s.set);
  const text = useTransform(bytes, (v) => (v <= 0 ? "—" : fmtSize(v)));
  // Reset wipes the step's slice, so set the format after it; a locked-in answer stays locked.
  const restart = (format: Format) => {
    player.reset();
    set({ format });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Bytes read" value={text} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<Format>
            label="What-if · Format"
            value={csv ? "csv" : "parquet"}
            onChange={restart}
            options={[
              { value: "parquet", label: "Parquet" },
              { value: "csv", label: "CSV" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart(csv ? "csv" : "parquet")} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const run = useRun();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const finished = usePassed([T.readEnd]) > 0;
  const facts: Fact[] = [
    run.csv
      ? { id: "bytes", label: "Bytes read", value: finished ? `${CSV_MB} of ${CSV_MB} (100%)` : "—", sub: "every byte of the file", live: run.lens && !finished }
      : { id: "bytes", label: "Bytes read", value: finished ? `${fmtMB(QPLAN.bytes)} of ${FILE_MB} (${(QSHARE * 100).toFixed(1)}%)` : "—", sub: `without skipping: ${fmtMB(QFULL.bytes)}`, live: run.lens && !finished, better: "lower" },
    { id: "skipped", label: "Row groups skipped", value: run.csv ? "None: no row groups" : run.skip ? `${QPLAN.skipped.length} of ${GROUPS}` : "—", sub: "by the footer's order_ts maximum" },
    { id: "opened", label: "Compartments opened", value: run.csv ? "None: no columns" : `${run.opened} of ${TOTAL_CHUNKS}`, sub: "price, region, order_ts" },
    { id: "csv", label: "As CSV", value: CSV_MB, sub: "the same rows" },
  ];
  const l = PANELS[6].log;
  const log = useTimedLog("s6", [
    { at: P + 1, line: l[0] },
    { at: T.footer, line: run.csv ? "● No footer in a CSV file: nothing to rule out" : l[1] },
    { at: run.csv ? undefined : T.skip, line: l[2] },
    { at: run.csv ? T.read : OPEN_AT[0], line: run.csv ? "● Reading the CSV end to end" : l[3] },
    { at: T.ret, line: run.csv ? `✓ Answer returned · ${CSV_MB} read of ${CSV_MB}` : l[4] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Bench",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "footer", label: "Footer", at: P + 1 },
      { id: "skip", label: "Skip", at: T.skip },
      { id: "read", label: "Read", at: T.read },
      { id: "answer", label: "Answer", at: T.ret },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "row-group-tray", "column-compartment", "packing-slip", "reader-bot", "result-tray"]), context: [] },
  realNames: REAL_NAMES[6],
};
