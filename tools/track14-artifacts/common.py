"""
Shared helpers for the Track 14 (troubleshooting) capture scripts. Same environment as tools/track11-artifacts and tools/track0809-artifacts:
%TEMP%\\t08venv (pyspark 4.0.1 + delta-spark 4.0.0), jars in %TEMP%\\deltajars, JDK 17 in %TEMP%\\jdk17, hadoop.dll copy in ~\\hadoopbin.
Intermediate JSON goes to %TEMP%\\track14; build_ts.py turns it into src/lessons/repair-artifacts/artifacts.generated.ts.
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
import urllib.request
from datetime import datetime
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

OUTDIR = TMP / "track14"
JARS = ";".join(sorted(glob.glob(str(TMP / "deltajars" / "*.jar"))))
DDL = "order_id long, customer_id long, price double, region string, order_ts timestamp"


def session(name: str, scratch: Path, ui: bool = False, cores: int = 4, shuffle: int = 4, memory: str = "2g", extra: dict | None = None,
            java_opts: str = "") -> SparkSession:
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
        .config("spark.driver.extraJavaOptions", ("-Duser.timezone=UTC " + java_opts).strip())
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


def orders(spark, start: int, n: int, parts: int = 4, customers: int = 5000):
    """Invented order rows, deterministic by id."""
    return spark.sql(
        f"""select id as order_id,
                   cast(pmod(hash(id, 11), {customers}) + 1 as bigint) as customer_id,
                   cast(round(5 + pmod(hash(id, 12), 20000) / 100.0, 2) as double) as price,
                   element_at(array('West','South','East','North','Central'), cast(pmod(hash(id, 13), 5) + 1 as int)) as region,
                   cast(date_add(date'2026-01-01', cast(pmod(hash(id, 14), 90) as int)) as timestamp)
                       + make_interval(0, 0, 0, 0, 0, 0, cast(pmod(hash(id, 15), 86400) as int)) as order_ts
            from range({start}, {start + n}, 1, {parts})"""
    )


def fresh(path: Path) -> Path:
    shutil.rmtree(path, ignore_errors=True)
    path.mkdir(parents=True)
    return path


def save(name: str, obj) -> Path:
    OUTDIR.mkdir(parents=True, exist_ok=True)
    p = OUTDIR / name
    p.write_text(json.dumps(obj, indent=1, default=str), encoding="utf-8")
    print("written", p)
    return p


def versions() -> dict:
    import importlib.metadata as md
    return {"sparkVersion": pyspark.__version__, "deltaVersion": md.version("delta-spark")}


# ---- error text ------------------------------------------------------------------------------------------------------------

_NOISE = re.compile(r"^\s*(at |\.\.\. \d+ more|Caused by: .*\.\.\.|Suppressed: |An error occurred while calling )")


def error_info(e: BaseException, max_lines: int = 14, max_chars: int = 2600) -> dict:
    """Exception class (Python and, for Py4J errors, the Java class), error class when present, and the message with stack noise removed."""
    cls = type(e).__name__
    java = None
    try:
        jc = getattr(e, "java_exception", None)
        if jc is not None:
            java = jc.getClass().getName()
    except Exception:
        pass
    msg = re.sub(r"^\s*:\s*(?=\w+\.)", "", str(e))
    m = re.match(r"^\s*(org\.apache\.[\w.]+|io\.delta\.[\w.]+|java\.[\w.]+)\s*:", msg)
    if m and not java:
        java = m.group(1)
    getter = getattr(e, "getCondition", None) or getattr(e, "getErrorClass", None)
    try:
        ec = getter() if getter else None
    except Exception:
        ec = None
    out: list[str] = []
    for ln in msg.splitlines():
        if not ln.strip() or _NOISE.match(ln):
            continue
        if ln.strip().startswith("JVM stacktrace"):
            break
        ln = re.sub(r"^\s*:\s+(?=\w+\.\w+)", "", ln)
        out.append(re.sub(r"[\w.-]+ executor driver", "<host> executor driver", ln.rstrip()))
    text = "\n".join(out[:max_lines])
    if len(text) > max_chars:
        text = text[:max_chars] + " ..."
    causes: list[str] = []
    try:
        c = e.java_exception.getCause() if getattr(e, "java_exception", None) is not None else None  # type: ignore[attr-defined]
        while c is not None and len(causes) < 3:
            causes.append(f"{c.getClass().getName()}: {str(c.getMessage())[:300]}")
            c = c.getCause()
    except Exception:
        pass
    return {"pythonClass": f"{type(e).__module__}.{cls}", "javaClass": java, "errorClass": ec, "message": text, "causes": causes}


# ---- Spark UI REST ---------------------------------------------------------------------------------------------------------

def get(spark, path: str, retries: int = 3):
    url = f"{spark.sparkContext.uiWebUrl}/api/v1/applications/{spark.sparkContext.applicationId}{path}"
    last = None
    for _ in range(retries):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as ex:  # the UI can lag behind the job end
            last = ex
            time.sleep(1)
    raise last  # type: ignore[misc]


def ts(s: str) -> float:
    return datetime.fromisoformat(s.replace("GMT", "+00:00")).timestamp()


def stage_ms(s: dict) -> int | None:
    if s.get("submissionTime") and s.get("completionTime"):
        return round((ts(s["completionTime"]) - ts(s["submissionTime"])) * 1000)
    return None
