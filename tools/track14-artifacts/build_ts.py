"""
Builds src/lessons/repair-artifacts/artifacts.generated.ts from the intermediate JSON files in %TEMP%\\track14 written by
make_errors.py (14.04: errors_conc / errors_schema / errors_stream.json), make_ui.py (14.01: ui.json, ui_aqe.json) and
make_memory.py (14.03: mem_*.json, mem_spill_*.json).

    python tools/track14-artifacts/build_ts.py

A missing JSON file is recorded in ENGINE.missing (nothing captured for it). Run it after any of the make_*.py scripts.
"""

from __future__ import annotations

import json
import tempfile
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "src" / "lessons" / "repair-artifacts" / "artifacts.generated.ts"
TMP = Path(tempfile.gettempdir()) / "track14"
KEEP_TASKS = 6
LOCAL = ("captured from a real run of Delta Lake {delta} on Apache Spark {spark} in LOCAL mode on one Windows laptop: {what}. "
         "In local mode the driver and the executor are one JVM, so a failure that kills an executor on a cluster shows up differently here. "
         "Wall-clock times belong to that laptop. The Databricks driver and executor logs and the Spark UI show more (and use different class names in places).")


def load(name: str):
    p = TMP / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def prov(meta: dict, what: str) -> str:
    return LOCAL.format(delta=meta["deltaVersion"], spark=meta["sparkVersion"], what=what)


ZERO_DROPPABLE = ("inputBytes", "inputRecords", "shuffleReadBytes", "shuffleReadRecords", "shuffleFetchWaitMs", "shuffleWriteBytes", "shuffleWriteRecords", "schedulerDelayMs")
METRIC_HEADER = "total (min, med, max (stageId: taskId))\n"


def prune_stage(s: dict, keep: int = KEEP_TASKS) -> dict:
    s = dict(s)
    s["tasks"] = s["tasks"][:keep]
    ts = s.get("taskSummary")
    if ts:
        # an all-zero distribution (no shuffle read in a scan stage, say) is left out: TaskSummary treats an absent key as zeros
        s["taskSummary"] = {k: v for k, v in ts.items() if not (k in ZERO_DROPPABLE and not any(v.values()))}
    return s


def compact_sql(sql: dict) -> dict:
    """Metric values keep the UI's text but lose the repeated 'total (min, med, max (stageId: taskId))' header line."""
    sql = dict(sql)
    sql["nodes"] = [{**n, "metrics": [{"name": m["name"], "value": m["value"].replace(METRIC_HEADER, "")} for m in n["metrics"]]} for n in sql["nodes"]]
    return sql


def prune_run(r: dict) -> dict:
    r = dict(r)
    r["stages"] = [prune_stage(s, 5) for s in r.get("stages", []) if (s["status"] == "COMPLETE" and s["numTasks"] > 1) or s["status"] == "FAILED"]
    r["operatorMetrics"] = [{**o, "metrics": [{**m, "value": m["value"].replace(METRIC_HEADER, "")} for m in o["metrics"]]} for o in r.get("operatorMetrics", [])]
    r.pop("jobs", None)
    return r


