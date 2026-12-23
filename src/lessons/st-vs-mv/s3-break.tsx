"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, usePassedEach, type CaseState } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, RIGHT, RowsCard } from "./cards";
import { CORRECTION, stageOf, staleOf } from "./data";
import { EditRing, Live, OrderSlip } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, ST, slipPath } from "./world";

/* Step 3 · Break it — correct one customer, send new orders, refresh the view. Each button replays its transition from the state before it. */

const T = { act: 300, land: 1700, end: 3200 } as const;
const NEW = [1004, 1005] as const;

/** What the two cards show now: the stage's state once its transition has landed, the stage before until then. */
function useShown() {
  const stage = useSt((s) => s.stage);
  const [acted, landed] = usePassedEach([T.act, T.land]);
  const cur = stage === 0 ? 0 : landed ? stage : stage - 1;
  const s = stageOf(cur);
  const caseState: CaseState = stage === 3 && !landed ? (acted ? "refreshing" : "stale") : s.mvFresh ? "fresh" : "stale";
  return { stage, acted, landed, s, caseState };
}

function Scene() {
  const { stage, acted, landed, s, caseState } = useShown();
  const items: PlateItem[] = [
    ...(stage === 1 && acted ? [{ id: "fix", at: AT.dim, dx: 6, dy: -40, ring: "var(--info-text)", factory: ["CUSTOMER 102 CORRECTED", `${CORRECTION.from} → ${CORRECTION.to}`], technical: ["customers row 102", `region ${CORRECTION.from} → ${CORRECTION.to}`] } satisfies PlateItem] : []),
    ...(stage >= 1 && landed && s.staleIds.length > 0 ? [{ id: "st", at: AT.stBay, dx: -210, dy: -52, ring: "var(--warning-text)", factory: ["PAST ROWS KEEP", `THE OLD REGION (${CORRECTION.from})`], technical: ["Stream-static join", "not recomputed"] } satisfies PlateItem] : []),
    ...(caseState === "stale" ? [{ id: "mv", at: AT.mvBay, dx: 30, dy: 62, ring: "var(--warning-text)", factory: ["STALE CASE", "OUT OF DATE UNTIL REFRESH"], technical: ["Materialized view", "refresh pending"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Live hopper={stage === 2 && !landed ? "filling" : "idle"} caseState={caseState}>
          {stage === 1 && acted && <EditRing />}
          {stage === 2 &&
            NEW.map((id, i) => (
              <Mover key={id} path={slipPath(0)} t0={T.act + i * 450} t1={T.land - 300 + i * 450} showAfter={false}>
                <OrderSlip id={id} />
              </Mover>
            ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RowsCard
          x={LEFT.x}
          w={LEFT.w}
          title="STREAMING TABLE · SILVER"
          sub="joined once, when each row was processed"
          rows={s.st}
          stale={s.staleIds}
          fresh={stage === 2 && landed ? [...NEW] : []}
          foot={[{ text: s.staleIds.length ? `▲ ${s.staleIds.length} row${s.staleIds.length === 1 ? "" : "s"} keep the old region` : "✓ every row matches the customers table", tone: s.staleIds.length ? "warn" : "ok" }]}
        />
        <RowsCard
          x={RIGHT.x}
          w={RIGHT.w}
          title="MATERIALIZED VIEW · GOLD"
          sub="the join, as of the last refresh"
          rows={s.mv}
          stale={staleOf(s.mv, s.customers)}
          fresh={stage === 3 && landed ? [...NEW, 1002] : []}
          foot={[{ text: caseState === "refreshing" ? "refreshing…" : s.mvFresh ? "✓ every row follows the customers table" : "▲ out of date until the next refresh", tone: s.mvFresh ? "ok" : caseState === "refreshing" ? "muted" : "warn" }]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { s } = useShown();
  const stage = useSt((x) => x.stage);
  const set = useSt((x) => x.set);
  const go = (k: number) => {
    player.reset();
    set({ stage: k });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Old region · streaming table" value={`${s.staleIds.length} row${s.staleIds.length === 1 ? "" : "s"}`} />
      <ControlsOverlay>
        <ControlButton onClick={() => go(1)} disabled={stage !== 0} title={stage === 0 ? undefined : "Already corrected"}>
          1 · Correct the region
        </ControlButton>
        <ControlButton onClick={() => go(2)} disabled={stage !== 1} title={stage === 1 ? undefined : "Correct the region first"}>
          2 · New orders arrive
        </ControlButton>
        <ControlButton onClick={() => go(3)} disabled={stage !== 2} title={stage === 2 ? undefined : "Send the new orders first"}>
          3 · Refresh the view
        </ControlButton>
        <ControlButton onClick={() => go(0)}>Start over</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { stage, landed, s, caseState } = useShown();
  const facts: Fact[] = [
    { id: "st", label: "Streaming table", value: s.staleIds.length ? `${s.staleIds.length} old` : "Matches", sub: s.staleIds.length ? "rows keep the region from when they were processed" : "no row differs from the customers table yet" },
    { id: "mv", label: "Materialized view", value: caseState === "fresh" ? "Fresh" : caseState === "refreshing" ? "Refreshing" : "Stale", sub: "correct as of its last refresh" },
    { id: "orders", label: "Orders in the table", value: s.st.length, sub: stage >= 2 && landed ? "two arrived after the correction" : "illustrative" },
    { id: "fix", label: "What would fix the old rows", value: "Full refresh", sub: "re-reads the source: costly on a big table" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[stage >= 1 ? T.act : Infinity, stage >= 2 ? T.land : Infinity, stage >= 3 ? T.land : Infinity]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Break it",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "act", label: "Change", at: T.act },
      { id: "land", label: "Result", at: T.land },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["intake-hopper", "display-case", "table-bay", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[3],
};
