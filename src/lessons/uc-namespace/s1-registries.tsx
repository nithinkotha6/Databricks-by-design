"use client";

import { useSim } from "@/sim/context";
import { WorldLine } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CampusDirectory, DIRECTORY_BOARD, Mover, OFFICES, QueryToken, usePassedEach, type WorkspaceId } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { DirectoryTree, Fade, LocalRegistry, Wall } from "./parts";
import { useUc } from "./store";
import { BOARD_C, CABLE_R, GAP_C, GAP_R, officeMid, otherOf, REGISTRY, ST1 as ST, toBoard, toOtherRegistry, toOwnRegistry } from "./world";

/* Step 1 · Setup: before Unity Catalog, each workspace has its own registry; then one metastore. */

const T = { reg1: 500, reg2: 1100, own0: 2000, own1: 3000, other0: 3700, other1: 4900, one: 6000, ask0: 7000, ask1: 8400, end: 9600 } as const;
const TABLES: Record<WorkspaceId, string[]> = { prod: ["orders", "customers"], dev: ["orders", "shipments"] };
const RESOLVED = ["contoso", "silver", "orders"];
const NAME: Record<WorkspaceId, string> = { prod: "PROD", dev: "DEV" };

function Scene() {
  const asker = useUc((s) => s.asker);
  const [reg1, reg2, blocked, one, found] = usePassedEach([T.reg1, T.reg2, T.other1, T.one, T.ask1]);
  const cable = [[BOARD_C, DIRECTORY_BOARD.r1], [BOARD_C, CABLE_R], ...(["prod", "dev"] as const).flatMap((id) => [[officeMid(id), CABLE_R], [officeMid(id), OFFICES[id].r1]] as Array<[number, number]>)] as Array<[number, number]>;
  const items: PlateItem[] = [
    { id: "prod", at: [officeMid("prod"), REGISTRY.prod.r0, REGISTRY.prod.h], dx: -90, dy: -78, factory: ["PROD'S OWN REGISTRY"], technical: ["hive_metastore · prod", "workspace-level"] },
    { id: "dev", at: [officeMid("dev"), REGISTRY.dev.r0, REGISTRY.dev.h], dx: 20, dy: -78, factory: ["DEV'S OWN REGISTRY"], technical: ["hive_metastore · dev", "workspace-level"] },
    { id: "blocked", at: [GAP_C, GAP_R, 0.4], dx: -52, dy: 48, factory: ["NOT VISIBLE FROM HERE"], technical: ["Another workspace's registry", "not visible from here"] },
    { id: "one", at: [BOARD_C, DIRECTORY_BOARD.r1 + 0.5, 0], dx: -60, dy: 64, factory: ["ONE DIRECTORY", "EVERY OFFICE ASKS IT"], technical: ["Unity Catalog metastore", "account-level"] },
    { id: "found", at: [BOARD_C, DIRECTORY_BOARD.r1 + 0.5, 0], dx: -60, dy: 64, factory: ["SAME NAME,", "SAME TABLE"], technical: ["contoso.silver.orders", "one table, from every office"] },
  ];
  const shown: Record<string, boolean> = { prod: reg1 && !one, dev: reg2 && !one, blocked: blocked && !one, one: one && !found, found };
  return (
    <>
      <World>
        <Fade at={T.reg1} until={T.one} rest={0.3}>
          <LocalRegistry office="prod" tables={TABLES.prod} />
        </Fade>
        <Fade at={T.reg2} until={T.one} rest={0.3}>
          <LocalRegistry office="dev" tables={TABLES.dev} />
        </Fade>
        <Fade at={T.reg2} until={T.one}>
          <Wall c={GAP_C} r0={7.0} r1={10.0} />
        </Fade>
        <Fade at={T.one}>
          <WorldLine points={cable} stroke="var(--gov-thread)" width={1.75} opacity={0.9} />
          <CampusDirectory tree={false} />
          <DirectoryTree catalogs={["contoso"]} path={found ? RESOLVED : []} />
        </Fade>
        <Mover path={toOwnRegistry(asker)} t0={T.own0} t1={T.own1} showAfter={false}>
          <QueryToken />
        </Mover>
        <Fade at={0} dur={1} until={T.one}>
          <Mover path={toOtherRegistry(asker)} t0={T.other0} t1={T.other1}>
            <QueryToken />
          </Mover>
        </Fade>
        <Mover path={toBoard(asker)} t0={T.ask0} t1={T.ask1}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => shown[p.id]} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const asker = useUc((s) => s.asker);
  const set = useUc((s) => s.set);
  const [one] = usePassedEach([T.one]);
  const restart = (w: WorkspaceId) => {
    player.reset();
    set({ asker: w });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Registries" value={one ? "1 · the metastore" : "2 · one per workspace"} />
      <ControlsOverlay>
        <ControlSegmented<WorkspaceId>
          label="Asking office"
          value={asker}
          onChange={restart}
          options={[
            { value: "prod", label: "Prod" },
            { value: "dev", label: "Dev" },
          ]}
        />
        <ControlButton onClick={() => restart(asker)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const asker = useUc((s) => s.asker);
  const [, , blocked, one, found] = usePassedEach([T.reg1, T.reg2, T.other1, T.one, T.ask1]);
  const facts: Fact[] = [
    { id: "registries", label: "Registries", value: one ? "One metastore" : "One per workspace", sub: one ? "held at the account level" : "each workspace has its own" },
    { id: "asking", label: "Asking office", value: NAME[asker], sub: `the other is ${NAME[otherOf(asker)]}` },
    { id: "other", label: "The other office's tables", value: blocked ? "Not visible" : "Not asked yet", sub: "its registry is its own" },
    { id: "name", label: "Name that resolves", value: found ? "contoso.silver.orders" : "silver.orders", sub: found ? "the same from every office" : "only in its own registry" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.reg1, T.own1, T.other1, T.ask1]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Registries",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "registries", label: "Two registries", at: 0 },
      { id: "blocked", label: "Out of sight", at: T.other0 },
      { id: "metastore", label: "One metastore", at: T.one },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "campus-directory", "query-token"]), context: [] },
  realNames: REAL_NAMES[1],
};
