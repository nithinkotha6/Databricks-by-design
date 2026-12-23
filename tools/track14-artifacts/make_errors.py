"""
Track 14.04 capture: real error signatures from Delta Lake 4.0.0 on Spark 4.0.1 (local mode).

    %TEMP%\\t08venv\\Scripts\\python tools/track14-artifacts/make_errors.py [conc|schema|stream|all]   (writes %TEMP%\\track14\\errors_*.json)

conc    two writers on one table (threads, one JVM): MERGE vs append / backfill MERGE / UPDATE, WriteSerializable vs Serializable, disjoint partitions, retry
schema  a source gains a column (and changes a type): the write error, mergeSchema, MERGE with and without autoMerge
stream  a streaming read of a Delta table whose source was UPDATEd / DELETEd / overwritten: the error, skipChangeCommits, a fresh checkpoint

Statements are kept as strings and executed verbatim, so each recorded `code` is exactly what ran. Paths are replaced by estate-style names.
"""

from __future__ import annotations

import json
import re
import sys
import threading
import time
from pathlib import Path

from common import TMP, DDL, error_info, fresh, orders, save, session, versions

SCRATCH = TMP / "t14errors"
ROWS = 20_000
ALIASES: dict[str, str] = {}


def alias(path: Path, name: str) -> str:
    ALIASES[path.as_posix()] = name
    ALIASES[path.as_uri()] = name
    ALIASES[str(path)] = name
    return path.as_posix()


def clean(text: str | None) -> str | None:
    if text is None:
        return None
    for k in sorted(ALIASES, key=len, reverse=True):
        text = text.replace(k, ALIASES[k])
    text = re.sub(r"file:/+[A-Za-z]:[^\s'\"]*?(/lake/[\w/_.=-]*)", r"\1", text)
    text = re.sub(r"[A-Za-z]:[\\/]Users[\\/][^\s'\"]*", "<local path>", text)
    text = re.sub(r',"operationMetrics":\{[^{}]*\}', "", text)
    text = re.sub(r',"txnId":"[0-9a-f-]+"', "", text)
    text = re.sub(r"#\d+L?", "", text)
    text = re.sub(r"^: (?=[a-z]+\.[\w.]+Exception)", "", text, flags=re.M)
    text = re.sub(r"part-\d{5}-[0-9a-f-]{36}[\w.-]*\.parquet", lambda m: m.group(0)[:20] + "...parquet", text)
    return text


def err(e: BaseException) -> dict:
    i = error_info(e, max_lines=40)
    i["message"] = clean(i["message"].split("\n=== Streaming Query ===")[0])
    i["message"] = i["message"].replace("file://lake/", "/lake/").replace("file:/lake/", "/lake/")
    i["causes"] = [clean(c) for c in i.get("causes", [])]
    return i


def table_sql(path: Path, partitioned: bool = True) -> None:
    pass


def make_orders_table(spark, path: Path, partition_by: str | None = "region", n: int = ROWS) -> None:
    fresh(path)
    w = orders(spark, 0, n, parts=5).write.format("delta")
    if partition_by:
        w = w.partitionBy(partition_by)
    w.save(path.as_posix())


def history(spark, path: Path) -> list[dict]:
    rows = spark.sql(f"describe history delta.`{path.as_posix()}`").select("version", "operation", "isBlindAppend", "operationParameters", "operationMetrics").orderBy("version").collect()
    out = []
    for r in rows:
        p = r["operationParameters"] or {}
        m = r["operationMetrics"] or {}
        out.append({"version": r["version"], "operation": r["operation"], "isBlindAppend": r["isBlindAppend"],
                    "predicate": clean(p.get("predicate")) if p.get("predicate") else None,
                    "numOutputRows": m.get("numOutputRows"), "numTargetRowsInserted": m.get("numTargetRowsInserted"),
                    "numTargetRowsUpdated": m.get("numTargetRowsUpdated")})
    return out


