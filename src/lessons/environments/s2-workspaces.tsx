"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, QueryToken, usePassedEach } from "../security-office";
import { ENVIRONMENTS, HALL_F, METASTORE_NAME, type EnvId } from "../campus-blueprint";
import { askPath, ENV_LABEL, ENV_NAME, hallMid, META_FRONT, META_MID, metaOf, OTHER_MID, ST_HALLS as ST } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useEnv } from "./store";

/* Step 2 · Mechanism: a workspace per environment, all attached to the region's one metastore. */

const T = { go: 800, at: 2600, back: 3000, home: 4800, end: 6200 } as const;

function Scene() {
  const ask = useEnv((s) => s.ask);
  const otherRegion = useEnv((s) => s.otherRegion);
  const [answered] = usePassedEach([T.home]);
  const out = askPath(ask, otherRegion);
  const back = [...out].reverse();
  const same = metaOf(ask, otherRegion) === "main";
  const asker = ENVIRONMENTS[ask];
  const items: PlateItem[] = [
    { id: "meta", at: [META_MID, META_FRONT - 0.2, 1.5], dx: -60, dy: 56, factory: ["ONE DIRECTORY", "FOR THE REGION"], technical: [`Metastore ${METASTORE_NAME}`, "one per region"] },
    { id: "hall", at: [hallMid(ask), HALL_F[ask].r1, 0.3], dx: -60, dy: 78, factory: [`${ENV_LABEL[ask]} WORKSPACE`, "OWN JOBS, NOTEBOOKS, COMPUTE"], technical: [asker.workspace, "its own jobs, notebooks and compute"] },
    ...(otherRegion
      ? [{ id: "other", at: [OTHER_MID, META_FRONT - 0.2, 1.5], dx: -76, dy: 56, ring: "var(--warning-text)", factory: ["ANOTHER REGION,", "ITS OWN DIRECTORY"], technical: ["A second metastore", "prod is in another region"] } as PlateItem]
      : []),
    { id: "answer", at: [META_MID, META_FRONT + 0.4, 0.4], dx: -190, dy: 14, ring: same ? "var(--success-text)" : "var(--warning-text)", factory: same ? ["SAME DIRECTORY,", "SAME ANSWER"] : ["ITS OWN DIRECTORY,", "NOT THE SAME ANSWER"], technical: same ? ["Same metastore", "the same catalogs from every hall"] : ["Another region's metastore", "not the dev and test catalogs"] },
  ];
  return (
    <>
      <World>
        <Mover path={out} t0={T.go} t1={T.at} showAfter={false}>
          <QueryToken />
        </Mover>
        <Mover path={back} t0={T.back} t1={T.home}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "answer" ? answered : true)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const ask = useEnv((s) => s.ask);
  const otherRegion = useEnv((s) => s.otherRegion);
  const set = useEnv((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Metastores" value={otherRegion ? "2 · one per region" : "1 · shared"} />
      <ControlsOverlay>
        <ControlSegmented<EnvId>
          label="Ask from"
          value={ask}
          onChange={(v) => restart({ ask: v })}
          options={[
            { value: "dev", label: "Dev" },
            { value: "test", label: "Test" },
            { value: "prod", label: "Prod" },
          ]}
        />
        <ControlSegmented<"same" | "other">
          label="Prod is in"
          value={otherRegion ? "other" : "same"}
          onChange={(v) => restart({ otherRegion: v === "other" })}
          options={[
            { value: "same", label: "Same region" },
            { value: "other", label: "Other region" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Ask again</ControlButton>
        <ShowMeLink onClick={() => restart({ ask: "prod", otherRegion: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const ask = useEnv((s) => s.ask);
  const otherRegion = useEnv((s) => s.otherRegion);
  const [answered] = usePassedEach([T.home]);
  const same = metaOf(ask, otherRegion) === "main";
  const facts: Fact[] = [
    { id: "workspaces", label: "Workspaces", value: 3, sub: "dev, test and prod: one per environment" },
    { id: "metastores", label: "Metastores", value: otherRegion ? 2 : 1, sub: otherRegion ? "one for each region" : "one for the region", better: "lower" },
    { id: "from", label: "Asking from", value: ENV_NAME[ask], sub: ENVIRONMENTS[ask].workspace },
    { id: "answer", label: "Answered by", value: answered ? (same ? `${METASTORE_NAME}` : "Another metastore") : "Not yet", sub: same ? "the shared directory" : "not the directory of dev and test" },
  ];
  const log = useTimedLog("s2", [
    { at: T.go, line: `● The ${ask} workspace asks its metastore` },
    { at: T.home, line: same ? "✓ The shared directory answers: the same one for every workspace" : "▲ Prod is in another region: it has a metastore of its own" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Workspaces",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: T.go },
      { id: "answer", label: "Answer", at: T.back },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "campus-directory", "query-token"]), context: [] },
  realNames: REAL_NAMES[2],
};
