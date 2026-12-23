"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { Mover, QueryToken, STATIONS, usePassedEach } from "../security-office";
import { ASKS, SHORT_PATH } from "./model";
import { Ambient, LotRing, ManagedCrates, SignLink, TableSign } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { inLot, SIGN_AT, TO_MANAGED, walkMs } from "./world";

/* Step 4 · Mechanism — a managed table: no path typed, Unity Catalog picks it and tidies the files (predictive optimization on or off). */

const ST = STATIONS.yard;
const T0 = 400;
const PATH = TO_MANAGED("yardGate");
const T_SIGN = T0 + walkMs(PATH);
const T_FILES = [0, 1, 2, 3].map((k) => T_SIGN + 700 + k * 380);
const T_TIDY = T_FILES[3] + 1100;
const END = T_TIDY + 2400;
const SILVER_AT = inLot("managed", 4.6, 1.65);
type On = "on" | "off";

function Scene() {
  const optimize = useEx((s) => s.optimize);
  const [signed, ...rest] = usePassedEach([T_SIGN, ...T_FILES, T_TIDY]);
  const filesIn = rest.slice(0, 4).filter(Boolean).length;
  const tidied = rest[4];
  const compact = tidied && optimize;
  const items: PlateItem[] = [
    ...(signed
      ? [{ id: "path", at: [SIGN_AT.managed[0], SIGN_AT.managed[1], 1.2] as const, dx: -230, dy: -34, ring: "var(--focus-ring)", factory: ["MANAGED TABLE", "UNITY CATALOG PICKED THE PATH"], technical: [ASKS.managed.full, SHORT_PATH.managed] } satisfies PlateItem]
      : []),
    ...(tidied
      ? [
          optimize
            ? ({ id: "tidy", at: [SILVER_AT[0], SILVER_AT[1], 0.8] as const, dx: 24, dy: -40, ring: "var(--success-text)", factory: ["FILES TIDIED", "BY UNITY CATALOG"], technical: ["predictive optimization", "compacts small files"] } satisfies PlateItem)
            : ({ id: "tidy", at: [SILVER_AT[0], SILVER_AT[1], 0.8] as const, dx: 24, dy: -40, ring: "var(--warning-text)", factory: ["SMALL FILES STAY", "NOBODY TIDIES THEM"], technical: ["predictive optimization off", "run OPTIMIZE yourself"] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <LotRing lot="managed" />
        <Ambient skip={["managed"]} />
        <ManagedCrates silver={compact ? "live" : filesIn > 0 ? "small" : "none"} small={filesIn} />
        {signed && (
          <>
            <SignLink from={SIGN_AT.managed} to={SILVER_AT} />
            <TableSign c={SIGN_AT.managed[0]} r={SIGN_AT.managed[1]} name="SILVER · ORDERS" full={ASKS.managed.full} />
          </>
        )}
        <Mover path={PATH} t0={T0} t1={T_SIGN}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const optimize = useEx((s) => s.optimize);
  const set = useEx((s) => s.set);
  const [, ...rest] = usePassedEach([T_SIGN, ...T_FILES, T_TIDY]);
  const filesIn = rest.slice(0, 4).filter(Boolean).length;
  const restart = (next: boolean) => {
    player.reset();
    set({ optimize: next });
    player.play();
  };
  const showMe = () => {
    restart(false);
    schedule(() => restart(true), END + 500);
  };
  return (
    <>
      <MiniOverlay label="Files in the table" value={rest[4] && optimize ? 2 : filesIn} />
      <ControlsOverlay>
        <ControlButton onClick={() => restart(optimize)}>Run CREATE TABLE</ControlButton>
        <ControlSegmented<On> label="Predictive optimization" value={optimize ? "on" : "off"} onChange={(v) => restart(v === "on")} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const optimize = useEx((s) => s.optimize);
  const [signed, ...rest] = usePassedEach([T_SIGN, ...T_FILES, T_TIDY]);
  const filesIn = rest.slice(0, 4).filter(Boolean).length;
  const tidied = rest[4];
  const files = tidied && optimize ? 2 : filesIn;
  const facts: Fact[] = [
    { id: "path", label: "Path you typed", value: "none", sub: signed ? "Unity Catalog picked it" : "CREATE TABLE has no LOCATION" },
    { id: "files", label: "Files in the table", value: files, unit: files === 1 ? "file" : "files", sub: tidied ? (optimize ? "4 small files compacted into 2" : "4 small files, left as they are") : "small files arrive", live: !tidied },
    { id: "opt", label: "Predictive optimization", value: optimize ? "On" : "Off", sub: "on by default for managed tables" },
    { id: "who", label: "Who tidies the files", value: optimize ? "Unity Catalog" : "Nobody yet", sub: optimize ? "no maintenance job to write" : "you could run OPTIMIZE" },
  ];
  const log = useTimedLog("s4", [
    { at: T0, line: `● CREATE TABLE ${ASKS.managed.full}: no LOCATION` },
    { at: T_SIGN, line: "● Unity Catalog picks the path in managed storage" },
    { at: T_FILES[0], line: "● Four small files arrive" },
    { at: optimize ? T_TIDY : undefined, line: "✓ Predictive optimization compacts them into two" },
    { at: optimize ? undefined : T_TIDY, line: "▲ Optimization is off: the small files stay" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Managed lot",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "create", label: "CREATE TABLE", at: T0 },
      { id: "path", label: "Path picked", at: T_SIGN },
      { id: "tidy", label: "Tidy", at: T_TIDY },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "table-bay", "query-token"]), context: [] },
  realNames: REAL_NAMES[4],
};
