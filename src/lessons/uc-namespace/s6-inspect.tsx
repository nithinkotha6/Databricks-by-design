"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CATALOGS, WORKSPACES, type WorkspaceId } from "../security-office";
import { boundCatalogs, InfoPanel, rowCount, type InfoView } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { useUc } from "./store";
import { pointOfName, ST_INSPECT } from "./world";

/* Step 6 · Inspect: `system.information_schema` answers for the office that asks; a picked row lights its building, floor or room. */

const T = { end: 1800, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const VIEWS: InfoView[] = ["catalogs", "schemata", "tables"];

function Scene() {
  const viewer = useUc((s) => s.viewer);
  const sel = useUc((s) => s.sel);
  const ws = WORKSPACES[viewer];
  const first = boundCatalogs(viewer)[0]?.name ?? "contoso";
  const items: PlateItem[] = [
    { id: "ask", at: pointOfName([first]) ?? [0, 0, 0], dx: 70, dy: 22, factory: [`THE ${viewer.toUpperCase()} OFFICE ASKS`, "ONLY ITS BUILDINGS ANSWER"], technical: ["system.information_schema.catalogs", `only catalogs bound to ${ws.name}`] },
  ];
  const at = sel ? pointOfName(sel.split(".")) : null;
  if (sel && at) items.push({ id: "sel", at, dx: -170, dy: -4, ring: "var(--gov-base)", factory: ["THE ROW YOU PICKED"], technical: [sel] });
  return <AnchoredPlates station={ST_INSPECT} items={items} />;
}

function Overlays() {
  const viewer = useUc((s) => s.viewer);
  const sel = useUc((s) => s.sel);
  const set = useUc((s) => s.set);
  const schedule = useSchedule();
  const pickViewer = (v: WorkspaceId) => set({ viewer: v, sel: null });
  const showMe = () => {
    set({ viewer: "prod", sel: null });
    open();
    schedule(() => set({ sel: "contoso" }), 900);
    schedule(() => set({ viewer: "dev", sel: null }), 2600);
    schedule(() => set({ sel: "contoso_dev" }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Catalogs returned" value={`${boundCatalogs(viewer).length} of ${CATALOGS.length}`} />
      <ControlsOverlay>
        <ControlSegmented<WorkspaceId>
          label="Run from"
          value={viewer}
          onChange={pickViewer}
          options={[
            { value: "prod", label: "Prod office" },
            { value: "dev", label: "Dev office" },
          ]}
        />
        <ControlButton onClick={open}>Open the query</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="information_schema"
        tabs={VIEWS.map((view) => ({
          id: view,
          label: view,
          content: <InfoPanel view={view} viewer={viewer} sel={sel} onViewer={pickViewer} onSelect={(s) => set({ sel: s })} />,
        }))}
      />
    </>
  );
}

function Panel() {
  const viewer = useUc((s) => s.viewer);
  const ws = WORKSPACES[viewer];
  const nCat = boundCatalogs(viewer).length;
  const facts: Fact[] = [
    { id: "from", label: "Run from", value: ws.name, sub: `the ${viewer} office` },
    { id: "cats", label: "Catalogs returned", value: `${nCat} of ${CATALOGS.length}`, sub: "only those bound to this workspace" },
    { id: "tables", label: "Rows in tables", value: rowCount("tables", viewer), sub: "tables and views, placeholders" },
    { id: "grant", label: "Extra SELECT needed", value: "None", sub: "results follow your privileges" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● Queried system.information_schema from the ${viewer} office` },
    { at: 500, line: `● ${nCat} of ${CATALOGS.length} catalogs are bound to this workspace` },
    { at: T.inspect, line: "✓ The directory describes itself, row by row" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the query" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST_INSPECT,
  zone: "Information",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "query", label: "Query", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["campus-directory", "catalog-building", "schema-floor", "table-bay"]), context: [] },
  realNames: REAL_NAMES[6],
};
