import { createLessonStore } from "../store";
import type { WorkspaceId } from "../security-office";

/** Interactive state for lesson 05.01, one slice per step (Reset restores the step's defaults). */
interface UcFields {
  // 1 · Registries: the office that asks
  asker: WorkspaceId;
  // 2 · Metastore: is the dev office attached?
  devAttached: boolean;
  // 3 · Namespace: the parts of `contoso.silver.orders` picked so far, and the last wrong pick (for the level being asked)
  walk: string[];
  wrong: string | null;
  // 4 · Bindings: the office you look from, and whether each catalog is open to every workspace (the default) or bound
  from: WorkspaceId;
  prodOpen: boolean;
  devOpen: boolean;
  // 5 · Foreign catalog: is the connection to the source up?
  up: boolean;
  // 6 · Inspect: the office the query runs from, and the row picked (a catalog, a schema or an object name)
  viewer: WorkspaceId;
  sel: string | null;
  // 7 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: useUc, reset: resetUcStep } = createLessonStore<UcFields>({
  1: { asker: "prod" },
  2: { devAttached: true },
  3: { walk: [], wrong: null },
  4: { from: "dev", prodOpen: false, devOpen: false },
  5: { up: true },
  6: { viewer: "prod", sel: null },
  7: { placed: [], placedAt: {}, picked: null, hint: null },
});
