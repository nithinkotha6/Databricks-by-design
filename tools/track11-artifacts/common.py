"""
Shared helpers for the Track 11 (performance) capture scripts: Spark + Delta session, order data generator, _delta_log readers,
"files really read" and task-count measurement. Same environment as tools/track0809-artifacts (see make_delta.py):
%TEMP%\\t08venv (pyspark 4.0.1 + delta-spark 4.0.0), jars in %TEMP%\\deltajars, JDK 17 in %TEMP%\\jdk17, hadoop.dll copy in ~\\hadoopbin.
Intermediate JSON goes to %TEMP%\\track11; build_ts.py turns it into src/lessons/tuning-artifacts/artifacts.generated.ts.
"""

from __future__ import annotations

import glob
import json
import os
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

TMP = Path(tempfile.gettempdir())
_HB = Path.home() / "hadoopbin"
HADOOP_HOME = _HB if (_HB / "bin" / "hadoop.dll").exists() else TMP / "hadoop"
os.environ["JAVA_HOME"] = str(TMP / "jdk17")
os.environ["HADOOP_HOME"] = str(HADOOP_HOME)
os.environ["PATH"] = f"{TMP / 'jdk17' / 'bin'};{HADOOP_HOME / 'bin'};" + os.environ["PATH"]
os.environ["PYSPARK_PYTHON"] = sys.executable

import pyspark  # noqa: E402
from pyspark.sql import SparkSession  # noqa: E402

OUTDIR = TMP / "track11"
JARS = ";".join(sorted(glob.glob(str(TMP / "deltajars" / "*.jar"))))
DDL = "order_id long, customer_id long, price double, region string, order_ts timestamp, order_date date"


def session(name: str, scratch: Path, ui: bool = False, cores: int = 4, shuffle: int = 4, memory: str = "2g", extra: dict | None = None) -> SparkSession:
    b = (
        SparkSession.builder.master(f"local[{cores}]").appName(name)
        .config("spark.driver.extraClassPath", JARS)
        .config("spark.driver.host", "127.0.0.1")
        .config("spark.driver.bindAddress", "127.0.0.1")
        .config("spark.driver.memory", memory)
        .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
        .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
        .config("spark.sql.shuffle.partitions", str(shuffle))
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.driver.extraJavaOptions", "-Duser.timezone=UTC")
        .config("spark.ui.enabled", "true" if ui else "false")
        .config("spark.ui.port", "4040")
        .config("spark.ui.showConsoleProgress", "false")
        .config("spark.sql.warehouse.dir", (scratch / "wh").as_uri())
        .config("spark.databricks.delta.retentionDurationCheck.enabled", "false")
        .config("spark.databricks.delta.snapshotPartitions", "2")
    )
    for k, v in (extra or {}).items():
        b = b.config(k, v)
    spark = b.getOrCreate()
    spark.sparkContext.setLogLevel("ERROR")
    return spark


def orders(spark, start: int, n: int, parts: int = 4, days: int = 90, customers: int = 5000):
    """Invented order rows, deterministic: order_date and customer_id are spread by hash so no layout is implied."""
    return spark.sql(
        f"""select id as order_id,
                   cast(pmod(hash(id, 11), {customers}) + 1 as bigint) as customer_id,
                   cast(round(5 + pmod(hash(id, 12), 20000) / 100.0, 2) as double) as price,
                   element_at(array('West','South','East','North','Central'), cast(pmod(hash(id, 13), 5) + 1 as int)) as region,
                   cast(date_add(date'2026-01-01', cast(pmod(hash(id, 14), {days}) as int)) as timestamp)
                       + make_interval(0, 0, 0, 0, 0, 0, cast(pmod(hash(id, 15), 86400) as int)) as order_ts,
                   date_add(date'2026-01-01', cast(pmod(hash(id, 14), {days}) as int)) as order_date
            from range({start}, {start + n}, 1, {parts})"""
    )


def create_table(spark, path: Path, ddl: str = DDL, props: dict | None = None, partition_by: str | None = None, cluster_by: str | None = None) -> None:
    clauses = "USING delta"
    if partition_by:
        clauses += f" PARTITIONED BY ({partition_by})"
    if cluster_by:
        clauses += f" CLUSTER BY ({cluster_by})"
    clauses += f" LOCATION '{path.as_posix()}'"
    if props:
        clauses += " TBLPROPERTIES (" + ", ".join(f"'{k}' = '{v}'" for k, v in props.items()) + ")"
    spark.sql(f"CREATE TABLE delta.`{path.as_posix()}` ({ddl}) {clauses}")


# ---- _delta_log ----------------------------------------------------------------------------------------------------------

def commits(table: Path) -> list[Path]:
    return sorted((table / "_delta_log").glob("*.json"))


def read_commit(p: Path) -> list[dict]:
    return [json.loads(ln) for ln in p.read_text(encoding="utf-8").splitlines() if ln.strip()]


def active_files(table: Path) -> list[dict]:
    """Replay the JSON commits: the add actions not removed later."""
    live: dict[str, dict] = {}
    for p in commits(table):
        for a in read_commit(p):
            if "add" in a:
                live[a["add"]["path"]] = a["add"]
            elif "remove" in a:
                live.pop(a["remove"]["path"], None)
    return list(live.values())


