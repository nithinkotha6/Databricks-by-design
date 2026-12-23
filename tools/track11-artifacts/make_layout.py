"""
Track 11.03 capture: the SAME 1,000,000 orders laid out five ways, then a query mix (date, customer, both) per layout:
files really read, file counts, directories, OPTIMIZE metrics. Includes liquid clustering (CLUSTER BY), ALTER TABLE ... CLUSTER BY and an
incremental-append check (Z-ORDER rewrites vs liquid clustering rewrites).

    %TEMP%\\t08venv\\Scripts\\python tools/track11-artifacts/make_layout.py     (writes %TEMP%\\track11\\layout.json)
"""

from __future__ import annotations

import shutil
import time

import pyspark

from common import TMP, active_files, commit_summary, create_table, detail, dir_stats, files_read, fresh, orders, save, scan_metrics, session, size_distribution

SCRATCH = TMP / "t11layout"
ROWS = 1_000_000
DAYS = 90
CUSTOMERS = 10_000
TARGET_FILES = 32
QUERIES = {
    "date": "order_date = DATE'2026-02-10'",
    "customer": "customer_id = 4242",
    "both": "order_date = DATE'2026-02-10' AND customer_id = 4242",
}


def src(spark, start=0, n=ROWS):
    return orders(spark, start, n, parts=8, days=DAYS, customers=CUSTOMERS)


def nversions(p) -> int:
    return len(list((p / "_delta_log").glob("*.json")))


def shape(spark, p) -> dict:
    files = active_files(p)
    d = detail(spark, p)
    return {"numFiles": d["numFiles"], "sizeInBytes": d["sizeInBytes"], "sizes": size_distribution(files), **dir_stats(p),
            "partitionColumns": d.get("partitionColumns"), "clusteringColumns": d.get("clusteringColumns")}


def queries(spark, p) -> dict:
    out = {}
    total = len(active_files(p))
    for k, pred in QUERIES.items():
        df = spark.read.format("delta").load(p.as_posix()).where(pred)
        scan = scan_metrics(df)
        n = scan["numFiles"]
        matching = files_read(df)
        secs = []
        rows = 0
        for _ in range(2):
            t0 = time.perf_counter()
            rows = spark.read.format("delta").load(p.as_posix()).where(pred).count()
            secs.append(round(time.perf_counter() - t0, 3))
        out[k] = {"predicate": pred, "filesRead": n, "filesWithMatchingRows": matching, "scanBytes": scan.get("filesSize"), "totalFiles": total, "rows": rows, "bestSeconds": min(secs)}
    t0 = time.perf_counter()
    spark.read.format("delta").load(p.as_posix()).count()
    out["fullScanCountSeconds"] = round(time.perf_counter() - t0, 3)
    return out


def last_commit(p) -> dict:
    return commit_summary(p, nversions(p) - 1, max_actions=2)


