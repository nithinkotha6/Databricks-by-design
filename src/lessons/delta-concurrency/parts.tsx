"use client";

import { motion, useTransform } from "framer-motion";
import { usePassed, useSweptView, useT, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE } from "@/sim/iso";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Crate } from "@/sim/primitives/objects";
import { Callout, type Rect } from "@/sim/primitives/plates";
import { Page, type PageState } from "@/sim/primitives/yard";
import { FILES, type FileId } from "../ledger-room/story";
import { Actor, RestingCheckpoint, RestingPage, route, usePassedEach, YardCrate, type Key } from "../delta-log/parts";
import { CRATE, crateSlot, LOTS } from "../delta-log/world";
import { type CheckResult } from "./rules";
import { AFTER, deskPage, JOB_HOME, NEXT, SPOT, VIA, slotAt, type JobId } from "./world";

/*
 * Moving parts of lesson 02.03: two write jobs, their draft pages, the race for page 13, and the conflict
 * check. Like the parts of lesson 02.02, each is a pure function of the step's playhead (ms), so replay,
 * scrubbing, and reduced motion come for free.
 */

const NSS = { vectorEffect: "non-scaling-stroke" } as const;

/** Strictly increasing times (Framer needs a monotonic input range). */
const increasing = (times: readonly number[]) => times.reduce<number[]>((acc, x) => [...acc, acc.length > 0 && x <= acc[acc.length - 1] ? acc[acc.length - 1] + 1 : x], []);

/* ── Timeline of one race ─────────────────────────────────────────────────────────────────── */

/** Every moment of a race that starts at `go`: both pages land, one seals, the loser is refused, checks, and re-files. */
export const raceTimes = (go: number) => ({
  go,
  arrive: go + 900,
  win: go + 1000,
  refuse: go + 1500,
  bounce: go + 2500,
  look: go + 3000,
  check: go + 3500,
  verdict: go + 5300,
  refile: go + 5500,
  seal2: go + 6700,
  retry: go + 7300,
  seal3: go + 8700,
});
export type RaceTimes = ReturnType<typeof raceTimes>;

/** The time of each row of the check card: one row every 350 ms from `check`. */
export const checkRows = (T: RaceTimes, n = 5) => Array.from({ length: n }, (_, i) => T.check + i * 350);

/* ── Crates ───────────────────────────────────────────────────────────────────────────────── */

function CrateRing({ c, r, color = "var(--focus-ring)" }: { c: number; r: number; color?: string }) {
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.1, c1: c + CRATE + 0.1, r0: r - 0.1, r1: r + CRATE + 0.1, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke={color} strokeWidth={2} style={NSS} />;
}

/** A file a job writes in the yard: dashed until a page names it (`sealAt`, or never), ghosted when a page removes it (`ghostAt`). */
export function NewCrate({
  slot,
  title,
  landAt,
  sealAt,
  ghostAt,
  ring,
}: {
  slot: number;
  title: string;
  landAt: number;
  sealAt: number | null;
  ghostAt?: number;
  ring?: boolean;
}) {
  const t = useT();
  const [landed, sealed, ghosted] = usePassedEach([landAt, sealAt ?? Infinity, ghostAt ?? Infinity]);
  const y = useTransform(t, [landAt, landAt + 450], landAt < 0 ? [0, 0] : [-26, 0], { clamp: true });
  const opacity = useTransform(t, [landAt, landAt + 250], landAt < 0 ? [1, 1] : [0, 1], { clamp: true });
  if (!landed) return null;
  const { u, v } = crateSlot(slot);
  const c = LOTS.yard.c0 + u;
  const r = LOTS.yard.r0 + v;
  const state = ghosted ? "ghost" : sealed ? "live" : "dashed";
  const info: HoverInfo = {
    objectId: "crate",
    factory: title,
    real: "A new Parquet file (scenario)",
    description: ghosted ? "Removed by a later page; it stays in the yard until VACUUM" : sealed ? "In the table: a page names it" : "Written, but no page names it yet",
  };
  return (
    <motion.g style={{ y, opacity }}>
      <Hoverable info={info}>
        <Crate c={c} r={r} layer="silver" state={state} size={CRATE} />
      </Hoverable>
      {ring && <CrateRing c={c} r={r} />}
    </motion.g>
  );
}

