"use client";

import { type ReactNode } from "react";
import { useSweptView } from "@/sim/context";
import { W } from "@/sim/iso";
import { Bot, Belt, Crate, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { Hovered, info, Mover, useStateAt, useMark, AlertSlot, SLOT_AT, type AlertState } from "../repair-bay";
import { BatchTray, ConveyorBelt, TriggerGate, BELT_H } from "../conveyor-hall";
import { Chip, FileEnvelope, type ChipTone } from "../receiving-docks";
import { KeyTag, ServiceBadge, TurnstileGate, UserPuck, type LampState } from "../security-office";
import { ORDER, SHORT, incident, pt, doorsFor, stoppedAt, type Door, type Identity, type Race, type SchemaRun, type StreamFix, type StreamResult, SP_NAME, CREDENTIAL, TABLE_COLUMNS, ROWS_BEFORE } from "./model";

/*
 * The scene parts of lesson 14.04. Each incident replays on the floor south of its alert slot (`areaOf`): a time-driven mini scene that is a pure function of the step's playhead.
 * `go` is the playhead (ms) at which the replay starts; pass a huge number (NEVER) to hold it at its first frame.
 *   CommitRace    two writers, a ledger and two partitions (the commit race of 02.03)
 *   SchemaReplay  a parcel at the schema check, the table's schema card (07.03)
 *   StreamReplay  a stream's belt between a source and a sink, a trigger gate (06.02)
 *   IdentityLane  an identity walking the three doors, then (step 9) the storage credential (05.02, 05.03)
 *   AlertRow      the four alerts of the queue
 *   ErrorCard     the real error text, with its provenance (HTML card for a Callout)
 */

export const NEVER = 1e9;
const fmt = (n: number) => n.toLocaleString("en-US");

/** A small mono tag at a world point, raised `dy` screen px. */
export function Tag({ at, text, tone = "paper", dy = 0, size = 6.5, anchor = "middle" }: { at: readonly [number, number, number]; text: string; tone?: ChipTone; dy?: number; size?: number; anchor?: "start" | "middle" | "end" }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], at[2]);
  return <Chip x={x} y={y - px(dy)} text={text} size={px(size)} tone={tone} anchor={anchor} />;
}

type Lane = Array<[number, number, number]>;

/* ── The four alerts ──────────────────────────────────────────────────────────────────────── */

export function AlertRow({ states }: { states: AlertState[] }) {
  return (
    <>
      {ORDER.map((id, i) => (
        <AlertSlot key={id} i={i} state={states[i]} title={incident(id).title} code={SHORT[id].code} clock={incident(id).clock} />
      ))}
    </>
  );
}

/* ── The real error, as an HTML card ──────────────────────────────────────────────────────── */

export function ErrorCard({ title, text, classes, says, footer, empty }: { title: string; text: string | null; classes: string[]; says?: string; footer: string; empty?: string }) {
  const tech = useSweptView(180) === "technical";
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{title}</p>
      {says && <p className="mt-1 type-label text-text-primary">{says}</p>}
      {text ? (
        <pre className="mt-2 min-h-0 flex-1 overflow-auto rounded-1 bg-code-bg p-2 type-mono-xs break-words whitespace-pre-wrap text-code-fg">{text}</pre>
      ) : (
        <p className="mt-2 flex-1 type-label text-text-secondary">{empty ?? "No message to quote."}</p>
      )}
      {tech && classes.length > 0 && <p className="mt-1 type-mono-xs text-text-primary">{classes.join(" · ")}</p>}
      <p className="mt-1 type-mono-xs text-text-secondary">{footer}</p>
    </div>
  );
}

/* ── 02.03 · The commit race ──────────────────────────────────────────────────────────────── */

const N_START = 1.2;
const B_START = 9.8;
const N_STOP = 4.4;
const B_STOP = 6.6;
const ROW = 4.6;

type NPhase = "idle" | "in" | "verdict" | "back" | "again" | "done";

