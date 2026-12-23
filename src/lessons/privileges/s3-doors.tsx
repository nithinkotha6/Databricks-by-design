"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type LampState } from "../security-office";
import { BOARD_STATION, blockedAt, CATALOG, DOOR_CATALOG, DOOR_SCHEMA, FIN_AT, grant, GROUP, MAYA_AT, roomOf, route, SCHEMA, TABLE } from "./model";
import { Door, FinanceGroup, Maya, Walker } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 3 · Mechanism: USE CATALOG and USE SCHEMA are doors; SELECT is the key to the room. */

const ST = BOARD_STATION;
const T = { go: 300, g1: 1600, out1: 2300, up: 3000, g2: 3700, out2: 4500, table: 5400, end: 6000 } as const;
const table = roomOf(TABLE);

function useDoors() {
  const useCatalog = usePriv((s) => s.useCatalog);
  const useSchema = usePriv((s) => s.useSchema);
  const grants = [grant("SELECT", SCHEMA), ...(useCatalog ? [grant("USE CATALOG", CATALOG)] : []), ...(useSchema ? [grant("USE SCHEMA", SCHEMA)] : [])];
  const blocked = blockedAt(grants);
  const ok1 = blocked !== "USE CATALOG";
  const ok2 = ok1 && blocked !== "USE SCHEMA";
  return { useCatalog, useSchema, grants, blocked, ok1, ok2, reads: blocked === null };
}

function Scene() {
  const { useCatalog, useSchema, ok1, ok2, reads } = useDoors();
  const lamp1 = useStateAt<LampState>([[T.g1, ok1 ? "open" : "denied"]], "off");
  const lamp2 = useStateAt<LampState>([[T.g2, ok1 ? (ok2 ? "open" : "denied") : "off"]], "off");
  const arrived = useStateAt<"no" | "yes">([[T.table, "yes"]], "no") === "yes";
  const badges = [
    { privilege: "SELECT", on: SCHEMA },
    ...(useCatalog ? [{ privilege: "USE CATALOG", on: CATALOG }] : []),
    ...(useSchema ? [{ privilege: "USE SCHEMA", on: SCHEMA }] : []),
  ];
  const items: PlateItem[] = [
    { id: "group", at: [FIN_AT[0], FIN_AT[1], 0.9], dx: -50, dy: -46, factory: ["GROUP STACK"], technical: ["Group", GROUP] },
    ...(arrived && reads ? [{ id: "read", at: [table.c, table.r, table.z + 0.5] as const, dx: -220, dy: 22, ring: "var(--success-text)", factory: ["MAYA READS THE TABLE"], technical: ["SELECT allowed", TABLE] }] : []),
  ];
  return (
    <>
      <World>
        <FinanceGroup badges={badges} />
        <Door at={DOOR_CATALOG} lamp={lamp1} label="USE CATALOG" />
        <Door at={DOOR_SCHEMA} lamp={lamp2} label="USE SCHEMA" />
        <Walker stops={route(MAYA_AT, [ok1, ok2], T)}>
          <Maya badge={arrived && reads} />
        </Walker>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { useCatalog, useSchema, ok1, ok2 } = useDoors();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  // Reset wipes the step's slice, so set the doors after it.
  const restart = (patch: { useCatalog?: boolean; useSchema?: boolean } = {}) => {
    const next = { useCatalog, useSchema, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ useCatalog: true, useSchema: false });
    schedule(() => restart({ useCatalog: true, useSchema: true }), T.end + 1500);
  };
  return (
    <>
      <MiniOverlay label="Doors open" value={`${(ok1 ? 1 : 0) + (ok2 ? 1 : 0)} of 2`} />
      <ControlsOverlay>
        <Switch label="Grant USE CATALOG" checked={useCatalog} onChange={(v) => restart({ useCatalog: v })} />
        <Switch label="Grant USE SCHEMA" checked={useSchema} onChange={(v) => restart({ useSchema: v })} />
        <ControlButton onClick={() => restart()}>Send Maya in</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { useCatalog, useSchema, blocked, ok1, ok2, reads } = useDoors();
  const facts: Fact[] = [
    { id: "held", label: "Privileges the group holds", value: 1 + (useCatalog ? 1 : 0) + (useSchema ? 1 : 0), sub: "SELECT is always one of them" },
    { id: "needed", label: "Needed to read one table", value: 3, sub: "USE CATALOG · USE SCHEMA · SELECT" },
    { id: "result", label: "Maya reads the table", value: reads ? "Yes" : "No", sub: reads ? "all three privileges held" : `stopped at ${blocked}`, better: reads ? undefined : "lower" },
    { id: "doors", label: "Doors passed", value: `${(ok1 ? 1 : 0) + (ok2 ? 1 : 0)} of 2`, sub: "USE CATALOG, then USE SCHEMA" },
  ];
  const log = useTimedLog("s3", [
    { at: T.go, line: `● Maya walks in to read ${TABLE}` },
    { at: T.g1, line: ok1 ? "✓ USE CATALOG held: the door opens" : "✕ USE CATALOG missing: the door stays shut" },
    { at: ok1 ? T.g2 : undefined, line: ok2 ? "✓ USE SCHEMA held: the door opens" : "✕ USE SCHEMA missing: the door stays shut" },
    { at: ok2 ? T.table : undefined, line: "✓ SELECT held: Maya reads the table" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Doors",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "walk", label: "Walk", at: T.go },
      { id: "catalog", label: "USE CATALOG", at: T.g1 },
      { id: "schema", label: "USE SCHEMA", at: T.g2 },
      { id: "table", label: "Table", at: T.table },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["turnstile-gate", "id-card", "group-stack", "grant-badge", "catalog-building"]), context: [] },
  realNames: REAL_NAMES[3],
};
