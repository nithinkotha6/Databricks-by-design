"""
Track 14.01 capture: ONE small query (a join and an aggregation over 1,000,000 generated orders) with the Spark UI REST API read back afterwards:
the jobs list, the stages list, the task summary of every stage, a few task rows of the heaviest stage, the executors tab and the SQL tab
(plan nodes with per-operator metrics). The lesson draws a replica of the UI from this.

    %TEMP%\\t08venv\\Scripts\\python tools/track14-artifacts/make_ui.py        AQE off: one job per action, clean jobs -> stages -> tasks (ui.json)
    %TEMP%\\t08venv\\Scripts\\python tools/track14-artifacts/make_ui.py aqe    AQE on (the Databricks default): one job per query stage, skipped stages (ui_aqe.json)
"""

from __future__ import annotations

import sys
import time

from pyspark.sql import functions as F

from common import TMP, fresh, get, orders, save, session, versions
from uicap import executors, find_sql_execution, job_row, sql_execution, stage_detail, stage_row

SCRATCH = TMP / "t14ui"
ROWS = 1_000_000
CUSTOMERS = 5000
SHUFFLE = 8
QUERY_SQL = """SELECT c.segment, o.region, COUNT(*) AS orders, ROUND(SUM(o.price), 2) AS revenue, ROUND(AVG(o.price), 2) AS avg_price
FROM delta.`/lake/silver/orders` o
JOIN delta.`/lake/silver/customers` c ON o.customer_id = c.customer_id
WHERE o.price > 10
GROUP BY c.segment, o.region
ORDER BY revenue DESC"""


def main(aqe: bool) -> None:
    fresh(SCRATCH)
    spark = session("t14-ui", SCRATCH, ui=True, cores=4, shuffle=SHUFFLE, memory="2g", extra={
        "spark.sql.autoBroadcastJoinThreshold": "-1",  # a sort-merge join, so the join has a shuffle on both sides
        "spark.sql.adaptive.enabled": "true" if aqe else "false",
    })
    orders_p, cust_p = (SCRATCH / "orders").as_posix(), (SCRATCH / "customers").as_posix()
    orders(spark, 0, ROWS, parts=8, customers=CUSTOMERS).write.format("delta").save(orders_p)
    spark.range(1, CUSTOMERS + 1).select(F.col("id").alias("customer_id"), F.concat(F.lit("Customer "), F.col("id").cast("string")).alias("customer_name"),
                                         F.element_at(F.array(F.lit("Retail"), F.lit("Wholesale"), F.lit("Industrial")), (F.pmod(F.hash("id"), F.lit(3)) + 1).cast("int")).alias("segment")
                                         ).coalesce(1).write.format("delta").save(cust_p)
    sql = QUERY_SQL.replace("/lake/silver/orders", orders_p).replace("/lake/silver/customers", cust_p)
    before_jobs = {j["jobId"] for j in get(spark, "/jobs")}
    t0 = time.perf_counter()
    rows = spark.sql(sql).collect()
    seconds = round(time.perf_counter() - t0, 2)
    time.sleep(3)
    ex = find_sql_execution(spark, ("Join", "HashAggregate"))
    assert ex, "no SQL execution with a join and an aggregate"
    sqlx = sql_execution(spark, ex["id"])
    job_ids = sorted(set((sqlx["successJobIds"] or []) + (sqlx["failedJobIds"] or [])))
    jobs = [job_row(j) for j in get(spark, "/jobs") if j["jobId"] in job_ids]
    all_stages = get(spark, "/stages")
    stage_ids = sorted({sid for j in get(spark, "/jobs") if j["jobId"] in job_ids for sid in j["stageIds"]})
    stages = [s for s in all_stages if s["stageId"] in stage_ids]
    stage_rows = [stage_row(s) for s in sorted(stages, key=lambda s: s["stageId"])]
    details = [stage_detail(spark, s) for s in sorted(stages, key=lambda s: s["stageId"]) if s["status"] == "COMPLETE" and s["numTasks"] > 0]
    app = get(spark, "")
    out = {
        "meta": {**versions(), "rows": ROWS, "customers": CUSTOMERS, "shufflePartitions": SHUFFLE, "cores": 4, "driverMemory": "2g", "autoBroadcastJoinThreshold": -1, "aqeEnabled": spark.conf.get("spark.sql.adaptive.enabled"),
                 "applicationName": app["name"], "querySeconds": seconds, "resultRows": len(rows), "executionId": ex["id"]},
        "querySql": QUERY_SQL,
        "resultSample": [r.asDict() for r in rows[:6]],
        "jobs": jobs, "stages": stage_rows, "stageDetails": details, "executors": executors(spark), "sql": sqlx,
    }
    print("jobs", len(jobs), "stages", len(stage_rows), "details", len(details), "nodes", len(sqlx["nodes"]), "seconds", seconds)
    save("ui_aqe.json" if aqe else "ui.json", out)
    spark.stop()


if __name__ == "__main__":
    main(aqe=len(sys.argv) > 1 and sys.argv[1] == "aqe")