/** A void tag (deletion vector) stuck to a crate's front face from `at`: the file stays, some rows are marked. `side` keeps two tags on one crate apart. */
export function VoidTag({ slot, at, side = 0 }: { slot: number; at: number; side?: -1 | 0 | 1 }) {
  const [shown] = usePassedEach([at]);
  if (!shown) return null;
  const { u, v } = crateSlot(slot);
  const [x, y] = W(LOTS.yard.c0 + u + CRATE * 0.5, LOTS.yard.r0 + v + CRATE, 0.34);
  const info: HoverInfo = { objectId: "void-tag", factory: "VOID TAG", real: "Deletion vector", description: "Marks some rows of this file as deleted; the file is not rewritten" };
  return (
    <Hoverable info={info}>
      <g transform={`translate(${x + side * 9} ${y})`}>
        <rect x={-7} y={-5} width={14} height={10} rx={1.5} fill="var(--ink)" stroke="var(--ink-contrast)" strokeWidth={0.75} />
        {[-3.5, 0, 3.5].flatMap((dx) => [-1.8, 1.8].map((dy) => <circle key={`${dx}${dy}`} cx={dx} cy={dy} r={0.9} fill="var(--ink-contrast)" />))}
      </g>
    </Hoverable>
  );
}

/** A dashed ring around a page slot (the page number the jobs are racing for). */
export function SlotRing({ version, color = "var(--focus-ring)" }: { version: number; color?: string }) {
  const [c, r] = slotAt(version);
  const g = boxFaces(WORLD_SPACE, { c0: c - 0.08, c1: c + 0.68, r0: r - 0.08, r1: r + 0.88, h: 0 }).ground;
  return <polygon points={pts(g)} fill="none" stroke={color} strokeWidth={2} strokeDasharray="5 3" style={NSS} />;
}

/* ── Pages ────────────────────────────────────────────────────────────────────────────────── */

/** One waypoint of a page: playhead time (ms), then world column, row, and height. */
export type PageKey = readonly [t: number, c: number, r: number, h: number];
export interface PageMark {
  t: number;
  n?: number;
  state?: PageState;
}

/** A page that arcs from one point to another between two times. */
export function fly(a: readonly [number, number, number], b: readonly [number, number, number], t0: number, t1: number, lift = 0.7): PageKey[] {
  return [
    [t0, a[0], a[1], a[2]],
    [Math.round((t0 + t1) / 2), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(a[2], b[2]) + lift],
    [t1, b[0], b[1], b[2]],
  ];
}

/**
 * A draft page that travels its keyed path; its number and state change at the marks. It is absent until
 * `appearAt`, then fades in.
 */
export function PagePath({ keys, marks, appearAt, info }: { keys: readonly PageKey[]; marks: readonly PageMark[]; appearAt: number; info: (n: number, state: PageState) => HoverInfo }) {
  const t = useT();
  const times = increasing(keys.map((k) => k[0]));
  const x = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[0]), { clamp: true });
  const y = useTransform(t, times, keys.map((k) => W(k[1], k[2], k[3])[1]), { clamp: true });
  const opacity = useTransform(t, [appearAt, appearAt + 300], appearAt < 0 ? [1, 1] : [0, 1], { clamp: true });
  const passed = usePassedEach([appearAt, ...marks.map((m) => m.t)]);
  if (!passed[0]) return null;
  const { n, state } = marks.reduce((acc, m, i) => (passed[i + 1] ? { n: m.n ?? acc.n, state: m.state ?? acc.state } : acc), { n: 0, state: "draft" as PageState });
  return (
    <motion.g style={{ x, y, opacity }}>
      <Hoverable info={info(n, state)}>
        <Page c={0} r={0} n={n} state={state} fontSize={9.5} />
      </Hoverable>
    </motion.g>
  );
}

