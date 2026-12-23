"""
Track 14.03 capture: memory failures and spill, all in Spark local mode on one laptop (driver and executor are the SAME JVM, so `spark.driver.memory`
is the heap every task runs in).

    %TEMP%\\t08venv\\Scripts\\python tools/track14-artifacts/make_memory.py <scenario>|all     (writes %TEMP%\\track14\\mem_<scenario>.json)

executorOom       one task aggregates far more than the heap (collect_list on a single key), then the same logic over many keys
maxResultSize     collect() of a big frame with spark.driver.maxResultSize = 1m, then limit / aggregate
toPandas          toPandas() of a big frame with a small driver heap (Arrow on), then limit / iterate
broadcastOom      a BROADCAST hint on a big table with a small driver heap
broadcastTimeout  a BROADCAST hint with spark.sql.broadcastTimeout = 1
broadcastRefused  the optimizer and the hint refusing to broadcast (plans only)
spill             the same sort with ample memory, with little memory (spills) and with little memory but more partitions; per-task spill from the REST API

Each scenario runs in its own process (a fresh JVM with its own heap); `all` spawns them one by one.
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
import traceback

from pyspark.sql import functions as F

from common import TMP, error_info, fresh, get, orders, save, session, versions
from uicap import executors, find_sql_execution, spill_summary, sql_execution, stage_detail
from uicap import job_row

SCRATCH = TMP / "t14mem"


def timed(fn):
    t0 = time.perf_counter()
    try:
        r = fn()
        return {"ok": True, "seconds": round(time.perf_counter() - t0, 2), "result": r}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "seconds": round(time.perf_counter() - t0, 2), "error": error_info(e, max_lines=10, max_chars=1800)}


def conf_dump(spark, keys: list[str]) -> dict:
    out = {}
    for k in keys:
        try:
            out[k] = spark.conf.get(k, "(default)")
        except Exception:  # noqa: BLE001  (spark.conf.get cannot render some byte-size defaults in 4.0)
            out[k] = "(default)"
    return out


def first_error_lines(res: dict) -> None:
    if not res.get("ok"):
        print("   error:", res["error"]["pythonClass"], res["error"].get("javaClass"), "|", res["error"]["message"][:240].replace("\n", " "))


def failed_stage_tasks(spark) -> list[dict]:
    """Failed stages of the application with their failure reason and the failed task rows (REST API)."""
    out = []
    try:
        for s in get(spark, "/stages?status=failed"):
            d = stage_detail(spark, s)
            out.append({"stageId": d["stageId"], "name": d["name"], "failureReason": d["failureReason"], "tasks": [t for t in d["tasks"] if t["status"] == "FAILED"][:3], "tasksFailed": d["tasksFailed"]})
    except Exception as e:  # noqa: BLE001
        out.append({"error": str(e)[:200]})
    return out


def executor_oom() -> dict:
    spark = session("t14-oom", SCRATCH, ui=True, cores=2, shuffle=4, memory="512m", extra={"spark.task.maxFailures": "1"})
    keys = ["spark.driver.memory", "spark.executor.memory", "spark.memory.fraction", "spark.memory.storageFraction", "spark.task.maxFailures", "spark.master"]
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys), "heapMaxMb": round(spark.sparkContext._jvm.java.lang.Runtime.getRuntime().maxMemory() / 1048576)}}
    code_bad = ("orders = ...  # 6,000,000 invented rows\n"
                "orders.groupBy(F.lit(1).alias('k')).agg(F.collect_list(F.struct('order_id', 'customer_id', 'price', 'region', 'order_ts')).alias('rows')).select(F.size('rows')).collect()")
    big = lambda: orders(spark, 0, 6_000_000, parts=2).groupBy(F.lit(1).alias("k")).agg(F.collect_list(F.struct("order_id", "customer_id", "price", "region", "order_ts")).alias("rows")).select(F.size("rows").alias("n")).collect()[0]["n"]
    r = timed(big)
    first_error_lines(r)
    r["code"] = code_bad
    r["failedStages"] = failed_stage_tasks(spark)
    out["oversizedPartition"] = r
    try:
        out["jvmAliveAfterFailure"] = spark.range(1).count() == 1
    except Exception:  # noqa: BLE001
        out["jvmAliveAfterFailure"] = False
    print("   jvm alive after OOM:", out["jvmAliveAfterFailure"])
    try:
        out["executors"] = executors(spark)
    except Exception as e:  # noqa: BLE001
        out["executors"] = [{"error": str(e)[:200]}]
    return out


def executor_oom_fix() -> dict:
    """The same 6,000,000 rows and heap, but 5,000 groups instead of one: no single task holds more than a sliver. A separate process: the JVM may not survive the OOM."""
    spark = session("t14-oomfix", SCRATCH, ui=True, cores=2, shuffle=4, memory="512m", extra={"spark.task.maxFailures": "1"})
    out: dict = {"meta": {**versions(), "heapMaxMb": round(spark.sparkContext._jvm.java.lang.Runtime.getRuntime().maxMemory() / 1048576)}}
    code_ok = ("orders.groupBy('customer_id').agg(F.collect_list(F.struct('order_id', 'price', 'region', 'order_ts')).alias('rows')).select(F.max(F.size('rows'))).collect()  # 5,000 groups instead of one")
    ok = lambda: orders(spark, 0, 6_000_000, parts=2).groupBy("customer_id").agg(F.collect_list(F.struct("order_id", "price", "region", "order_ts")).alias("rows")).select(F.max(F.size("rows")).alias("n")).collect()[0]["n"]
    r2 = timed(ok)
    r2["code"] = code_ok
    first_error_lines(r2)
    out["spreadOverManyKeys"] = r2
    try:
        out["executors"] = executors(spark)
    except Exception as e:  # noqa: BLE001
        out["executors"] = [{"error": str(e)[:200]}]
    return out


def max_result_size() -> dict:
    spark = session("t14-maxresult", SCRATCH, ui=False, cores=4, shuffle=4, memory="2g", extra={"spark.driver.maxResultSize": "1m"})
    keys = ["spark.driver.memory", "spark.driver.maxResultSize", "spark.master"]
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys), "rows": 300_000, "partitions": 8}}
    df = orders(spark, 0, 300_000, parts=8)
    r = timed(lambda: len(df.collect()))
    r["code"] = "df = orders(spark, 0, 300_000, parts=8)\nrows = df.collect()   # spark.driver.maxResultSize = 1m"
    first_error_lines(r)
    out["collectAll"] = r
    r2 = timed(lambda: len(df.limit(1000).collect()))
    r2["code"] = "df.limit(1000).collect()"
    out["limit"] = r2
    r3 = timed(lambda: [x.asDict() for x in df.groupBy("region").agg(F.count("*").alias("orders"), F.round(F.sum("price"), 2).alias("revenue")).orderBy("region").collect()])
    r3["code"] = "df.groupBy('region').agg(F.count('*'), F.sum('price')).collect()   # aggregate on the cluster, move 5 rows"
    out["aggregateFirst"] = r3
    spark.stop()
    return out


def to_pandas() -> dict:
    spark = session("t14-topandas", SCRATCH, ui=False, cores=4, shuffle=4, memory="512m",
                    extra={"spark.sql.execution.arrow.pyspark.enabled": "true", "spark.driver.maxResultSize": "0"})
    keys = ["spark.driver.memory", "spark.driver.maxResultSize", "spark.sql.execution.arrow.pyspark.enabled", "spark.sql.execution.arrow.pyspark.fallback.enabled", "spark.master"]
    rows = 6_000_000
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys), "rows": rows, "heapMaxMb": round(spark.sparkContext._jvm.java.lang.Runtime.getRuntime().maxMemory() / 1048576)}}
    df = orders(spark, 0, rows, parts=8)
    r = timed(lambda: int(df.toPandas().shape[0]))
    r["code"] = "df = orders(spark, 0, 6_000_000, parts=8)\npdf = df.toPandas()   # driver heap 512m, Arrow on"
    first_error_lines(r)
    out["toPandasAll"] = r
    try:
        out["jvmAliveAfterFailure"] = spark.range(1).count() == 1
    except Exception:  # noqa: BLE001
        out["jvmAliveAfterFailure"] = False
    print("   jvm alive:", out["jvmAliveAfterFailure"])
    return out


def to_pandas_fix() -> dict:
    spark = session("t14-topandasfix", SCRATCH, ui=False, cores=4, shuffle=4, memory="512m",
                    extra={"spark.sql.execution.arrow.pyspark.enabled": "true", "spark.driver.maxResultSize": "0"})
    out: dict = {"meta": {**versions()}}
    df = orders(spark, 0, 6_000_000, parts=8)
    r2 = timed(lambda: int(df.limit(100_000).toPandas().shape[0]))
    r2["code"] = "df.limit(100_000).toPandas()"
    out["toPandasLimit"] = r2

    def it():
        n = 0
        for _ in df.toLocalIterator():
            n += 1
            if n >= 1_000_000:
                break
        return n
    r3 = timed(it)
    r3["code"] = "for row in df.toLocalIterator(): ...   # one partition at a time (first 1,000,000 rows)"
    out["toLocalIterator"] = r3
    return out


def broadcast_oom() -> dict:
    spark = session("t14-bcast-oom", SCRATCH, ui=False, cores=2, shuffle=4, memory="512m", extra={"spark.driver.maxResultSize": "0"})
    keys = ["spark.driver.memory", "spark.driver.maxResultSize", "spark.sql.autoBroadcastJoinThreshold", "spark.sql.broadcastTimeout", "spark.sql.adaptive.enabled", "spark.master"]
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys), "heapMaxMb": round(spark.sparkContext._jvm.java.lang.Runtime.getRuntime().maxMemory() / 1048576)}}
    orders(spark, 0, 2_000_000, parts=4).createOrReplaceTempView("orders")
    orders(spark, 0, 8_000_000, parts=8).withColumn("note", F.concat(F.lit("customer note "), F.col("order_id").cast("string"))).selectExpr("order_id as customer_id", "region as segment", "note").createOrReplaceTempView("customers_big")
    sql = ("SELECT /*+ BROADCAST(c) */ o.region, count(*) AS n FROM orders o JOIN customers_big c ON o.customer_id = c.customer_id GROUP BY o.region")
    r = timed(lambda: len(spark.sql(sql).collect()))
    r["code"] = "spark.sql(\"SELECT /*+ BROADCAST(c) */ ... FROM orders o JOIN customers_big c ON o.customer_id = c.customer_id ...\")   # customers_big: 8,000,000 rows"
    first_error_lines(r)
    out["forcedBroadcastBigSide"] = r
    spark.stop()
    return out


def broadcast_timeout() -> dict:
    spark = session("t14-bcast-timeout", SCRATCH, ui=False, cores=4, shuffle=4, memory="2g", extra={"spark.sql.broadcastTimeout": "1", "spark.sql.adaptive.enabled": "false"})
    keys = ["spark.driver.memory", "spark.sql.autoBroadcastJoinThreshold", "spark.sql.broadcastTimeout", "spark.sql.adaptive.enabled", "spark.master"]
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys)}}
    orders(spark, 0, 1_000_000, parts=4).createOrReplaceTempView("orders")
    # a build side that takes longer than 1 second to produce: a UDF-free, CPU-heavy projection over 3M rows
    orders(spark, 0, 3_000_000, parts=2).selectExpr("order_id as customer_id", "sha2(cast(order_id as string), 512) as token").createOrReplaceTempView("customers_slow")
    sql = ("SELECT /*+ BROADCAST(c) */ o.region, count(*) AS n FROM orders o JOIN customers_slow c ON o.customer_id = c.customer_id GROUP BY o.region")
    r = timed(lambda: len(spark.sql(sql).collect()))
    r["code"] = "spark.conf.set('spark.sql.broadcastTimeout', '1')\nspark.sql(\"SELECT /*+ BROADCAST(c) */ ... JOIN customers_slow c ...\")   # AQE off"
    first_error_lines(r)
    out["forcedBroadcastTimeout"] = r
    spark.stop()
    return out


def broadcast_refused() -> dict:
    spark = session("t14-bcast-refused", SCRATCH, ui=False, cores=4, shuffle=4, memory="2g", extra={"spark.sql.adaptive.enabled": "false"})
    keys = ["spark.sql.autoBroadcastJoinThreshold", "spark.sql.adaptive.enabled", "spark.master"]
    out: dict = {"meta": {**versions(), "settings": conf_dump(spark, keys)}, "plans": {}}
    orders(spark, 0, 1_000_000, parts=4).write.format("delta").save((SCRATCH / "orders").as_posix())
    spark.range(1, 5001).selectExpr("id as customer_id", "concat('Customer ', id) as customer_name", "'Retail' as segment").write.format("delta").save((SCRATCH / "customers").as_posix())
    spark.read.format("delta").load((SCRATCH / "orders").as_posix()).createOrReplaceTempView("orders")
    spark.read.format("delta").load((SCRATCH / "customers").as_posix()).createOrReplaceTempView("customers")

    def strategy(sql: str) -> dict:
        plan = spark.sql("EXPLAIN " + sql).collect()[0][0]
        joins = [ln.strip() for ln in plan.splitlines() if "Join" in ln]
        return {"sql": sql, "joinLines": [j[:160] for j in joins], "strategy": "BroadcastHashJoin" if any("BroadcastHashJoin" in j for j in joins) else "SortMergeJoin" if any("SortMergeJoin" in j for j in joins) else "other"}

    base = "SELECT o.region, count(*) FROM orders o JOIN customers c ON o.customer_id = c.customer_id GROUP BY o.region"
    out["plans"]["underThreshold"] = {**strategy(base), "note": "customers is far below the 10 MB default autoBroadcastJoinThreshold"}
    spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "1b")
    out["plans"]["thresholdOff"] = {**strategy(base), "note": "autoBroadcastJoinThreshold = 1b: effectively no automatic broadcast (open-source Spark 4.0 rejects the documented -1 when it is set at run time with spark.conf.set: NumberFormatException)"}
    out["plans"]["hintOverridesThresholdOff"] = {**strategy(base.replace("SELECT", "SELECT /*+ BROADCAST(c) */")), "note": "the hint works even with the threshold off"}
    spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "10485760")
    left = "SELECT /*+ BROADCAST(o) */ o.region, count(*) FROM orders o LEFT JOIN customers c ON o.customer_id = c.customer_id GROUP BY o.region"
    out["plans"]["hintOnPreservedSideIgnored"] = {**strategy(left), "note": "BROADCAST(o) on the preserved (left) side of a LEFT OUTER JOIN cannot be honoured: that side cannot be the build side"}
    spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "1024")
    out["plans"]["overThreshold"] = {**strategy(base), "note": "a 1 KB threshold: customers is now too big to broadcast automatically"}
    spark.stop()
    return out


def spill() -> dict:
    out: dict = {"meta": {**versions(), "rows": 4_000_000, "note": "same sort of 4,000,000 wide order rows; only memory and partition count change"}, "runs": {}}
    return out


SPILL_RUNS = {
    "ample": {"label": "Normal run: ample memory", "memory": "4g", "fraction": "0.6", "storage": "0.5", "shuffle": 2, "cores": 2},
    "spilling": {"label": "Spilling run: little memory per task", "memory": "1g", "fraction": "0.3", "storage": "0.5", "shuffle": 2, "cores": 2},
    "moreTasks": {"label": "Same little memory, more partitions", "memory": "1g", "fraction": "0.3", "storage": "0.5", "shuffle": 32, "cores": 2},
}


def spill_run(key: str) -> dict:
    cfg = SPILL_RUNS[key]
    fresh(SCRATCH / f"spill_{key}")
    spark = session(f"t14-spill-{key}", SCRATCH / f"spill_{key}", ui=True, cores=cfg["cores"], shuffle=cfg["shuffle"], memory=cfg["memory"], extra={
        "spark.memory.fraction": cfg["fraction"], "spark.memory.storageFraction": cfg["storage"], "spark.sql.adaptive.enabled": "false",
        "spark.executor.metrics.pollingInterval": "100ms", "spark.sql.autoBroadcastJoinThreshold": "1b"})
    keys = ["spark.driver.memory", "spark.memory.fraction", "spark.memory.storageFraction", "spark.sql.shuffle.partitions", "spark.sql.adaptive.enabled", "spark.master"]
    heap_mb = round(spark.sparkContext._jvm.java.lang.Runtime.getRuntime().maxMemory() / 1048576)
    code = ("wide = orders(spark, 0, 4_000_000, parts=8).withColumn('note', F.concat(F.lit('order note '), F.col('order_id').cast('string'), F.lit(' / '), F.col('region')))\n"
            "wide.orderBy('price', 'order_id').write.format('noop').mode('overwrite').save()   # a global sort: range shuffle + sort per task")
    df = orders(spark, 0, 4_000_000, parts=8).withColumn("note", F.concat(F.lit("order note "), F.col("order_id").cast("string"), F.lit(" / "), F.col("region")))
    r = timed(lambda: df.orderBy("price", "order_id").write.format("noop").mode("overwrite").save())
    first_error_lines(r)
    time.sleep(3)
    ex = find_sql_execution(spark, ("Sort",))
    sqlx = sql_execution(spark, ex["id"]) if ex else None
    job_ids = sorted(set(((sqlx or {}).get("successJobIds") or []) + ((sqlx or {}).get("failedJobIds") or [])))
    jobs = [job_row(j) for j in get(spark, "/jobs") if j["jobId"] in job_ids]
    stage_ids = sorted({sid for j in get(spark, "/jobs") if j["jobId"] in job_ids for sid in j["stageIds"]})
    stages = [stage_detail(spark, s) for s in sorted(get(spark, "/stages"), key=lambda s: s["stageId"]) if s["stageId"] in stage_ids and s["numTasks"] > 0]
    sort_nodes = [{"nodeName": n["nodeName"], "metrics": [m for m in n["metrics"] if any(w in m["name"] for w in ("spill", "peak", "sort time", "number of output rows", "data size"))]} for n in (sqlx or {"nodes": []})["nodes"] if "Sort" in n["nodeName"] or "Exchange" in n["nodeName"]]
    run = {"key": key, "label": cfg["label"], "settings": conf_dump(spark, keys), "heapMaxMb": heap_mb, "shufflePartitions": cfg["shuffle"], "cores": cfg["cores"], "code": code,
           "run": r, "stages": stages, "spill": spill_summary(stages), "operatorMetrics": sort_nodes, "executors": executors(spark), "jobs": jobs}
    print(key, "seconds", r["seconds"], "spill", run["spill"], "gc", [e["totalGCTimeMs"] for e in run["executors"]])
    spark.stop()
    return run


SCENARIOS = {"executorOom": executor_oom, "executorOomFix": executor_oom_fix, "maxResultSize": max_result_size, "toPandas": to_pandas, "toPandasFix": to_pandas_fix, "broadcastOom": broadcast_oom,
             "broadcastTimeout": broadcast_timeout, "broadcastRefused": broadcast_refused}

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    SCRATCH.mkdir(parents=True, exist_ok=True)
    if which == "all":
        for name in [*SCENARIOS, *(f"spill:{k}" for k in SPILL_RUNS)]:
            subprocess.run([sys.executable, __file__, name], check=False)
    elif which.startswith("spill:"):
        save(f"mem_spill_{which.split(':')[1]}.json", spill_run(which.split(":")[1]))
    else:
        try:
            save(f"mem_{which}.json", SCENARIOS[which]())
        except Exception:
            traceback.print_exc()
            raise
