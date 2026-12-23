"""
Spark UI REST API readers shared by make_ui.py (14.01) and make_memory.py (14.03). Everything is read from the running application:
/api/v1/applications/<id>/{jobs,stages,stages/<id>/<attempt>/taskSummary,taskList,executors,sql/<executionId>}.
"""

from __future__ import annotations

import statistics

from common import get, stage_ms, ts

QUANTILES = "0.0,0.25,0.5,0.75,0.95,1.0"


def job_row(j: dict) -> dict:
    dur = round((ts(j["completionTime"]) - ts(j["submissionTime"])) * 1000) if j.get("submissionTime") and j.get("completionTime") else None
    return {"jobId": j["jobId"], "name": (j.get("name") or "")[:90], "description": (j.get("description") or "")[:120], "status": j["status"], "durationMs": dur,
            "stageIds": j["stageIds"], "numTasks": j["numTasks"], "numCompletedTasks": j["numCompletedTasks"], "numSkippedTasks": j.get("numSkippedTasks", 0),
            "numSkippedStages": j.get("numSkippedStages", 0)}


def stage_row(s: dict) -> dict:
    return {"stageId": s["stageId"], "attemptId": s["attemptId"], "name": s["name"][:100], "status": s["status"], "numTasks": s["numTasks"],
            "durationMs": stage_ms(s), "executorRunTimeMs": s.get("executorRunTime", 0), "jvmGcTimeMs": s.get("jvmGcTime", 0),
            "inputBytes": s.get("inputBytes", 0), "inputRecords": s.get("inputRecords", 0), "outputBytes": s.get("outputBytes", 0), "outputRecords": s.get("outputRecords", 0),
            "shuffleReadBytes": s.get("shuffleReadBytes", 0), "shuffleReadRecords": s.get("shuffleReadRecords", 0),
            "shuffleWriteBytes": s.get("shuffleWriteBytes", 0), "shuffleWriteRecords": s.get("shuffleWriteRecords", 0),
            "memoryBytesSpilled": s.get("memoryBytesSpilled", 0), "diskBytesSpilled": s.get("diskBytesSpilled", 0), "failureReason": (s.get("failureReason") or "")[:300] or None}


def task_row(t: dict) -> dict:
    m = t.get("taskMetrics") or {}
    sr = m.get("shuffleReadMetrics") or {}
    sw = m.get("shuffleWriteMetrics") or {}
    im = m.get("inputMetrics") or {}
    return {"taskId": t["taskId"], "index": t["index"], "attempt": t["attempt"], "status": t["status"], "durationMs": t.get("duration", 0),
            "schedulerDelayMs": t.get("schedulerDelay"), "gcMs": m.get("jvmGcTime", 0), "runMs": m.get("executorRunTime", 0),
            "peakExecutionMemoryBytes": m.get("peakExecutionMemory", 0),
            "inputBytes": im.get("bytesRead", 0), "inputRecords": im.get("recordsRead", 0),
            "shuffleReadBytes": (sr.get("remoteBytesRead") or 0) + (sr.get("localBytesRead") or 0), "shuffleReadRecords": sr.get("recordsRead", 0),
            "shuffleWriteBytes": sw.get("bytesWritten", 0), "shuffleWriteRecords": sw.get("recordsWritten", 0),
            "memoryBytesSpilled": m.get("memoryBytesSpilled", 0), "diskBytesSpilled": m.get("diskBytesSpilled", 0),
            "errorMessage": (t.get("errorMessage") or "")[:300] or None}


def task_summary(spark, stage_id: int, attempt: int) -> dict:
    s = get(spark, f"/stages/{stage_id}/{attempt}/taskSummary?quantiles={QUANTILES}")
    q = s.get("quantiles", [])

    def z(v):
        return dict(zip(q, v))

    sr, sw, im = s.get("shuffleReadMetrics") or {}, s.get("shuffleWriteMetrics") or {}, s.get("inputMetrics") or {}
    return {"quantiles": q, "durationMs": z(s.get("duration", [])), "executorRunTimeMs": z(s.get("executorRunTime", [])), "gcTimeMs": z(s.get("jvmGcTime", [])),
            "schedulerDelayMs": z(s.get("schedulerDelay", [])), "peakExecutionMemoryBytes": z(s.get("peakExecutionMemory", [])),
            "memoryBytesSpilled": z(s.get("memoryBytesSpilled", [])), "diskBytesSpilled": z(s.get("diskBytesSpilled", [])),
            "inputBytes": z(im.get("bytesRead", [])), "inputRecords": z(im.get("recordsRead", [])),
            "shuffleReadBytes": z(sr.get("readBytes", [])), "shuffleReadRecords": z(sr.get("readRecords", [])), "shuffleFetchWaitMs": z(sr.get("fetchWaitTime", [])),
            "shuffleWriteBytes": z(sw.get("writeBytes", [])), "shuffleWriteRecords": z(sw.get("writeRecords", []))}


