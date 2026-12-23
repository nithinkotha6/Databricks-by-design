/**
 * Track 11 artifacts: real Delta Lake / Spark output (small-file OPTIMIZE commits, per-file statistics and files read,
 * layouts and liquid clustering, per-task skew numbers from the Spark UI REST API) plus documented Databricks-only shapes
 * (predictive optimization, CLUSTER BY AUTO). Each artifact has a `source` flag and a provenance note. See artifacts.ts for the API.
 */
export * from "./artifacts";