/** Two writers read table version 0; the backfill commits version 1; the nightly MERGE then tries and is accepted or refused (and may retry). */
export function CommitRace({ i, race, go, otherName }: { i: number; race: Race; go: number; otherName: string }) {
  const T = { read: go + 300, bfIn: go + 1300, bfAt: go + 2100, commit: go + 2300, nIn: go + 3000, nAt: go + 3800, verdict: go + 4000, back: go + 5000, backAt: go + 5800, reread: go + 6000, again: go + 6700, commit2: go + 7700 };
  const retry = race.conflict && race.retried;
  const ver = useStateAt<"0" | "1" | "2">(
    [
      [T.commit, "1"],
      [race.conflict ? (retry ? T.commit2 : NEVER * 2) : T.verdict, "2"],
    ],
    "0",
  );
  const phaseChanges: Array<readonly [number, NPhase]> = [
    [T.nIn, "in"],
    [T.verdict, "verdict"],
    ...(retry ? ([[T.back, "back"], [T.again, "again"], [T.commit2, "done"]] as Array<readonly [number, NPhase]>) : []),
  ];
  const phase = useStateAt<NPhase>(phaseChanges, "idle");
  const reading = useStateAt<"no" | "yes" | "again">([[T.read, "yes"], [T.verdict, "no"], ...(retry ? ([[T.reread, "again"], [T.again, "no"]] as Array<readonly [number, "no" | "yes" | "again"]>) : [])], "no");
  const bf = useStateAt<"idle" | "go" | "staged" | "done">([[T.bfIn, "go"], [T.bfAt, "staged"], [T.commit, "done"]], "idle");
  const nowhere = useStateAt<"wait" | "verdict">([[T.verdict, "verdict"]], "wait");
  const refused = race.conflict && nowhere === "verdict" && !(retry && (phase === "again" || phase === "done" || phase === "back"));
  const nLight: BeaconState = phase === "done" || (phase === "verdict" && !race.conflict) ? "green" : refused ? "crimson" : phase === "back" || phase === "again" ? "amber" : reading !== "no" ? "blue" : "off";
  const bLight: BeaconState = bf === "done" ? "green" : bf === "idle" ? "off" : "blue";
  const [nc, nr] = pt(i, N_START, ROW);
  const [bc, br] = pt(i, B_START, ROW);
  const L_N: Lane = [pt(i, N_START, ROW), pt(i, N_STOP, ROW)];
  const L_B: Lane = [pt(i, B_START, ROW), pt(i, B_STOP, ROW)];
  const key = phase === "in" || phase === "verdict" ? "a" : phase === "back" ? "b" : "c";
  const nightlyPath: Lane = key === "b" ? [...L_N].reverse() : L_N;
  const [t0, t1] = key === "a" ? [T.nIn, T.nAt] : key === "b" ? [T.back, T.backAt] : [T.again, T.again + 700];
  const west = pt(i, 2.3, 1.4);
  const east = pt(i, 8.7, 1.4);
  const readsWest = reading !== "no";
  const nCrate = race.other === "West" ? pt(i, 0.6, 1.55) : pt(i, 7.0, 1.55);
  const ledger = { c0: pt(i, 4.6, 2.7)[0], c1: pt(i, 6.4, 2.7)[0], r0: pt(i, 4.6, 2.7)[1], r1: pt(i, 4.6, 3.9)[1], h: 0.9 };
  const lc = (ledger.c0 + ledger.c1) / 2;
  const lr = (ledger.r0 + ledger.r1) / 2;
  const hazard = { c0: pt(i, 3.6, 4.0)[0], c1: pt(i, 5.2, 4.0)[0], r0: pt(i, 3.6, 4.0)[1], r1: pt(i, 3.6, 5.0)[1], h: 0 };
  return (
    <g>
      <Floor f={{ c0: pt(i, 0.3, 0.2)[0], c1: pt(i, 4.3, 0.2)[0], r0: pt(i, 0.3, 0.2)[1], r1: pt(i, 0.3, 2.6)[1], h: 0 }} tint="silver" stroke="var(--scene-lane)" dash="3 3" />
      <Floor f={{ c0: pt(i, 6.7, 0.2)[0], c1: pt(i, 10.7, 0.2)[0], r0: pt(i, 6.7, 0.2)[1], r1: pt(i, 6.7, 2.6)[1], h: 0 }} tint="silver" stroke="var(--scene-lane)" dash="3 3" />
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <Crate c={pt(i, 0.6 + k * 1.2, 0.45)[0]} r={pt(i, 0.6, 0.45)[1]} layer="silver" size={0.9} />
          <Crate c={pt(i, 7.0 + k * 1.2, 0.45)[0]} r={pt(i, 7.0, 0.45)[1]} layer="silver" size={0.9} />
        </g>
      ))}
      {bf === "staged" || bf === "done" ? <Crate c={nCrate[0]} r={nCrate[1]} layer="silver" size={0.9} state={bf === "done" ? "live" : "dashed"} /> : null}
      <Tag at={[west[0], west[1] + 1.3, 0]} text="region=West" dy={0} />
      <Tag at={[east[0], east[1] + 1.3, 0]} text="region=East" dy={0} />
      <Hovered i={info("ledger", "TABLE LEDGER", "_delta_log", "One new page per commit: the version number is the race")}>
        <Box f={ledger} mat="machine" />
      </Hovered>
      <Tag at={[lc, lr, 0.9]} text={`LEDGER v${ver}`} tone={ver === "0" ? "paper" : "info"} dy={6} size={7} />
      {readsWest && (
        <g opacity={0.9}>
          <WorldLine points={[[nc, nr, 0.7], [west[0], west[1] + 0.8, 0.1]]} stroke="var(--info-fill)" dash="4 3" />
          {!race.pinned && <WorldLine points={[[nc, nr, 0.7], [east[0], east[1] + 0.8, 0.1]]} stroke="var(--info-fill)" dash="4 3" />}
        </g>
      )}
      {race.pinned && readsWest && <Tag at={[west[0], west[1] + 0.4, 0]} text="reads West only" tone="info" dy={14} />}
      {!race.pinned && readsWest && <Tag at={[(west[0] + east[0]) / 2, west[1] + 0.4, 0]} text="reads the whole table" tone="info" dy={26} />}
      {refused && <Floor f={hazard} fill="url(#lf-hazard)" stroke="var(--danger-fill)" strokeWidth={1.5} />}
      {phase === "idle" ? <Bot c={nc} r={nr} kind="worker" light={nLight} scale={1.15} /> : (
        <Mover key={key} path={nightlyPath} t0={t0} t1={t1} showBefore>
          <Bot c={0} r={0} kind="worker" light={nLight} scale={1.15} />
        </Mover>
      )}
      {bf === "idle" ? <Bot c={bc} r={br} kind="worker" light={bLight} scale={1.15} /> : (
        <Mover path={L_B} t0={T.bfIn} t1={T.bfAt} showBefore>
          <Bot c={0} r={0} kind="worker" light={bLight} scale={1.15} />
        </Mover>
      )}
      <Tag at={[nc, nr + 0.9, 0]} text="NIGHTLY MERGE" size={6} />
      <Tag at={[bc, br + 0.9, 0]} text={otherName} size={6} />
      {nowhere === "verdict" && (
        <Tag at={[pt(i, 3.0, 4.6)[0], pt(i, 3.0, 4.6)[1], 1.4]} text={refused ? "REFUSED" : phase === "done" ? "RETRY COMMITTED" : "COMMITTED"} tone={refused ? "danger" : "success"} dy={14} size={7} />
      )}
      {race.basis !== "captured" && <Tag at={[lc, lr + 2.4, 0]} text={race.basis === "documented" ? "DOCUMENTED, NOT RUN" : "REASONED, NOT RUN"} tone="amber" dy={0} size={6} />}
    </g>
  );
}