def main() -> None:
    fresh(SCRATCH)
    spark = session("t11-layout", SCRATCH, shuffle=8, memory="2g")
    out: dict = {"meta": {"sparkVersion": pyspark.__version__, "deltaVersion": "4.0.0", "rows": ROWS, "days": DAYS, "customers": CUSTOMERS, "queries": QUERIES, "targetFiles": TARGET_FILES}}
    L: dict = {}

    def write(p, df, mode="append"):
        t0 = time.perf_counter()
        df.write.format("delta").mode(mode).save(p.as_posix())
        return round(time.perf_counter() - t0, 1)

    # 0 random / unpartitioned reference
    p0 = SCRATCH / "unpartitioned"
    create_table(spark, p0)
    w = write(p0, src(spark).repartition(TARGET_FILES))
    L["unpartitioned"] = {"title": "Unpartitioned, written as-is (random layout)", "writeSeconds": w, "shape": shape(spark, p0), "queries": queries(spark, p0)}
    avg = L["unpartitioned"]["shape"]["sizes"]["totalBytes"] // TARGET_FILES
    spark.conf.set("spark.databricks.delta.optimize.maxFileSize", str(avg))
    out["meta"]["optimizeMaxFileSizeBytes"] = avg

    # 1 partitioned by date (low cardinality)
    p1 = SCRATCH / "part_date"
    create_table(spark, p1, partition_by="order_date")
    w = write(p1, src(spark).repartition("order_date"))
    L["partitionedByDate"] = {"title": "PARTITIONED BY (order_date): 90 directories", "writeSeconds": w, "shape": shape(spark, p1), "queries": queries(spark, p1)}

    # 2 partitioned by customer_id (high cardinality)
    p2 = SCRATCH / "part_customer"
    create_table(spark, p2, partition_by="customer_id")
    w = write(p2, src(spark).repartition("customer_id"))
    L["partitionedByCustomer"] = {"title": "PARTITIONED BY (customer_id): one directory per customer", "writeSeconds": w, "shape": shape(spark, p2), "queries": queries(spark, p2)}

    # 3 Z-ORDER
    p3 = SCRATCH / "zorder"
    create_table(spark, p3)
    write(p3, src(spark).repartition(TARGET_FILES))
    t0 = time.perf_counter()
    spark.sql(f"OPTIMIZE delta.`{p3.as_posix()}` ZORDER BY (order_date, customer_id)").collect()
    sec = round(time.perf_counter() - t0, 1)
    L["zorder"] = {"title": "Unpartitioned, then OPTIMIZE ZORDER BY (order_date, customer_id)", "optimizeSeconds": sec, "optimizeCommit": last_commit(p3), "shape": shape(spark, p3), "queries": queries(spark, p3)}
    # append new data then OPTIMIZE ZORDER again: how much is rewritten?
    write(p3, src(spark, ROWS, 100_000).repartition(4))
    t0 = time.perf_counter()
    spark.sql(f"OPTIMIZE delta.`{p3.as_posix()}` ZORDER BY (order_date, customer_id)").collect()
    L["zorder"]["afterAppendOptimize"] = {"seconds": round(time.perf_counter() - t0, 1), "appendedRows": 100_000, "commit": last_commit(p3), "shape": shape(spark, p3)}

    # 4 liquid clustering
    p4 = SCRATCH / "liquid"
    try:
        create_table(spark, p4, cluster_by="order_date, customer_id")
        write(p4, src(spark).repartition(TARGET_FILES))
        before = shape(spark, p4)
        t0 = time.perf_counter()
        spark.sql(f"OPTIMIZE delta.`{p4.as_posix()}`").collect()
        sec = round(time.perf_counter() - t0, 1)
        L["liquid"] = {"title": "CLUSTER BY (order_date, customer_id), then OPTIMIZE", "supported": True, "shapeBeforeOptimize": before, "optimizeSeconds": sec, "optimizeCommit": last_commit(p4), "shape": shape(spark, p4), "queries": queries(spark, p4)}
        # incremental: append then OPTIMIZE rewrites only the new (unclustered) files
        write(p4, src(spark, ROWS, 100_000).repartition(4))
        t0 = time.perf_counter()
        spark.sql(f"OPTIMIZE delta.`{p4.as_posix()}`").collect()
        L["liquid"]["afterAppendOptimize"] = {"seconds": round(time.perf_counter() - t0, 1), "appendedRows": 100_000, "commit": last_commit(p4), "shape": shape(spark, p4)}
        # 5 change the clustering keys
        spark.sql(f"ALTER TABLE delta.`{p4.as_posix()}` CLUSTER BY (customer_id)")
        alter = last_commit(p4)
        q_after_alter = queries(spark, p4)
        t0 = time.perf_counter()
        spark.sql(f"OPTIMIZE delta.`{p4.as_posix()}`").collect()
        opt1 = {"seconds": round(time.perf_counter() - t0, 1), "commit": last_commit(p4), "shape": shape(spark, p4), "queries": queries(spark, p4)}
        full = None
        try:
            t0 = time.perf_counter()
            spark.sql(f"OPTIMIZE delta.`{p4.as_posix()}` FULL").collect()
            full = {"supported": True, "seconds": round(time.perf_counter() - t0, 1), "commit": last_commit(p4), "shape": shape(spark, p4), "queries": queries(spark, p4)}
        except Exception as e:
            full = {"supported": False, "error": str(e)[:500]}
        L["liquidChangeKeys"] = {"title": "ALTER TABLE ... CLUSTER BY (customer_id), then OPTIMIZE", "alterCommit": alter, "queriesAfterAlterBeforeOptimize": q_after_alter, "afterOptimize": opt1, "afterOptimizeFull": full, "detail": detail(spark, p4)}
    except Exception as e:
        L["liquid"] = {"supported": False, "error": str(e)[:800]}
    # CLUSTER BY AUTO is Databricks-only: try it so the error is real
    try:
        pa = SCRATCH / "liquid_auto"
        spark.sql(f"CREATE TABLE delta.`{pa.as_posix()}` (order_id long, order_date date) USING delta CLUSTER BY AUTO LOCATION '{pa.as_posix()}'")
        out["clusterByAuto"] = {"supported": True}
    except Exception as e:
        out["clusterByAuto"] = {"supported": False, "error": str(e)[:400]}

    out["layouts"] = L
    save("layout.json", out)
    spark.stop()
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
