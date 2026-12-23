"use client";

import { useEffect, useState } from "react";
import type { LessonModule } from "./types";

/**
 * Lesson modules by slug. A lesson without a module runs in the bare frame (ground, steps,
 * views, progress); a lesson with one gets its simulation. Modules load on demand, so the
 * simulation code of one lesson never ships with another.
 */
const LOADERS: Record<string, () => Promise<LessonModule>> = {
  "factory-tour": () => import("./factory-tour").then((m) => m.default),
  lakehouse: () => import("./lakehouse").then((m) => m.default),
  "control-compute-plane": () => import("./control-compute-plane").then((m) => m.default),
  medallion: () => import("./medallion").then((m) => m.default),
  "why-moving": () => import("./why-moving").then((m) => m.default),
  "synapse-vs-databricks": () => import("./synapse-vs-databricks").then((m) => m.default),
  parquet: () => import("./parquet").then((m) => m.default),
  "delta-log": () => import("./delta-log").then((m) => m.default),
  "delta-concurrency": () => import("./delta-concurrency").then((m) => m.default),
  "time-travel-vacuum": () => import("./time-travel-vacuum").then((m) => m.default),
  "delta-dml": () => import("./delta-dml").then((m) => m.default),
  "auto-loader": () => import("./auto-loader").then((m) => m.default),
  "driver-executors": () => import("./driver-executors").then((m) => m.default),
  shuffle: () => import("./shuffle").then((m) => m.default),
  partitions: () => import("./partitions").then((m) => m.default),
  "jobs-stages-tasks": () => import("./jobs-stages-tasks").then((m) => m.default),
  joins: () => import("./joins").then((m) => m.default),
  "catalyst-rules": () => import("./catalyst-rules").then((m) => m.default),
  "query-lifecycle": () => import("./query-lifecycle").then((m) => m.default),
  photon: () => import("./photon").then((m) => m.default),
  "streaming-model": () => import("./streaming-model").then((m) => m.default),
  "uc-namespace": () => import("./uc-namespace").then((m) => m.default),
  aqe: () => import("./aqe").then((m) => m.default),
  "access-check": () => import("./access-check").then((m) => m.default),
  privileges: () => import("./privileges").then((m) => m.default),
  "external-locations": () => import("./external-locations").then((m) => m.default),
  "row-column-security": () => import("./row-column-security").then((m) => m.default),
  "lineage-audit": () => import("./lineage-audit").then((m) => m.default),
  "schema-drift": () => import("./schema-drift").then((m) => m.default),
  "ingestion-patterns": () => import("./ingestion-patterns").then((m) => m.default),
  watermarks: () => import("./watermarks").then((m) => m.default),
  "streaming-checkpoints": () => import("./streaming-checkpoints").then((m) => m.default),
  "st-vs-mv": () => import("./st-vs-mv").then((m) => m.default),
  "change-data-feed": () => import("./change-data-feed").then((m) => m.default),
  expectations: () => import("./expectations").then((m) => m.default),
  "cdc-basics": () => import("./cdc-basics").then((m) => m.default),
  scd: () => import("./scd").then((m) => m.default),
  "declarative-pipelines": () => import("./declarative-pipelines").then((m) => m.default),
  "auto-cdc": () => import("./auto-cdc").then((m) => m.default),
  "merge-upserts": () => import("./merge-upserts").then((m) => m.default),
  "data-skew": () => import("./data-skew").then((m) => m.default),
  "repair-runs": () => import("./repair-runs").then((m) => m.default),
  "incident-drill": () => import("./incident-drill").then((m) => m.default),
  "jobs-dag": () => import("./jobs-dag").then((m) => m.default),
  "small-files": () => import("./small-files").then((m) => m.default),
  "job-compute": () => import("./job-compute").then((m) => m.default),
  "job-triggers": () => import("./job-triggers").then((m) => m.default),
  "data-layout": () => import("./data-layout").then((m) => m.default),
  "data-skipping": () => import("./data-skipping").then((m) => m.default),
  environments: () => import("./environments").then((m) => m.default),
  "delta-sharing": () => import("./delta-sharing").then((m) => m.default),
  "spark-ui": () => import("./spark-ui").then((m) => m.default),
  "slow-query-triage": () => import("./slow-query-triage").then((m) => m.default),
  "reference-architecture": () => import("./reference-architecture").then((m) => m.default),
  "warehouse-anatomy": () => import("./warehouse-anatomy").then((m) => m.default),
  "warehouse-scaling": () => import("./warehouse-scaling").then((m) => m.default),
  caching: () => import("./caching").then((m) => m.default),
  "bi-serving": () => import("./bi-serving").then((m) => m.default),
  "batch-streaming-patterns": () => import("./batch-streaming-patterns").then((m) => m.default),
  "oom-spill": () => import("./oom-spill").then((m) => m.default),
  "error-signatures": () => import("./error-signatures").then((m) => m.default),
};

const cache = new Map<string, LessonModule>();

export const hasLessonModule = (slug: string) => slug in LOADERS;

export function useLessonModule(slug: string): LessonModule | null {
  const [loaded, setLoaded] = useState<LessonModule | null>(() => cache.get(slug) ?? null);
  useEffect(() => {
    const load = LOADERS[slug];
    if (!load) return;
    let live = true;
    const hit = cache.get(slug);
    (hit ? Promise.resolve(hit) : load()).then((m) => {
      cache.set(slug, m);
      if (live) setLoaded(m);
    });
    return () => {
      live = false;
    };
  }, [slug]);
  return loaded && loaded.slug === slug ? loaded : null;
}