/* ── 07.03 · The schema check ─────────────────────────────────────────────────────────────── */

/** A parcel rides to the schema check at the table's door. A matching parcel passes; an odd one is refused or (when the fix says so) changes the table. */
export function SchemaReplay({ i, run, go, wrote }: { i: number; run: SchemaRun; go: number; wrote: string }) {
  const T = { ride: go + 300, check: go + 1500, pass: go + 1700, land: go + 3000 };
  const lamp = useStateAt<LampState>([[T.check, run.ok ? "open" : "denied"]], "off");
  const landed = useStateAt<"no" | "yes">([[T.land, "yes"]], "no") === "yes";
  const started = useStateAt<"no" | "yes">([[T.ride, "yes"]], "no") === "yes";
  const stop = pt(i, 3.7, 3.2, 0.1);
  const table = pt(i, 8.4, 3.2, 0.6);
  const start = pt(i, 0.5, 3.2, 0.1);
  const path: Lane = run.ok ? [start, table] : [start, stop];
  const tone: ChipTone = run.parcel.kind === "type" ? "danger" : "amber";
  const shown = (landed ? run.columns : TABLE_COLUMNS).map((c) => c.replace(" ", ": "));
  const changed = landed ? run.columns.filter((c) => !TABLE_COLUMNS.includes(c)).map((c) => c.replace(" ", ": ")) : [];
  const base = pt(i, 5.6, 1.4, 0.1);
  return (
    <g>
      <Belt c0={pt(i, 0.2, 3.2)[0]} c1={pt(i, 4.3, 3.2)[0]} r={pt(i, 0.2, 3.2)[1]} running={started && !landed && lamp !== "denied"} />
      <TurnstileGate c={pt(i, 4.8, 3.2)[0]} r={pt(i, 4.8, 3.2)[1]} lamp={lamp} label="SCHEMA CHECK" />
      <Hovered i={info("table-bay", "BRONZE TABLE", "contoso.bronze.orders", "The table's schema is what every write is checked against")}>
        <Box f={{ c0: pt(i, 7.2, 2.4)[0], c1: pt(i, 10.0, 2.4)[0], r0: pt(i, 7.2, 2.4)[1], r1: pt(i, 7.2, 4.0)[1], h: 0.5 }} mat="bronze" sheen />
      </Hovered>
      <Tag at={[pt(i, 8.6, 3.2)[0], pt(i, 8.6, 3.2)[1], 0.5]} text="contoso.bronze.orders" dy={8} />
      <Mover key={run.ok ? "ok" : "no"} path={path} t0={T.ride} t1={run.ok ? T.land : T.check} showBefore>
        <FileEnvelope c={0} r={0} format="json" name="orders.json" scale={1.35} />
        <ParcelTag tag={run.parcel.tag} tone={tone} />
      </Mover>
      {/* the table's schema card, one chip per column; the new column is amber */}
      <SchemaCard at={base} cols={shown} hot={changed} />
      {landed && (
        <Tag at={[pt(i, 8.6, 4.5, 0)[0], pt(i, 8.6, 4.5, 0)[1], 0]} text={`rows ${fmt(ROWS_BEFORE)} → ${fmt(run.rows)}`} tone={run.rows < ROWS_BEFORE ? "danger" : "success"} dy={0} size={6.5} />
      )}
      {!run.ok && lamp === "denied" && <Tag at={[stop[0], stop[1] + 0.2, 0.1]} text="REFUSED" tone="danger" dy={22} size={7} />}
      {run.ok && landed && run.parcel.kind === "missing" && <Tag at={[table[0], table[1], 0.8]} text="region = NULL" tone="amber" dy={16} />}
      <Tag at={[pt(i, 0.4, 4.7)[0], pt(i, 0.4, 4.7)[1], 0]} text={wrote} size={6} anchor="start" />
    </g>
  );
}

