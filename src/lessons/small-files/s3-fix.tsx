"use client";

import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CompactionPress, EnvelopeSwarm, fmtBytes, fmtCount, fmtMs, Mover, pageAt, PRESS_AT, pressToOut, useStateAt, usePassedEach, yardToPress } from "../tuning-shop";
import type { StepDef } from "../types";
import { ADDED, AFTER, FILES, OPT, READ_AFTER, READ_BEFORE, REMOVED, VERSIONS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CommitPage, HEAP, PAD, useClimb, useCount, YARD_PRESS } from "./shop";

/* Step 3 · Fix it — the learner presses OPTIMIZE (a gate): the press bin-packs the envelopes into right-sized crates and the ledger gets one page. MODELLED from the scenario. */

const ST = YARD_PRESS;
const T = { gate: 600, convoy: 700, press0: 1100, out0: 2000, press1: 4300, seal: 5000, done: 6000 } as const;
const CONVOY = 8;
const CRATES = 4;

function useRun() {
  const clear = useClimb(T.press0, T.press1, 16);
  const filled = useClimb(T.out0, T.press1, 10);
  const small = Math.round(FILES * (1 - clear));
  const full = Math.round(ADDED * filled);
  return { small, full, total: small + full };
}

function Scene() {
  const { small, full } = useRun();
  const { released } = useGate("optimize");
  const press = useStateAt([[T.press0, "pressing"], [T.press1, "idle"]] as const, "idle");
  const page = useStateAt([[T.press1, "draft"], [T.seal, "sealed"]] as const, "none");
  const [pc, pr] = pageAt(3);
  const items: PlateItem[] = [
    { id: "press", at: [PRESS_AT[0], PRESS_AT[1], 1.2], dx: -40, dy: -56, factory: released ? ["COMPACTION PRESS", "FILLS EACH BIN, MAKES A CRATE"] : ["COMPACTION PRESS", "PRESS OPTIMIZE TO RUN IT"], technical: released ? ["OPTIMIZE", "bin-packing toward the 256 MB target"] : ["OPTIMIZE", "waiting for you"] },
    ...(full > 0 ? [{ id: "crates", at: [PAD.c, PAD.r + 2.4, 0.2] as const, dx: -30, dy: 56, factory: ["RIGHT-SIZED FILES", `ABOUT ${fmtBytes(OPT.metrics.filesAdded.avg).toUpperCase()} EACH`], technical: ["Right-sized files", "modelled: about the target size"] }] : []),
    ...(page === "sealed" ? [{ id: "ledger", at: [pc, pr, 0.3] as const, dx: 20, dy: 58, factory: [`PAGE v${VERSIONS.optimize}`, `${fmtCount(REMOVED)} REMOVE · ${fmtCount(ADDED)} ADD`], technical: [`commit ${VERSIONS.optimize}: OPTIMIZE`, "modelled: remove and add actions"] }] : []),
  ];
  return (
    <>
      <World>
        {small > 0 && <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={small} />}
        {Array.from({ length: CONVOY }, (_, i) => (
          <Mover key={`c${i}`} path={yardToPress()} t0={T.convoy + i * 420} t1={T.convoy + i * 420 + 900} showAfter={false}>
            <EnvelopeSwarm count={4} size={[1.1, 0.8]} label={false} hover={false} />
          </Mover>
        ))}
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state={press} inLabel="small files" outLabel="full crates" />
        {Array.from({ length: CRATES }, (_, k) => (
          <Mover key={`k${k}`} path={pressToOut(k)} t0={T.out0 + 200 + k * 500} t1={T.out0 + 200 + k * 500 + 900} showAfter={false}>
            <EnvelopeSwarm kind="crate" count={1} size={[0.8, 0.8]} label={false} hover={false} />
          </Mover>
        ))}
        {full > 0 && <EnvelopeSwarm kind="crate" c={PAD.c} r={PAD.r} size={PAD.size} count={full} />}
        {page !== "none" && <CommitPage i={3} v={VERSIONS.optimize} state={page} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { released } = useGate("optimize");
  const files = useCount(T.press0, T.press1, FILES, AFTER, fmtCount);
  const run = () => player.release("optimize");
  return (
    <>
      <MiniOverlay label="Files in the table · modelled" value={files} />
      <ControlsOverlay>
        <ControlButton onClick={run} disabled={released} title={released ? "OPTIMIZE already ran" : undefined}>
          Run OPTIMIZE
        </ControlButton>
        <ControlButton
          onClick={() => {
            player.reset();
            player.play();
          }}
        >
          Start over
        </ControlButton>
        <ShowMeLink onClick={run} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { total, small, full } = useRun();
  const [donePast, sealedPast] = usePassedEach([T.press1, T.seal]);
  const { released } = useGate("optimize");
  const done = released && donePast;
  const sealed = released && sealedPast;
  const facts: Fact[] = [
    { id: "files", label: "Files in the table", value: fmtCount(total), sub: `${fmtCount(small)} small, ${fmtCount(full)} right-sized (modelled)`, better: "lower" },
    { id: "ledger", label: "Ledger actions", value: sealed ? `${fmtCount(REMOVED)} remove, ${fmtCount(ADDED)} add` : "—", sub: sealed ? `page v${VERSIONS.optimize}, modelled` : "waiting for the commit" },
    { id: "avg", label: "Average file", value: fmtBytes(done ? OPT.after.avg : OPT.before.avg), sub: done ? "modelled: toward the 256 MB target" : "illustrative", better: "higher" },
    { id: "read", label: "Read time · modelled", value: fmtMs(done ? READ_AFTER.totalMs : READ_BEFORE.totalMs), sub: "the same full read as step 2", better: "lower" },
  ];
  const log = useTimedLog("s3", [
    { at: released ? T.convoy : undefined, line: PANELS[3].log[0] },
    { at: released ? T.press0 + 400 : undefined, line: PANELS[3].log[1] },
    { at: released ? T.seal : undefined, line: PANELS[3].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Press bay",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "optimize", label: "OPTIMIZE", at: T.gate, gate: "optimize" },
      { id: "press", label: "Pressing", at: T.press0 },
      { id: "sealed", label: "Ledger page", at: T.seal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["compaction-press", "envelope", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[3],
};
