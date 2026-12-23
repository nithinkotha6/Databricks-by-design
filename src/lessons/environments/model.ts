import type { Footprint, Station } from "@/sim/iso";
import {
  BUNDLE_KEYS,
  CATALOG_BINDINGS,
  CATALOG_F,
  ENV_IDS,
  ENVIRONMENTS,
  HALL_F,
  HAND_EDIT,
  RAIL_R,
  RAIL_X,
  REPO_AT,
  STATIONS,
  bundleLines,
  driftAfterDeploy,
  inspectOf,
  type EnvCatalog,
  type EnvId,
  type StageId,
} from "../campus-blueprint";

/*
 * Lesson 13.02 · Environments and jobs-as-code: the lesson's own geometry, timings and pure models on top of the Campus Blueprint kit (../campus-blueprint).
 * Everything here is ILLUSTRATIVE (the bug, the tests, the hand edit) unless a comment says it comes from the Azure Databricks docs.
 */

export type FailAt = "none" | "validate" | "tests";
export type Where = "ui" | "git" | "none";
export type KeyId = "bundle" | "variables" | "resources" | "targets" | "mode" | "workspace" | "run_as";

/** A station moved and shrunk so the diagonal lot stays clear of the control panel at the lower right of the scene. */
const nudge = (st: Station, k: number, dx: number, dy: number): Station => ({ ...st, s: Math.floor(st.s * k * 100) / 100, cx: st.cx + dx, cy: st.cy + dy });

export const ST_HALLS = nudge(STATIONS.halls, 0.88, -50, -35);
export const ST_RAIL = nudge(STATIONS.rail, 0.9, -45, -20);
export const ST_RAIL_RAISED = nudge(inspectOf(STATIONS.rail), 0.95, -45, 0);

export const ENV_LABEL: Record<EnvId, string> = { dev: "DEV", test: "TEST", prod: "PROD" };
export const ENV_NAME: Record<EnvId, string> = { dev: "Dev", test: "Test", prod: "Prod" };

const mid = (f: Footprint, axis: "c" | "r") => (axis === "c" ? (f.c0 + f.c1) / 2 : (f.r0 + f.r1) / 2);
export const hallMid = (e: EnvId): number => mid(HALL_F[e], "c");
export const catMid = (e: EnvId): number => mid(CATALOG_F[e], "c");
export const catalogOf = (e: EnvId): EnvCatalog => ENVIRONMENTS[e].catalog;
export const envOfCatalog = (c: EnvCatalog): EnvId => ENV_IDS.find((e) => ENVIRONMENTS[e].catalog === c) ?? "prod";
/** Where a deployed bundle lies on a hall's lawn (the same spot the kit's HallsBase uses). */
export const lawn = (e: EnvId): [number, number] => [hallMid(e) - 2.6, HALL_F[e].r1 + 1.4];
/** The hall's door (south face). */
export const door = (e: EnvId): [number, number] => [hallMid(e), HALL_F[e].r1];

/* -- 1 · Setup: a change walks to prod, or through dev and test first ------------------------------ */

export const T1 = { go: 500, direct: 2600, dev: 2000, test: 3700, prod: 5400, end: 6800 } as const;
export const LANE1 = HALL_F.dev.r1 + 1.0;
export const START1: readonly [number, number] = [2.2, LANE1];

export interface Visit {
  env: EnvId;
  at: number;
  ok: boolean;
}

/** The halls a change visits, in order: straight to prod, or dev then test (where the tests catch a bug) then prod. */
export function journey(first: "prod" | "dev", bug: boolean): Visit[] {
  if (first === "prod") return [{ env: "prod", at: T1.direct, ok: !bug }];
  const v: Visit[] = [
    { env: "dev", at: T1.dev, ok: true },
    { env: "test", at: T1.test, ok: !bug },
  ];
  if (!bug) v.push({ env: "prod", at: T1.prod, ok: true });
  return v;
}

/* -- 2 and 3 · The metastore and the catalogs ------------------------------------------------------- */

export const LANE_ASK = 27.6;
/** The second regional metastore of step 2 (prod in another region). */
export const OTHER_META: Footprint = { c0: 44, c1: 48, r0: 17.8, r1: 18.1, h: 1.5 };
export const META_MID = 31;
export const OTHER_MID = (OTHER_META.c0 + OTHER_META.c1) / 2;
export const META_FRONT = 18.6;