def main() -> None:
    errs = {k: load(f"errors_{k}.json") for k in ("conc", "schema", "stream")}
    ui, ui_aqe = load("ui.json"), load("ui_aqe.json")
    mem = {k: load(f"mem_{k}.json") for k in ("executorOom", "maxResultSize", "toPandas", "broadcastOom", "broadcastTimeout", "broadcastRefused")}
    spill = {k: load(f"mem_spill_{k}.json") for k in ("ample", "spilling", "moreTasks")}
    metas = [d["meta"] for d in [*errs.values(), ui, *mem.values()] if d] or [{"sparkVersion": "4.0.1", "deltaVersion": "4.0.0"}]
    meta = metas[0]
    missing = [f"errors_{k}.json" for k, v in errs.items() if v is None] + [n for n, v in (("ui.json", ui), ("ui_aqe.json", ui_aqe)) if v is None] \
        + [f"mem_{k}.json" for k, v in mem.items() if v is None] + [f"mem_spill_{k}.json" for k, v in spill.items() if v is None]

    data: dict = {
        "ENGINE": {
            "engine": "Delta Lake on Apache Spark local mode (one JVM, no cluster)",
            "sparkVersion": meta["sparkVersion"], "deltaVersion": meta["deltaVersion"],
            "note": "Captured on a Windows laptop, local mode, UTC. Open-source Delta Lake 4.0.0, not the Databricks runtime: defaults and some messages differ (see each provenance). "
                    "PERMISSION_DENIED / INSUFFICIENT_PERMISSIONS is Databricks-only (Unity Catalog) and is NOT captured or documented here.",
            "missing": missing,
        },
        "CONCURRENCY": None, "SCHEMA": None, "STREAM": None, "UI": None, "UI_AQE": None, "MEMORY": None,
    }
    if errs["conc"]:
        d = errs["conc"]
        data["CONCURRENCY"] = {
            "id": "write-conflicts", "title": "Two writers on one table: ConcurrentAppendException and what does not conflict", "lesson": "14.04", "source": "captured",
            "provenance": prov(d["meta"], f"{d['meta']['rows']} invented orders partitioned by region, two writers racing as threads of one application (the slow writer's source holds a sleep so that it has read version v before the other commits v+1)"),
            **d,
        }
    if errs["schema"]:
        d = errs["schema"]
        data["SCHEMA"] = {
            "id": "schema-mismatch", "title": "A source gains a column or changes a type: schema mismatch on write", "lesson": "14.04", "source": "captured",
            "provenance": prov(d["meta"], "1,000 invented orders in orders_bronze, then appends and MERGEs from a source with an extra column, a missing column and a changed type"),
            **d,
        }
    if errs["stream"]:
        d = errs["stream"]
        data["STREAM"] = {
            "id": "stream-source-rewritten", "title": "A stream whose Delta source was UPDATEd, DELETEd or overwritten", "lesson": "14.04", "source": "captured",
            "provenance": prov(d["meta"], "a stream bronze_orders -> silver_orders (trigger availableNow, restarted with the same checkpoint between steps) before and after the source is rewritten, then each fix"),
            **d,
        }
    if ui:
        sqlx = ui["sql"]
        data["UI"] = {
            "id": "spark-ui-replica", "title": "One query (join + aggregation over 1,000,000 orders) as the Spark UI REST API reports it", "lesson": "14.01", "source": "captured",
            "provenance": prov(ui["meta"], "jobs, stages, task summaries, executors and the SQL plan with per-operator metrics read from http://localhost:4040/api/v1/applications/<id>/... for a 1,000,000-row join and aggregation (AQE off, so one job per action and a clean jobs -> stages -> tasks drill-down)"),
            **{**ui, "stageDetails": [prune_stage(s, 8) for s in ui["stageDetails"]], "sql": compact_sql(ui["sql"])},
        }
    if ui_aqe:
        keep = ("stageId", "status", "numTasks", "durationMs", "shuffleReadBytes", "shuffleWriteBytes")
        data["UI_AQE"] = {
            "id": "spark-ui-aqe", "title": "The same query with adaptive query execution on (the Databricks default)", "lesson": "14.01", "source": "captured",
            "provenance": prov(ui_aqe["meta"], "the same query with spark.sql.adaptive.enabled = true: AQE submits a job per query stage and later jobs show skipped stages; only jobs, stage rows and plan node names are kept"),
            "meta": ui_aqe["meta"], "jobs": [{k: v for k, v in j.items() if k not in ("name", "description")} for j in ui_aqe["jobs"]],
            "stages": [{k: s[k] for k in keep} for s in ui_aqe["stages"]],
            "nodes": [{"nodeId": n["nodeId"], "nodeName": n["nodeName"]} for n in ui_aqe["sql"]["nodes"]],
        }
    if any(mem.values()) or any(spill.values()):
        m: dict = {"id": "memory-failures-and-spill", "title": "OOM, maxResultSize, toPandas, broadcast limits and spill", "lesson": "14.03", "source": "captured",
                   "provenance": prov(meta, "executor-side OOM, collect() over spark.driver.maxResultSize, toPandas() with a small heap, forced and refused broadcasts, and a sort that spills (per-task spill and GC from the REST API)")}
        for k, v in mem.items():
            m[k] = v
        fix = load("mem_executorOomFix.json")
        tp_fix = load("mem_toPandasFix.json")
        if m.get("toPandas"):
            errp = Path(tempfile.gettempdir()) / "t14_m_toPandas.err"
            if errp.exists():
                lines = [ln.strip()[:200] for ln in errp.read_text(encoding="utf-8", errors="replace").splitlines() if "OutOfMemoryError" in ln or "Allocator(" in ln]
                m["toPandas"]["jvmStderr"] = list(dict.fromkeys(lines))[:4]
        if m.get("toPandas") and tp_fix:
            m["toPandas"] = {**m["toPandas"], "toPandasLimit": tp_fix["toPandasLimit"], "toLocalIterator": tp_fix["toLocalIterator"]}
        if m.get("broadcastRefused"):
            m["broadcastRefused"]["plans"]["hintOnPreservedSideIgnored"]["note"] = (
                "BROADCAST(o) on the preserved (left) side of a LEFT OUTER JOIN is ignored: that side cannot be the build side. The plan builds the RIGHT side (BuildRight) "
                "only because customers is under the threshold; with a big right side it would fall back to a sort-merge join")
        if m.get("executorOom") and fix:
            m["executorOom"] = {**m["executorOom"], "spreadOverManyKeys": fix["spreadOverManyKeys"]}
        elif m.get("executorOom"):
            m["executorOom"] = {k: v for k, v in m["executorOom"].items() if k != "spreadOverManyKeys"}
        m["spill"] = {"runs": {k: prune_run(v) for k, v in spill.items() if v}}
        data["MEMORY"] = m
    body = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "// Generated by tools/track14-artifacts/build_ts.py; do not edit: re-run the tools.\n"
        "// Real Delta Lake / Spark output (captured): error signatures, Spark UI REST API replica data, memory failures and spill (lessons 14.01, 14.03, 14.04).\n"
        f"// Generated {date.today().isoformat()}.\n"
        f"export const REPAIR_DATA = {body};\n",
        encoding="utf-8",
    )
    print("written", OUT, round(len(body) / 1024), "KB", "missing:", missing)


if __name__ == "__main__":
    main()
