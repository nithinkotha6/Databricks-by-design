"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DIRECTORY_BOARD, METASTORE, Mover, OFFICES, QueryToken, usePassedEach, WORKSPACES } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { DirectoryTree, HazardMark } from "./parts";
import { useUc } from "./store";
import { BOARD_C, CABLE_R, officeMid, OWN_CATALOGS, ST2 as ST, STUB, toBoard, toBoardStub } from "./world";

/* Step 2 · Mechanism: one metastore per region; prod and dev attach to it, and both resolve the same name. */

const T = { prod0: 1200, prod1: 2800, dev0: 3600, dev1: 5200, end: 6800 } as const;
const RESOLVED = ["contoso", "silver", "orders"];

function Scene() {
  const devAttached = useUc((s) => s.devAttached);
  const [asked, devDone] = usePassedEach([T.prod1, T.dev1]);
  const k = STUB / (officeMid("dev") - BOARD_C);
  const stop: [number, number] = [officeMid("dev") - STUB, CABLE_R];
  const items: PlateItem[] = [
    { id: "meta", at: [BOARD_C, DIRECTORY_BOARD.r1 + 0.5, 0], dx: -60, dy: 62, factory: ["THE METASTORE", "ONE PER REGION"], technical: [METASTORE.name, `${METASTORE.region} · illustrative`] },
    { id: "prod", at: [officeMid("prod"), OFFICES.prod.r0, OFFICES.prod.h], dx: -30, dy: -30, factory: ["PROD · ATTACHED"], technical: [WORKSPACES.prod.name, "attached"] },
    {
      id: "dev",
      at: [officeMid("dev"), OFFICES.dev.r0, OFFICES.dev.h],
      dx: -20,
      dy: -30,
      factory: [devAttached ? "DEV · ATTACHED" : "DEV · NOT ATTACHED"],
      technical: [WORKSPACES.dev.name, devAttached ? "attached" : "not attached"],
      ring: devAttached ? undefined : "var(--danger-text)",
    },
    {
      id: "done",
      at: [officeMid("dev"), OFFICES.dev.r1, 0.3],
      dx: -70,
      dy: 68,
      factory: devAttached ? ["BOTH OFFICES, SAME TABLE"] : ["DEV CANNOT RESOLVE THE NAME"],
      technical: devAttached ? ["contoso.silver.orders", "the same table from both workspaces"] : ["Dev is not attached", "no metastore to ask"],
      ring: devAttached ? "var(--success-text)" : "var(--danger-text)",
    },
  ];
  return (
    <>
      <World>
        <DirectoryTree catalogs={OWN_CATALOGS} path={asked ? RESOLVED : []} />
        <Mover path={toBoard("prod")} t0={T.prod0} t1={T.prod1}>
          <QueryToken />
        </Mover>
        <Mover path={devAttached ? toBoard("dev") : toBoardStub("dev", k)} t0={T.dev0} t1={T.dev1}>
          <QueryToken />
        </Mover>
        {!devAttached && devDone && <HazardMark at={stop} />}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => p.id !== "done" || devDone} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const devAttached = useUc((s) => s.devAttached);
  const set = useUc((s) => s.set);
  const restart = (attached: boolean) => {
    player.reset();
    set({ devAttached: attached });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Attached workspaces" value={devAttached ? "2 of 2" : "1 of 2"} />
      <ControlsOverlay>
        <ControlSegmented<"yes" | "no">
          label="Dev office"
          value={devAttached ? "yes" : "no"}
          onChange={(v) => restart(v === "yes")}
          options={[
            { value: "yes", label: "Attached" },
            { value: "no", label: "Not attached" },
          ]}
        />
        <ControlButton onClick={() => restart(devAttached)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const devAttached = useUc((s) => s.devAttached);
  const [asked, devDone] = usePassedEach([T.prod1, T.dev1]);
  const facts: Fact[] = [
    { id: "meta", label: "Metastores in this region", value: 1, sub: "one per region, illustrative name" },
    { id: "attached", label: "Attached workspaces", value: devAttached ? "2 of 2" : "1 of 2", sub: devAttached ? "prod and dev" : "dev is not attached" },
    { id: "prod", label: "Prod resolves", value: asked ? "contoso.silver.orders" : "Not asked yet", sub: "one table" },
    { id: "dev", label: "Dev resolves", value: !devDone ? "Not asked yet" : devAttached ? "The same table" : "Nothing", sub: devAttached ? "same directory" : "no directory to ask" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● One metastore for the region" },
    { at: T.prod1, line: "● Prod asks for `contoso.silver.orders` and gets one table" },
    { at: T.dev1, line: devAttached ? "✓ Dev asks and gets the same table" : "▲ Dev is not attached: no directory to ask" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Metastore",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "metastore", label: "The metastore", at: 0 },
      { id: "prod", label: "Prod asks", at: T.prod0 },
      { id: "dev", label: "Dev asks", at: T.dev0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["campus-directory", "workspace-office", "query-token"]), context: [] },
  realNames: REAL_NAMES[2],
};