export const metaOf = (env: EnvId, otherRegion: boolean): "main" | "other" => (env === "prod" && otherRegion ? "other" : "main");

/** The cable from a hall up to the metastore it is attached to (world points). */
export function cablePoints(env: EnvId, otherRegion: boolean): Array<[number, number]> {
  const m = metaOf(env, otherRegion) === "main" ? META_MID : OTHER_MID;
  return [[m, META_FRONT - 0.3], [m, LANE_ASK], [hallMid(env), LANE_ASK], [hallMid(env), HALL_F[env].r0]];
}

export function askPath(env: EnvId, otherRegion: boolean): Array<[number, number, number]> {
  return [...cablePoints(env, otherRegion)].reverse().map(([c, r]) => [c, r, 0.4] as [number, number, number]);
}

/** What a workspace can open: with the default (open), every catalog; once bound, the catalogs bound to it. */
export const reaches = (env: EnvId, catalog: EnvCatalog, bound: boolean): boolean => !bound || CATALOG_BINDINGS[catalog].includes(env);

export function openPath(env: EnvId, catalog: EnvCatalog, ok: boolean): Array<[number, number, number]> {
  const cm = catMid(envOfCatalog(catalog));
  const front = CATALOG_F[envOfCatalog(catalog)].r1;
  const lane = LANE_ASK + 0.3;
  return [
    [hallMid(env), HALL_F[env].r0, 0.4],
    [hallMid(env), lane, 0.4],
    [cm, lane, 0.4],
    [cm, ok ? front + 0.4 : lane - 0.9, 0.4],
  ];
}

export const ALL_OPEN: Record<EnvCatalog, readonly EnvId[]> = { contoso_dev: ENV_IDS, contoso_test: ENV_IDS, contoso: ENV_IDS };

/* -- 4 and 5 · The bundle rides the rail ----------------------------------------------------------------- */

export interface RideStop {
  p: readonly [number, number, number];
  arrive: number;
  leave: number;
}

export const REPO_P: readonly [number, number, number] = [REPO_AT[0] - 0.1, RAIL_R + 1.8, 0.2];

/** Rail stops of a bundle copy leaving the repo at `start`; `stops` are the gates it visits (arrive and leave in ms). */
export function railRide(start: number, stops: Array<{ stage: StageId; arrive: number; leave: number }>): RideStop[] {
  const onRail = start + 500;
  return [
    { p: REPO_P, arrive: 0, leave: start },
    { p: [REPO_AT[0], RAIL_R, 0.15], arrive: onRail, leave: onRail },
    ...stops.map((s): RideStop => ({ p: [RAIL_X[s.stage], RAIL_R, 0.15], arrive: s.arrive, leave: s.leave })),
  ];
}

export const STAGE_OF_ENV: Record<EnvId, StageId> = { dev: "deploy-dev", test: "test", prod: "deploy-prod" };

export const T4 = { start: 700, arrive: 3000, carry: 4300 } as const;
export const T5 = { start: 500, v0: 1700, v1: 2800, d0: 4000, d1: 5000, t0: 6200, t1: 7500, p0: 8700, p1: 9700, end: 10400 } as const;

/** Stages in order, with when the bundle reaches each gate and when the stage ends. */
export const STAGE_TIMES: ReadonlyArray<{ stage: StageId; arrive: number; leave: number }> = [
  { stage: "validate", arrive: T5.v0, leave: T5.v1 },
  { stage: "deploy-dev", arrive: T5.d0, leave: T5.d1 },
  { stage: "test", arrive: T5.t0, leave: T5.t1 },
  { stage: "deploy-prod", arrive: T5.p0, leave: T5.p1 },
];

/** The CLI commands of each stage (the test stage deploys to the test target, then runs the job there). */
export const STAGE_COMMANDS: Record<StageId, string[]> = {
  validate: ["databricks bundle validate -t dev"],
  "deploy-dev": ["databricks bundle deploy -t dev"],
  test: ["databricks bundle deploy -t test", "databricks bundle run -t test contoso_nightly"],
  "deploy-prod": ["databricks bundle deploy -t prod"],
};

export const STAGE_LABEL: Record<StageId, string> = { validate: "Validate", "deploy-dev": "Deploy to dev", test: "Run tests", "deploy-prod": "Deploy to prod" };

/** Index of the stage that fails (null when nothing fails). */
export const failIndex = (f: FailAt): number | null => (f === "validate" ? 0 : f === "tests" ? 2 : null);

