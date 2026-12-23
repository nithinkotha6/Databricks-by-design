"""
Track 11.01 capture: many tiny appends -> file count / size distribution / full-scan time and tasks -> OPTIMIZE commit -> same read.
Then the same appends with optimized writes and with auto compaction (table properties), to see what this build does.

    %TEMP%\\t08venv\\Scripts\\python tools/track11-artifacts/make_small_files.py     (writes %TEMP%\\track11\\small_files.json)
"""

from __future__ import annotations

import shutil
import time

from common import TMP, active_files, commit_summary, create_table, detail, fresh, history, orders, save, scan_metrics, session, size_distribution, timed
import pyspark
from pyspark.sql import functions as F

SCRATCH = TMP / "t11small"
BATCHES = 30
PARTS = 20
ROWS = 2000


def read_job(spark, path):
    def run():
        r = spark.read.format("delta").load(path.as_posix()).groupBy("region").agg(F.count("*").alias("n"), F.round(F.sum("price"), 2).alias("revenue")).orderBy("region").collect()
        return [x.asDict() for x in r]
    return run


def append_many(spark, path, label):
    t0 = time.perf_counter()
    per = []
    for b in range(BATCHES):
        t1 = time.perf_counter()
        orders(spark, b * ROWS, ROWS, parts=PARTS).write.format("delta").mode("append").save(path.as_posix())
        per.append(round(time.perf_counter() - t1, 3))
    return {"label": label, "batches": BATCHES, "partitionsPerBatch": PARTS, "rowsPerBatch": ROWS, "writeSeconds": round(time.perf_counter() - t0, 1), "medianBatchSeconds": sorted(per)[len(per) // 2]}


def state(spark, path):
    files = active_files(path)
    d = detail(spark, path)
    return {"numFiles": d["numFiles"], "sizeInBytes": d["sizeInBytes"], "logAddsActive": size_distribution(files), "version": len(list((path / "_delta_log").glob("*.json"))) - 1}


def main() -> None:
    fresh(SCRATCH)
    spark = session("t11-small", SCRATCH, shuffle=4)
    out: dict = {"meta": {"sparkVersion": pyspark.__version__, "deltaVersion": "4.0.0", "cores": 4, "batches": BATCHES, "partitionsPerBatch": PARTS, "rowsPerBatch": ROWS}}

    # ---- baseline: tiny appends, then OPTIMIZE ----
    p = SCRATCH / "orders_small"
    create_table(spark, p)
    wr = append_many(spark, p, "baseline")
    before = state(spark, p)
    read_before = timed(spark, "scan-before-optimize", read_job(spark, p))
    scan_b = scan_metrics(spark.read.format("delta").load(p.as_posix()).groupBy("region").count())
    v_before = before["version"]
    spark.sql(f"OPTIMIZE delta.`{p.as_posix()}`").collect()
    v_opt = len(list((p / "_delta_log").glob("*.json"))) - 1
    opt_commit = commit_summary(p, v_opt, max_actions=3)
    after = state(spark, p)
    read_after = timed(spark, "scan-after-optimize", read_job(spark, p))
    scan_a = scan_metrics(spark.read.format("delta").load(p.as_posix()).groupBy("region").count())
    out["baseline"] = {
        "write": wr, "before": before, "scanBefore": {**read_before, "scanNode": scan_b}, "optimizeVersion": v_opt, "optimizeCommit": opt_commit,
        "after": after, "scanAfter": {**read_after, "scanNode": scan_a},
        "historyTail": history(spark, p)[-3:],
        "logBefore": {"commitJsonFiles": v_before + 1, "checkpointFiles": sum(1 for x in (p / "_delta_log").glob("*.checkpoint*.parquet"))},
        "firstCommit": commit_summary(p, 1, 2),
        "filesOnDiskAfterOptimize": len(list(p.glob("*.parquet"))),
    }
    # VACUUM shows the physical cleanup of the removed files (RETAIN 0 HOURS needs the retention check off, set at session level)
    spark.sql(f"VACUUM delta.`{p.as_posix()}` RETAIN 0 HOURS").collect()
    out["baseline"]["filesOnDiskAfterVacuum"] = len(list(p.glob("*.parquet")))

    # ---- prevention: optimized writes, auto compaction ----
    variants = {
        "optimizeWrite": {"delta.autoOptimize.optimizeWrite": "true"},
        "autoCompact": {"delta.autoOptimize.autoCompact": "true"},
    }
    out["variants"] = {}
    for name, props in variants.items():
        vp = SCRATCH / f"orders_{name}"
        try:
            create_table(spark, vp, props=props)
            w = append_many(spark, vp, name)
            st = state(spark, vp)
            h = history(spark, vp)
            ops: dict = {}
            for e in h:
                ops[e["operation"]] = ops.get(e["operation"], 0) + 1
            auto = [e for e in h if e["operation"] == "OPTIMIZE"][:2]
            out["variants"][name] = {
                "properties": props, "write": w, "state": st, "operationCounts": ops, "autoCompactCommits": auto,
                "detailProperties": detail(spark, vp).get("properties"),
                "scan": timed(spark, f"scan-{name}", read_job(spark, vp), repeat=3),
                "supported": True,
            }
        except Exception as e:
            out["variants"][name] = {"properties": props, "supported": False, "error": str(e)[:600]}

    save("small_files.json", out)
    spark.stop()
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