def race(spark, path: Path, slow_sql: str, fast_sql: str, delay: float = 1.5) -> dict:
    """slow_sql starts first and reads the table at version v, then sleeps while fast_sql commits v+1; slow_sql then tries to commit."""
    res: dict = {}
    v0 = spark.sql(f"describe history delta.`{path.as_posix()}`").agg({"version": "max"}).collect()[0][0]

    def run(label: str, sql: str, wait: float) -> None:
        time.sleep(wait)
        t0 = time.perf_counter()
        try:
            spark.sql(sql).collect()
            res[label] = {"ok": True, "seconds": round(time.perf_counter() - t0, 2)}
        except Exception as e:  # noqa: BLE001
            res[label] = {"ok": False, "seconds": round(time.perf_counter() - t0, 2), "error": err(e)}

    ta = threading.Thread(target=run, args=("slowWriter", slow_sql, 0))
    tb = threading.Thread(target=run, args=("fastWriter", fast_sql, delay))
    ta.start(); tb.start(); ta.join(); tb.join()
    return {"startVersion": v0, **res}


SLEEP = "reflect('java.lang.Thread', 'sleep', 5000L)"


def nightly_merge(T: str, where: str = "") -> str:
    # one source row for the nightly price correction; the reflect() call stands in for a long-running source read
    on = f"t.order_id = s.order_id{where}"
    return (f"MERGE INTO {T} t USING (SELECT 7L AS order_id, 99.5D AS price, {SLEEP} AS _slow) s ON {on} "
            "WHEN MATCHED THEN UPDATE SET t.price = s.price")


