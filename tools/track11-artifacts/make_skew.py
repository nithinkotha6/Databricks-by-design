"""
Track 11.04 capture: a sort-merge join on customer_id where NULL holds 25% of the rows and one customer (777) holds 15%.
Per-task numbers come from the Spark UI REST API of the running application (stages/<id>/<attempt>/taskSummary and taskList),
for the plain job and for: AQE skew join, salting (N=8), broadcast hint, NULL keys filtered first, NULL filtered + AQE, hot key isolated.

    %TEMP%\\t08venv\\Scripts\\python tools/track11-artifacts/make_skew.py     (writes %TEMP%\\track11\\skew.json)
"""

from __future__ import annotations

import json
import shutil
import statistics
import time
import urllib.request
from datetime import datetime

import pyspark
from pyspark.sql import functions as F

from common import TMP, fresh, save, session

SCRATCH = TMP / "t11skew"
ROWS = 5_000_000
CUSTOMERS = 5000
HOT = 777
SALTS = 8
SHUFFLE = 32
FILES = 16


def get(spark, path: str):
    url = f"{spark.sparkContext.uiWebUrl}/api/v1/applications/{spark.sparkContext.applicationId}{path}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def ts(s: str) -> float:
    return datetime.fromisoformat(s.replace("GMT", "+00:00")).timestamp()


def task_row(t: dict) -> dict:
    m = t.get("taskMetrics") or {}
    sr = m.get("shuffleReadMetrics") or {}
    im = m.get("inputMetrics") or {}
    return {
        "index": t["index"], "durationMs": t.get("duration", 0), "runMs": m.get("executorRunTime", 0),
        "recordsRead": (sr.get("recordsRead") or 0) + (im.get("recordsRead") or 0),
        "shuffleReadBytes": (sr.get("remoteBytesRead") or 0) + (sr.get("localBytesRead") or 0),
        "inputBytes": im.get("bytesRead") or 0,
        "memorySpilledBytes": m.get("memoryBytesSpilled", 0), "diskSpilledBytes": m.get("diskBytesSpilled", 0),
    }


def stage_stats(spark, before: set[int], plan_text: str) -> dict:
    time.sleep(2)
    stages = [s for s in get(spark, "/stages?status=complete") if s["stageId"] not in before]
    reduce = [s for s in stages if s.get("shuffleReadBytes", 0) > 0 and s["numCompleteTasks"] > 1]
    pick = max(reduce, key=lambda s: s["shuffleReadBytes"]) if reduce else max(stages, key=lambda s: s.get("inputBytes", 0))
    sid, att = pick["stageId"], pick["attemptId"]
    tasks = [task_row(t) for t in get(spark, f"/stages/{sid}/{att}/taskList?length=5000&status=SUCCESS")]
    # a union plan can put scan tasks in the same stage as the shuffle read: judge skew on the tasks that read the shuffle
    if reduce:
        tasks = [t for t in tasks if t["shuffleReadBytes"] > 0]
    summary = get(spark, f"/stages/{sid}/{att}/taskSummary?quantiles=0.0,0.25,0.5,0.75,0.9,0.95,1.0")
    dur = [t["durationMs"] for t in tasks]
    rec = [t["recordsRead"] for t in tasks]
    med_d = statistics.median(dur)
    med_r = statistics.median(rec)
    spill_tasks = [t for t in tasks if t["memorySpilledBytes"] or t["diskSpilledBytes"]]
    return {
        "stageId": sid, "stageName": pick["name"][:80], "numTasks": pick["numTasks"],
        "stageDurationMs": round((ts(pick["completionTime"]) - ts(pick["submissionTime"])) * 1000),
        "maxTaskMs": max(dur), "medianTaskMs": med_d, "maxOverMedianMs": round(max(dur) / max(med_d, 1), 2),
        "maxRecords": max(rec), "medianRecords": med_r, "maxOverMedianRecords": round(max(rec) / max(med_r, 1), 2),
        "maxShuffleReadBytes": max(t["shuffleReadBytes"] for t in tasks), "medianShuffleReadBytes": statistics.median(t["shuffleReadBytes"] for t in tasks),
        "tasksThatSpilled": len(spill_tasks), "memorySpilledBytes": sum(t["memorySpilledBytes"] for t in tasks), "diskSpilledBytes": sum(t["diskSpilledBytes"] for t in tasks),
        "durationQuantilesMs": dict(zip(summary.get("quantiles", []), summary.get("duration", []))),
        "recordsReadQuantiles": dict(zip(summary.get("quantiles", []), (summary.get("shuffleReadMetrics") or {}).get("readRecords", []))),
        "tasks": sorted(tasks, key=lambda t: -t["durationMs"]),
        "allStages": [{"stageId": s["stageId"], "tasks": s["numTasks"], "shuffleReadBytes": s.get("shuffleReadBytes", 0), "inputBytes": s.get("inputBytes", 0),
                       "durationMs": round((ts(s["completionTime"]) - ts(s["submissionTime"])) * 1000) if s.get("submissionTime") and s.get("completionTime") else None} for s in sorted(stages, key=lambda s: s["stageId"])],
        "planLines": [ln.strip()[:200] for ln in plan_text.splitlines() if any(k in ln for k in ("Join", "AQEShuffleRead", "Exchange", "ShuffleQueryStage", "isFinalPlan"))][:14],
    }


