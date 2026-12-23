import type { Station } from "@/sim/iso";
import {
  BRIEF,
  BUILD_ORDER,
  CAMPUS_SITES,
  COMPONENTS,
  DEPENDENCIES,
  STATIONS,
  ZONES,
  removeComponent,
  siteLabelAt,
  viewOf,
  type ComponentId,
  type Impact,
  type RequirementId,
  type SiteId,
} from "../campus-blueprint";

/*
 * Lesson 13.04 · Reference Architecture: the lesson's own data. Components, sites, the dependency graph and `removeComponent` come from the kit
 * (../campus-blueprint/estate.ts); this file adds the camera views, the on-screen names and the Predict's answer, derived from `removeComponent`.
 */

/** The core components, in build order (the optional Qlik scenario is not part of the default campus). */
export const CORE: readonly ComponentId[] = BUILD_ORDER.filter((id) => !COMPONENTS[id].optional);
export const CORE_COUNT = CORE.length;

/** Everything the campus has before step n starts (the components of the steps before it). */
export const before = (n: number): ComponentId[] => (n >= 8 ? [...CORE] : CORE.filter((id) => COMPONENTS[id].step < n));

/** Plain names for panel copy and chips. */
export const PLAIN: Record<ComponentId, string> = {
  adls: "ADLS storage",
  "access-connector": "Access connector",
  metastore: "Unity Catalog metastore",
  "lakeflow-connect": "Lakeflow Connect",
  "qlik-replicate": "Qlik Replicate (illustrative)",
  "auto-loader": "Auto Loader",
  "event-hubs": "Event Hubs",
  pipeline: "Declarative pipeline",
  warehouse: "SQL warehouse",
  powerbi: "Power BI",
  jobs: "Lakeflow Jobs",
  bundles: "Bundle",
  governance: "Grants and lineage",
  observability: "System tables",
};

/** The components a component needs before it can be built: its hard edges that are not alternatives. */
export const needsOf = (id: ComponentId): ComponentId[] => DEPENDENCIES.filter((d) => d.from === id && d.strength === "hard" && !d.group).map((d) => d.to);

/* -- Camera views: each Mechanism step frames its zone of the lot --------------------------------- */

const zone = (u0: number, u1: number, v0: number, v1: number, up: number): Station =>
  viewOf({ c0: ZONES.empty.c0 + u0, c1: ZONES.empty.c0 + u1, r0: ZONES.empty.r0 + v0, r1: ZONES.empty.r0 + v1, h: 0 }, up);

export const VIEW = {
  all: STATIONS.campus,
  store: zone(11, 33, 0, 29, 150),
  ingest: zone(0, 20, 3, 27, 130),
  transform: zone(12, 32, 8, 20, 130),
  serve: zone(24, 48, 8, 20, 130),
  run: zone(30, 48, 0, 12, 210),
  govern: zone(12, 34, 0, 9, 150),
} as const;

/** The roof of a site as a world point (c, r, h), for plates. */
export const roof = (id: SiteId): readonly [number, number, number] => siteLabelAt(id);

/** The middle of a pipeline bay (bronze, silver, gold), at the top of the bay. */
export const pipeBay = (layer: "bronze" | "silver" | "gold"): readonly [number, number, number] => {
  const f = CAMPUS_SITES.pipeline;
  const u = { bronze: 0.4, silver: 5.4, gold: 10.4 }[layer];
  return [f.c0 + u + 1.6, f.r0 + 2.3, 0.9];
};

/* -- Step 1: the brief ------------------------------------------------------------------------------ */

export interface Journey {
  id: RequirementId;
  /** Where it starts (an off-campus source) and the planned sites it has to reach. */
  from: SiteId | null;
  to: SiteId[];
  startText: [string, string];
  endText: [string, string];
}

/** For each requirement of the brief, where it starts and where it ends on the empty lot. */
export const JOURNEYS: readonly Journey[] = [
  { id: "sql-cdc", from: "sql-server", to: ["pipeline"], startText: ["SQL SERVER", "ORDERS CHANGE HERE"], endText: ["SILVER AND GOLD", "THE CHANGES MUST REACH HERE"] },
  { id: "iot-events", from: "iot-plant", to: ["pipeline"], startText: ["IOT PLANT · ILLUSTRATIVE", "SENSORS PUBLISH EVENTS"], endText: ["BRONZE", "THE STREAM MUST REACH HERE"] },
  { id: "power-bi", from: null, to: ["powerbi"], startText: ["", ""], endText: ["POWER BI", "READS THE GOLD NUMBERS"] },
  { id: "ready-by-8", from: null, to: ["jobs"], startText: ["", ""], endText: ["SCHEDULE", "GOLD READY BEFORE 8 A.M."] },
  { id: "auditors", from: null, to: ["governance", "observability"], startText: ["", ""], endText: ["WHO READ WHAT", "AND WHAT IT COSTS"] },
];