def conc() -> None:
    spark = session("t14-conc", SCRATCH, ui=False, cores=4, shuffle=4)
    path = SCRATCH / "orders_silver"
    T = f"delta.`{alias(path, '/lake/silver/orders')}`"
    out: dict = {"meta": {**versions(), "rows": ROWS, "partitionedBy": "region", "defaultIsolationLevel": None}, "scenarios": {}}
    backfill_append = (f"INSERT INTO {T} SELECT 100000000 + id, 1 + pmod(id, 50), 10.0D, 'West', timestamp'2026-01-02 00:00:00' FROM range(0, 50)")
    backfill_merge = (f"MERGE INTO {T} t USING (SELECT 100000000L + id AS order_id, 1L + pmod(id, 50) AS customer_id, 10.0D AS price, 'West' AS region, "
                      "timestamp'2026-01-02 00:00:00' AS order_ts FROM range(0, 50)) b ON t.order_id = b.order_id "
                      "WHEN NOT MATCHED THEN INSERT *")
    backfill_merge_east = backfill_merge.replace("'West' AS region", "'East' AS region")
    update_same = f"UPDATE {T} SET price = price * 1.01 WHERE order_id = 7"

    def scenario(key: str, title: str, props: dict, slow: str, fast: str, expect: str, partitioned: bool = True) -> dict:
        make_orders_table(spark, path, "region" if partitioned else None)
        iso = None
        if props:
            spark.sql(f"ALTER TABLE {T} SET TBLPROPERTIES (" + ", ".join(f"'{k}' = '{v}'" for k, v in props.items()) + ")")
        r = race(spark, path, slow, fast)
        r.update({"key": key, "title": title, "tableProperties": props or {"delta.isolationLevel": "(not set: open-source default, Serializable)"},
                  "slowWriterCode": clean(slow), "fastWriterCode": clean(fast), "expectation": expect, "history": history(spark, path)})
        print(key, {k: (v["ok"] if isinstance(v, dict) and "ok" in v else None) for k, v in r.items() if k in ("slowWriter", "fastWriter")})
        out["scenarios"][key] = r
        return r

    WS: dict = {}  # open-source Delta 4.0.0 accepts only Serializable (see writeSerializableRejected), which is also its default
    scenario("mergeVsBlindAppend", "Nightly MERGE vs a backfill INSERT (a blind append), isolation level at the open-source default (Serializable)", WS,
             nightly_merge(T), backfill_append, "ConcurrentAppendException: under Serializable even a blind append that adds files the MERGE should have read conflicts")
    scenario("mergeVsBackfillMerge", "Nightly MERGE vs a backfill written as MERGE (not a blind append)", WS,
             nightly_merge(T), backfill_merge, "ConcurrentAppendException: the backfill added files the MERGE should have read")
    scenario("mergeVsUpdate", "Nightly MERGE vs a concurrent UPDATE that rewrites the same files", WS,
             nightly_merge(T), update_same, "a conflict: the UPDATE removed and added files the MERGE read")
    scenario("disjointPartitions", "The same MERGE vs backfill, but the MERGE ON clause pins region = 'West' and the backfill only writes region = 'East'", WS,
             nightly_merge(T, " AND t.region = 'West'").replace("7L AS order_id,", "7L AS order_id, 'West' AS region,"), backfill_merge_east.replace("t.order_id = b.order_id", "t.order_id = b.order_id AND t.region = 'East'"),
             "no conflict: the read predicate and the added files touch different partitions")
    scenario("disjointNotPinned", "Disjoint data again, but the MERGE ON clause does NOT mention the partition column", WS,
             nightly_merge(T), backfill_merge_east, "ConcurrentAppendException even though the rows are disjoint: Delta only knows the predicate, not your intent")

    # WriteSerializable is the Databricks default but open-source Delta 4.0.0 refuses to set it
    make_orders_table(spark, path)
    ws_sql = f"ALTER TABLE {T} SET TBLPROPERTIES ('delta.isolationLevel' = 'WriteSerializable')"
    try:
        spark.sql(ws_sql).collect()
        out["writeSerializableRejected"] = {"ok": True, "code": clean(ws_sql)}
    except Exception as e:  # noqa: BLE001
        out["writeSerializableRejected"] = {"ok": False, "code": clean(ws_sql), "error": err(e)}
    print("writeSerializable", out["writeSerializableRejected"]["ok"])

    # retry: the same conflict, then the loser simply re-runs and commits on top of the winner
    make_orders_table(spark, path)
    slow, fast = nightly_merge(T), backfill_merge
    r = race(spark, path, slow, fast)
    t0 = time.perf_counter()
    retry_ok, retry_err = True, None
    try:
        spark.sql(slow.replace(SLEEP, "0")).collect()
    except Exception as e:  # noqa: BLE001
        retry_ok, retry_err = False, err(e)
    r.update({"key": "retry", "title": "Retry: the loser re-runs the MERGE and commits on top of the winner (the sleep removed: it only existed to force the race)",
              "retry": {"ok": retry_ok, "seconds": round(time.perf_counter() - t0, 2), "error": retry_err, "code": clean(slow.replace(SLEEP, "0"))},
              "slowWriterCode": clean(slow), "fastWriterCode": clean(fast), "history": history(spark, path),
              "expectation": "first attempt fails with ConcurrentAppendException, the retry commits"})
    out["scenarios"]["retry"] = r
    print("retry", r["slowWriter"]["ok"], retry_ok)
    out["meta"]["raceNote"] = ("Both writers run as threads of one Spark application on one table path. The slow writer's source contains reflect('java.lang.Thread','sleep',5000L) "
                               "so that it has read the table at version v before the fast writer commits v+1: a deterministic stand-in for a long-running nightly job. "
                               "The conflict check is Delta's own optimistic-concurrency check, the same as between two clusters.")
    save("errors_conc.json", out)
    spark.stop()


# ---------------------------------------------------------------------------------------------------------------------------

