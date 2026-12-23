"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, QueryToken, STATIONS, usePassedEach, walkPath, ZONES } from "../security-office";
import { ACCOUNT, ASKS, SHORT_PATH, type Ask } from "./model";
import { LandingContents, LegacyCrates, LotRing, ManagedCrates, TableSign } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { inLot, SIGN_AT, walkMs } from "./world";

/* Step 1 · Setup — where do the files physically live? A lookup walks from the desk to the lot of a managed table, an external table or a volume. */

const ST = STATIONS.gateYard;
const T0 = 500;
const route = (ask: Ask) => walkPath("desk", ASKS[ask].lot);
const arrival = (ask: Ask) => T0 + walkMs(route(ask));
const END = Math.max(...(Object.keys(ASKS) as Ask[]).map(arrival)) + 2200;

const ANSWER: Record<Ask, { at: readonly [number, number, number]; dx: number; dy: number; factory: string[]; technical: string[] }> = {
  managed: { at: [...inLot("managed", 4.1, 0.4), 0.9], dx: -150, dy: -22, factory: ["MANAGED TABLE", "UNITY CATALOG PICKED THE PATH"], technical: [ASKS.managed.full, SHORT_PATH.managed] },
  external: { at: [...inLot("legacy", 3.6, 4.6), 0.4], dx: 36, dy: 8, factory: ["EXTERNAL TABLE", "YOU PICKED THE PATH"], technical: [ASKS.external.full, SHORT_PATH.external] },
  volume: { at: [...inLot("landing", 3.0, 0.5), 1.7], dx: 26, dy: -26, factory: ["VOLUME", "FILES, NOT A TABLE"], technical: [ASKS.volume.full, SHORT_PATH.volume] },
};

function Scene() {
  const ask = useEx((s) => s.ask);
  const path = route(ask);
  const t1 = arrival(ask);
  const [arrived] = usePassedEach([t1]);
  const a = ANSWER[ask];
  const items: PlateItem[] = [
    { id: "account", at: [ZONES.yard.c0 + 0.4, ZONES.yard.r1 - 0.6, 0], dx: 8, dy: -14, factory: ["STORAGE ACCOUNT"], technical: [`${ACCOUNT}.dfs.core.windows.net`] },
    ...(arrived ? [{ id: "answer", at: a.at, dx: a.dx, dy: a.dy, ring: "var(--focus-ring)", factory: a.factory, technical: a.technical } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <LotRing lot={ASKS[ask].lot} />
        <ManagedCrates />
        <TableSign c={SIGN_AT.managed[0]} r={SIGN_AT.managed[1]} name="SILVER · ORDERS" full={ASKS.managed.full} />
        <LegacyCrates />
        <TableSign c={SIGN_AT.legacy[0]} r={SIGN_AT.legacy[1]} name="BRONZE · SHIPMENTS" full={ASKS.external.full} />
        <LandingContents />
        <Mover key={ask} path={path} t0={T0} t1={t1}>
          <QueryToken />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const ask = useEx((s) => s.ask);
  const set = useEx((s) => s.set);
  const [arrived] = usePassedEach([arrival(ask)]);
  const restart = (next: Ask) => {
    player.reset();
    set({ ask: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Found in" value={arrived ? ASKS[ask].where : "looking…"} />
      <ControlsOverlay>
        <ControlSegmented<Ask>
          label="Table or volume"
          value={ask}
          onChange={restart}
          options={[
            { value: "managed", label: "Managed" },
            { value: "external", label: "External" },
            { value: "volume", label: "Volume" },
          ]}
        />
      </ControlsOverlay>
    </>
  );
}

const WHO: Record<Ask, { object: string; sub: string; chose: string; choseSub: string }> = {
  managed: { object: "Managed table", sub: ASKS.managed.full, chose: "Unity Catalog", choseSub: "inside managed storage" },
  external: { object: "External table", sub: ASKS.external.full, chose: "You", choseSub: "a folder that already existed" },
  volume: { object: "Volume", sub: ASKS.volume.full, chose: "You", choseSub: "registered on an existing path" },
};

function Panel() {
  const ask = useEx((s) => s.ask);
  const t1 = arrival(ask);
  const [arrived] = usePassedEach([t1]);
  const w = WHO[ask];
  const facts: Fact[] = [
    { id: "account", label: "Storage account", value: ACCOUNT, sub: "ADLS Gen2 · illustrative name" },
    { id: "object", label: "Looking up", value: w.object, sub: w.sub },
    { id: "lot", label: "Its files are in", value: arrived ? ASKS[ask].where : "—", sub: arrived ? SHORT_PATH[ask] : "the lookup is walking", live: !arrived },
    { id: "chose", label: "Who chose the path", value: arrived ? w.chose : "—", sub: arrived ? w.choseSub : "found at the lot" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: `● Yard: 1 storage account, 3 lots (illustrative)` },
    { at: T0, line: `● Lookup for ${w.sub} leaves the security office` },
    { at: t1, line: `✓ Files found in the ${ASKS[ask].where}` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Yard",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: 0 },
      { id: "walk", label: "Lookup", at: T0 },
      { id: "found", label: "Found", at: END - 2200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "volume-locker", "query-token"]), context: [] },
  realNames: REAL_NAMES[1],
};
