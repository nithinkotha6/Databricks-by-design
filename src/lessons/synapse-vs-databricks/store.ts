import { createLessonStore } from "../store";

export type Layout = "partitioned" | "clustered";

/** Interactive state for lesson 00.02, one slice per step (Reset restores the step's defaults). */
interface ArchFields {
  /** The Synapse concept picked in a mapping inspector step (2–5). */
  pick: string;
  /** 6–8 · How many distinct customer_key values the table has: 1 = 1,000 · 2 = 50,000 · 3 = 2,000,000. */
  level: 1 | 2 | 3;
  layout: Layout;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useArch, reset: resetArchStep } = createLessonStore<ArchFields>({
  2: { pick: "dedicated-sql-pool" },
  3: { pick: "spark-pools" },
  4: { pick: "synapse-pipelines" },
  5: { pick: "adls" },
  7: { level: 2, layout: "partitioned" },
  8: { level: 3, layout: "clustered" },
  9: { placed: [], picked: null, hint: null },
});
