"use client";

import { useSim, usePassed } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AnswerRack, BI_MODEL, fetchLane, Mover, QueryToken, RESULT_CACHE_HIT_MS, useStateAt } from "../service-counter";
import type { StepDef } from "../types";
import { fmtGB, fmtTime, KEYS, MV } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { SkipMark, useStepCfg, yardCrate } from "./parts";
import { useBi } from "./store";
import { AT6, CACHES_ST, toRack, toWindow } from "./world";

/* Step 6 · Fix it — the same query runs twice on the gold view. Clustering on the filter columns: only the crates that match are fetched (data skipping); the result cache: the repeat is answered from the rack. MODELLED shares; the nine crates are symbolic. */

const ST = CACHES_ST;
const T = { q1: 500, fetch1: 2200, q2: 4800, fetch2: 6600, end: 8600, done: 9200 } as const;
const CRATES = 9;
type Onoff = "off" | "on";

const readOf = (clustered: boolean): number => (clustered ? Math.max(1, Math.round(CRATES * BI_MODEL.mvClusteredShare)) : CRATES);

function Scene() {
  const clustered = useBi((s) => s.cluster6);
  const cache = useBi((s) => s.cache6);
  const n = readOf(clustered);
  const q1 = usePassed([T.q1]) > 0;
  const rack = useStateAt([[cache ? T.q2 + 1100 : Infinity, "hit"], [T.q2 + 2800, "idle"]] as const, "idle");
  const hit = cache && rack === "hit";
  const skipped = clustered && q1;
  const items: PlateItem[] = [
    { id: "yard", at: AT6.yard, dx: 40, dy: -60, ring: clustered ? "var(--success-text)" : undefined, factory: clustered ? [`ONLY ${n} OF ${CRATES} CRATES MATCH`, "THE REST ARE SKIPPED (SYMBOLIC)"] : [`ALL ${CRATES} CRATES ARE READ`, "NOTHING TO SKIP (SYMBOLIC)"], technical: clustered ? [`CLUSTER BY (${KEYS.join(", ")})`, "data skipping: unneeded files not read"] : ["No clustering on the filter columns", "every file is a candidate"] },
    { id: "rack", at: AT6.rack, dx: 30, dy: -60, ring: hit ? "var(--success-text)" : undefined, factory: hit ? ["HIT: THE SAVED ANSWER", "NOTHING READ"] : cache ? ["ANSWER RACK", "SAVES EACH ANSWER"] : ["ANSWER RACK", "CACHE OFF: NO SAVED ANSWERS"], technical: hit ? ["Result cache hit", "from_result_cache = true"] : cache ? ["Query result cache", "on by default"] : ["use_cached_result = false", "testing only"] },
  ];
  return (
    <>
      <World>
        {Array.from({ length: CRATES - n }, (_, i) => {
          const k = n + i;
          const p = yardCrate(k);
          return skipped ? <SkipMark key={`m${k}`} c={p.c + p.size / 2} r={p.r + p.size / 2} h={0.6} /> : null;
        })}
        {Array.from({ length: n }, (_, i) => (
          <Mover key={`a${clustered}${i}`} path={fetchLane(i)} t0={T.fetch1 + i * 260} t1={T.fetch1 + i * 260 + 1500} showAfter={false}>
            <Crate c={0} r={0} layer="silver" size={0.5} slip={false} />
          </Mover>
        ))}
        {!cache &&
          Array.from({ length: n }, (_, i) => (
            <Mover key={`b${clustered}${i}`} path={fetchLane(i)} t0={T.fetch2 + i * 260} t1={T.fetch2 + i * 260 + 1500} showAfter={false}>
              <Crate c={0} r={0} layer="silver" size={0.5} slip={false} />
            </Mover>
          ))}
        <Mover key={`q1${cache}`} path={[...toRack(), ...toWindow().slice(1)]} t0={T.q1} t1={T.q1 + 1900} showAfter={false}>
          <QueryToken />
        </Mover>
        <Mover key={`q2${cache}`} path={cache ? toRack() : [...toRack(), ...toWindow().slice(1)]} t0={T.q2} t1={T.q2 + (cache ? 1100 : 1900)} showAfter={false}>
          <QueryToken />
        </Mover>
        <AnswerRack state={rack} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const clustered = useBi((s) => s.cluster6);
  const cache = useBi((s) => s.cache6);
  const set = useBi((s) => s.set);
  const { res } = useStepCfg(6);
  const go = (patch: { cluster6?: boolean; cache6?: boolean }) => {
    player.reset();
    set(patch);
    player.play();
  };
  const showMe = () => {
    go({ cluster6: false, cache6: false });
    schedule(() => go({ cluster6: true }), T.done + 400);
    schedule(() => go({ cache6: true }), 2 * T.done + 800);
  };
  return (
    <>
      <MiniOverlay label="Page time · modelled" value={fmtTime(res.pageSec)} />
      <ControlsOverlay>
        <ControlSegmented<Onoff> label="Cluster on the filter columns" value={clustered ? "on" : "off"} onChange={(v) => go({ cluster6: v === "on" })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ControlSegmented<Onoff> label="Result cache" value={cache ? "on" : "off"} onChange={(v) => go({ cache6: v === "on" })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ControlButton onClick={() => go({})}>Run the query twice</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const clustered = useBi((s) => s.cluster6);
  const cache = useBi((s) => s.cache6);
  const { res } = useStepCfg(6);
  const n = readOf(clustered);
  const facts: Fact[] = [
    { id: "crates", label: "Crates read, first query", value: `${n} of ${CRATES}`, sub: clustered ? "symbolic: the clustered share is modelled" : "no skipping: all of them", better: "lower" },
    { id: "repeat", label: "Crates read, the repeat", value: cache ? "0" : `${n} of ${CRATES}`, sub: cache ? `answer from the rack, ${RESULT_CACHE_HIT_MS} ms (modelled)` : "computed again", better: "lower" },
    { id: "scan", label: "Data per query · modelled", value: fmtGB(res.scanGBPerQuery), sub: `${MV}${clustered ? `, clustered by ${KEYS.join(" and ")}` : ""}`, better: "lower" },
    { id: "page", label: "Page time · modelled", value: fmtTime(res.pageSec), sub: `${res.cacheHitPct}% of a page's queries answered from the cache`, better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: T.q1, line: PANELS[6].log[0] },
    { at: clustered ? T.fetch1 : undefined, line: PANELS[6].log[1] },
    { at: cache ? T.q2 + 1100 : undefined, line: PANELS[6].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Cluster, cache",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "first", label: "First query", at: T.q1 },
      { id: "repeat", label: "The repeat", at: T.q2 },
      { id: "done", label: "Done", at: T.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "crate", "storage-yard", "query-token"]), context: [] },
  realNames: REAL_NAMES[6],
};