/* -- 7 · Hand edits drift, then get overwritten -------------------------------------------------------------- */

export const T7 = { edit: 800, drift: 2200, start: 3800, arrive: 6200, over: 7000, end: 8200 } as const;
export const GIT_EDIT = { value: "5400", hash: "c4d5e6f", note: "Illustrative change made through a pull request" } as const;
export const BASE_HASH = "a1b2c3d";

export type Phase = "start" | "edited" | "deployed";

export interface Values {
  prod: string;
  git: string;
  /** Prod differs from what Git holds because someone edited it by hand. */
  drifted: boolean;
  /** Git holds a change that prod has not received yet. */
  behind: boolean;
}

/** What the prod job and Git hold at a phase of the story. */
export function valuesAt(where: Where, deploy: boolean, phase: Phase): Values {
  const deployed = phase === "deployed" && deploy;
  if (where === "ui") {
    const d = driftAfterDeploy(phase !== "start", deployed);
    return { prod: d.prodValue, git: d.gitValue, drifted: d.drifted, behind: false };
  }
  if (where === "git") {
    const git = phase === "start" ? HAND_EDIT.inGit : GIT_EDIT.value;
    const prod = deployed ? GIT_EDIT.value : HAND_EDIT.inGit;
    return { prod, git, drifted: false, behind: prod !== git };
  }
  return { prod: HAND_EDIT.inGit, git: HAND_EDIT.inGit, drifted: false, behind: false };
}

export function verdict(where: Where, deploy: boolean): { title: string; sub: string } {
  if (where === "ui") return deploy ? { title: "Overwritten", sub: "the deployment put the bundle's value back" } : { title: "Drift stays", sub: "prod and Git differ until the next deployment" };
  if (where === "git") return deploy ? { title: "Change reaches prod", sub: "reviewed in Git, then deployed" } : { title: "Waiting for a deployment", sub: "Git is ahead of prod" };
  return { title: "Nothing to change", sub: "prod already matches Git" };
}

/* -- 6 · databricks.yml ------------------------------------------------------------------------------------------ */

export const KEY_IDS: readonly KeyId[] = ["bundle", "variables", "resources", "targets", "mode", "workspace", "run_as"];

const lineOfKey = (id: KeyId): number => {
  if (id === "variables") return Math.max(0, bundleLines().findIndex((l) => l.startsWith("variables:")));
  return BUNDLE_KEYS.find((k) => k.key === id)?.line ?? 0;
};

/** The line (0-based) of each key in the sample, for highlighting. */
export const KEY_LINES: Record<KeyId, number> = Object.fromEntries(KEY_IDS.map((id) => [id, lineOfKey(id)])) as Record<KeyId, number>;
export const keyAtLine = (line: number): KeyId | null => KEY_IDS.find((k) => KEY_LINES[k] === line) ?? null;

/** What the Azure Databricks docs say about each key (bundle configuration, deployment modes, run identity and variables pages). */
export const KEY_DOC: Record<KeyId, string> = {
  bundle: "Required. `bundle.name` names the bundle, and an optional `git` setting records the branch. One `databricks.yml` sits at the root of the project.",
  variables: "Custom variables, used as `${var.name}`. A variable without a default is given its value by the target's `variables`: here, the catalog.",
  resources: "The jobs, pipelines and other objects the bundle deploys. Here: one job, `contoso_nightly`, with one notebook task.",
  targets: "One entry per environment: its workspace, variables, mode and run identity. Deploy one with `-t <target>`; one target can be `default: true`.",
  mode: "Optional. `development` prefixes resource names with `[dev <user>]` and pauses schedules and triggers. `production` validates the Git branch when one is set. Both are optional.",
  workspace: "Where the target deploys: the workspace `host`, and `root_path` for where the bundle's files go in the workspace.",
  run_as: "The identity that deployed jobs and pipelines run as: a `user_name` or a `service_principal_name` (an application ID). It can differ from the identity that deploys.",
};

/** What each key controls on the campus, in one line (factory and technical). */
export const KEY_LABEL: Record<KeyId, string> = {
  bundle: "bundle",
  variables: "variables",
  resources: "resources",
  targets: "targets",
  mode: "mode",
  workspace: "workspace",
  run_as: "run_as",
};

export const fmtSeconds = (v: string): string => `${v} s`;