function ParcelTag({ tag, tone }: { tag: string; tone: ChipTone }) {
  const { px } = useMark();
  const [x, y] = W(0, 0, 0.5);
  return <Chip x={x} y={y - px(14)} text={tag} size={px(6.3)} tone={tone} />;
}

function SchemaCard({ at, cols, hot }: { at: readonly [number, number, number]; cols: string[]; hot: string[] }) {
  const { px } = useMark();
  const [x, y] = W(at[0], at[1], at[2]);
  return (
    <g>
      {cols.map((c, k) => (
        <Chip key={c} x={x} y={y - px(4) - k * px(10.5)} text={c} size={px(5.8)} tone={hot.includes(c) ? "amber" : "paper"} anchor="start" />
      ))}
    </g>
  );
}

/* ── 06.02 · The stream between its source and its sink ───────────────────────────────────── */

const BELT_ROW = 3.3;
const trayLane = (i: number, from: number, to: number): Lane => [pt(i, from, BELT_ROW, BELT_H), pt(i, to, BELT_ROW, BELT_H)];

/** A stream's belt: trays ride from the source bay to the sink bay through the trigger gate. `fix === null` replays the break (the source is rewritten, the restart is refused). */
export function StreamReplay({ i, go, source, sourceBefore, sink, fix, res, label }: { i: number; go: number; source: number; sourceBefore?: number; sink: number; fix: StreamFix | null; res: StreamResult | null; label: string }) {
  const T = { run: go + 300, rewrite: go + 2200, restart: go + 3200, stop: go + 4200 };
  const F = { act: go + 300, ride: go + 900, done: go + 2900 };
  const breaking = fix === null;
  const failsAgain = fix === "restart";
  const rewrote = useStateAt<"no" | "yes">([[T.rewrite, "yes"]], "no") === "yes";
  const rewritten = breaking ? rewrote : true;
  const emptied = useStateAt<"no" | "yes">([[fix === "refresh" ? F.act + 400 : NEVER * 2, "yes"]], "no") === "yes";
  const gate = useStateAt<"closed" | "open" | "failed">(
    breaking
      ? [[T.run, "open"], [T.stop, "failed"]]
      : failsAgain
        ? [[F.act, "closed"], [F.done, "failed"]]
        : [[F.act, "closed"], [F.ride, "open"]],
    breaking ? "closed" : "failed",
  );
  const delivered = useStateAt<"no" | "yes">([[breaking ? T.run + 1500 : F.done, "yes"]], "no") === "yes";
  const belt = gate === "failed" ? "stopped" : "running";
  const shownSink = breaking ? sink : emptied && !delivered ? 0 : delivered ? (res?.sinkAfter ?? sink) : fix === "refresh" ? sink : (res?.sinkBefore ?? sink);
  const sinkTone: ChipTone = res && delivered && res.dups > 0 ? "danger" : "paper";
  const srcAt = pt(i, 1.6, 4.9);
  const sinkAt = pt(i, 9.2, 4.9);
  const crates = (c0: number, ghostLast: boolean, many: boolean, layer: "bronze" | "silver") => (
    <g>
      {[0, 1, 2].map((k) => (
        <Crate key={k} c={pt(i, c0 + k * 0.95, 2.5)[0]} r={pt(i, c0, 2.5)[1]} layer={layer} size={0.85} state={ghostLast && k === 2 ? "ghost" : "live"} />
      ))}
      {many && [0, 1, 2].map((k) => <Crate key={`m${k}`} c={pt(i, c0 + k * 0.95, 3.5)[0]} r={pt(i, c0, 3.5)[1]} layer={layer} size={0.85} />)}
    </g>
  );
  return (
    <g>
      <Floor f={{ c0: pt(i, 0.2, 2.0)[0], c1: pt(i, 3.2, 2.0)[0], r0: pt(i, 0.2, 2.0)[1], r1: pt(i, 0.2, 4.6)[1], h: 0 }} tint="bronze" stroke="var(--scene-lane)" dash="3 3" />
      <Floor f={{ c0: pt(i, 7.6, 2.0)[0], c1: pt(i, 10.8, 2.0)[0], r0: pt(i, 7.6, 2.0)[1], r1: pt(i, 7.6, 4.6)[1], h: 0 }} tint="silver" stroke="var(--scene-lane)" dash="3 3" />
      {crates(0.4, rewritten, false, "bronze")}
      {rewritten && <Crate c={pt(i, 3.0 - 0.1, 3.5)[0]} r={pt(i, 2.9, 3.5)[1]} layer="bronze" size={0.85} state="dashed" />}
      {!emptied || delivered ? crates(7.8, false, shownSink > 2000, "silver") : null}
      <ConveyorBelt c0={pt(i, 3.3, BELT_ROW)[0]} c1={pt(i, 7.5, BELT_ROW)[0]} r={pt(i, 3.3, BELT_ROW)[1]} state={belt} beacon={false} />
      <TriggerGate c={pt(i, 5.4, BELT_ROW)[0]} r={pt(i, 5.4, BELT_ROW)[1]} state={gate} rps={null} />
      {breaking ? (
        <>
          <Mover path={trayLane(i, 3.5, 7.4)} t0={T.run} t1={T.run + 1500} ease={false}>
            <BatchTray n={1} state="committed" rows={3} />
          </Mover>
          {go < NEVER / 2 && (
            <Mover path={trayLane(i, 3.5, 4.4)} t0={T.restart} t1={T.stop} ease={false} showBefore={false}>
              <BatchTray n={2} state="planned" rows={3} />
            </Mover>
          )}
        </>
      ) : (
        <Mover key={failsAgain ? "f" : "ok"} path={failsAgain ? trayLane(i, 3.5, 4.4) : trayLane(i, 3.5, 7.4)} t0={F.ride} t1={failsAgain ? F.done : F.done} ease={false}>
          <BatchTray n={2} state={failsAgain ? "planned" : "committed"} rows={3} />
        </Mover>
      )}
      <Tag at={[srcAt[0], srcAt[1], 0]} text={`SOURCE · ${fmt(rewritten ? source : (sourceBefore ?? source))} rows`} size={6.2} />
      {rewritten && <Tag at={[srcAt[0], srcAt[1] - 3.2, 0]} text={label} tone="amber" size={6.5} dy={4} />}
      <Tag at={[sinkAt[0], sinkAt[1], 0]} text={`SINK · ${fmt(shownSink)} rows`} tone={sinkTone} size={6.2} />
      {gate === "failed" && <Tag at={[pt(i, 5.4, BELT_ROW)[0], pt(i, 5.4, BELT_ROW)[1], 0.2]} text="STREAM FAILED" tone="danger" dy={46} size={7} />}
      {res && delivered && res.recovers && res.dups > 0 && <Tag at={[sinkAt[0], sinkAt[1] + 0.9, 0]} text={`${fmt(res.dups)} rows twice`} tone="danger" size={6.2} />}
      {res && delivered && res.recovers && res.stale !== null && res.stale > 0 && <Tag at={[sinkAt[0], sinkAt[1] + 0.9, 0]} text={`${fmt(res.stale)} stale rows`} tone="amber" size={6.2} />}
    </g>
  );
}