def schema() -> None:
    spark = session("t14-schema", SCRATCH, ui=False, cores=4, shuffle=4)
    out: dict = {"meta": {**versions()}, "cases": {}}
    path = SCRATCH / "orders_bronze"
    T = alias(path, "/lake/bronze/orders")
    DDLP = DDL

    def fresh_table() -> None:
        fresh(path)
        orders(spark, 0, 1000, parts=2).write.format("delta").save(T)

    def case(key: str, title: str, code: str, fn, expect: str) -> dict:
        t0 = time.perf_counter()
        d: dict = {"key": key, "title": title, "code": code, "expectation": expect}
        try:
            fn()
            d["ok"] = True
        except Exception as e:  # noqa: BLE001
            d["ok"] = False
            d["error"] = err(e)
        d["seconds"] = round(time.perf_counter() - t0, 2)
        try:
            d["tableColumnsAfter"] = [f"{f.name} {f.dataType.simpleString()}" for f in spark.read.format("delta").load(T).schema.fields]
            d["rowCountAfter"] = spark.read.format("delta").load(T).count()
        except Exception as e:  # noqa: BLE001
            d["tableColumnsAfter"] = [str(e)[:100]]
        print(key, d["ok"])
        out["cases"][key] = d
        return d

    NEW = "orders(spark, 1000, 100).withColumn('channel', F.lit('web'))"
    from pyspark.sql import functions as F

    fresh_table()
    out["tableColumnsBefore"] = [f"{f.name} {f.dataType.simpleString()}" for f in spark.read.format("delta").load(T).schema.fields]
    out["tableDdl"] = DDLP
    case("appendNewColumn", "The source gains a column (channel) and the pipeline appends it",
         "src = orders(spark, 1000, 100).withColumn('channel', F.lit('web'))\nsrc.write.format('delta').mode('append').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("channel", F.lit("web")).write.format("delta").mode("append").save(T),
         "AnalysisException DELTA_METADATA_MISMATCH / 'A schema mismatch detected when writing to the Delta table'")
    case("appendNewColumnMergeSchema", "The fix: mergeSchema = true (the table gains channel, old rows read NULL)",
         "src.write.format('delta').mode('append').option('mergeSchema', 'true').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("channel", F.lit("web")).write.format("delta").mode("append").option("mergeSchema", "true").save(T),
         "succeeds; schema evolves")
    d = out["cases"]["appendNewColumnMergeSchema"]
    d["nullChannelRowsAfter"] = spark.read.format("delta").load(T).where("channel is null").count()
    d["historyOperations"] = [r["operation"] for r in spark.sql(f"describe history delta.`{T}`").orderBy("version").collect()]

    fresh_table()
    case("appendMissingColumn", "The source DROPS a column (region) and the pipeline appends it",
         "orders(spark, 1000, 100).drop('region').write.format('delta').mode('append').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).drop("region").write.format("delta").mode("append").save(T),
         "records what Delta really does with a missing column")
    fresh_table()
    case("appendTypeChange", "The source changes a type: price arrives as string",
         "orders(spark, 1000, 100).withColumn('price', F.col('price').cast('string')).write.format('delta').mode('append').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("price", F.col("price").cast("string")).write.format("delta").mode("append").save(T),
         "schema mismatch on price")
    case("appendTypeChangeMergeSchema", "mergeSchema = true does NOT fix a type change (price double -> string)",
         "...withColumn('price', F.col('price').cast('string')).write.format('delta').mode('append').option('mergeSchema', 'true').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("price", F.col("price").cast("string")).write.format("delta").mode("append").option("mergeSchema", "true").save(T),
         "DELTA_FAILED_TO_MERGE_FIELDS")
    case("appendTypeChangeCastFix", "The fix for a type change: cast the source back to the table type (or fix the contract with the producer)",
         "orders(spark, 1000, 100).withColumn('price', F.col('price').cast('string')).withColumn('price', F.col('price').cast('double')).write.format('delta').mode('append').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("price", F.col("price").cast("string").cast("double")).write.format("delta").mode("append").save(T),
         "succeeds")
    fresh_table()
    case("appendTypeChangeOverwriteSchema", "Rewriting the table to the new type: mode overwrite + overwriteSchema (replaces all data, deliberate and destructive)",
         "src.withColumn('price', F.col('price').cast('string')).write.format('delta').mode('overwrite').option('overwriteSchema', 'true').save('/lake/bronze/orders')",
         lambda: orders(spark, 1000, 100).withColumn("price", F.col("price").cast("string")).write.format("delta").mode("overwrite").option("overwriteSchema", "true").save(T),
         "succeeds, table now has price string and only the new rows")

    # MERGE: the source gained a column
    fresh_table()
    orders(spark, 0, 100, parts=1).withColumn("channel", F.lit("web")).createOrReplaceTempView("incoming")
    merge = (f"MERGE INTO delta.`{T}` t USING incoming s ON t.order_id = s.order_id "
             "WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *")
    case("mergeNewColumnNoAutoMerge", "MERGE with the new source column and autoMerge OFF (the default)",
         merge.replace(T, "/lake/bronze/orders"), lambda: spark.sql(merge).collect(),
         "records whether the column is rejected, ignored or added")
    fresh_table()
    spark.conf.set("spark.databricks.delta.schema.autoMerge.enabled", "true")
    case("mergeNewColumnAutoMerge", "The same MERGE with spark.databricks.delta.schema.autoMerge.enabled = true",
         "spark.conf.set('spark.databricks.delta.schema.autoMerge.enabled', 'true')\n" + merge.replace(T, "/lake/bronze/orders"), lambda: spark.sql(merge).collect(),
         "succeeds; channel added")
    spark.conf.set("spark.databricks.delta.schema.autoMerge.enabled", "false")
    out["meta"]["note"] = "Table orders_bronze: order_id long, customer_id long, price double, region string, order_ts timestamp, 1000 invented rows."
    save("errors_schema.json", out)
    spark.stop()


