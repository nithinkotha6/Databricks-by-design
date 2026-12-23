"""
Real Delta Lake artifacts for Track 08 (08.02 MERGE and late data, 08.04 change data feed).

Runs MERGE, change data feed, VACUUM and error cases on a local Delta table and keeps what the engine produced:
_delta_log commit JSON (operationMetrics), the duplicate-source MERGE error, naive vs sequence-guarded MERGE results,
table_changes rows, the _change_data folder listing, and the errors after VACUUM RETAIN 0 HOURS.

Output (intermediate, outside the repo): %TEMP%\\track0809\\delta.json ; build_ts.py turns it into
src/lessons/delta-pipeline-artifacts/artifacts.generated.ts.

Why a second venv: delta-spark 4.0.x supports pyspark 4.0.x only (the Track 04/06/09 venv has pyspark 4.3.0). Setup:

    python -m venv %TEMP%\\t08venv
    %TEMP%\\t08venv\\Scripts\\pip install pyspark==4.0.1 delta-spark==4.0.0
    # Maven is blocked for Java by TLS inspection, so the two jars are fetched with PowerShell (Windows trust store):
    #   https://repo1.maven.org/maven2/io/delta/delta-spark_2.13/4.0.0/delta-spark_2.13-4.0.0.jar
    #   https://repo1.maven.org/maven2/io/delta/delta-storage/4.0.0/delta-storage-4.0.0.jar   -> %TEMP%\\deltajars
    %TEMP%\\t08venv\\Scripts\\python tools/track0809-artifacts/make_delta.py

JDK 17 in %TEMP%\\jdk17 and hadoop.dll + winutils.exe in %TEMP%\\hadoop\\bin as for Track 06. Takes a few minutes.
"""

from __future__ import annotations

import glob
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

TMP = Path(tempfile.gettempdir())
_HB = Path.home() / "hadoopbin"
# NOTE: on this laptop Windows refused to load hadoop.dll from %TEMP% ("Access is denied"), a copy under the user profile loads.
HADOOP_HOME = _HB if (_HB / "bin" / "hadoop.dll").exists() else TMP / "hadoop"
os.environ["JAVA_HOME"] = str(TMP / "jdk17")
os.environ["HADOOP_HOME"] = str(HADOOP_HOME)
os.environ["PATH"] = f"{TMP / 'jdk17' / 'bin'};{HADOOP_HOME / 'bin'};" + os.environ["PATH"]
os.environ["PYSPARK_PYTHON"] = sys.executable

import pyspark  # noqa: E402
from pyspark.sql import SparkSession  # noqa: E402

OUTDIR = TMP / "track0809"
SCRATCH = TMP / "dlt"
JARS = ",".join(sorted(glob.glob(str(TMP / "deltajars" / "*.jar"))))
DDL = "order_id long, customer_id long, price double, region string, order_ts timestamp, seq long"


def clean(text: str) -> str:
    t = str(text).replace(str(SCRATCH).replace("\\", "/"), "/dlt").replace(str(SCRATCH), "/dlt")
    return re.sub(r"file:/+C:/Users/[^\s'\"]+/Temp/dlt", "file:/dlt", t)


def rows(df, limit=60):
    return json.loads(json.dumps([r.asDict(recursive=True) for r in df.limit(limit).collect()], default=str))


def trunc_err(e: Exception, n=1400) -> str:
    return clean(str(e)).strip()[:n]


def log_commit(table: Path, version: int) -> list[dict]:
    p = table / "_delta_log" / f"{version:020d}.json"
    out = []
    for ln in p.read_text(encoding="utf-8").splitlines():
        a = json.loads(ln)
        kind = next(iter(a))
        v = a[kind]
        if kind == "add":
            stats = json.loads(v["stats"]) if v.get("stats") else {}
            v = {"path": v["path"], "size": v["size"], "dataChange": v["dataChange"], "numRecords": stats.get("numRecords")}
        elif kind == "remove":
            v = {"path": v["path"], "dataChange": v["dataChange"], "size": v.get("size")}
        elif kind == "cdc":
            v = {"path": v["path"], "size": v["size"], "dataChange": v["dataChange"]}
        elif kind == "metaData":
            v = {k: v[k] for k in ("id", "format", "schemaString", "partitionColumns", "configuration") if k in v}
            v["schemaString"] = "(columns: order_id, customer_id, price, region, order_ts, seq)"
            v["id"] = "<uuid>"
        elif kind == "commitInfo":
            v = {k: v[k] for k in v if k not in ("txnId",)}
            v["timestamp"] = "<epoch ms>"
        out.append({kind: json.loads(clean(json.dumps(v)))})
    return out


