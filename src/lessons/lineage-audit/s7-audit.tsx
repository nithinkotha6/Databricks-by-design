"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { at, auditLine, Cctv, Mover, PUCK_H, STATIONS, TurnstileGate, UserPuck, useStateAt, type BoardRow, type LampState } from "../security-office";
import { AUDIT_EVENTS, AUDIT_RETENTION, AUDIT_SHOWN, GATE_LABELS, SOURCE_NOTE } from "./data";
import { useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage, type Tape } from "./store";
import { TapeBoard } from "./tape";

/* Step 7 · Mechanism — audit: who did what, and when. Three people go to three gates; CCTV records every action, and the records board prints each system.access.audit row. */

const ST = STATIONS.genealogy;
const T = { end: 7400 } as const;
/** The three gates stand in a row along c in the free half of the zone (the shipments row is hidden in this step). Zone-local u of each gate and the lane v. */
const GATE_U = [4, 9, 14] as const;
const LANE_V = 12.5;
const gatePos = (i: number): [number, number] => {
  const [c, r] = at("genealogy", GATE_U[i], LANE_V);
  return [c, r];
};

/** One walker per person: the walk's window (ms) and the gate's lamp over time. */
const WALK: ReadonlyArray<readonly [number, number]> = [[700, 1900], [2700, 3900], [4700, 5900]];
const LAMPS: ReadonlyArray<ReadonlyArray<readonly [number, LampState]>> = [[[1900, "denied"]], [[3300, "open"], [4600, "off"]], [[5300, "open"], [6600, "off"]]];
/** When each audit row prints (index = AUDIT_EVENTS): the gate event, a beat after the person arrives. */
const ROW_AT = [2000, 4000, 5950, 6100] as const;
const WALKERS = AUDIT_EVENTS.filter((e, i) => AUDIT_EVENTS.findIndex((x) => x.row.user_identity.email === e.row.user_identity.email) === i);

function Gate({ i }: { i: number }) {
  const lamp = useStateAt(LAMPS[i], "off" as LampState);
  const [c, r] = gatePos(i);
  return <TurnstileGate c={c} r={r} axis="c" lamp={lamp} label={GATE_LABELS[i]} />;
}

function Walker({ i }: { i: number }) {
  const ev = WALKERS[i];
  const [gc, r] = gatePos(ev.gate);
  const stop = ev.denied ? gc - 1.5 : gc + 2.4;
  return (
    <Mover
      path={[
        [gc - 3.6, r, PUCK_H],
        [stop, r, PUCK_H],
      ]}
      t0={WALK[i][0]}
      t1={WALK[i][1]}
    >
      <UserPuck initials={ev.who} email={ev.row.user_identity.email} />
    </Mover>
  );
}

/** The rows the tape prints so far, newest first, narrowed by the learner's filter. */
function useTape(tape: Tape): BoardRow[] {
  const printed = usePassed(ROW_AT);
  return AUDIT_EVENTS.map((e, i) => ({ e, i }))
    .filter(({ e, i }) => i < printed && (tape === "all" || e.denied))
    .reverse()
    .map(({ e, i }): BoardRow => ({ id: `a${i}`, text: auditLine(e.row), tone: e.denied ? "denied" : "ok" }));
}

function Scene() {
  const tape = useLineage((s) => s.tape);
  const rows = useTape(tape);
  const started = usePassed([WALK[0][0]]) > 0;
  const [c, r] = gatePos(0);
  const items: PlateItem[] = [{ id: "cctv", at: [c + 0.3, r - 1.25, 1.2], dx: -150, dy: -30, factory: ["CCTV · EVERY ACTION"], technical: ["audit logging"] }];
  return (
    <>
      <World>
        {GATE_U.map((_, i) => {
          const [gc, gr] = gatePos(i);
          return (
            <g key={i}>
              <Gate i={i} />
              <Cctv c={gc + 0.3} r={gr - 1.25} />
            </g>
          );
        })}
        {WALKERS.map((_, i) => (
          <Walker key={i} i={i} />
        ))}
        <TapeBoard rows={rows} title="system.access.audit" caption="shape from the docs; values are placeholders" max={4} width={392} dx={-150} dy={-110} />
      </World>
      <AnchoredPlates station={ST} items={items} show={() => started} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const set = useLineage((s) => s.set);
  const tape = useLineage((s) => s.tape);
  const schedule = useSchedule();
  const shownAt = AUDIT_EVENTS.flatMap((e, i) => (tape === "all" || e.denied ? [ROW_AT[i]] : []));
  const text = useCountText(shownAt, (n) => `${n} of ${AUDIT_EVENTS.length}${tape === "denied" ? " · denied only" : ""}`);
  // Reset wipes the step's slice, so set the filter after it.
  const replay = (v: Tape) => {
    player.reset();
    set({ tape: v });
    player.play();
  };
  const showMe = () => {
    replay("all");
    schedule(() => set({ tape: "denied" }), T.end + 400);
  };
  return (
    <>
      <MiniOverlay label="Rows on the tape" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Tape>
          label="The tape shows"
          value={tape}
          onChange={(v) => set({ tape: v })}
          options={[
            { value: "all", label: "Every action" },
            { value: "denied", label: "Refused only" },
          ]}
        />
        <ControlButton onClick={() => replay(tape)}>Replay the morning</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const tape = useLineage((s) => s.tape);
  const printed = usePassed(ROW_AT);
  const refused = AUDIT_EVENTS.filter((e, i) => e.denied && i < printed).length;
  const l = PANELS[7].log;
  const facts: Fact[] = [
    { id: "rows", label: "Rows on the tape", value: printed, sub: `of ${AUDIT_EVENTS.length}. ${SOURCE_NOTE}`, live: printed < AUDIT_EVENTS.length },
    { id: "refused", label: "Refused requests", value: refused, sub: "a response.statusCode of 403 (placeholder row)" },
    { id: "cols", label: "Columns on the tape", value: "4 of 17", sub: AUDIT_SHOWN },
    { id: "keep", label: "Kept by default", value: AUDIT_RETENTION, sub: tape === "denied" ? "filtered to refused requests" : "rolling window in the system table" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: l[0] },
    { at: ROW_AT[0], line: l[1] },
    { at: ROW_AT[1], line: l[2] },
    { at: ROW_AT[3], line: l[3] },
    { at: ROW_AT[3] + 300, line: l[4] },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Audit gates",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "cameras", label: "Cameras on", at: 0 },
      { id: "maya", label: "A refused request", at: WALK[0][0] },
      { id: "raj", label: "A grant changes", at: WALK[1][0] },
      { id: "chris", label: "Data is read", at: WALK[2][0] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cctv", "records-board", "turnstile-gate", "id-card", "lineage-thread"]), context: [] },
  realNames: REAL_NAMES[7],
};
