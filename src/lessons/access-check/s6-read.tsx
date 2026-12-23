"use client";

import { useMemo } from "react";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { EscortPass, usePassedEach } from "../security-office";
import { passAt6, readOk, TABLE, TABLE_PATH, TABLE_TAIL, type PassKind, type Reads } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Actor, Check, Refused, route, useFollow } from "./parts";
import { useAccess } from "./store";
import { EXECUTORS, GOLD_CRATES, LAKESIDE, LOT_GAP, SILVER_CRATES, STOP } from "./world";

/* Step 6 · Mechanism — the executors carry the pass to the storage yard. Azure Storage honours it only for the table's folder and only until it expires. */

const ST = LAKESIDE;
const SPEED = 5;
const GO = 700;

/** The way from a pad spot to a crate: out of the pad, along the lane, through the lot's fence gap, to a spot beside the crate. */
function walkTo(from: readonly [number, number], to: readonly [number, number], t0: number) {
  return route(t0, SPEED, [from, [37.2, 6.9], STOP.corner, STOP.yardGate, STOP.j1, [LOT_GAP[0], LOT_GAP[1]], [LOT_GAP[0] - 1.6, LOT_GAP[1] + 0.1], to], 0);
}

function useRun() {
  const reads = useAccess((s) => s.reads);
  const pass = useAccess((s) => s.pass);
  return useMemo(() => {
    const spots = reads === "table" ? GOLD_CRATES.map(([c, r]) => [c, r - 1.05] as const) : SILVER_CRATES.map(([c, r]) => [c, r + 1.05] as const);
    const routes = EXECUTORS.map((home, i) => walkTo(home, spots[i], GO + i * 350));
    const readAt = Math.max(...routes.map((x) => x.end)) + 300;
    return { reads, pass, ok: readOk(reads, pass), routes, readAt, end: readAt + 2800 };
  }, [reads, pass]);
}

function Scene() {
  const { reads, pass, ok, routes, readAt } = useRun();
  const [verdict] = usePassedEach([readAt]);
  const live = useFollow(passAt6);
  const progress = pass === "expired" ? 0 : live;
  const crates = reads === "table" ? GOLD_CRATES : SILVER_CRATES;
  const lights = [[readAt, ok ? "green" : "crimson"]] as const;
  const items: PlateItem[] = [
    { id: "crates", at: [crates[0][0] - 0.4, crates[0][1] + 0.4, 0.8], dx: -10, dy: reads === "table" ? 58 : 64, factory: [reads === "table" ? "THIS TABLE'S FOLDER" : "ANOTHER TABLE'S FOLDER"], technical: [reads === "table" ? TABLE_TAIL : "…/tables/<another id>"] },
    ...(verdict
      ? [
          ok
            ? ({ id: "v", at: [LOT_GAP[0] - 1.6, LOT_GAP[1], 1.2] as const, dx: 40, dy: -50, ring: "var(--success-text)", factory: ["READ ALLOWED"], technical: ["folder, permission and time match"] } satisfies PlateItem)
            : ({ id: "v", at: [LOT_GAP[0] - 1.6, LOT_GAP[1], 1.2] as const, dx: 40, dy: -50, ring: "var(--danger-text)", factory: [pass === "expired" ? "REFUSED: PASS EXPIRED" : "REFUSED: OTHER FOLDER"], technical: [pass === "expired" ? "past expiration_time" : "outside the SAS's folder (sr, sdd)"] } satisfies PlateItem),
        ]
      : []),
    { id: "pad", at: [36.0, 1.2, 0.1], dx: 10, dy: -30, factory: ["COMPUTE"], technical: ["executors hold no keys"] },
    ...(!verdict ? [{ id: "pass", at: [37.4, 3.5, 1.2] as const, dx: -150, dy: -44, ring: pass === "expired" ? "var(--danger-text)" : undefined, factory: ["ESCORT PASS", pass === "expired" ? "RING RAN OUT" : "ONE TABLE FOLDER", "COUNTDOWN: MODELLED"], technical: [pass === "expired" ? "expired" : "user delegation SAS", pass === "expired" ? "se passed" : TABLE_TAIL, "ring is modelled"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <g key={`${reads}-${pass}`}>
          {verdict && !ok && crates.map(([c, r], i) => <Refused key={i} c={c} r={r} at={readAt} />)}
          {verdict && ok && crates.map(([c, r], i) => <Check key={i} c={c} r={r} h={1.2} at={readAt} />)}
          {EXECUTORS.map((_, i) => (
            <Actor key={i} keys={routes[i].keys} lights={lights} hover={{ objectId: "reader-bot", factory: `EXECUTOR ${i + 1}`, real: "Executor on the compute", description: i === 0 ? "Carries the pass; reads one file of the table" : "Uses the same pass to read the other file" }}>
              {i === 0 && <EscortPass h={1.05} progress={progress} path={TABLE_PATH} mode="READ" />}
            </Actor>
          ))}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { reads, pass, ok, end, readAt } = useRun();
  const set = useAccess((s) => s.set);
  const [verdict] = usePassedEach([readAt]);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { reads?: Reads; pass?: PassKind } = {}) => {
    const next = { reads, pass, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ reads: "neighbour", pass: "fresh" });
    schedule(() => restart({ reads: "table", pass: "expired" }), end + 400);
    schedule(() => restart({ reads: "table", pass: "fresh" }), 2 * end + 800);
  };
  return (
    <>
      <MiniOverlay label="Read" value={verdict ? (ok ? "allowed" : "refused") : "on the way"} />
      <ControlsOverlay>
        <ControlSegmented<Reads> label="Executors read" value={reads} onChange={(v) => restart({ reads: v })} options={[{ value: "table", label: "The table" }, { value: "neighbour", label: "A neighbour" }]} />
        <ControlSegmented<PassKind> label="The pass is" value={pass} onChange={(v) => restart({ pass: v })} options={[{ value: "fresh", label: "Fresh" }, { value: "expired", label: "Expired" }]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { reads, pass, ok, readAt } = useRun();
  const [verdict] = usePassedEach([readAt]);
  const facts: Fact[] = [
    { id: "read", label: "Files read", value: verdict ? (ok ? "2 of 2" : "0 of 2") : "—", sub: verdict ? (ok ? "the table's own files" : "storage said no") : "executors walking", live: !verdict, better: "none" },
    { id: "pass", label: "Pass", value: pass === "fresh" ? "Fresh" : "Expired", sub: "the ring is modelled" },
    { id: "folder", label: "Folder asked for", value: reads === "table" ? "The table's" : "A neighbour's", sub: reads === "table" ? TABLE : "another table in the lot" },
    { id: "keys", label: "Account keys held", value: 0, sub: "the pass is all the executors have" },
  ];
  const l = PANELS[6].log;
  const log = useTimedLog("s6", [
    { at: 300, line: l[0] },
    { at: readAt - 300, line: reads === "table" ? l[1] : "● Executors reach a neighbouring folder" },
    { at: readAt, line: ok ? l[2] : pass === "expired" ? "✕ Storage refuses: the pass has expired" : "✕ Storage refuses: the pass does not cover this folder" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: 10200,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "go", label: "Executors go", at: GO },
      { id: "arrive", label: "At the folder", at: 5000 },
      { id: "read", label: "Read", at: 5600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "escort-pass", "crate", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[6],
};
