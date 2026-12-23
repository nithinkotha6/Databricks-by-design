"use client";

import { motion } from "framer-motion";
import { DUR, sec } from "@/lib/tokens/motion";
import { Dim } from "@/sim/primitives/yard";
import { DatabricksLot, SynapseLot } from "../migration/estate";
import { DEFAULT_LOAD, peakWait, queueBots, simulate } from "../migration/peak";
import { useWhy } from "./store";

/** Power BI users in line at the busiest moment for a load, on the dedicated pool. */
export const queueFor = (jobs: number, users: number) => queueBots(peakWait(simulate({ ...DEFAULT_LOAD, jobs, users })));

/*
 * 00.01's base world: both lots, drawn once under every step. The lakehouse lot appears only for
 * the Fix it step; before that the story is about the Synapse estate alone. Steps 3, 4, 5, and 7
 * show the Power BI queue the load produces; step 2 draws its own, growing with the clock.
 */
export function Base({ n }: { n: number }) {
  const bJobs = useWhy((s) => s.bJobs);
  const bUsers = useWhy((s) => s.bUsers);
  const platform = useWhy((s) => s.platform);
  const fixUsers = useWhy((s) => s.fixUsers);
  const queued = n === 3 || n === 7 ? queueFor(DEFAULT_LOAD.jobs, DEFAULT_LOAD.users) : n === 4 ? queueFor(bJobs, bUsers) : n === 5 ? queueFor(DEFAULT_LOAD.jobs, fixUsers) : 0;
  const showHouse = n === 5;
  const dbx = n === 5 && platform === "databricks";
  return (
    <g>
      <Dim on={dbx}>
        <SynapseLot lakeCrates={6} beltRunning={n === 2 || n === 5} sparkBusy={n === 2} queued={queued} />
      </Dim>
      <motion.g initial={false} animate={{ opacity: showHouse ? 1 : 0 }} transition={{ duration: sec(DUR.base) }} style={{ pointerEvents: showHouse ? "auto" : "none" }}>
        <Dim on={n === 5 && platform === "synapse"}>
          <DatabricksLot computeBusy={dbx} />
        </Dim>
      </motion.g>
    </g>
  );
}
