import { documented, ENGINE, sdp, updateOf, type PipelineUpdate, type UpdateKey } from "../delta-pipeline-artifacts";
import type { EventRow } from "../pipeline-line";

/*
 * The captured artifacts of 09.01, as the lesson reads them. Everything here is a view of `../delta-pipeline-artifacts` (READ-ONLY): the lines the
 * open-source Spark Declarative Pipelines CLI printed, parsed again locally because the shared `parseEventLine` misses the "SKIPPED due to upstream
 * failure(s)" line (it has no "is"/"has") and `flowOrder` lists the order of the QUEUED lines, not the order the flows ran.
 */

export const SPARK = ENGINE.sdp?.sparkVersion ?? "unknown";
export const CAPTURE_NOTE = `captured from a real run of open-source Spark Declarative Pipelines ${SPARK} on a laptop; Databricks writes an event log table with more fields`;
export const DOCS_NOTE = "shape from the Azure Databricks docs; values are placeholders";

export interface CapLine {
  /** The time the engine printed (HH:MM:SS). */
  time: string;
  /** The short flow name (`silver_orders`), or null for a run line. */
  flow: string | null;
  status: string;
  /** The rest of the printed line, without the closing full stop. */
  detail: string;
}

const FLOW = /^\d{4}-\d\d-\d\d (\d\d:\d\d:\d\d): Flow '?(?:\w+\.\w+\.)?(\w+)'?(?: is| has)? ([A-Z_]+)\.?(?: (.*))?$/;
const RUN = /^\d{4}-\d\d-\d\d (\d\d:\d\d:\d\d): Run is ([A-Z_]+)\.?$/;

export function parseLine(line: string): CapLine | undefined {
  const f = FLOW.exec(line);
  if (f) return { time: f[1] ?? "", flow: f[2] ?? "", status: f[3] ?? "", detail: (f[4] ?? "").replace(/\.$/, "") };
  const r = RUN.exec(line);
  return r ? { time: r[1] ?? "", flow: null, status: r[2] ?? "", detail: "" } : undefined;
}

export const capturedUpdate = (key: UpdateKey): PipelineUpdate | undefined => updateOf(key);

export const linesOf = (u: PipelineUpdate | undefined): readonly CapLine[] => (u ? u.lines.flatMap((l) => parseLine(l) ?? []) : []);

/** The order flows first reached RUNNING (or were SKIPPED or FAILED) in an update: the order they ran. */
export function runOrder(lines: readonly CapLine[]): string[] {
  const seen: string[] = [];
  for (const l of lines) if (l.flow && /^(RUNNING|SKIPPED|FAILED)$/.test(l.status) && !seen.includes(l.flow)) seen.push(l.flow);
  return seen;
}

export const toneOf = (l: Pick<CapLine, "status">): NonNullable<EventRow["tone"]> => (l.status === "FAILED" ? "error" : l.status === "SKIPPED" ? "warn" : l.status === "COMPLETED" ? "ok" : "info");

export const textOf = (l: CapLine): string => (l.flow ? `${l.time} ${l.flow} ${l.status}${l.detail ? ` ${l.detail}` : ""}` : `${l.time} run ${l.status}`);

export const rowOf = (l: CapLine, i: number): EventRow => ({ id: `cap-${i}`, text: textOf(l), tone: toneOf(l) });

/** The datasets of the captured pipeline and what each reads, taken from the captured source file the engine ran. */
export interface CapDataset {
  id: string;
  kind: "streaming table" | "materialized view";
  /** What it reads: another dataset, or null for the landing folder of JSON files. */
  reads: string | null;
}

export function capturedDatasets(): readonly CapDataset[] {
  const src = sdp()?.pipelineSource;
  if (!src) return [];
  const blocks = src.split(/(?=@dp\.(?:table|materialized_view)\()/).filter((b) => b.startsWith("@dp."));
  return blocks.flatMap((b) => {
    const head = /^@dp\.(table|materialized_view)\(name="(\w+)"/.exec(b);
    if (!head) return [];
    const reads = /spark\.(?:readStream\.|read\.)table\("(\w+)"\)/.exec(b)?.[1] ?? null;
    return [{ id: head[2] ?? "", kind: head[1] === "table" ? ("streaming table" as const) : ("materialized view" as const), reads }];
  });
}

export const docsEventLog = () => documented().eventLog;

/** The layer of the estate's bay a captured flow stands for (the captured pipeline has a second gold view the scene does not draw). */
export const layerOfFlow = (flow: string): "bronze" | "silver" | "gold" | null =>
  flow === "bronze_orders" ? "bronze" : flow === "silver_orders" ? "silver" : flow === "gold_region_sales" ? "gold" : null;
