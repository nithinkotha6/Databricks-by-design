"""
Track 11.02 capture: per-file stats in the _delta_log, files really read for clustered vs random layout of the same 200,000 orders,
a column beyond delta.dataSkippingNumIndexedCols (no stats -> no skipping) and delta.dataSkippingStatsColumns.

    %TEMP%\\t08venv\\Scripts\\python tools/track11-artifacts/make_skipping.py     (writes %TEMP%\\track11\\skipping.json)
"""

from __future__ import annotations

import json
import shutil

import pyspark
from pyspark.sql import functions as F

from common import TMP, active_files, create_table, detail, files_read, fresh, orders, save, scan_metrics, session

SCRATCH = TMP / "t11skip"
DDL = "order_id long, order_date date, customer_id long, price double, region string, order_ts timestamp"
ROWS = 200_000
FILES = 100

QUERIES = {
    "one-day": ("order_date = DATE'2026-02-10'", "order_date = '2026-02-10'"),
    "one-week": ("order_date BETWEEN DATE'2026-02-10' AND DATE'2026-02-16'", "order_date between '2026-02-10' and '2026-02-16'"),
    "one-customer": ("customer_id = 4242", "customer_id = 4242"),
    "order-ts-day": ("order_ts >= TIMESTAMP'2026-02-10 00:00:00' AND order_ts < TIMESTAMP'2026-02-11 00:00:00'", "order_ts >= '2026-02-10 00:00:00' and order_ts < '2026-02-11 00:00:00'"),
    "price": ("price > 204.5", "price > 204.5"),
}


def frame(spark, clustered: bool):
    df = orders(spark, 0, ROWS, parts=8, days=100).select("order_id", "order_date", "customer_id", "price", "region", "order_ts")
    if clustered:
        return df.withColumn("_day", F.datediff("order_date", F.lit("2026-01-01").cast("date"))).repartitionByRange(FILES, "_day").drop("_day")
    return df.repartition(FILES)


def build(spark, name: str, clustered: bool, props: dict):
    p = SCRATCH / name
    create_table(spark, p, ddl=DDL, props=props)
    frame(spark, clustered).write.format("delta").mode("append").save(p.as_posix())
    return p


def stats_sample(p, n=3) -> list[dict]:
    out = []
    for a in sorted(active_files(p), key=lambda f: json.loads(f["stats"])["minValues"].get("order_date", ""))[:n]:
        out.append({"path": a["path"], "size": a["size"], "stats": json.loads(a["stats"])})
    return out


def stats_columns(p) -> list[str]:
    f = active_files(p)[0]
    return sorted(json.loads(f["stats"]).get("minValues", {}).keys())


def run_queries(spark, p, which) -> dict:
    out = {}
    total = len(active_files(p))
    for key in which:
        _, sql = QUERIES[key]
        df = spark.read.format("delta").load(p.as_posix()).where(sql)
        scan = scan_metrics(df)
        # filesRead = files the Delta scan opened after pruning by statistics (scan node metric numFiles);
        # filesWithMatchingRows = files that actually hold a matching row (a column without statistics is opened but may hold no match)
        out[key] = {"predicate": sql, "filesRead": scan["numFiles"], "filesWithMatchingRows": files_read(df), "totalFiles": total, "rows": df.count(), "scan": scan}
    return out


def explain_scan(spark, p, sql) -> str:
    rows = spark.sql(f"EXPLAIN FORMATTED SELECT * FROM delta.`{p.as_posix()}` WHERE {sql}").collect()
    text = rows[0][0]
    keep = [ln for ln in text.splitlines() if any(k in ln for k in ("Scan parquet", "PushedFilters", "DataFilters", "Batched", "Location", "Output", "ReadSchema"))]
    return "\n".join(ln.replace(SCRATCH.as_posix(), "/data") for ln in keep)


def main() -> None:
    fresh(SCRATCH)
    spark = session("t11-skip", SCRATCH, shuffle=4)
    out: dict = {"meta": {"sparkVersion": pyspark.__version__, "deltaVersion": "4.0.0", "rows": ROWS, "files": FILES, "ddl": DDL}}
    all_q = list(QUERIES)

    clustered = build(spark, "clustered", True, {"delta.dataSkippingNumIndexedCols": "3"})
    random = build(spark, "random", False, {"delta.dataSkippingNumIndexedCols": "3"})
    out["layouts"] = {
        "clustered": {"props": detail(spark, clustered).get("properties"), "numFiles": len(active_files(clustered)), "statsColumns": stats_columns(clustered), "statsSample": stats_sample(clustered, 3), "queries": run_queries(spark, clustered, all_q)},
        "random": {"props": detail(spark, random).get("properties"), "numFiles": len(active_files(random)), "statsColumns": stats_columns(random), "statsSample": stats_sample(random, 2), "queries": run_queries(spark, random, all_q)},
    }
    out["explainClusteredOneDay"] = explain_scan(spark, clustered, QUERIES["one-day"][1])

    # default: no delta.dataSkippingNumIndexedCols -> all six columns indexed (the default limit is the first 32)
    default = build(spark, "default_cols", True, {})
    out["defaultCols"] = {"statsColumns": stats_columns(default), "queries": run_queries(spark, default, ["order-ts-day", "price"])}

    # dataSkippingStatsColumns: stats for exactly these columns, whatever their position (overrides NumIndexedCols)
    try:
        sc = build(spark, "stats_columns", True, {"delta.dataSkippingStatsColumns": "order_date,order_ts"})
        out["statsColumnsProperty"] = {"supported": True, "property": "delta.dataSkippingStatsColumns = 'order_date,order_ts'", "statsColumns": stats_columns(sc), "queries": run_queries(spark, sc, ["order-ts-day", "one-day", "one-customer"])}
    except Exception as e:
        out["statsColumnsProperty"] = {"supported": False, "error": str(e)[:600]}

    # changing the property on an existing table only affects files written afterwards
    spark.sql(f"ALTER TABLE delta.`{clustered.as_posix()}` SET TBLPROPERTIES ('delta.dataSkippingStatsColumns' = 'order_date,order_ts')")
    orders(spark, ROWS, 2000, parts=1, days=100).select("order_id", "order_date", "customer_id", "price", "region", "order_ts").write.format("delta").mode("append").save(clustered.as_posix())
    new = sorted(active_files(clustered), key=lambda f: f["modificationTime"])[-1]
    out["alterPropertyLaterWrite"] = {"statsColumnsOfOldFile": stats_columns(clustered), "statsColumnsOfNewFile": sorted(json.loads(new["stats"]).get("minValues", {}).keys())}

    save("skipping.json", out)
    spark.stop()
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
