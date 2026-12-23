"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AnswerRack, Mover, QueryToken, useStateAt, type AnswerRackState } from "../service-counter";
import type { StepDef } from "../types";
import { MS, resultRun, V0, type QueryChoice, type Since, type Verdict, type WarehouseChoice } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AnswerCard, Cluster, Ledger } from "./parts";
import { useCaching } from "./store";
import { askLane, cardLane, pageAt, printLane, RACK_F, STATIONS, WINDOW_AT } from "./world";

/* Step 2 · Mechanism — the same query asked again: the rack hands over its card, or it does not. The kit's resultCacheLookup decides; the times are MODELLED. */

const ST = STATIONS.rack;
const T = { ask: 400, look: 1500, card: 1700, cardEnd: 2800, busy: 1700, busyEnd: 3700, print: 3700, printEnd: 4500, end: 5000, done: 5400 } as const;
const ms = (n: number) => `${Math.round(n)} ms`;

const QUERY_OPTIONS = [
  { value: "same" as QueryChoice, label: "Same" },
  { value: "changed" as QueryChoice, label: "LIMIT changed" },
];
const TYPE_OPTIONS = [
  { value: "pro" as WarehouseChoice, label: "Pro or classic" },
  { value: "serverless" as WarehouseChoice, label: "Serverless" },
];
const SINCE_OPTIONS = [
  { value: "nothing" as Since, label: "Nothing" },
  { value: "restart" as Since, label: "Restart" },
  { value: "day" as Since, label: "25 hours" },
];

const REASON: Record<Verdict, { factory: string[]; technical: string[] }> = {
  "hit-local": { factory: ["HIT · LOCAL RACK", "NO FILES READ, NO COMPUTE"], technical: ["Result cache hit (local)", `same query, v${V0}, under 24 h`] },
  "hit-remote": { factory: ["HIT · REMOTE RACK", "IT SURVIVED THE RESTART"], technical: ["Remote result cache hit", "serverless only"] },
  "miss-cold": { factory: ["MISS · A DIFFERENT QUERY", "THE TEXT CHANGED"], technical: ["Result cache miss", "the query text is not the same"] },
  "miss-version": { factory: ["MISS · TABLE CHANGED", "THE CARDS ARE INVALID"], technical: ["Result cache miss", "the table was updated"] },
  "miss-expired": { factory: ["MISS · OLDER THAN 24 H", "THE CARD EXPIRED"], technical: ["Result cache miss", "24 hours from cache entry"] },
  "miss-restart": { factory: ["MISS · WAREHOUSE RESTARTED", "LOCAL RACK EMPTIED"], technical: ["Result cache miss", "local cache cleaned on restart"] },
  "miss-disabled": { factory: ["MISS · TURNED OFF"], technical: ["use_cached_result = false"] },
};

function useRun() {
  const query = useCaching((s) => s.query);
  const wtype = useCaching((s) => s.wtype);
  const since = useCaching((s) => s.since);
  return { query, wtype, since, run: resultRun(query, wtype, since) };
}

function useReplay() {
  const { player } = useSim();
  const set = useCaching((s) => s.set);
  return (patch: Partial<{ query: QueryChoice; wtype: WarehouseChoice; since: Since }> = {}) => {
    const s = useCaching.getState();
    const next = { query: s.query, wtype: s.wtype, since: s.since, ...patch };
    player.reset();
    set(next);
    player.play();
  };
}

