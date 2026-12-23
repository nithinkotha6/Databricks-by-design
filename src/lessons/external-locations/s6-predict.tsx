"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, QueryToken, STATIONS, usePassedEach } from "../security-office";
import { ASKS } from "./model";
import { Ambient, LegacyCrates, ManagedCrates, OrphanRing, SignLink, TableSign } from "./parts";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { inLot, SIGN_AT, TO_LEGACY, TO_MANAGED, walkMs } from "./world";

/* Step 6 · Predict — DROP TABLE on a managed and an external table: what happens to the files? Answer first; then both tokens run. */

const ST = STATIONS.yard;
/** The story starts after the Predict gate. The release lands 1 ms after it. */
const G = 900;
const P = G + 1;
const T0 = P + 300;
const TO_M = TO_MANAGED("yardGate");
const TO_E = TO_LEGACY("yardGate");
const A_M = T0 + walkMs(TO_M);
const A_E = T0 + walkMs(TO_E);
const END = Math.max(A_M, A_E) + 2600;
const CORRECT = "1";
const SILVER_AT = inLot("managed", 4.6, 1.65);

function Scene() {
  const { released } = useGate("predict");
  const [mDone, eDone] = usePassedEach([A_M, A_E]);
  const items: PlateItem[] = [
    ...(!released
      ? [
          { id: "m", at: [SIGN_AT.managed[0], SIGN_AT.managed[1], 1.2] as const, dx: -230, dy: -34, factory: ["MANAGED TABLE", "SILVER · ORDERS"], technical: [ASKS.managed.full, "managed"] } satisfies PlateItem,
          { id: "e", at: [SIGN_AT.legacy[0], SIGN_AT.legacy[1], 1.2] as const, dx: -250, dy: 30, factory: ["EXTERNAL TABLE", "BRONZE · SHIPMENTS"], technical: [ASKS.external.full, "external"] } satisfies PlateItem,
        ]
      : []),
    ...(mDone
      ? [{ id: "m", at: [SIGN_AT.managed[0], SIGN_AT.managed[1], 1.2] as const, dx: -230, dy: -34, ring: "var(--focus-ring)", factory: ["SIGN DOWN", "FILES HELD, THEN PURGED"], technical: ["metadata removed", "files held for the recovery period"] } satisfies PlateItem]
      : []),
    ...(eDone
      ? [{ id: "e", at: [SIGN_AT.legacy[0], SIGN_AT.legacy[1], 1.2] as const, dx: -250, dy: 30, ring: "var(--warning-text)", factory: ["SIGN DOWN", "FILES STAY IN PLACE"], technical: ["registration removed", "files remain in your storage"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <Ambient skip={["managed", "legacy"]} />
        <ManagedCrates silver={mDone ? "ghost" : "live"} />
        {!mDone && <SignLink from={SIGN_AT.managed} to={SILVER_AT} />}
        <TableSign c={SIGN_AT.managed[0]} r={SIGN_AT.managed[1]} name="SILVER · ORDERS" full={ASKS.managed.full} state={mDone ? "gone" : "live"} />
        <LegacyCrates />
        {eDone ? <OrphanRing /> : <SignLink from={SIGN_AT.legacy} to={inLot("legacy", 4.1, 2.0)} />}
        <TableSign c={SIGN_AT.legacy[0]} r={SIGN_AT.legacy[1]} name="BRONZE · SHIPMENTS" full={ASKS.external.full} state={eDone ? "gone" : "live"} />
        <Mover path={TO_M} t0={T0} t1={A_M}>
          <QueryToken />
        </Mover>
        <Mover path={TO_E} t0={T0} t1={A_E}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const [mDone, eDone] = usePassedEach([A_M, A_E]);
  const again = () => {
    player.reset();
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Tables dropped" value={`${(mDone ? 1 : 0) + (eDone ? 1 : 0)} of 2`} />
      <ControlsOverlay>
        <ControlButton onClick={again} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const [mDone, eDone] = usePassedEach([A_M, A_E]);
  const facts: Fact[] = [
    { id: "managed", label: "Managed files", value: mDone ? "Held, then purged" : "—", sub: mDone ? "recovery period: 7 days by default" : "decide first" },
    { id: "external", label: "External files", value: eDone ? "Stay in place" : "—", sub: eDone ? "you delete them yourself" : "decide first" },
    { id: "dropped", label: "Tables dropped", value: (mDone ? 1 : 0) + (eDone ? 1 : 0), unit: "of 2", sub: "managed and external", live: predictLocked && !eDone },
    { id: "docs", label: "Recovery period", value: "7 days", sub: "default; set per catalog or schema" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Two tables are live: one managed, one external" },
    { at: T0, line: `● DROP TABLE runs on ${ASKS.managed.full} and ${ASKS.external.full}` },
    { at: A_M, line: "✓ Managed: sign down, files held for the recovery period" },
    { at: A_E, line: "▲ External: sign down, files stay in place" },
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
  zone: "Drop test",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: G, gate: "predict" },
      { id: "drop", label: "DROP", at: T0 },
      { id: "after", label: "After", at: A_E },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "table-bay", "query-token"]), context: [] },
  realNames: REAL_NAMES[6],
};
