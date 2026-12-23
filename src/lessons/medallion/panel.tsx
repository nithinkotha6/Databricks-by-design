"use client";

import type { ReactNode } from "react";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { learnerEvent, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { PANELS } from "./panels";

export { learnerEvent, useTimedLog };

/** A step's teaching panel: its copy, live facts, and the factory log (times reveal the copy's log rows; `log` replaces them). */
export function MedPanel({ n, facts, times = [], extra, log, action }: { n: number; facts: Fact[]; times?: number[]; extra?: FactoryEvent[]; log?: FactoryEvent[]; action?: ReactNode }) {
  return <MigPanel specs={PANELS} n={n} facts={facts} times={times} extra={extra} log={log} action={action} />;
}