/** A sealed page in its slot that the real log does not have (version 13 and 14 are the scenario's). */
export function ScenarioPage({ v }: { v: number }) {
  const [c, r] = slotAt(v);
  const info: HoverInfo = { objectId: "ledger-page", factory: `PAGE v${v}`, real: `${String(v).padStart(20, "0")}.json`, description: "Scenario: the real log ends at page 12" };
  return (
    <Hoverable info={info}>
      <Page c={c} r={r} n={v} state="sealed" fontSize={9.5} />
    </Hoverable>
  );
}

/** The indigo hex stamp Unity Catalog puts on a page it accepted (catalog commits), from `at`. */
export function NotaryStamp({ at, page, ring }: { at: number; page: readonly [number, number, number]; ring?: boolean }) {
  const t = useT();
  const [shown] = usePassedEach([at]);
  const scale = useTransform(t, [at, at + 180], [1.5, 1], { clamp: true });
  const opacity = useTransform(t, [at, at + 150], [0, 1], { clamp: true });
  if (!shown) return null;
  const [x, y] = W(page[0] + 0.48, page[1] + 0.18, page[2] + 0.1);
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(Math.cos(a) * 6.5).toFixed(2)},${(Math.sin(a) * 6.5).toFixed(2)}`;
  }).join(" ");
  const info: HoverInfo = { objectId: "notary-stamp", factory: "NOTARY STAMP", real: "Catalog commit", description: "Unity Catalog accepted this page as the version" };
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g style={{ scale, opacity }}>
        <Hoverable info={info}>
          <polygon points={hex} fill="var(--gov-base)" stroke={ring ? "var(--success-text)" : "var(--gov-edge)"} strokeWidth={ring ? 2 : 1} />
          <path d="m-2.8 0.2 1.9 1.9 3.8-4.2" fill="none" stroke="white" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
        </Hoverable>
      </motion.g>
    </g>
  );
}

/* ── The conflict check card ──────────────────────────────────────────────────────────────── */

export interface CheckRow {
  id: string;
  /** Factory View: the check as a statement that holds when it passes. */
  label: string;
  /** Technical View: the exception that fires when it does not. */
  tech: string;
  result: CheckResult;
}

const MARK: Record<CheckResult, { glyph: string; color: string }> = {
  pass: { glyph: "✓", color: "var(--success-text)" },
  fail: { glyph: "✕", color: "var(--danger-text)" },
  skip: { glyph: "–", color: "var(--text-secondary)" },
};

/** The loser's checks, one row at a time, then the verdict. Rows are shown as the playhead passes `rowTimes`. */
export function CheckCard({
  rect,
  title,
  rows,
  rowTimes,
  verdictAt,
  verdict,
  note,
}: {
  rect: Rect;
  title: string;
  rows: readonly CheckRow[];
  rowTimes: readonly number[];
  verdictAt: number;
  verdict: { ok: boolean; text: string; tech?: string };
  /** A line in Technical View under the title (isolation level, layout). */
  note?: string;
}) {
  const shown = usePassed(rowTimes);
  const done = usePassed([verdictAt]) > 0;
  const tech = useSweptView((rect[0] + rect[2]) / 2) === "technical";
  return (
    <Callout rect={rect} show={shown > 0}>
      <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
        <p className="type-overline text-text-secondary">{title}</p>
        {tech && note && <p className="type-mono-xs text-text-secondary">{note}</p>}
        <ul className="mt-1.5 flex flex-col gap-1">
          {rows.slice(0, shown).map((row) => {
            const m = MARK[row.result];
            return (
              <li key={row.id} className="flex items-baseline gap-2">
                <span aria-hidden className="w-3 text-center type-mono-s font-semibold" style={{ color: m.color }}>
                  {m.glyph}
                </span>
                <span className={tech ? "type-mono-xs text-text-primary" : "type-body-s text-text-primary"} style={row.result === "skip" ? { color: "var(--text-secondary)" } : undefined}>
                  {tech ? row.tech : row.label}
                </span>
              </li>
            );
          })}
        </ul>
        {done && (
          <p className="mt-2 type-label" style={{ color: verdict.ok ? "var(--success-text)" : "var(--danger-text)" }}>
            {tech && verdict.tech ? verdict.tech : verdict.text}
          </p>
        )}
      </div>
    </Callout>
  );
}

/* ── The race ─────────────────────────────────────────────────────────────────────────────── */

export interface StagedFile {
  slot: number;
  name: string;
  /** The loser's retry, if there is one, would remove this file too (its rows match the loser's rule). */
  matchedByLoser?: boolean;
}

export interface JobSpec {
  id: JobId;
  /** Hover text: what the job does. */
  does: string;
  staged: readonly StagedFile[];
  removes: readonly FileId[];
  reads: readonly FileId[];
}

/** What the loser does after it is refused: stop (step 3), re-file as page 14, fail, or fail and then run again. */
export type Fate = "stop" | "refile" | "fail" | "retry";

export interface RaceProps {
  go: number;
  winner: JobId;
  fate: Fate;
  jobs: Record<JobId, JobSpec>;
  /** When the new files land and the drafts appear (below 0: already there when the step opens). */
  prep?: { land: number; draft: number };
  /** A removed file ghosts (copy-on-write) or gets a void tag and stays live (deletion vectors). */
  mark?: "ghost" | "tag";
  /** Unity Catalog stamps each filed page. */
  stamps?: boolean;
  /** One more file to ring (the line picked in an open drawer). */
  ringFile?: FileId | null;
  /** Extra parts drawn with the race (a reader, a second ledger). */
  children?: React.ReactNode;
}

type Light = "green" | "amber" | "crimson" | "blue";

export const JOB_INFO = (job: JobSpec): HoverInfo => ({ objectId: "worker-bot", factory: `JOB ${job.id}`, real: "A write job", description: job.does });
export const PAGE_INFO =
  (job: JobSpec) =>
  (n: number, state: PageState): HoverInfo => ({
    objectId: "ledger-page",
    factory: state === "sealed" ? `PAGE v${n}` : `JOB ${job.id}'S DRAFT v${n}`,
    real: `${String(n).padStart(20, "0")}.json`,
    description: state === "sealed" ? "Filed: this version now exists" : state === "conflict" ? "Refused: another job filed this number first" : "Drafted, not filed yet",
  });

