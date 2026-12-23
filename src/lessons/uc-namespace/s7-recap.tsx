"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BUILDINGS, DATABASE, DIRECTORY_BOARD, OFFICES, ZONES } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { DirectoryTree } from "./parts";
import { useUc } from "./store";
import { ALL_CATALOGS, BOARD_C, boardRect, officeMid, pointOfName, roomPoly, signRect, ST, stripPoly } from "./world";

/* Step 7 · Recap: drop each idea on the part of the campus it describes. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "board", label: "One metastore per region", objectId: "campus-directory", keepLabel: true, accepts: ["board"], hint: "The metastore is the directory board: one for the whole region." },
  { id: "office", label: "Workspaces attach to it", objectId: "workspace-office", keepLabel: true, accepts: ["prod", "dev"], hint: "A workspace is an office, wired to the directory by a cable." },
  { id: "catalog", label: "A catalog is a building", objectId: "catalog-building", keepLabel: true, accepts: ["contoso", "contoso_dev", "erp", "contosoBody", "devBody", "erpBody"], hint: "A catalog is a building: the top level of a name." },
  { id: "schema", label: "A schema is a floor", objectId: "schema-floor", keepLabel: true, accepts: ["f0", "f1", "f2", "f3"], hint: "A schema is a floor inside a catalog building." },
  { id: "object", label: "An object is a room", objectId: "table-bay", keepLabel: true, accepts: ["r_orders", "r_customers", "r_revenue", "r_view", "r_model", "r_volume"], hint: "Tables, views, volumes, functions and models are rooms on a floor." },
  { id: "binding", label: "A binding hides a catalog", objectId: "workspace-office", keepLabel: true, accepts: ["contoso_dev", "devBody"], hint: "A binding hides a catalog from a workspace: look for the faded building with the dashed outline." },
  { id: "foreign", label: "A foreign catalog is queried in place", objectId: "foreign-building", keepLabel: true, accepts: ["erp", "erpBody", "db"], hint: "A foreign catalog is the dashed building bridged to the outside database." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { board: "board", office: "prod", catalog: "contoso", schema: "f1", object: "r_orders", binding: "contoso_dev", foreign: "erp" };

const GOLD = 2;
const room = (i: number, k: number): DropTarget["shape"] => ({ kind: "poly", points: roomPoly(ST, "contoso", i, k) });
const TARGETS: DropTarget[] = [
  { id: "board", label: "The directory board", shape: { kind: "rect", rect: boardRect(ST) } },
  { id: "prod", label: "The prod office", shape: { kind: "rect", rect: silhouette(ST, OFFICES.prod) } },
  { id: "dev", label: "The dev office", shape: { kind: "rect", rect: silhouette(ST, OFFICES.dev) } },
  { id: "contosoBody", label: "The contoso building", shape: { kind: "rect", rect: silhouette(ST, BUILDINGS.contoso) } },
  { id: "devBody", label: "The contoso_dev building", shape: { kind: "rect", rect: silhouette(ST, BUILDINGS.contoso_dev) } },
  { id: "erpBody", label: "The erp_sqlserver building", shape: { kind: "rect", rect: silhouette(ST, BUILDINGS.erp_sqlserver) } },
  { id: "db", label: "The off-campus database", shape: { kind: "rect", rect: silhouette(ST, DATABASE) } },
  ...[0, 1, 2, 3].map((i): DropTarget => ({ id: `f${i}`, label: `Floor ${["bronze", "silver", "gold", "hr"][i]} of contoso`, shape: { kind: "poly", points: stripPoly(ST, "contoso", i) } })),
  { id: "r_orders", label: "The room contoso.silver.orders", shape: room(1, 0) },
  { id: "r_customers", label: "The room contoso.silver.customers", shape: room(1, 1) },
  { id: "r_revenue", label: "The room contoso.gold.revenue", shape: room(GOLD, 0) },
  { id: "r_view", label: "The view contoso.gold.v_revenue_daily", shape: room(GOLD, 2) },
  { id: "r_model", label: "The model contoso.gold.revenue_forecast", shape: room(GOLD, 3) },
  { id: "r_volume", label: "The volume contoso.bronze.landing", shape: room(0, 2) },
  { id: "contoso", label: "The contoso sign", shape: { kind: "rect", rect: signRect(ST, "contoso") } },
  { id: "contoso_dev", label: "The contoso_dev sign", shape: { kind: "rect", rect: signRect(ST, "contoso_dev") } },
  { id: "erp", label: "The erp_sqlserver sign", shape: { kind: "rect", rect: signRect(ST, "erp_sqlserver") } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  const at = (parts: string[], lift = 0): [number, number, number] => {
    const p = pointOfName(parts) ?? [0, 0, 0];
    return [p[0], p[1], p[2] + lift];
  };
  switch (id) {
    case "board":
      return { id, at: [BOARD_C, DIRECTORY_BOARD.r1 + 0.5, 0], dx: -60, dy: 62, ring, factory: ["THE METASTORE", "ONE PER REGION"], technical: ["Metastore", "one per region"] };
    case "office":
      return { id, at: [officeMid("prod"), OFFICES.prod.r1, 0.3], dx: -60, dy: 84, ring, factory: ["WORKSPACE OFFICE", "ATTACHED TO THE DIRECTORY"], technical: ["Workspace", "attached to the metastore"] };
    case "catalog":
      return { id, at: at(["contoso"]), dx: 30, dy: -36, ring, factory: ["CATALOG BUILDING"], technical: ["Catalog", "level 1 of the name"] };
    case "schema":
      return { id, at: at(["contoso", "silver"]), dx: -60, dy: -126, ring, factory: ["SCHEMA FLOOR"], technical: ["Schema", "level 2 of the name"] };
    case "object":
      return { id, at: at(["contoso", "silver", "orders"]), dx: -100, dy: 74, ring, factory: ["ROOM"], technical: ["Object", "table, view, volume, function or model"] };
    case "binding":
      return { id, at: at(["contoso_dev"]), dx: 30, dy: -30, ring, factory: ["BOUND TO DEV ONLY"], technical: ["Workspace-catalog binding", "contoso_dev: dev only"] };
    default:
      return { id, at: at(["erp_sqlserver"]), dx: 24, dy: -34, ring, factory: ["FOREIGN CATALOG"], technical: ["Foreign catalog", "queried in place"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useUc.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useUc((s) => s.placed);
  const picked = useUc((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map(named);
  return (
    <>
      <World>
        <DirectoryTree catalogs={ALL_CATALOGS} />
        <CheckRing f={ZONES.directory} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useUc.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useUc((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useUc.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useUc((s) => s.placed);
  const picked = useUc((s) => s.picked);
  const hint = useUc((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "directory", label: "The directory", value: "One metastore per region", sub: "shared by every attached workspace" },
    { id: "name", label: "A name has", value: "Three levels", sub: "catalog.schema.object" },
    { id: "reach", label: "Who sees what", value: "Bindings decide", sub: "open to all workspaces by default" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useUc.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Recap",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["campus-directory", "workspace-office", "catalog-building", "schema-floor", "table-bay", "foreign-building", "check-ring"]), context: [] },
  realNames: REAL_NAMES[7],
};
