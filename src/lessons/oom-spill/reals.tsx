"use client";

import { cn } from "@/lib/cn";
import { DRIVER_REAL, EXEC_OOM, PROVENANCE } from "./captured";
import type { DriverScenarioId } from "../repair-bay";

/* Real-run cards the Break it steps carry in their panel: the code that ran and the text the engine printed (./captured). */

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3 border border-border-subtle bg-surface-sunk p-3">
      <p className="type-overline text-text-secondary">{title}</p>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </div>
  );
}

function Code({ children, danger = false }: { children: string; danger?: boolean }) {
  return <pre className={cn("whitespace-pre-wrap break-words rounded-2 bg-surface-raised p-2 type-mono-xs", danger ? "text-danger-text" : "text-text-primary")}>{children}</pre>;
}

const Foot = () => <p className="type-mono-xs text-text-secondary">{PROVENANCE}. Laptop seconds are not shown.</p>;

/** Step 4: the executor OOM and the run that survived. */
export function ExecOomCard() {
  return (
    <Card title="Real run: one giant group">
      <Code>{EXEC_OOM.code}</Code>
      <Code danger>{EXEC_OOM.message}</Code>
      <p className="type-mono-xs text-text-primary">
        Heap {EXEC_OOM.heapMb} MB, {EXEC_OOM.cores}, spark.task.maxFailures {EXEC_OOM.maxFailures}. The JVM did not answer afterwards: {EXEC_OOM.jvmAlive ? "it still answered" : "the whole process was gone (local mode: one JVM)"}.
      </p>
      <Code>{EXEC_OOM.spreadCode}</Code>
      <p className="type-mono-xs text-text-primary">Over {EXEC_OOM.groups.toLocaleString("en-US")} groups it ran: the largest list held {EXEC_OOM.spreadLargest.toLocaleString("en-US")} rows.</p>
      <Foot />
    </Card>
  );
}

/** Step 5: the captured run of the selected driver scenario. */
export function DriverCard({ id }: { id: DriverScenarioId }) {
  if (id === "collect") {
    const c = DRIVER_REAL.collect;
    return (
      <Card title="Real run: collect() over the cap">
        <Code>{c.code}</Code>
        <Code danger>{c.message}</Code>
        <p className="type-mono-xs text-text-primary">
          {c.rows.toLocaleString("en-US")} rows in {c.partitions} partitions, driver {c.driverMemory}, spark.driver.maxResultSize lowered to {c.cap} for the test. {c.limitCode} {c.limitOk ? "worked" : "failed"}; the aggregate {c.aggregateOk ? `worked and returned ${c.aggregateRows} rows` : "failed"}.
        </p>
        <Foot />
      </Card>
    );
  }
  if (id === "broadcast") {
    const b = DRIVER_REAL.broadcast;
    return (
      <Card title="Real run: a forced broadcast">
        <Code>{b.code}</Code>
        <Code danger>{b.message}</Code>
        <p className="type-mono-xs text-text-primary">Driver heap {b.heapMb} MB. A BROADCAST hint on the left side of a LEFT JOIN did not change the plan: {b.leftJoinHint.joinLines[0]?.replace(/^\+- /, "")}</p>
        <Foot />
      </Card>
    );
  }
  const t = DRIVER_REAL.toPandas;
  return (
    <Card title="Real run: toPandas() on 6 million rows">
      <Code>{t.code}</Code>
      <Code danger>{t.jvmStderr[0] ?? ""}</Code>
      <p className="type-mono-xs text-text-primary">
        Seen only in the JVM&apos;s stderr: Python got a lost connection ({t.pythonClass}, empty message). Driver heap {t.heapMb} MB. {t.limitCode} {t.limitOk ? "worked" : "failed"}, and so did toLocalIterator() ({t.iteratorOk ? "the first 1,000,000 rows, one partition at a time" : "it failed"}).
      </p>
      <Foot />
    </Card>
  );
}