def stage_detail(spark, st: dict, keep_tasks: int = 12) -> dict:
    sid, att = st["stageId"], st["attemptId"]
    tl = get(spark, f"/stages/{sid}/{att}/taskList?length=5000")
    tasks = sorted((task_row(t) for t in tl), key=lambda t: -t["durationMs"])
    n = len(tasks)
    mid = n // 2
    shown = tasks if n <= keep_tasks else tasks[:6] + tasks[mid - 1:mid + 1] + tasks[-4:]
    return {**stage_row(st), "taskSummary": task_summary(spark, sid, att) if st["status"] in ("COMPLETE", "FAILED") and n else None,
            "tasksTotal": n, "tasksSpilled": sum(1 for t in tasks if t["memoryBytesSpilled"] or t["diskBytesSpilled"]),
            "tasksFailed": sum(1 for t in tasks if t["status"] == "FAILED"),
            "memoryBytesSpilledTotal": sum(t["memoryBytesSpilled"] for t in tasks), "diskBytesSpilledTotal": sum(t["diskBytesSpilled"] for t in tasks),
            "tasks": shown}


def executors(spark) -> list[dict]:
    out = []
    for e in get(spark, "/executors"):
        pm = e.get("peakMemoryMetrics") or {}
        out.append({"id": e["id"], "totalCores": e.get("totalCores"), "maxMemory": e.get("maxMemory"), "memoryUsed": e.get("memoryUsed"),
                    "totalGCTimeMs": e.get("totalGCTime"), "totalDurationMs": e.get("totalDuration"), "totalInputBytes": e.get("totalInputBytes"),
                    "totalShuffleRead": e.get("totalShuffleRead"), "totalShuffleWrite": e.get("totalShuffleWrite"),
                    "completedTasks": e.get("completedTasks"), "failedTasks": e.get("failedTasks"),
                    "peakMemoryMetrics": {k: v for k, v in pm.items() if k in ("JVMHeapMemory", "JVMOffHeapMemory", "OnHeapExecutionMemory", "OnHeapStorageMemory", "OnHeapUnifiedMemory",
                                                                                 "OffHeapExecutionMemory", "ProcessTreeJVMRSSMemory", "MajorGCTime", "MinorGCTime", "TotalGCTime")}})
    return out


def sql_execution(spark, execution_id: int) -> dict:
    d = get(spark, f"/sql/{execution_id}?details=true&planDescription=true")
    nodes = [{"nodeId": n["nodeId"], "nodeName": n["nodeName"], "wholeStageCodegenId": n.get("wholeStageCodegenId"),
              "metrics": [{"name": m["name"], "value": m["value"]} for m in n.get("metrics", [])]} for n in d.get("nodes", [])]
    return {"id": d["id"], "status": d["status"], "description": (d.get("description") or "")[:200], "durationMs": d.get("duration"),
            "runningJobIds": d.get("runningJobIds"), "successJobIds": d.get("successJobIds"), "failedJobIds": d.get("failedJobIds"),
            "nodes": nodes, "edges": d.get("edges", []), "planDescription": d.get("planDescription")}


def find_sql_execution(spark, contains: tuple[str, ...]) -> dict | None:
    """The last execution whose physical plan text contains all the given strings."""
    best = None
    for e in get(spark, "/sql?details=false&planDescription=true&length=200"):
        plan = e.get("planDescription") or ""
        if all(c in plan for c in contains):
            if best is None or e["id"] > best["id"]:
                best = e
    return best


def spill_summary(stages: list[dict]) -> dict:
    return {"tasksSpilled": sum(s["tasksSpilled"] for s in stages), "memoryBytesSpilled": sum(s["memoryBytesSpilledTotal"] for s in stages),
            "diskBytesSpilled": sum(s["diskBytesSpilledTotal"] for s in stages)}


def median(xs):
    return statistics.median(xs) if xs else 0