function Scene() {
  const { run } = useRun();
  const looked = usePassed([T.look]) > 0;
  const rack = useStateAt<AnswerRackState>([[T.look, run.hit ? "hit" : run.verdict === "miss-restart" || run.verdict === "miss-expired" ? "invalidated" : "idle"]], "idle");
  const busy = useStateAt<"idle" | "busy">(run.hit ? [] : [[T.busy, "busy"], [T.busyEnd, "idle"]], "idle");
  const reason = REASON[run.verdict];
  const [pc, pr] = pageAt(1);
  const items: PlateItem[] = [
    looked
      ? { id: "rack", at: [(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, ring: run.hit ? "var(--success-text)" : "var(--warning-text)", factory: reason.factory, technical: reason.technical }
      : { id: "rack", at: [(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, factory: ["ANSWER RACK", `CARDS PRINTED AT v${V0}`], technical: ["Result cache", `answers cached at v${V0}`] },
    { id: "ledger", at: [pc + 0.3, pr, 0.6], dx: 20, dy: -52, factory: [`LEDGER · v${V0}`, "THE TABLE HAS NOT CHANGED"], technical: [`Delta table version ${V0}`, "no commit since the answer was cached"] },
    {
      id: "window",
      at: [WINDOW_AT[0], 52.9, 2.2],
      dx: 20,
      dy: -50,
      factory: looked ? (run.hit ? ["WINDOW IDLE", "NO COMPUTE"] : ["WINDOW BUSY", `COMPUTING AGAIN · ${ms(MS.storage)}`]) : ["COUNTER WINDOW", "THE WAREHOUSE CLUSTER"],
      technical: looked ? (run.hit ? ["no query executed", "served from the result cache"] : ["query executed", `modelled ${ms(MS.storage)}`]) : ["SQL warehouse cluster", "driver and workers"],
    },
  ];
  return (
    <>
      <World>
        <Ledger versions={[V0 - 1, V0]} />
        <AnswerRack
          f={RACK_F}
          state={rack}
          hover={rack === "invalidated" ? { description: run.verdict === "miss-expired" ? "Expired: the card is older than 24 hours" : "Emptied: a restart cleans the local result cache" } : undefined}
        />
        <Cluster busy={busy === "busy" ? 2 : 0} />
        <Mover path={askLane()} t0={T.ask} t1={T.look} showAfter={false}>
          <QueryToken />
        </Mover>
        {run.hit ? (
          <Mover path={cardLane()} t0={T.card} t1={T.cardEnd} showAfter={false}>
            <AnswerCard />
          </Mover>
        ) : (
          <Mover path={printLane()} t0={T.print} t1={T.printEnd} showAfter={false}>
            <AnswerCard />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { query, wtype, since, run } = useRun();
  const replay = useReplay();
  const apply = (patch: Partial<{ query: QueryChoice; wtype: WarehouseChoice; since: Since }>) => replay(patch);
  const showMe = () => {
    replay({ query: "same", wtype: "pro", since: "nothing" });
    schedule(() => replay({ query: "changed", wtype: "pro", since: "nothing" }), 5600);
    schedule(() => replay({ query: "same", wtype: "pro", since: "restart" }), 11200);
    schedule(() => replay({ query: "same", wtype: "serverless", since: "restart" }), 16800);
  };
  return (
    <>
      <MiniOverlay label="Result cache · modelled" value={run.hit ? `HIT · ${ms(run.ms)}` : `MISS · ${ms(run.ms)}`} />
      <ControlsOverlay>
        <ControlSegmented<QueryChoice> label="The second ask" value={query} onChange={(v) => apply({ query: v })} options={QUERY_OPTIONS} />
        <ControlSegmented<WarehouseChoice> label="Warehouse type" value={wtype} onChange={(v) => apply({ wtype: v })} options={TYPE_OPTIONS} />
        <ControlSegmented<Since> label="Since it was cached" value={since} onChange={(v) => apply({ since: v })} options={SINCE_OPTIONS} />
        <ControlButton onClick={() => replay()}>Ask again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run, wtype } = useRun();
  const facts: Fact[] = [
    { id: "verdict", label: "Result cache", value: run.hit ? "Hit" : "Miss", sub: REASON[run.verdict].technical[1], better: run.hit ? "higher" : "none" },
    { id: "time", label: "Answer · modelled", value: ms(run.ms), sub: run.hit ? "handed over: no files, no compute" : "computed again, files read from storage", better: "lower" },
    { id: "which", label: "Which rack", value: run.tier === "remote" ? "Remote" : run.tier === "local" ? "Local" : "None", sub: wtype === "serverless" ? "serverless has a remote rack too" : "the remote rack is serverless only" },
    { id: "life", label: "Life of a card", value: "24 hours", sub: "from cache entry (docs)" },
  ];
  const log = useTimedLog("s2", [
    { at: T.look, line: PANELS[2].log[0] },
    { at: T.look + 300, line: run.hit ? PANELS[2].log[1] : PANELS[2].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Answer rack",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "The ask", at: T.ask },
      { id: "look", label: "The lookup", at: T.look },
      { id: "answer", label: "The answer", at: T.cardEnd },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "counter-window", "query-token", "ledger"]), context: [] },
  realNames: REAL_NAMES[2],
};