export const REQ_LABEL: Record<RequirementId, string> = Object.fromEntries(BRIEF.map((b) => [b.id, b.label])) as Record<RequirementId, string>;

/* -- Step 8: remove one component -------------------------------------------------------------------- */

/** The Predict's component: removed from the finished campus. */
export const PREDICT_REMOVED: ComponentId = "access-connector";
/** The four options, as components; the right one is read from `removeComponent`, not written here. */
export const PREDICT_OPTIONS: readonly ComponentId[] = ["auto-loader", "metastore", "warehouse", "jobs"];
export const PREDICT_LABELS = ["Auto Loader", "The metastore (the campus directory)", "The SQL warehouse", "Lakeflow Jobs"];
const PREDICT_REMOVAL = removeComponent(PREDICT_REMOVED);
export const PREDICT_CORRECT = String(Math.max(0, PREDICT_OPTIONS.indexOf(PREDICT_REMOVAL.breaksFirst[0]?.id ?? "metastore")));

const list = (ids: readonly ComponentId[]): string => {
  const names = ids.map((id) => PLAIN[id]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "nothing");
};

/** The reveal text of the Predict, written from `removeComponent(PREDICT_REMOVED)`. */
export const predictReveal = (): string => {
  const r = PREDICT_REMOVAL;
  const first = r.breaksFirst[0];
  const later = r.breaksLater.map((i) => i.id);
  const label = `Option ${Number(PREDICT_CORRECT) + 1}`;
  return `${label}. ${first ? `${PLAIN[first.id]} stops first. ${first.why}.` : ""} ${later.length ? `Then ${list(later)} stop, because they depend on it.` : ""} ${list(r.keepsWorking)} keep working: nothing they need is gone. ${r.affected.length} of ${BRIEF.length} requirements of the brief no longer hold.`.replace(/\s+/g, " ").trim();
};

export interface Spread {
  removed: ComponentId;
  /** Impacts visible at this stage, nearest first. */
  shown: Impact[];
  broken: ComponentId[];
  degraded: ComponentId[];
}

/** What is visibly lost at a stage: stage 1 shows only the removed component, stage k shows impacts up to distance k - 1, stage 9 shows them all. */
export function spreadAt(removed: ComponentId, stage: number): Spread {
  const r = removeComponent(removed);
  const all = [...r.breaksFirst, ...r.breaksLater];
  const shown = stage >= 9 ? all : all.filter((i) => i.distance <= stage - 1);
  return { removed, shown, broken: shown.filter((i) => i.state === "broken").map((i) => i.id), degraded: shown.filter((i) => i.state !== "broken").map((i) => i.id) };
}

export const STATE_WORD: Record<Impact["state"], string> = { broken: "stops", partial: "loses one input", degraded: "works, loses something" };

/* -- Lesson links ------------------------------------------------------------------------------------ */

export interface LessonLink {
  slug: string;
  id: string;
  title: string;
}

export const LINKS: Record<2 | 3 | 4 | 5 | 6 | 7, LessonLink[]> = {
  2: [
    { slug: "uc-namespace", id: "05.01", title: "Metastore and the three-level namespace" },
    { slug: "external-locations", id: "05.04", title: "External locations and volumes" },
  ],
  3: [
    { slug: "ingestion-patterns", id: "07.01", title: "Ingestion patterns" },
    { slug: "auto-loader", id: "07.02", title: "Auto Loader: finding new files" },
    { slug: "streaming-model", id: "06.01", title: "Unbounded tables and micro-batches" },
  ],
  4: [
    { slug: "declarative-pipelines", id: "09.01", title: "Declarative pipelines" },
    { slug: "expectations", id: "09.03", title: "Expectations: quality gates" },
    { slug: "auto-cdc", id: "09.04", title: "AUTO CDC: declarative CDC" },
  ],
  5: [
    { slug: "st-vs-mv", id: "09.02", title: "Streaming tables vs materialized views" },
    { slug: "warehouse-anatomy", id: "12.01", title: "Anatomy of a SQL warehouse" },
    { slug: "bi-serving", id: "12.04", title: "Serving BI dashboards" },
  ],
  6: [
    { slug: "jobs-dag", id: "10.01", title: "Jobs, tasks and the DAG" },
    { slug: "environments", id: "13.02", title: "Environments and jobs-as-code" },
  ],
  7: [
    { slug: "privileges", id: "05.03", title: "Privileges, ownership and inheritance" },
    { slug: "lineage-audit", id: "05.06", title: "Lineage and audit trails" },
    { slug: "incident-drill", id: "14.05", title: "Capstone: 2 a.m. incident drill" },
  ],
};