def size_distribution(files: list[dict]) -> dict:
    sizes = sorted(f["size"] for f in files)
    if not sizes:
        return {"files": 0}
    n = len(sizes)
    return {
        "files": n, "totalBytes": sum(sizes), "minBytes": sizes[0], "maxBytes": sizes[-1], "avgBytes": round(sum(sizes) / n),
        "medianBytes": sizes[n // 2], "p10Bytes": sizes[n // 10], "p90Bytes": sizes[min(n - 1, (n * 9) // 10)],
    }


def commit_summary(table: Path, version: int, max_actions: int = 3) -> dict:
    """One commit: commitInfo as written, add/remove counts, and the first few add/remove actions (stats trimmed)."""
    acts = read_commit(table / "_delta_log" / f"{version:020d}.json")
    info = next((a["commitInfo"] for a in acts if "commitInfo" in a), {})
    adds = [a["add"] for a in acts if "add" in a]
    rems = [a["remove"] for a in acts if "remove" in a]
    other: dict = {}
    for a in acts:
        k = next(iter(a))
        if k not in ("add", "remove", "commitInfo"):
            other[k] = other.get(k, 0) + 1

    def trim_add(a):
        st = json.loads(a["stats"]) if a.get("stats") else None
        return {"path": a["path"], "size": a["size"], "dataChange": a["dataChange"], "numRecords": (st or {}).get("numRecords"),
                **({"clusteringProvider": a["clusteringProvider"]} if a.get("clusteringProvider") else {}),
                **({"tags": a["tags"]} if a.get("tags") else {})}

    def trim_rem(r):
        return {"path": r["path"], "size": r.get("size"), "dataChange": r["dataChange"]}

    ts = info.get("timestamp")
    return {
        "version": version,
        "commitInfo": {k: v for k, v in info.items() if k not in ("txnId", "timestamp")},
        "timestampUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(ts / 1000)) if ts else None,
        "addCount": len(adds), "removeCount": len(rems), "otherActions": other,
        "sampleAdds": [trim_add(a) for a in adds[:max_actions]],
        "sampleRemoves": [trim_rem(r) for r in rems[:max_actions]],
    }


def history(spark, path: Path, limit: int = 100) -> list[dict]:
    df = spark.sql(f"describe history delta.`{path.as_posix()}`").select("version", "operation", "operationParameters", "operationMetrics", "isBlindAppend").orderBy("version")
    return json.loads(json.dumps([r.asDict(recursive=True) for r in df.limit(limit).collect()], default=str))


def detail(spark, path: Path) -> dict:
    r = spark.sql(f"describe detail delta.`{path.as_posix()}`").collect()[0].asDict(recursive=True)
    keep = ("format", "partitionColumns", "clusteringColumns", "numFiles", "sizeInBytes", "properties", "minReaderVersion", "minWriterVersion", "tableFeatures")
    return json.loads(json.dumps({k: r.get(k) for k in keep if k in r}, default=str))


def dir_stats(table: Path) -> dict:
    data = [p for p in table.rglob("*.parquet") if "_delta_log" not in p.parts]
    dirs = {p.parent for p in data if p.parent != table}
    return {"parquetFilesOnDisk": len(data), "partitionDirectories": len(dirs)}


# ---- measurement ---------------------------------------------------------------------------------------------------------

def tasks_of_group(spark, group: str) -> dict:
    """Jobs, stages and tasks that ran under a job group (in-process status tracker: works with the UI disabled)."""
    tr = spark.sparkContext.statusTracker()
    jobs = tr.getJobIdsForGroup(group)
    stages: set[int] = set()
    for j in jobs:
        info = tr.getJobInfo(j)
        if info:
            stages.update(info.stageIds)
    tasks = 0
    for s in stages:
        si = tr.getStageInfo(s)
        if si:
            tasks += si.numTasks
    return {"jobs": len(jobs), "stages": len(stages), "tasks": tasks}


def timed(spark, label: str, fn, repeat: int = 3) -> dict:
    """Run fn() `repeat` times; keep each wall time, the median and the task count of the last run."""
    secs = []
    tasks: dict = {}
    result = None
    for i in range(repeat):
        g = f"{label}-{i}-{int(time.time() * 1000)}"
        spark.sparkContext.setJobGroup(g, label)
        t0 = time.perf_counter()
        result = fn()
        secs.append(round(time.perf_counter() - t0, 3))
        tasks = tasks_of_group(spark, g)
    return {"label": label, "runsSeconds": secs, "medianSeconds": sorted(secs)[len(secs) // 2], **tasks, "result": result}


def files_read(df) -> int:
    """Distinct parquet files a query really opened: _metadata.file_path after the filter has been pushed into the Delta scan."""
    return df.select("_metadata.file_path").distinct().count()


def scan_metrics(df) -> dict:
    """numFiles / filesSize of the scan node of the executed plan, after running the query (best effort)."""
    out: dict = {}
    try:
        df.collect()
        plan = df._jdf.queryExecution().executedPlan()
        leaves = plan.collectLeaves()
        for i in range(leaves.size()):
            ms = leaves.apply(i).metrics()
            keys = ms.keys().toList()
            for j in range(keys.size()):
                k = keys.apply(j)
                if k in ("numFiles", "filesSize", "numOutputRows", "numPartitions"):
                    out[k] = int(ms.apply(k).value())
    except Exception as e:
        out["error"] = str(e)[:200]
    return out


def save(name: str, obj) -> Path:
    OUTDIR.mkdir(parents=True, exist_ok=True)
    p = OUTDIR / name
    p.write_text(json.dumps(obj, indent=1, default=str), encoding="utf-8")
    print("written", p)
    return p


def fresh(path: Path) -> Path:
    shutil.rmtree(path, ignore_errors=True)
    path.mkdir(parents=True)
    return path
