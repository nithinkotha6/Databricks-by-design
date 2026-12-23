import type { MapPick } from "../mapstep";
import { at, D, S } from "../migration/world";

/*
 * Where each Synapse concept sits in the Synapse campus, and its counterpart in the lakehouse
 * (world points: c, r, h). Concept ids come from docs/synapse-map.md.
 */

const syn = {
  pool: at("synapse", 6.1, 2.1, S.pool.h),
  spark: at("synapse", 1.9, 6.5, 1.1),
  lane: at("synapse", 4.0, 4.85, 0.1),
  door: at("synapse", 6.1, 3.75, 0.1),
  queue: at("synapse", 7.15, 5.0, 1.1),
  yard: at("synapse", 2.1, 2.2, 0.4),
  gates: at("synapse", 4.2, 4.85, 1.2),
  crates: at("synapse", 2.6, 1.6, 0.8),
};
const dbx = {
  counter: at("databricks", 6.95, 3.7, D.counter.h),
  compute: at("databricks", 2.8, 6.4, 1.1),
  tower: at("databricks", 0.6, 0.9, D.tower.h),
  office: at("databricks", 7.0, 1.3, D.office.h),
  yard: at("databricks", 3.8, 2.2, 0.4),
  ledger: at("databricks", 0.7, 3.05, D.ledger.h),
  gate: at("databricks", 3.8, 4.0, 1.3),
};

export const SQL_PICKS: MapPick[] = [
  { id: "dedicated-sql-pool", label: "Pool", from: syn.pool, fromPlate: { factory: "SEALED WAREHOUSE", technical: ["Dedicated SQL pool", "every layer, ETL and Power BI"] }, to: dbx.counter, toPlate: { factory: "SERVICE COUNTER", technical: ["SQL warehouse + job compute", "per-workload compute; no data held"] } },
  { id: "dwu-ceiling", label: "Max", from: syn.pool, fromPlate: { factory: "30,000 DWU MAX", technical: ["DW30000c", "no larger size for the 4–8 a.m. peak"] }, to: dbx.counter, toPlate: { factory: "WAREHOUSE SIZE + CLUSTERS", technical: ["Size and max clusters", "bounded by your quota, set by you"] } },
  { id: "workload-management", label: "Slots", from: syn.pool, fromPlate: { factory: "RESOURCE CLASSES", technical: ["Slots and workload groups", "divide the same pool"] }, to: dbx.counter, toPlate: { factory: "OWN COMPUTE", technical: ["One warehouse per workload", "queue, then add clusters"] } },
  { id: "views", label: "Views", from: syn.pool, fromPlate: { factory: "VIEW OVER GOLD", technical: ["Dedicated pool view", "runs on the same pool as ETL"] }, to: dbx.counter, toPlate: { factory: "VIEW FRAME", technical: ["View in Unity Catalog", "runs on a SQL warehouse"] } },
  { id: "power-bi", label: "BI", from: syn.queue, fromPlate: { factory: "POWER BI USERS", technical: ["Power BI on the pool", "queries Views; competes with ETL"] }, to: dbx.counter, toPlate: { factory: "REPORT SCREEN", technical: ["Power BI on a SQL warehouse", "adds clusters as users arrive"] } },
];

export const SPARK_PICKS: MapPick[] = [
  { id: "spark-pools", label: "Spark pool", from: syn.spark, fromPlate: { factory: "SPARK POOL", technical: ["Apache Spark pool", "notebooks pull APIs and datasets"] }, to: dbx.compute, toPlate: { factory: "COMPUTE", technical: ["Databricks compute", "its own per job"] } },
  { id: "tables", label: "Tables", from: syn.pool, fromPlate: { factory: "DISTRIBUTED TABLE", technical: ["Dedicated pool table", "60 distributions, columnstore"] }, to: dbx.yard, toPlate: { factory: "DELTA TABLE", technical: ["Delta table in ADLS", "Parquet + _delta_log"] } },
  { id: "data-movement", label: "Movement", from: syn.pool, fromPlate: { factory: "DATA MOVEMENT", technical: ["ShuffleMove / BroadcastMove", "pool query plan operators"] }, to: dbx.compute, toPlate: { factory: "EXCHANGE", technical: ["Shuffle / broadcast exchange", "Spark query plan"] } },
];

export const FLOW_PICKS: MapPick[] = [
  { id: "synapse-pipelines", label: "Pipelines", from: syn.lane, fromPlate: { factory: "SYNAPSE ETL", technical: ["Synapse pipelines", "copy · SQL scripts · procedures"] }, to: dbx.tower, toPlate: { factory: "DISPATCH TOWER", technical: ["Lakeflow Jobs", "orchestration only"] } },
  { id: "triggers", label: "Triggers", from: syn.lane, fromPlate: { factory: "TRIGGER", technical: ["Schedule · tumbling · event", "pipeline triggers"] }, to: dbx.tower, toPlate: { factory: "JOB TRIGGER", technical: ["Cron · file · table update", "no tumbling window"] } },
  { id: "ingestion", label: "Ingest", from: syn.door, fromPlate: { factory: "LOADING DOOR", technical: ["Qlik Replicate · API loads", "written into Replica/Bronze"] }, to: dbx.yard, toPlate: { factory: "AUTO LOADER", technical: ["Auto Loader · COPY INTO", "incremental, idempotent"] } },
  { id: "integration-runtime", label: "IR", from: syn.lane, fromPlate: { factory: "INTEGRATION RUNTIME", technical: ["Azure / self-hosted IR", "where a pipeline runs"] } },
];

export const GOV_PICKS: MapPick[] = [
  { id: "adls", label: "ADLS", from: syn.yard, fromPlate: { factory: "ADLS YARD", technical: ["Primary ADLS account", "linked service + ACLs"] }, to: dbx.yard, toPlate: { factory: "STORAGE YARD", technical: ["ADLS + external location", "your own account"] } },
  { id: "security", label: "Access", from: syn.gates, fromPlate: { factory: "THREE GATES", technical: ["Synapse RBAC · SQL · ACL", "three places to grant"] }, to: dbx.gate, toPlate: { factory: "ONE TABLE GATE", technical: ["Unity Catalog", "table check · storage RBAC stays"] } },
  { id: "row-column-security", label: "RLS", from: syn.pool, fromPlate: { factory: "SECURITY POLICY", technical: ["Row-level security", "plus dynamic data masking"] }, to: dbx.office, toPlate: { factory: "SECURITY OFFICE", technical: ["Row filter + column mask", "functions on the table"] } },
  { id: "workspace", label: "Workspace", from: syn.lane, fromPlate: { factory: "SYNAPSE WORKSPACE", technical: ["Pools, pipelines, metadata", "bound to one ADLS"] }, to: dbx.office, toPlate: { factory: "WORKSPACE + CATALOG", technical: ["Workspace + Unity Catalog", "metadata lives in the metastore"] } },
];
