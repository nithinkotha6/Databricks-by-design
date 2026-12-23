"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import {
  BOARD_STATION,
  coveredCount,
  DOORS,
  FIN_AT,
  floodSpecs,
  grant,
  GROUP,
  LEVEL_ON,
  NEW_ROOM,
  NEW_TABLE,
  READABLE,
  ROOMS,
  roomBadgeAt,
  type Level,
} from "./model";
import { Flood, FinanceGroup } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 2 · Mechanism: a grant on a container floods down to every current and future object. */

const ST = BOARD_STATION;
const T = { grant: 500, flood: 1100, end: 1800 } as const;

function useGrants() {
  const level = usePriv((s) => s.level);
  const newTable = usePriv((s) => s.newTable);
  const grants = [...DOORS, grant("SELECT", LEVEL_ON[level])];
  const total = READABLE.length + (newTable ? 1 : 0);
  return { level, newTable, grants, covered: coveredCount(grants, newTable), total, newCovered: newTable ? coveredCount(grants, true) > coveredCount(grants, false) : null };
}

function Scene() {
  const { level, newTable, grants, newCovered } = useGrants();
  const [nc, nr, nz] = roomBadgeAt(NEW_ROOM);
  const items: PlateItem[] = [
    { id: "group", at: [FIN_AT[0], FIN_AT[1], 0.9], dx: -50, dy: -46, factory: ["GROUP STACK"], technical: ["Group", GROUP] },
    ...(newTable
      ? [{ id: "new", at: [nc, nr, nz] as const, dx: -230, dy: 18, ring: newCovered ? "var(--success-text)" : "var(--warning-text)", factory: [newCovered ? "NEW TABLE: COVERED" : "NEW TABLE: NOT COVERED"], technical: [newCovered ? "New table: covered" : "New table: no grant", `${NEW_TABLE} (illustrative)`] }]
      : []),
  ];
  return (
    <>
      <World>
        <FinanceGroup badges={[{ privilege: "SELECT", on: LEVEL_ON[level] }]} />
        <Flood specs={floodSpecs(grants, newTable)} run={level === "table" ? 0 : level === "schema" ? 1 : 2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { level, newTable, covered, total } = useGrants();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ level: "table", newTable: false });
    schedule(() => set({ level: "schema" }), 1400);
    schedule(() => set({ level: "catalog" }), 2800);
    schedule(() => set({ newTable: true }), 4200);
  };
  return (
    <>
      <MiniOverlay label="Covered by one grant" value={`${covered} of ${total} tables and views`} />
      <ControlsOverlay>
        <ControlSegmented<Level>
          label="Grant SELECT on"
          value={level}
          onChange={(v) => set({ level: v })}
          options={[
            { value: "table", label: "Table" },
            { value: "schema", label: "Schema" },
            { value: "catalog", label: "Catalog" },
          ]}
        />
        <ControlButton onClick={() => set({ newTable: true })} disabled={newTable}>
          Add a table
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { level, newTable, covered, total, newCovered } = useGrants();
  const left = ROOMS.length - READABLE.length;
  const facts: Fact[] = [
    { id: "rows", label: "Grant rows written", value: 1, sub: `SELECT on ${LEVEL_ON[level]}` },
    { id: "covered", label: "Tables and views covered", value: `${covered} of ${total}`, sub: "by that one grant" },
    { id: "new", label: "A table added later", value: newCovered === null ? "None yet" : newCovered ? "Covered at once" : "Not covered", sub: newTable ? `${NEW_TABLE}, illustrative` : "press Add a table" },
    { id: "left", label: "Objects SELECT leaves out", value: left, sub: "a volume, two functions and a model" },
  ];
  const extra = [
    learnerEvent("lvl", "info", `SELECT granted on ${LEVEL_ON[level]}: ${covered} of ${READABLE.length} tables and views covered`),
    ...(newTable ? [learnerEvent("new", newCovered ? "success" : "warning", newCovered ? "New table: covered by the same grant" : "New table: not covered, it sits outside the grant")] : []),
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[T.grant, T.flood, T.end]} extra={extra} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Inheritance",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "grant", label: "Grant", at: T.grant },
      { id: "flood", label: "Flood", at: T.flood },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["grant-badge", "catalog-building", "schema-floor", "table-bay", "group-stack"]), context: [] },
  realNames: REAL_NAMES[2],
};