/* ── 05.02, 05.03 · An identity at the three doors ────────────────────────────────────────── */

const DOOR_U = [8.4, 5.6, 2.8];
const SPEED = 420;

/** An identity walks west through USE CATALOG, USE SCHEMA and SELECT; a missing privilege stops it at that door. With `storage`, the credential Unity Catalog uses for the files is drawn too. */
export function IdentityLane({ i, who, granted, go, row = 3.0, storage = false, name }: { i: number; who: Identity; granted: boolean; go: number; row?: number; storage?: boolean; name?: string }) {
  const doors: Door[] = doorsFor(who, granted);
  const stop = stoppedAt(doors);
  const stopIdx = stop ? doors.findIndex((d) => d.id === stop.id) : -1;
  const startU = 10.4;
  const endU = stop ? DOOR_U[stopIdx] + 0.95 : 0.9;
  const t0 = go + 300;
  const at = (u: number) => t0 + (startU - u) * SPEED;
  const t1 = at(endU);
  const lamps = doors.map((d, k) => [at(DOOR_U[k] + 0.95), d.open ? "open" : "denied"] as const);
  const l0 = useStateAt<LampState>([lamps[0]], "off");
  const l1 = useStateAt<LampState>([lamps[1]], "off");
  const l2 = useStateAt<LampState>([lamps[2]], "off");
  const arrived = useStateAt<"no" | "yes">([[t1, "yes"]], "no") === "yes";
  const path: Lane = [pt(i, startU, row), pt(i, endU, row)];
  const walker: ReactNode = who === "sp" ? <ServiceBadge name={SP_NAME} /> : <UserPuck initials={who === "me" ? "YOU" : "OW"} name={who === "me" ? "you (interactive notebook)" : "job owner"} />;
  const LABEL = ["USE CATALOG", "USE SCHEMA", "SELECT"];
  return (
    <g>
      {[l0, l1, l2].map((l, k) => (
        <TurnstileGate key={k} c={pt(i, DOOR_U[k], row)[0]} r={pt(i, DOOR_U[k], row)[1]} lamp={l} label={LABEL[k]} />
      ))}
      <Hovered i={info("table-bay", "TABLE", "contoso.silver.orders", "The data the job reads")}>
        <Box f={{ c0: pt(i, 0.1, row - 0.6)[0], c1: pt(i, 1.5, row - 0.6)[0], r0: pt(i, 0.1, row - 0.6)[1], r1: pt(i, 0.1, row + 0.6)[1], h: 0.5 }} mat="silver" sheen />
      </Hovered>
      {storage && (
        <>
          <KeyTag c={pt(i, 0.8, 0.8)[0]} r={pt(i, 0.8, 0.8)[1]} label={CREDENTIAL} scale={0.9} />
          <WorldLine points={[[pt(i, 0.8, 1.0)[0], pt(i, 0.8, 1.0)[1], 0.1], [pt(i, 0.8, row - 0.6)[0], pt(i, 0.8, row - 0.6)[1], 0.1]]} stroke="var(--gov-base)" dash="4 3" />
        </>
      )}
      <Mover path={path} t0={t0} t1={t1} ease={false} showBefore>
        {walker}
      </Mover>
      {arrived && <Tag at={[pt(i, endU, row)[0], pt(i, endU, row)[1], 1.6]} text={stop ? "PERMISSION_DENIED" : "TABLE READ"} tone={stop ? "danger" : "success"} dy={10} size={7} />}
      <Tag at={[pt(i, startU, row + 0.95)[0], pt(i, startU, row + 0.95)[1], 0]} text={name ?? (who === "sp" ? `runs as ${SP_NAME}` : who === "me" ? "runs as you" : "runs as the owner")} size={6} />
    </g>
  );
}

/* ── A fix's result, in the panel ─────────────────────────────────────────────────────────── */

export function ResultNote({ tone, title, why, basis }: { tone: "good" | "warn" | "bad"; title: string; why: string; basis: string }) {
  const cls = tone === "good" ? "border-success-fill text-success-text" : tone === "bad" ? "border-danger-fill text-danger-text" : "border-warning-fill text-warning-text";
  return (
    <div className={`rounded-3 border-2 bg-surface-raised p-3 ${cls}`}>
      <p className="type-label">{title}</p>
      <p className="mt-1 type-body-l text-text-primary">{why}</p>
      <p className="mt-1 type-mono-xs text-text-secondary">{basis}</p>
    </div>
  );
}

/** Where an alert's plate points, for AnchoredPlates. */
export const slotPoint = (i: number): readonly [number, number, number] => [SLOT_AT(i)[0], SLOT_AT(i)[1], 1.3];