def main() -> None:
    fresh(SCRATCH)
    spark = session("t11-skew", SCRATCH, ui=True, cores=4, shuffle=SHUFFLE, memory="1g", extra={
        "spark.sql.autoBroadcastJoinThreshold": "-1",
        "spark.sql.adaptive.coalescePartitions.enabled": "false",
    })
    out: dict = {"meta": {"sparkVersion": pyspark.__version__, "rows": ROWS, "customers": CUSTOMERS, "hotCustomer": HOT, "nullShare": 0.25, "hotShare": 0.15, "shufflePartitions": SHUFFLE, "cores": 4, "driverMemory": "1g", "salts": SALTS}}

    r = "pmod(hash(id, 21), 1000) / 1000.0"
    (spark.sql(f"""select id as order_id,
                          case when {r} < 0.25 then cast(null as bigint) when {r} < 0.40 then {HOT}L else cast(1 + pmod(hash(id, 22), {CUSTOMERS}) as bigint) end as customer_id,
                          cast(round(5 + pmod(hash(id, 12), 20000) / 100.0, 2) as double) as price,
                          concat('ship-note-', id, '-', repeat('x', 40)) as note
                   from range(0, {ROWS}, 1, {FILES})""")
     .write.mode("overwrite").parquet((SCRATCH / "orders").as_posix()))
    (spark.sql(f"select id + 1 as customer_id, element_at(array('West','South','East','North','Central'), cast(pmod(id, 5) + 1 as int)) as region, concat('segment-', pmod(id, 7)) as segment from range(0, {CUSTOMERS}, 1, 1)")
     .write.mode("overwrite").parquet((SCRATCH / "customers").as_posix()))
    orders = spark.read.parquet((SCRATCH / "orders").as_posix())
    cust = spark.read.parquet((SCRATCH / "customers").as_posix())
    shares = orders.agg(F.count("*").alias("n"), F.sum(F.col("customer_id").isNull().cast("int")).alias("nulls"), F.sum((F.col("customer_id") == HOT).cast("int")).alias("hot")).collect()[0]
    out["meta"]["measuredShare"] = {"rows": shares["n"], "nullKeyRows": shares["nulls"], "hotKeyRows": shares["hot"], "nullShare": round(shares["nulls"] / shares["n"], 4), "hotShare": round(shares["hot"] / shares["n"], 4)}

    def agg(df):
        return df.agg(F.count("*").alias("rows"), F.round(F.sum("price"), 2).alias("revenue"))

    aqe = {
        "spark.sql.adaptive.enabled": "true", "spark.sql.adaptive.skewJoin.enabled": "true",
        "spark.sql.adaptive.skewJoin.skewedPartitionFactor": "2", "spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes": "1MB",
        "spark.sql.adaptive.advisoryPartitionSizeInBytes": "2MB",
    }
    off = {"spark.sql.adaptive.enabled": "false"}
    nulls = orders.where(F.col("customer_id").isNull()).withColumn("region", F.lit(None).cast("string")).withColumn("segment", F.lit(None).cast("string"))
    non_null_join = lambda: orders.where(F.col("customer_id").isNotNull()).join(cust, "customer_id", "left").unionByName(nulls)
    base_join = lambda: agg(orders.join(cust, "customer_id", "left"))
    salted_orders = orders.withColumn("salt", F.pmod(F.hash("order_id"), F.lit(SALTS)))
    salted_cust = cust.crossJoin(spark.range(SALTS).withColumnRenamed("id", "salt").withColumn("salt", F.col("salt").cast("int")))
    strategies = [
        ("baseline", "Left join (orders kept), AQE off", off, base_join, "SELECT ... FROM orders LEFT JOIN customers USING (customer_id)"),
        ("inner-join", "Same join as an INNER join, AQE off", off, lambda: agg(orders.join(cust, "customer_id")), "INNER JOIN: Spark adds IsNotNull(customer_id) before the shuffle, so the NULL rows never reach a task"),
        ("aqe-skew-join", "AQE skew join on (small thresholds)", aqe, base_join, "same left join; spark.sql.adaptive.skewJoin.enabled=true, factor 2, threshold 1MB, advisory 2MB"),
        ("salting", f"Salting, N={SALTS}", off, lambda: agg(salted_orders.join(salted_cust, ["customer_id", "salt"], "left")), f"orders get salt = pmod(hash(order_id), {SALTS}); customers are replicated {SALTS}x; left join on (customer_id, salt)"),
        ("broadcast", "Broadcast hint on the small side", off, lambda: agg(orders.join(F.broadcast(cust), "customer_id", "left")), "orders LEFT JOIN broadcast(customers)"),
        ("filter-null", "NULL keys split off first", off, lambda: agg(non_null_join()), "join only the rows with a customer_id, append the NULL-key rows with NULL customer columns (same result as the left join)"),
        ("filter-null-aqe", "NULL split off first + AQE skew join", aqe, lambda: agg(non_null_join()), "NULL split plus the AQE settings above"),
        ("isolate-hot-key", "NULL and hot key handled separately", off,
         lambda: agg(orders.where((F.col("customer_id") != HOT) & F.col("customer_id").isNotNull()).join(cust, "customer_id", "left")
                     .unionByName(orders.where(F.col("customer_id") == HOT).join(F.broadcast(cust.where(F.col("customer_id") == HOT)), "customer_id", "left"))
                     .unionByName(nulls)), "non-hot rows: shuffle join; hot-key rows: broadcast join with the one customer row; NULL rows appended"),
    ]
    # warm-up so the first strategy is not penalised by cold JIT and file cache
    spark.conf.set("spark.sql.adaptive.enabled", "false")
    base_join().collect()

    out["strategies"] = {}
    for key, title, confs, build, how in strategies:
        for k, v in confs.items():
            spark.conf.set(k, v)
        walls = []
        res = None
        for rep in range(2):
            before = {s["stageId"] for s in get(spark, "/stages")}
            df = build()
            t0 = time.perf_counter()
            res = df.collect()[0].asDict()
            walls.append(round(time.perf_counter() - t0, 2))
            plan = df._jdf.queryExecution().executedPlan().toString()
            st = stage_stats(spark, before, plan)
        out["strategies"][key] = {"key": key, "title": title, "how": how, "confs": confs, "wallSecondsRuns": walls, "result": res, **st}
        print(key, walls, "tasks", st["numTasks"], "max/median ms", st["maxOverMedianMs"], "records", st["maxOverMedianRecords"], "spill", st["tasksThatSpilled"], flush=True)

    save("skew.json", out)
    spark.stop()
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