/** The yard and ledger room of a race between two jobs, drawn from the playhead; plates and cards are the step's. */
export function RaceWorld({ go, winner, fate, jobs, prep = { land: -1, draft: -1 }, mark = "ghost", stamps = false, ringFile = null, children }: RaceProps) {
  const T = raceTimes(go);
  const loser: JobId = winner === 1 ? 2 : 1;
  const [looking, decided] = usePassedEach([T.look, T.verdict + 1500]);
  const refiled = fate === "refile";
  const retried = fate === "retry";
  const loserSeal = refiled ? T.seal2 : retried ? T.seal3 : null;
  const sealOf = (j: JobId) => (j === winner ? T.win : loserSeal);
  const removeAtOf = (id: FileId): number | undefined => (jobs[winner].removes.includes(id) ? T.win : jobs[loser].removes.includes(id) && loserSeal !== null ? loserSeal : undefined);
  const landAt = (i: number) => (prep.land < 0 ? -1 : prep.land + i * 350);
  const draftAt = prep.draft;

  const deskW = deskPage(winner);
  const deskL = deskPage(loser);
  const winnerKeys: PageKey[] = [[0, ...deskW], [T.go, ...deskW], ...fly(deskW, slotAt(NEXT), T.go, T.arrive).slice(1)];
  const loserKeys: PageKey[] = [
    [0, ...deskL],
    [T.go + 250, ...deskL],
    ...fly(deskL, slotAt(NEXT, 0.4), T.go + 250, T.refuse - 100).slice(1),
    ...fly(slotAt(NEXT, 0.4), deskL, T.refuse + 300, T.bounce),
    ...(refiled ? fly(deskL, slotAt(AFTER), T.refile, T.seal2 - 200) : retried ? fly(deskL, slotAt(AFTER), T.retry, T.seal3 - 200) : []),
  ];
  const loserMarks: PageMark[] = [
    { t: Math.max(draftAt, 0), n: NEXT, state: "draft" },
    { t: T.refuse, state: "conflict" },
    ...(refiled ? [{ t: T.refile, n: AFTER, state: "draft" as PageState }, { t: T.seal2, state: "sealed" as PageState }] : retried ? [{ t: T.retry, n: AFTER, state: "draft" as PageState }, { t: T.seal3, state: "sealed" as PageState }] : []),
  ];

  const botOf = (j: JobId): { keys: Key[]; lights: Array<readonly [number, Light]> } => {
    const home = JOB_HOME[j];
    const first = j === winner;
    const walk = route(T.go + (first ? 0 : 200), 1.8, [home, VIA[j], first ? SPOT.first : SPOT.second]);
    const base: Key[] = [[0, home[0], home[1]], ...walk.keys];
    if (first) return { keys: base, lights: [] };
    const tail = refiled ? route(T.refile, 1.8, [SPOT.second, SPOT.next]).keys : retried ? route(T.retry, 1.8, [SPOT.second, SPOT.next]).keys : [];
    const lights: Array<readonly [number, Light]> = [[T.refuse, "amber"]];
    if (refiled) lights.push([T.refile, "green"]);
    if (fate === "fail" || retried) lights.push([T.verdict, "crimson"]);
    if (retried) lights.push([T.retry, "green"]);
    return { keys: [...base, ...tail], lights };
  };
  const wBot = botOf(winner);
  const lBot = botOf(loser);

  return (
    <>
      {FILES.map((f) => {
        const removeAt = f.removedAt !== null ? -1 : mark === "ghost" ? removeAtOf(f.id) : undefined;
        return <YardCrate key={f.id} slot={f.slot} file={f.id} life={removeAt === undefined ? {} : { removeAt }} ring={ringFile === f.id || (looking && !decided && jobs[loser].reads.includes(f.id))} />;
      })}
      {mark === "tag" &&
        FILES.filter((f) => f.removedAt === null).flatMap((f) => [
          jobs[winner].removes.includes(f.id) ? <VoidTag key={`w${f.id}`} slot={f.slot} at={T.win} side={-1} /> : null,
          jobs[loser].removes.includes(f.id) && loserSeal !== null ? <VoidTag key={`l${f.id}`} slot={f.slot} at={loserSeal} side={1} /> : null,
        ])}
      {([1, 2] as const).flatMap((j) =>
        jobs[j].staged.map((s, i) => <NewCrate key={`${j}-${s.slot}`} slot={s.slot} title={s.name} landAt={landAt(i + (j - 1) * 2)} sealAt={sealOf(j)} ghostAt={retried && s.matchedByLoser ? T.seal3 : undefined} />),
      )}
      {Array.from({ length: NEXT }, (_, v) => (
        <RestingPage key={v} v={v} />
      ))}
      <RestingCheckpoint />
      <PagePath keys={winnerKeys} appearAt={draftAt} marks={[{ t: Math.max(draftAt, 0), n: NEXT, state: "draft" }, { t: T.win, state: "sealed" }]} info={PAGE_INFO(jobs[winner])} />
      <PagePath keys={loserKeys} appearAt={draftAt} marks={loserMarks} info={PAGE_INFO(jobs[loser])} />
      {stamps && <NotaryStamp at={T.win + 200} page={slotAt(NEXT)} />}
      {stamps && loserSeal !== null && <NotaryStamp at={loserSeal + 200} page={slotAt(AFTER)} />}
      <Actor keys={wBot.keys} lights={wBot.lights} hover={JOB_INFO(jobs[winner])} />
      <Actor keys={lBot.keys} lights={lBot.lights} hover={JOB_INFO(jobs[loser])} />
      {children}
    </>
  );
}
