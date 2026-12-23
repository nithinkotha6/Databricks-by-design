/**
 * Track 14 artifacts: real Delta Lake / Spark output (Spark UI REST API replica data, memory failures and spill, write conflicts,
 * schema mismatches and broken stream sources). Each artifact has a `source` flag and a provenance note. See artifacts.ts for the API.
 */
export * from "./artifacts";