def listing(table: Path) -> list[str]:
    return sorted(str(p.relative_to(table)).replace("\\", "/") for p in table.rglob("*") if p.is_file() and not p.name.endswith(".crc"))


def history(spark, path) -> list[dict]:
    df = spark.sql(f"describe history delta.`{path}`").select("version", "operation", "operationParameters", "operationMetrics", "readVersion", "isBlindAppend")
    return rows(df.orderBy("version"))


def main() -> None:
    shutil.rmtree(SCRATCH, ignore_errors=True)
    OUTDIR.mkdir(parents=True, exist_ok=True)
    SCRATCH.mkdir(parents=True)
    spark = (
        SparkSession.builder.master("local[2]").appName("t08")
        .config("spark.driver.extraClassPath", JARS.replace(",", ";"))
        .config("spark.driver.host", "127.0.0.1")
        .config("spark.driver.bindAddress", "127.0.0.1")
        .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
        .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
        .config("spark.sql.shuffle.partitions", "2")
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.driver.extraJavaOptions", "-Duser.timezone=UTC")
        .config("spark.ui.enabled", "false")
        .config("spark.sql.warehouse.dir", (SCRATCH / "wh").as_uri())
        .config("spark.databricks.delta.retentionDurationCheck.enabled", "false")
        .config("spark.databricks.delta.snapshotPartitions", "2")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("ERROR")
    import delta

    out: dict = {"meta": {"sparkVersion": pyspark.__version__, "deltaVersion": delta.__version__ if hasattr(delta, "__version__") else "4.0.0"}}

    def frame(data):
        # SQL VALUES instead of createDataFrame: Python workers do not run pyspark 4.0 on Python 3.14
        vals = ", ".join(f"({o}L, {c}L, {p}D, '{r}', timestamp'{t}', {s}L)" for o, c, p, r, t, s in data)
        return spark.sql(f"select * from values {vals} as t(order_id, customer_id, price, region, order_ts, seq)")

    base = [
        (1001, 501, 120.50, "West", "2026-12-01 09:01:00", 1),
        (1002, 502, 80.00, "South", "2026-12-01 09:05:00", 1),
        (1003, 501, 45.25, "West", "2026-12-01 09:12:00", 1),
    ]

    # ---- A: MERGE metrics -------------------------------------------------------------------------------------------
    pa = SCRATCH / "silver_orders"
    frame(base).write.format("delta").save(str(pa))
    spark.sql(f"create or replace temp view upd as select * from values "
              f"(1001, 501, 125.00, 'West', timestamp'2026-12-01 09:01:00', 2L, 'U'), "
              f"(1002, 502, 80.00, 'South', timestamp'2026-12-01 09:05:00', 2L, 'D'), "
              f"(1004, 503, 300.00, 'North', timestamp'2026-12-01 09:20:00', 1L, 'U') "
              f"as t(order_id, customer_id, price, region, order_ts, seq, op)")
    spark.sql(f"""merge into delta.`{pa}` t using upd s on t.order_id = s.order_id
                 when matched and s.op = 'D' then delete
                 when matched then update set t.price = s.price, t.seq = s.seq
                 when not matched then insert (order_id, customer_id, price, region, order_ts, seq)
                      values (s.order_id, s.customer_id, s.price, s.region, s.order_ts, s.seq)""")
    out["mergeMetrics"] = {
        "sql": "MERGE INTO silver_orders t USING upd s ON t.order_id = s.order_id\n"
               "WHEN MATCHED AND s.op = 'D' THEN DELETE\n"
               "WHEN MATCHED THEN UPDATE SET t.price = s.price, t.seq = s.seq\n"
               "WHEN NOT MATCHED THEN INSERT (order_id, customer_id, price, region, order_ts, seq) VALUES (s.order_id, s.customer_id, s.price, s.region, s.order_ts, s.seq)",
        "source": rows(spark.table("upd").orderBy("order_id")),
        "before": rows(frame(base).orderBy("order_id")),
        "after": rows(spark.read.format("delta").load(str(pa)).orderBy("order_id")),
        "commitVersion": 1,
        "commitActions": log_commit(pa, 1),
        "writeCommitActions": log_commit(pa, 0),
        "history": history(spark, pa),
        "folder": listing(pa),
    }

    # ---- B: duplicate source keys ----------------------------------------------------------------------------------
    spark.sql("create or replace temp view dup as select * from values "
              "(1001, 501, 130.00, 'West', timestamp'2026-12-01 09:01:00', 3L), "
              "(1001, 501, 140.00, 'West', timestamp'2026-12-01 09:01:00', 4L) as t(order_id, customer_id, price, region, order_ts, seq)")
    sql_dup = (f"merge into delta.`{pa}` t using dup s on t.order_id = s.order_id "
               "when matched then update set t.price = s.price, t.seq = s.seq")
    try:
        spark.sql(sql_dup)
        err = "(no error)"
    except Exception as e:
        err = trunc_err(e)
    out["duplicateSource"] = {
        "sql": "MERGE INTO silver_orders t USING dup s ON t.order_id = s.order_id\nWHEN MATCHED THEN UPDATE SET t.price = s.price, t.seq = s.seq",
        "source": rows(spark.table("dup").orderBy("seq")),
        "error": err,
        "versionAfter": spark.sql(f"describe history delta.`{pa}`").agg({"version": "max"}).collect()[0][0],
    }
    # the usual fix: keep one row per key (the highest seq) before merging
    spark.sql(f"""merge into delta.`{pa}` t using (select * from (select *, row_number() over (partition by order_id order by seq desc) rn from dup) where rn = 1) s
                 on t.order_id = s.order_id when matched then update set t.price = s.price, t.seq = s.seq""")
    out["duplicateSource"]["afterDedupe"] = rows(spark.read.format("delta").load(str(pa)).orderBy("order_id"))
    out["duplicateSource"]["dedupeSql"] = ("MERGE INTO silver_orders t USING (\n  SELECT * FROM (SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY seq DESC) rn FROM dup) WHERE rn = 1\n) s ON t.order_id = s.order_id\n"
                                           "WHEN MATCHED THEN UPDATE SET t.price = s.price, t.seq = s.seq")

    # ---- C: out-of-order arrival: naive vs sequence-guarded ---------------------------------------------------------
    late = [(1001, 501, 99.00, "West", "2026-12-01 09:01:00", 2), (1003, 501, 50.00, "West", "2026-12-01 09:12:00", 5)]
    results = {}
    for name in ("naive", "guarded"):
        p = SCRATCH / f"late_{name}"
        # current state: order 1001 already at seq 4 (price 140), 1003 at seq 1 (price 45.25)
        frame([(1001, 501, 140.00, "West", "2026-12-01 09:01:00", 4), (1003, 501, 45.25, "West", "2026-12-01 09:12:00", 1)]).write.format("delta").save(str(p))
        frame(late).createOrReplaceTempView("late_src")
        cond = "" if name == "naive" else " and s.seq > t.seq"
        sql = (f"merge into delta.`{p}` t using late_src s on t.order_id = s.order_id "
               f"when matched{cond} then update set t.price = s.price, t.seq = s.seq")
        spark.sql(sql)
        results[name] = {
            "sql": f"MERGE INTO silver_orders t USING late_src s ON t.order_id = s.order_id\nWHEN MATCHED{cond.replace(' and', ' AND')} THEN UPDATE SET t.price = s.price, t.seq = s.seq".replace("AND s.seq > t.seq", "AND s.seq > t.seq"),
            "after": rows(spark.read.format("delta").load(str(p)).orderBy("order_id")),
            "commitActions": log_commit(p, 1),
        }
    out["lateData"] = {
        "before": [{"order_id": 1001, "price": 140.0, "seq": 4}, {"order_id": 1003, "price": 45.25, "seq": 1}],
        "source": rows(frame(late).orderBy("order_id")),
        **results,
    }

    # ---- D: change data feed -----------------------------------------------------------------------------------------
    pc = SCRATCH / "silver_orders_cdf"
    spark.sql(f"create table silver_orders_cdf (order_id long, customer_id long, price double, region string, order_ts timestamp, seq long) using delta location '{pc.as_posix()}' "
              "tblproperties (delta.enableChangeDataFeed = true)")
    frame(base).write.format("delta").mode("append").save(str(pc))
    frame(base).createOrReplaceTempView("noop")
    spark.sql("create or replace temp view upd2 as select * from values "
              "(1001, 501, 125.00, 'West', timestamp'2026-12-01 09:01:00', 2L, 'U'), "
              "(1002, 502, 80.00, 'South', timestamp'2026-12-01 09:05:00', 2L, 'D'), "
              "(1004, 503, 300.00, 'North', timestamp'2026-12-01 09:20:00', 1L, 'U') "
              "as t(order_id, customer_id, price, region, order_ts, seq, op)")
    spark.sql(f"""merge into delta.`{pc}` t using upd2 s on t.order_id = s.order_id
                 when matched and s.op = 'D' then delete
                 when matched then update set t.price = s.price, t.seq = s.seq
                 when not matched then insert (order_id, customer_id, price, region, order_ts, seq)
                      values (s.order_id, s.customer_id, s.price, s.region, s.order_ts, s.seq)""")
    spark.sql(f"update delta.`{pc}` set region = 'East' where order_id = 1003")
    cols = "order_id, price, region, seq, _change_type, _commit_version, _commit_timestamp"
    out["changeFeed"] = {
        "tableChanges": rows(spark.sql(f"select {cols} from table_changes('silver_orders_cdf', 0) order by _commit_version, order_id, _change_type")),
        "readChangeFeed": rows(spark.read.format("delta").option("readChangeFeed", "true").option("startingVersion", 2).load(str(pc))
                               .select("order_id", "price", "region", "seq", "_change_type", "_commit_version", "_commit_timestamp").orderBy("_commit_version", "order_id", "_change_type")),
        "readChangeFeedSql": "SELECT * FROM table_changes('silver_orders', 0)",
        "folderBeforeVacuum": listing(pc),
        "history": history(spark, pc),
        "mergeCommitActions": log_commit(pc, 2),
        "updateCommitActions": log_commit(pc, 3),
    }
    # VACUUM with zero retention: removes the old files and the _change_data files, then the old versions cannot be read
    spark.sql(f"vacuum delta.`{pc}` retain 0 hours")
    out["changeFeed"]["folderAfterVacuum"] = listing(pc)
    errs = {}
    for key, fn in {
        "readChangeFeedFromVersion2": lambda: spark.read.format("delta").option("readChangeFeed", "true").option("startingVersion", 2).load(str(pc)).collect(),
        "tableChangesFromVersion0": lambda: spark.sql(f"select * from table_changes('silver_orders_cdf', 0)").collect(),
        "timeTravelVersion1": lambda: spark.read.format("delta").option("versionAsOf", 1).load(str(pc)).collect(),
    }.items():
        try:
            r = fn()
            errs[key] = {"error": None, "rowCount": len(r)}
        except Exception as e:
            errs[key] = {"error": trunc_err(e), "rowCount": None}
    out["changeFeed"]["afterVacuum"] = errs
    # reading a version that was never a CDF version
    pn = SCRATCH / "no_cdf_yet"
    frame(base).write.format("delta").save(str(pn))
    spark.sql(f"create table no_cdf_yet using delta location '{pn.as_posix()}'")
    spark.sql("alter table no_cdf_yet set tblproperties (delta.enableChangeDataFeed = true)")
    try:
        spark.sql(f"select * from table_changes('no_cdf_yet', 0)").collect()
        e0 = "(no error)"
    except Exception as e:
        e0 = trunc_err(e)
    out["changeFeed"]["beforeEnabled"] = {"enabledAtVersion": 1, "error": e0}

    (OUTDIR / "delta.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    print("written", OUTDIR / "delta.json")
    spark.stop()
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
