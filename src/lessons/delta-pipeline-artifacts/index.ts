/**
 * Track 08 and 09.01 artifacts: real Spark Declarative Pipelines output (flow status events, failed-flow behaviour,
 * incremental updates) and real Delta Lake output (MERGE commit metrics, duplicate-source error, late-data merges,
 * change data feed, VACUUM errors), plus documented shapes (Databricks event log, SQL Server CDC, Debezium).
 * Each artifact has a `source` flag and a provenance note. See artifacts.ts for the API.
 */
export * from "./artifacts";
