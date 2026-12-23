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
import { MS, V0, V1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AnswerCard, Cluster, DraftPage, Ledger } from "./parts";
import { useCaching } from "./store";
import { askLane, cardLane, pageAt, printLane, RACK_F, STATIONS, WINDOW_AT } from "./world";

/* Step 3 · Break it — an UPDATE is a new commit: the ledger gets page v13 and the cards printed at v12 are invalidated, so the next ask is computed again. Times MODELLED. */

const ST = STATIONS.rack;
const T = {
  ask1: 400,
  look1: 1400,
  card1: 1500,
  card1End: 2500,
  update: 3000,
  sealed: 3800,
  invalid: 3900,
  ask2: 4300,
  look2: 5300,
  card2: 5400,
  card2End: 6400,
  print: 7000,
  printEnd: 7800,
  done: 8600,
} as const;
const ms = (n: number) => `${Math.round(n)} ms`;
const OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];

function Scene() {
  const updated = useCaching((s) => s.updated);
  const [sealed, invalid, printed] = [usePassed([T.sealed]) > 0, usePassed([T.invalid]) > 0, usePassed([T.printEnd]) > 0];
  const page = useStateAt<"base" | "draft" | "sealed">(updated ? [[T.update, "draft"], [T.sealed, "sealed"]] : [], "base");
  const rack = useStateAt<AnswerRackState>(
    updated
      ? [[T.look1, "hit"], [T.card1End + 100, "idle"], [T.invalid, "invalidated"], [T.printEnd, "idle"]]
      : [[T.look1, "hit"], [T.card1End + 100, "idle"], [T.look2, "hit"], [T.card2End + 100, "idle"]],
    "idle",
  );
  const busy = useStateAt<"idle" | "busy">(updated ? [[T.update, "busy"], [T.sealed, "idle"], [T.look2, "busy"], [T.print, "idle"]] : [], "idle");
  const [pc, pr] = pageAt(2);
  const rackMid = (RACK_F.c0 + RACK_F.c1) / 2;
  const rackPlate: PlateItem = !updated
    ? { id: "rack", at: [rackMid, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, factory: ["ANSWER RACK", `CARDS PRINTED AT v${V0}`], technical: ["Result cache", `answers cached at v${V0}`] }
    : printed
      ? { id: "rack", at: [rackMid, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, ring: "var(--success-text)", factory: ["A NEW CARD", `PRINTED AT v${V1}`], technical: ["Result cached again", `table version ${V1}`] }
      : invalid
        ? { id: "rack", at: [rackMid, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, ring: "var(--warning-text)", factory: ["INVALIDATED", `CARDS WERE PRINTED AT v${V0}`], technical: ["Result cache invalidated", "the table was updated"] }
        : { id: "rack", at: [rackMid, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, factory: ["ANSWER RACK", `CARDS PRINTED AT v${V0}`], technical: ["Result cache", `answers cached at v${V0}`] };
  const items: PlateItem[] = [
    rackPlate,
    sealed
      ? { id: "ledger", at: [pc + 0.3, pr, 0.6], dx: 24, dy: -56, ring: "var(--warning-text)", factory: [`PAGE v${V1} · UPDATE`, `THE TABLE IS NOW v${V1}`], technical: [`commit ${V1}: UPDATE`, `table version ${V1}`] }
      : { id: "ledger", at: [pc + 0.3, pr, 0.6], dx: 24, dy: -56, factory: [`LEDGER · v${V0}`, updated ? "ONE ROW IS ABOUT TO CHANGE" : "THE TABLE HAS NOT CHANGED"], technical: [`Delta table version ${V0}`, updated ? "UPDATE of one row" : "no commit since the answer was cached"] },
    {
      id: "window",
      at: [WINDOW_AT[0], 52.9, 2.2],
      dx: 20,
      dy: -50,
      factory: busy === "busy" ? [page === "draft" ? "UPDATE · ONE ROW" : "COMPUTING AGAIN", page === "draft" ? "WRITES A NEW COMMIT" : `MODELLED ${ms(MS.storage)}`] : ["COUNTER WINDOW", "THE WAREHOUSE CLUSTER"],
      technical: busy === "busy" ? [page === "draft" ? "UPDATE contoso.silver.orders" : "query executed", page === "draft" ? "new Delta commit" : `modelled ${ms(MS.storage)}`] : ["SQL warehouse cluster", "driver and workers"],
    },
  ];
  return (
    <>
      <World>
        <Ledger versions={page === "sealed" ? [V0 - 1, V0, V1] : [V0 - 1, V0]} />
        {page === "draft" && <DraftPage i={2} v={V1} />}
        <AnswerRack f={RACK_F} state={rack} hover={rack === "invalidated" ? { description: "Invalidated: the table was updated, so these cards must not be handed over" } : undefined} />
        <Cluster busy={busy === "busy" ? 2 : 0} />
        <Mover path={askLane()} t0={T.ask1} t1={T.look1} showAfter={false}>
          <QueryToken />
        </Mover>
        <Mover path={cardLane()} t0={T.card1} t1={T.card1End} showAfter={false}>
          <AnswerCard />
        </Mover>
        <Mover path={askLane()} t0={T.ask2} t1={T.look2} showAfter={false}>
          <QueryToken />
        </Mover>
        {updated ? (
          <Mover path={printLane()} t0={T.print} t1={T.printEnd} showAfter={false}>
            <AnswerCard />
          </Mover>
        ) : (
          <Mover path={cardLane()} t0={T.card2} t1={T.card2End} showAfter={false}>
            <AnswerCard />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function useReplay() {
  const { player } = useSim();
  const set = useCaching((s) => s.set);
  return (updated: boolean) => {
    player.reset();
    set({ updated });
    player.play();
  };
}

function Overlays() {
  const schedule = useSchedule();
  const updated = useCaching((s) => s.updated);
  const replay = useReplay();
  const sealed = usePassed([T.sealed]) > 0 && updated;
  const showMe = () => {
    replay(false);
    schedule(() => replay(true), 9000);
  };
  return (
    <>
      <MiniOverlay label="Table version" value={sealed ? `v${V0} → v${V1}` : `v${V0}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Update one row" value={updated ? "yes" : "no"} onChange={(v) => replay(v === "yes")} options={OPTIONS} />
        <ControlButton onClick={() => replay(updated)}>Run again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const updated = useCaching((s) => s.updated);
  const sealed = usePassed([T.sealed]) > 0 && updated;
  const invalid = usePassed([T.invalid]) > 0 && updated;
  const answered = usePassed([updated ? T.printEnd : T.card2End]) > 0;
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: sealed ? `v${V0} → v${V1}` : `v${V0}`, sub: "version numbers continue 02.02's real table; the UPDATE is illustrative" },
    { id: "rack", label: "Result cache", value: invalid ? "Invalidated" : "Valid", sub: invalid ? "the cards were printed before the update" : "the cards match the table's version", better: invalid ? "none" : "higher" },
    { id: "second", label: "Second ask · modelled", value: updated ? ms(MS.storage) : ms(MS.result), sub: updated ? "computed again, files read from storage" : "handed over from the rack", better: "lower" },
    { id: "state", label: "Second ask", value: answered ? (updated ? "Computed again" : "Handed over") : "Waiting", sub: updated ? "and a new card is printed" : "nothing changed in the table" },
  ];
  const log = useTimedLog("s3", [
    { at: T.look1, line: PANELS[3].log[0] },
    { at: updated ? T.update : undefined, line: PANELS[3].log[1] },
    { at: updated ? T.invalid : undefined, line: PANELS[3].log[2] },
    { at: updated ? T.printEnd : undefined, line: PANELS[3].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Ledger",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "first", label: "First ask", at: T.ask1 },
      { id: "update", label: "The update", at: T.update },
      { id: "again", label: "Ask again", at: T.ask2 },
      { id: "result", label: "Result", at: T.look2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "ledger-page", "counter-window", "query-token"]), context: [] },
  realNames: REAL_NAMES[3],
};
