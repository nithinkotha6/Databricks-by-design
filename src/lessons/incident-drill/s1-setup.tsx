"use client";

import { useSim } from "@/sim/context";
import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { AlertSlot, SCREEN_F, STORY } from "../repair-bay";
import { PANELS, REAL_NAMES } from "./panels";
import { ALERT_AT, STRIP_VIEW } from "./world";

/* Step 1 · Setup: the page arrives. The strip looks green except the report screen; the alert slot's bell rings once. */

const ST = STRIP_VIEW;
const T = { page: 900, end: 3200 } as const;

function Scene() {
  const paged = usePassed([T.page]) > 0;
  const items: PlateItem[] = [
    { id: "stale", at: [(SCREEN_F.c0 + SCREEN_F.c1) / 2, 25, 1.4], dx: -30, dy: 70, ring: "var(--danger-text)", factory: ["REPORT SCREEN STALE", `SINCE ${STORY.staleSince}`], technical: ["Revenue overview", `data from ${STORY.staleSince}`] },
    { id: "green", at: [16, 24.2, 1.2], dx: -60, dy: 90, factory: ["EVERYTHING ELSE", "LOOKS GREEN"], technical: ["no other alert fired", "the failure is upstream"] },
  ];
  return (
    <>
      <World>
        <AlertSlot c={ALERT_AT[0]} r={ALERT_AT[1]} state={paged ? "alert" : "idle"} title="Gold dashboard stale" code={`since ${STORY.staleSince}`} clock={STORY.page} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => paged || p.id === "green"} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const paged = usePassed([T.page]) > 0;
  return (
    <>
      <MiniOverlay label="Dashboard" value={paged ? `stale since ${STORY.staleSince}` : "…"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Replay the page</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const paged = usePassed([T.page]) > 0;
  const facts: Fact[] = [
    { id: "since", label: "Stale since", value: STORY.staleSince, sub: "illustrative" },
    { id: "page", label: "Paged at", value: STORY.page, sub: "illustrative", live: !paged },
    { id: "red", label: "Stations showing red", value: "1 of 4", sub: "only the report screen" },
    { id: "tools", label: "Places to look", value: 5, unit: "tools", sub: "runs, event log, Spark UI, lineage, billing" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, T.page, T.page + 600]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Pager",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "calm", label: "Quiet night", at: 0 },
      { id: "page", label: "The page", at: T.page },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["alarm-bell", "report-screen", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[1],
};