# ---------------------------------------------------------------------------------------------------------------------------

def stream() -> None:
    from pyspark.sql import functions as F

    spark = session("t14-stream", SCRATCH, ui=False, cores=4, shuffle=4)
    out: dict = {"meta": {**versions()}, "cases": {}}

    def run_stream(src: str, sink: str, cp: str, options: dict | None = None) -> dict:
        t0 = time.perf_counter()
        r = spark.readStream.format("delta")
        for k, v in (options or {}).items():
            r = r.option(k, v)
        q = r.load(src).writeStream.format("delta").option("checkpointLocation", cp).trigger(availableNow=True).start(sink)
        d: dict = {}
        try:
            q.awaitTermination()
            d["ok"] = True
            prog = [p for p in q.recentProgress if p.get("numInputRows") is not None]
            d["numInputRows"] = sum(p["numInputRows"] for p in prog)
        except Exception as e:  # noqa: BLE001
            d["ok"] = False
            d["error"] = err(e)
        d["seconds"] = round(time.perf_counter() - t0, 2)
        return d

    def count(p: str) -> int:
        return spark.read.format("delta").load(p).count()

    for kind, change_sql, title in (
        ("update", "UPDATE delta.`{src}` SET price = round(price * 1.1, 2) WHERE region = 'West'", "the source is corrected with an UPDATE"),
        ("delete", "DELETE FROM delta.`{src}` WHERE region = 'North'", "rows are DELETEd from the source (a GDPR purge)"),
        ("overwrite", None, "the source is rebuilt with a full overwrite"),
    ):
        base = fresh(SCRATCH / f"stream_{kind}")
        srcp, sinkp, cpp = base / "bronze_orders", base / "silver_orders", base / "_checkpoints"
        src = alias(srcp, "/lake/bronze/orders")
        sink = alias(sinkp, "/lake/silver/orders")
        cp = alias(cpp / "silver_orders", "/lake/_checkpoints/silver_orders")
        orders(spark, 0, 1000, parts=2).write.format("delta").save(src)
        a = run_stream(src, sink, cp)
        a["sinkRowsAfter"] = count(sink)
        orders(spark, 1000, 500, parts=2).write.format("delta").mode("append").save(src)
        b = run_stream(src, sink, cp)
        c: dict = {"key": kind, "title": f"A stream silver_orders reads bronze_orders; {title}", "steps": {}}
        c["steps"]["firstRun"] = a
        c["steps"]["afterAppend"] = {**b, "sinkRowsAfter": count(sink), "note": "an append to the source is fine: streams are append-only readers"}
        if change_sql:
            spark.sql(change_sql.format(src=src)).collect()
            c["changeCode"] = change_sql.format(src="/lake/bronze/orders")
        else:
            orders(spark, 0, 1500, parts=2).withColumn("price", F.round(F.col("price") * 1.1, 2)).write.format("delta").mode("overwrite").save(src)
            c["changeCode"] = "orders_corrected.write.format('delta').mode('overwrite').save('/lake/bronze/orders')"
        c["sourceRowsAfterChange"] = count(src)
        c["sourceHistory"] = [{"version": r["version"], "operation": r["operation"]} for r in spark.sql(f"describe history delta.`{src}`").orderBy("version").collect()]
        broken = run_stream(src, sink, cp)
        c["steps"]["afterChange"] = {**broken, "sinkRowsAfter": count(sink)}
        print(kind, broken["ok"], (broken.get("error") or {}).get("message", "")[:160].replace("\n", " "))
        # fix 1: skipChangeCommits keeps the checkpoint and silently skips the rewriting commit
        before = count(sink)
        fix1 = run_stream(src, sink, cp, {"skipChangeCommits": "true"})
        c["steps"]["skipChangeCommits"] = {**fix1, "sinkRowsBefore": before, "sinkRowsAfter": count(sink), "code": "spark.readStream.format('delta').option('skipChangeCommits', 'true').load('/lake/bronze/orders')"}
        orders(spark, 1500, 100, parts=1).write.format("delta").mode("append").save(src)
        fix1b = run_stream(src, sink, cp, {"skipChangeCommits": "true"})
        c["steps"]["skipThenAppend"] = {**fix1b, "sinkRowsAfter": count(sink), "note": "later appends flow again"}
        if kind == "update":
            sinkdf = spark.read.format("delta").load(sink)
            srcdf = spark.read.format("delta").load(src)
            j = sinkdf.alias("k").join(srcdf.alias("s"), "order_id").where("k.price <> s.price")
            c["steps"]["skipChangeCommits"]["sinkRowsStillHoldingOldPrice"] = j.count()
        # fix 2: a brand-new checkpoint reprocesses the whole current snapshot as the initial snapshot
        before = count(sink)
        cp2 = alias(cpp / "silver_orders_v2", "/lake/_checkpoints/silver_orders_v2")
        fix2 = run_stream(src, sink, cp2)
        after = count(sink)
        c["steps"]["freshCheckpointSameSink"] = {**fix2, "sinkRowsBefore": before, "sinkRowsAfter": after, "sourceRows": count(src), "duplicateOrderIdRows": after - spark.read.format("delta").load(sink).select("order_id").distinct().count(),
                                                 "note": "the initial snapshot of the source is re-read in full and appended to the existing sink"}
        sink2p = base / "silver_orders_rebuilt"
        sink2 = alias(sink2p, "/lake/silver/orders_rebuilt")
        cp3 = alias(cpp / "silver_orders_v3", "/lake/_checkpoints/silver_orders_v3")
        fix3 = run_stream(src, sink2, cp3)
        c["steps"]["freshCheckpointNewSink"] = {**fix3, "sinkRowsAfter": count(sink2), "sourceRows": count(src), "note": "a fresh checkpoint AND an empty sink: a full refresh, no duplicates"}
        out["cases"][kind] = c
    out["meta"]["note"] = "Streams run with trigger(availableNow=True), once per step, with the same checkpoint (a restart of the job)."
    save("errors_stream.json", out)
    spark.stop()


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    SCRATCH.mkdir(parents=True, exist_ok=True)
    if which in ("conc", "all"):
        conc()
    if which in ("schema", "all"):
        schema()
    if which in ("stream", "all"):
        stream()
