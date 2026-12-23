import { createLessonStore } from "../store";
import type { EnvId } from "../campus-blueprint";
import type { FailAt, KeyId, Where } from "./model";

/** Interactive state for lesson 13.02, one slice per step (Reset restores the step's defaults). */
interface EnvFields {
  // 1 · Setup: where the change runs first, and whether it carries a bug
  first: "prod" | "dev";
  bug: boolean;
  // 2 · Workspaces: the hall that asks the metastore, and whether prod lives in another region
  ask: EnvId;
  otherRegion: boolean;
  // 3 · Catalogs: the hall you look from, and whether each catalog is bound to its own hall (false = the default, open to every workspace)
  from: EnvId;
  bound: boolean;
  // 4 · Bundle: the target the bundle is deployed to
  target: EnvId;
  // 5 · CI/CD: the stage made to fail
  failAt: FailAt;
  // 6 · Inspect: the key of databricks.yml in focus
  key: KeyId;
  // 7 · Break it: where the change is made, and whether a deployment runs afterwards
  where: Where;
  deploy: boolean;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useEnv, reset: resetEnvStep } = createLessonStore<EnvFields>({
  1: { first: "prod", bug: true },
  2: { ask: "prod", otherRegion: false },
  3: { from: "dev", bound: false },
  4: { target: "dev" },
  5: { failAt: "none" },
  6: { key: "targets" },
  7: { where: "ui", deploy: true },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
