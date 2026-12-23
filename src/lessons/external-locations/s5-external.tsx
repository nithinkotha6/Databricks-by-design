"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Bot } from "@/sim/primitives/objects";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Hovered, info, LOTS, Mover, QueryToken, STATIONS, usePassedEach } from "../security-office";
import { ASKS, SHORT_PATH } from "./model";
import { Ambient, LegacyCrates, LotRing, SignLink, TableSign } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { inLot, SIGN_AT, TO_LEGACY, walkMs } from "./world";

/* Step 5 · Mechanism — an external table: the learner registers a folder in place (no copy), and another tool writes a file straight to storage. */

const ST = STATIONS.yard;
const T0 = 400;
const PATH = TO_LEGACY("yardGate");
const T_SIGN = T0 + walkMs(PATH);
const T_TOOL = T_SIGN + 1300;
const OUTSIDE: [number, number] = [LOTS.legacy.c1 + 1.6, LOTS.legacy.r0 + 3.6];
const AT_LOT: [number, number] = [LOTS.legacy.c1 - 0.7, LOTS.legacy.r0 + 3.6];
const T_WRITE = T_TOOL + 1300;
const T_GONE = T_WRITE + 1300;
const END = T_GONE + 1500;
const NEW_FILE = inLot("legacy", 4.6, 3.2);

function Scene() {
  const other = useEx((s) => s.other);
  const [signed, wrote] = usePassedEach([T_SIGN, T_WRITE]);
  const wrote6 = other && wrote;
  const items: PlateItem[] = [
    ...(signed
      ? [{ id: "path", at: [SIGN_AT.legacy[0], SIGN_AT.legacy[1], 1.2] as const, dx: -250, dy: 30, ring: "var(--focus-ring)", factory: ["EXTERNAL TABLE", "YOU PICKED THE PATH", "THE FILES DID NOT MOVE"], technical: [ASKS.external.full, SHORT_PATH.external, "registered in place"] } satisfies PlateItem]
      : []),
    ...(wrote6
      ? [{ id: "tool", at: [NEW_FILE[0], NEW_FILE[1], 0.8] as const, dx: 60, dy: 40, ring: "var(--warning-text)", factory: ["ANOTHER TOOL WROTE A FILE", "NOT CHECKED BY UNITY CATALOG"], technical: ["direct access to the storage", "Unity Catalog privileges not enforced"] } satisfies PlateItem]
      : []),
  ];
  const toolInfo = info("worker-bot", "OTHER TOOL", "A tool outside Databricks", "Writes straight to the storage account, not through Unity Catalog");
  return (
    <>
      <World>
        <LotRing lot="legacy" />
        <Ambient skip={["legacy"]} />
        <LegacyCrates count={wrote6 ? 6 : 5} />
        {signed && (
          <>
            <SignLink from={SIGN_AT.legacy} to={inLot("legacy", 4.1, 2.0)} />
            <TableSign c={SIGN_AT.legacy[0]} r={SIGN_AT.legacy[1]} name="BRONZE · SHIPMENTS" full={ASKS.external.full} />
          </>
        )}
        <Mover path={PATH} t0={T0} t1={T_SIGN}>
          <QueryToken />
        </Mover>
        {other && (
          <>
            <Mover path={[OUTSIDE, AT_LOT]} t0={T_TOOL} t1={T_WRITE} showAfter={false}>
              <Hovered i={toolInfo}>
                <Bot c={0} r={0} carry="crate" />
              </Hovered>
            </Mover>
            <Mover path={[AT_LOT, OUTSIDE]} t0={T_WRITE} t1={T_GONE} showBefore={false} showAfter={false}>
              <Hovered i={toolInfo}>
                <Bot c={0} r={0} />
              </Hovered>
            </Mover>
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const other = useEx((s) => s.other);
  const set = useEx((s) => s.set);
  const [, wrote] = usePassedEach([T_SIGN, T_WRITE]);
  const restart = (next: boolean) => {
    player.reset();
    set({ other: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Files in the folder" value={other && wrote ? 6 : 5} />
      <ControlsOverlay>
        <ControlButton onClick={() => restart(false)}>Register in place</ControlButton>
        <ControlButton onClick={() => restart(true)}>Another tool writes a file</ControlButton>
        <ShowMeLink onClick={() => restart(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const other = useEx((s) => s.other);
  const [signed, wrote] = usePassedEach([T_SIGN, T_WRITE]);
  const six = other && wrote;
  const facts: Fact[] = [
    { id: "path", label: "Path", value: "You chose it", sub: SHORT_PATH.external },
    { id: "files", label: "Files in the folder", value: six ? 6 : 5, unit: "files", sub: signed ? "registered in place: no copy" : "already on the legacy lake", live: other && !wrote },
    { id: "who", label: "Who tidies the files", value: "You", sub: "layout, clean-up, optimization" },
    { id: "last", label: "Last write", value: six ? "another tool" : "—", sub: six ? "not checked by Unity Catalog" : "nothing yet" },
  ];
  const log = useTimedLog("s5", [
    { at: T0, line: `● CREATE TABLE ${ASKS.external.full} LOCATION '...'` },
    { at: T_SIGN, line: "✓ Registered in place: the files did not move" },
    { at: other ? T_TOOL : undefined, line: "● Another tool writes straight to the storage" },
    { at: other ? T_WRITE : undefined, line: "▲ Not checked by Unity Catalog" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "External",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "register", label: "Register", at: T0 },
      { id: "sign", label: "Table sign", at: T_SIGN },
      { id: "tool", label: "Other tool", at: T_TOOL },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "table-bay", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
