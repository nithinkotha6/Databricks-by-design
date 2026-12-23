"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { ChainBoard, LineBase, STORY, type ChainNodeId, type NodeState } from "../repair-bay";
import { PANELS, REAL_NAMES } from "./panels";
import { CHAIN_AT, CHAIN_VIEW } from "./world";

/* Step 4 · Mechanism: the chain reaction replays on the strip and the chain board, one link at a time; the last two faults stay hidden. */

const ST = CHAIN_VIEW;
const T = { change: 700, stop: 1900, retries: 3300, stale: 4700, end: 6400 } as const;
const ORDER: readonly ChainNodeId[] = ["schema-change", "stream-stopped", "retries-out", "gold-stale"];
const LABEL = ["The source adds a column", "Auto Loader stops", "The retries run out", "Gold is stale"] as const;

function useChain() {
  const links = usePassed([T.change, T.stop, T.retries, T.stale]);
  const states = Object.fromEntries(
    (["schema-change", "stream-stopped", "retries-out", "gold-stale", "backfill-skew", "idle-cluster"] as const).map((id) => [id, ORDER.indexOf(id) >= 0 && ORDER.indexOf(id) < links ? "failed" : "unseen"]),
  ) as Record<ChainNodeId, NodeState>;
  return { links, states };
}

function Scene() {
  const { links, states } = useChain();
  const items: PlateItem[] = [
    { id: "dock", at: [5, 25, 1], dx: -20, dy: 70, ring: "var(--danger-text)", factory: [`${STORY.streamStopped} STREAM STOPPED`], technical: ["UnknownFieldException", `new column ${STORY.newColumn}`] },
    { id: "tower", at: [31.2, 25, 3], dx: -40, dy: 70, ring: "var(--danger-text)", factory: [`${STORY.retriesOut} RETRIES RUN OUT`], technical: ["ingest_landing: Failed", "4 tasks Upstream failed"] },
    { id: "counter", at: [41.4, 25, 1.4], dx: -90, dy: 70, ring: "var(--danger-text)", factory: [`${STORY.staleSince} DASHBOARD STALE`], technical: ["gold not refreshed", "last result served"] },
  ];
  return (
    <>
      <World>
        <LineBase state={{ dock: links >= 2 ? "failed" : "ok", tower: links >= 3 ? "failed" : "ok", line: links >= 4 ? "failed" : "ok", counter: links >= 4 ? "failed" : "ok", dashboard: links >= 4 ? "stale" : "current", bill: "normal" }} />
        <ChainBoard c={CHAIN_AT[0]} r={CHAIN_AT[1]} h={CHAIN_AT[2]} states={states} focus={links > 0 ? ORDER[links - 1] : null} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "dock" ? links >= 2 : p.id === "tower" ? links >= 3 : links >= 4)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { links } = useChain();
  return (
    <>
      <MiniOverlay label="Link of the chain" value={links === 0 ? "none yet" : LABEL[links - 1]} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Replay the chain</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { links } = useChain();
  const facts: Fact[] = [
    { id: "links", label: "Links so far", value: `${links} of 4`, sub: "the last two faults are still hidden", live: links < 4 },
    { id: "first", label: "First link", value: STORY.schemaChange, sub: "a column added at the source" },
    { id: "gap", label: "First fault to stale dashboard", value: "28 min", sub: `${STORY.schemaChange} to ${STORY.staleSince} (illustrative)` },
    { id: "fix", label: "Where the fix starts", value: "Link 1", sub: "the cause, not the dashboard" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[T.change, T.stop, T.retries, T.stale]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "The chain",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "change", label: "Column added", at: T.change },
      { id: "stop", label: "Stream stops", at: T.stop },
      { id: "retries", label: "Retries run out", at: T.retries },
      { id: "stale", label: "Gold stale", at: T.stale },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "receiving-dock", "alarm-bell", "report-screen"]), context: [] },
  realNames: REAL_NAMES[4],
};
