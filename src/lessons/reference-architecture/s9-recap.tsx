"use client";

import { useEffect } from "react";
import { useGate, useSim } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { CAMPUS_SITES, COMPONENTS, type ComponentId } from "../campus-blueprint";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CORE, PLAIN, roof, VIEW } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCampus } from "./store";

/* Step 9 · Recap: every box earns its place: drop each job on the box that does it. */

const ST = VIEW.all;
const T = { recap: 800, end: 1500 } as const;

const JOB: Record<string, { label: string; hint: string; factory: [string, string]; technical: [string, string] }> = {
  adls: { label: "Holds the one copy of the data", hint: "Every table and file lives in the storage yard: it is the ground of the campus.", factory: ["STORAGE YARD", "ONE COPY OF THE DATA"], technical: ["ADLS Gen2", "tables and files"] },
  "access-connector": { label: "Reaches storage with no keys in code", hint: "The key box is the managed identity Unity Catalog uses to reach storage.", factory: ["KEY BOX", "NO KEYS IN CODE"], technical: ["Access connector", "managed identity"] },
  metastore: { label: "One directory of catalogs and tables", hint: "The campus directory lists every catalog, schema and table.", factory: ["CAMPUS DIRECTORY", "CATALOGS AND TABLES"], technical: ["Unity Catalog metastore", "one per region"] },
  "lakeflow-connect": { label: "Reads SQL Server changes directly", hint: "The supplier truck brings the SQL Server changes: look near the source.", factory: ["SUPPLIER TRUCK", "SQL SERVER CHANGES"], technical: ["Lakeflow Connect", "SQL Server connector"] },
  "auto-loader": { label: "Checks in each new file once", hint: "Files arrive at the receiving dock, which checks each one in once.", factory: ["RECEIVING DOCK", "EACH FILE ONCE"], technical: ["Auto Loader", "cloudFiles"] },
  "event-hubs": { label: "Carries the IoT events as a stream", hint: "Events ride the message rail from the IoT plant.", factory: ["MESSAGE RAIL", "A STREAM OF EVENTS"], technical: ["Azure Event Hubs", "Kafka endpoint"] },
  pipeline: { label: "Builds bronze to gold with quality rules", hint: "The self-building line stands in the middle of the storage yard.", factory: ["SELF-BUILDING LINE", "BRONZE TO GOLD"], technical: ["Declarative pipeline", "expectations · AUTO CDC"] },
  warehouse: { label: "Answers BI queries and adds clusters", hint: "The service counter answers the queries: look east of the line.", factory: ["SERVICE COUNTER", "ADDS CLERKS"], technical: ["Serverless SQL warehouse", "scales with load"] },
  powerbi: { label: "Shows the gold numbers", hint: "The report screen is at the east edge, beside the counter.", factory: ["REPORT SCREEN", "THE GOLD NUMBERS"], technical: ["Power BI", "Databricks connector"] },
  jobs: { label: "Runs the pipeline on time, with retries", hint: "The dispatch tower is the tall building in the north east.", factory: ["DISPATCH TOWER", "ON TIME, WITH RETRIES"], technical: ["Lakeflow Jobs", "schedule · retries"] },
  bundles: { label: "Ships the same definitions to every environment", hint: "The blueprint tube is beside the dispatch tower.", factory: ["BLUEPRINT TUBE", "SAME DEFINITIONS"], technical: ["Declarative Automation Bundle", "databricks.yml"] },
  governance: { label: "Checks grants and records lineage", hint: "The security office is the building in the north.", factory: ["SECURITY OFFICE", "GRANTS AND LINEAGE"], technical: ["Unity Catalog", "grants · lineage · audit"] },
  observability: { label: "Keeps the audit tape and cost meter", hint: "The records board prints the audit tape and the cost meter.", factory: ["RECORDS BOARD", "AUDIT AND COST"], technical: ["System tables", "access.audit · billing.usage"] },
};

const CHIPS: RecapChipRule[] = CORE.map((id) => ({ id, label: JOB[id].label, objectId: COMPONENTS[id].objectId, keepLabel: true, accepts: [id], hint: JOB[id].hint }));

const area = (id: ComponentId) => (CAMPUS_SITES[id].c1 - CAMPUS_SITES[id].c0) * (CAMPUS_SITES[id].r1 - CAMPUS_SITES[id].r0);
const TARGETS: DropTarget[] = [...CORE]
  .sort((a, b) => area(b) - area(a))
  .map((id) => ({ id, label: PLAIN[id], shape: { kind: "rect", rect: silhouette(ST, CAMPUS_SITES[id], id === "access-connector" || id === "metastore" || id === "observability" ? 12 : 3) } }));

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCampus.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useCampus((s) => s.placed);
  const picked = useCampus((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const last = placed[placed.length - 1] as ComponentId | undefined;
  const items: PlateItem[] = last ? [{ id: last, at: roof(last), dx: -60, dy: -50, ring: "var(--success-text)", factory: [...JOB[last].factory], technical: [...JOB[last].technical] }] : [];
  return (
    <>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCampus.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useCampus((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useCampus.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, c.id), 400 + i * 450));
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
  const placed = useCampus((s) => s.placed);
  const picked = useCampus((s) => s.picked);
  const hint = useCampus((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "boxes", label: "Boxes on the campus", value: `${CORE.length}`, sub: "each one answers a requirement of the brief" },
    { id: "zones", label: "Zones", value: "6", sub: "store, ingest, transform, serve, run, govern" },
    { id: "qlik", label: "Qlik Replicate", value: "Not in the campus", sub: "an illustrative scenario in front of Auto Loader" },
  ];
  const log = ["● Recap: the whole campus, built zone by zone", ...(placed.length === CHIPS.length ? ["✓ Every box earns its place · 9 of 9 steps"] : [])].map((line, i) => ({ id: `s9-${i}`, ...parseLog(line) }));
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      log={log}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCampus.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "The campus",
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
  legend: { focal: legendFromDictionary(["storage-yard", "supplier-truck", "spec-sheet", "service-counter", "dispatch-tower"]), context: [] },
  realNames: REAL_NAMES[9],
};
