"""
Real Spark Declarative Pipelines (SDP) artifacts for Track 09.01.

Runs a three-layer orders pipeline (tools/track0809-artifacts/sdp_pipeline) with the `pyspark.pipelines` CLI of open-source
Apache Spark on a local Spark Connect server, in several updates, and keeps everything the engine printed:

  dry-run, first update, update with no new data, update with new data, an update where a gold flow fails, an update where
  silver fails, the update after the fix, and a full refresh of one dataset. After each update it snapshots the tables.

Output (intermediate, outside the repo): %TEMP%\\track0809\\sdp.json ; build_ts.py turns it into
src/lessons/delta-pipeline-artifacts/artifacts.generated.ts.

Setup (no admin rights): JDK 17 in %TEMP%\\jdk17, venv %TEMP%\\t04venv with requirements.txt (pyspark 4.3.0 + pyyaml, grpc, pandas,
pyarrow), hadoop.dll + winutils.exe in %TEMP%\\hadoop\\bin (see tools/track06-artifacts/make_streams.py). Run:

    %TEMP%\\t04venv\\Scripts\\python tools/track0809-artifacts/make_pipeline.py

The `spark-pipelines` launcher is a bash script, so on Windows the same CLI is started as `python -m pyspark.pipelines.cli`
against a Spark Connect server that this script starts (so tables survive from one update to the next).
Takes about 8 minutes. Scratch data lives in %TEMP%\\sdp and is deleted at the end.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
TMP = Path(tempfile.gettempdir())
OUTDIR = TMP / "track0809"
SCRATCH = TMP / "sdp"
PORT = 15702
PY = sys.executable
SPARK_HOME = Path(__import__("pyspark").__file__).parent
JAVA_HOME = TMP / "jdk17"
HADOOP_HOME = Path.home() / "hadoopbin" if (Path.home() / "hadoopbin" / "bin" / "hadoop.dll").exists() else TMP / "hadoop"
# NOTE: on this laptop Windows refused to load hadoop.dll from %TEMP% ("Access is denied"), a copy under the user profile loads.

ENV = dict(os.environ)
ENV["JAVA_HOME"] = str(JAVA_HOME)
ENV["HADOOP_HOME"] = str(HADOOP_HOME)
ENV["SPARK_HOME"] = str(SPARK_HOME)
ENV["PATH"] = f"{JAVA_HOME}\\bin;{HADOOP_HOME}\\bin;" + ENV["PATH"]
ENV["PYSPARK_PYTHON"] = PY
ENV["PYTHONWARNINGS"] = "ignore"
ENV["SPARK_REMOTE"] = f"sc://localhost:{PORT}"
ENV["PYTHONIOENCODING"] = "utf-8"

LANDING = SCRATCH / "landing"
PROJECT = SCRATCH / "project"
WAREHOUSE = SCRATCH / "warehouse"

ORDERS = {
    "orders_2026-12-01_0900.json": [
        (1001, 501, 120.50, "West", "2026-12-01T09:01:00Z"),
        (1002, 502, 80.00, "South", "2026-12-01T09:05:00Z"),
        (1003, 501, 45.25, "West", "2026-12-01T09:12:00Z"),
        (1004, 503, 300.00, "North", "2026-12-01T09:20:00Z"),
        (1005, 504, 15.75, "East", "2026-12-01T09:31:00Z"),
    ],
    "orders_2026-12-01_1000.json": [
        (1006, 502, 60.00, "South", "2026-12-01T10:02:00Z"),
        (1007, 505, 210.40, "West", "2026-12-01T10:15:00Z"),
        (1008, 503, 99.99, "North", "2026-12-01T10:40:00Z"),
        (1009, 506, None, "East", "2026-12-01T10:45:00Z"),
    ],
    "orders_2026-12-01_1100.json": [
        (1010, 507, 75.00, "East", "2026-12-01T11:03:00Z"),
        (1011, 501, 33.10, "West", "2026-12-01T11:20:00Z"),
        (1012, 508, 18.40, "South", "2026-12-01T11:55:00Z"),
    ],
    "orders_2026-12-01_1200_bad.json": [
        (1013, 509, -50.00, "North", "2026-12-01T12:05:00Z"),
        (1014, 501, 20.00, "West", "2026-12-01T12:30:00Z"),
    ],
    "orders_2026-12-01_1300_bad.json": [
        (1015, 510, -10.00, "South", "2026-12-01T13:05:00Z"),
        (1016, 502, 55.00, "South", "2026-12-01T13:30:00Z"),
    ],
}

NOISE = ("FutureWarning", "require_minimum_pandas_version", "PySpark does not yet fully support pandas")


def land(name: str) -> None:
    rows = ORDERS[name]
    lines = []
    for oid, cid, price, region, ts in rows:
        rec = {"order_id": oid, "customer_id": cid, "price": price, "region": region, "order_ts": ts}
        lines.append(json.dumps(rec))
    (LANDING / name).write_text("\n".join(lines) + "\n", encoding="utf-8")


def clean(text: str) -> list[str]:
    out = []
    for ln in text.replace("\r", "").split("\n"):
        if not ln.strip() or any(n in ln for n in NOISE):
            continue
        ln = ln.replace(str(SCRATCH).replace("\\", "/"), "/sdp").replace(str(SCRATCH), "/sdp")
        ln = re.sub(r"C:\\Users\\[^\\]+\\AppData\\Local\\Temp\\sdp", "/sdp", ln)
        out.append(ln)
    return out


def server_up() -> bool:
    try:
        with socket.create_connection(("localhost", PORT), timeout=1):
            return True
    except OSError:
        return False


def start_server() -> subprocess.Popen:
    WAREHOUSE.mkdir(parents=True, exist_ok=True)
    log = open(SCRATCH / "server.log", "w")
    cmd = [
        str(SPARK_HOME / "bin" / "spark-submit.cmd"),
        "--class", "org.apache.spark.sql.connect.service.SparkConnectServer",
        "--master", "local[2]",
        "--conf", f"spark.connect.grpc.binding.port={PORT}",
        "--conf", "spark.ui.enabled=false",
        "--conf", "spark.driver.host=127.0.0.1",
        "--conf", "spark.driver.bindAddress=127.0.0.1",
        "--conf", "spark.sql.shuffle.partitions=2",
        "--conf", "spark.sql.session.timeZone=UTC",
        "--conf", f"spark.sql.warehouse.dir={(WAREHOUSE).as_uri()}",
        "spark-internal",
    ]
    server_env = {k: v for k, v in ENV.items() if k != "SPARK_REMOTE"}
    p = subprocess.Popen(cmd, env=server_env, stdout=log, stderr=subprocess.STDOUT, cwd=str(SCRATCH))
    for _ in range(120):
        if server_up():
            time.sleep(3)
            return p
        time.sleep(1)
    raise RuntimeError("Spark Connect server did not start; see " + str(SCRATCH / "server.log"))


def cli(command: str, fail_at: str = "none", extra: list[str] | None = None) -> dict:
    env = dict(ENV)
    env["SDP_LANDING"] = str(LANDING)
    env["SDP_FAIL_AT"] = fail_at
    args = [PY, "-m", "pyspark.pipelines.cli", command, "--spec", str(PROJECT / "spark-pipeline.yml")] + (extra or [])
    t0 = time.time()
    r = subprocess.run(args, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", cwd=str(PROJECT))
    lines = clean(r.stdout)
    err = clean(r.stderr)
    # the Python traceback is long; keep its last line (the error class and message) plus the engine events
    last_err = [ln for ln in err if ln.startswith(("pyspark.errors", "Exception", "ERROR")) or "Error" in ln][-3:]
    return {
        "command": "spark-pipelines " + command + (" " + " ".join(extra) if extra else ""),
        "failAt": fail_at,
        "exitCode": r.returncode,
        "seconds": round(time.time() - t0, 1),
        "events": lines,
        "errorTail": last_err,
    }


def snapshot() -> dict:
    from pyspark.sql import SparkSession

    spark = SparkSession.builder.remote(ENV["SPARK_REMOTE"]).getOrCreate()
    snap: dict = {}
    for t, order in (
        ("bronze_orders", "order_id"),
        ("silver_orders", "order_id"),
        ("gold_region_sales", "region"),
        ("gold_customer_sales", "customer_id"),
    ):
        try:
            df = spark.sql(f"select * from {t} order by {order}")
            rows = [r.asDict() for r in df.collect()]
            snap[t] = {"count": len(rows), "rows": json.loads(json.dumps(rows, default=str))}
        except Exception as e:  # table not created yet / unreadable
            snap[t] = {"count": None, "rows": [], "error": str(e).splitlines()[0][:300]}
    spark.stop()
    return snap


def describe() -> dict:
    from pyspark.sql import SparkSession

    spark = SparkSession.builder.remote(ENV["SPARK_REMOTE"]).getOrCreate()
    out = {}
    for t in ("bronze_orders", "silver_orders", "gold_region_sales", "gold_customer_sales"):
        try:
            rows = spark.sql(f"describe extended {t}").collect()
            out[t] = [[r[0], r[1]] for r in rows if r[0] and r[0] in (
                "Type", "Provider", "Comment", "Table Properties", "Created By", "Is_pipeline_dataset") or (r[0] and r[0].startswith("pipelines"))]
        except Exception as e:
            out[t] = [["error", str(e).splitlines()[0][:300]]]
    spark.stop()
    return out


def main() -> None:
    shutil.rmtree(SCRATCH, ignore_errors=True)
    for d in (LANDING, PROJECT / "transformations", OUTDIR):
        d.mkdir(parents=True, exist_ok=True)
    shutil.copy(HERE / "sdp_pipeline" / "transformations" / "orders_pipeline.py", PROJECT / "transformations")
    (PROJECT / "spark-pipeline.yml").write_text(
        "name: orders_pipeline\n"
        f"storage: {(SCRATCH / 'storage').as_uri()}\n"
        "libraries:\n  - glob:\n      include: transformations/**\n",
        encoding="utf-8",
    )
    import pyspark

    server = start_server()
    updates = []
    try:
        land("orders_2026-12-01_0900.json")
        land("orders_2026-12-01_1000.json")

        def step(key: str, title: str, command: str, fail_at: str = "none", extra=None, landed=()):
            print(">>", key, flush=True)
            res = cli(command, fail_at, extra)
            res.update({"key": key, "title": title, "landed": list(landed), "tables": snapshot() if command == "run" else None})
            updates.append(res)
            print("   exit", res["exitCode"], res["seconds"], "s", flush=True)

        step("dry-run", "Validate the graph without running any flow", "dry-run", landed=sorted(ORDERS)[:0])
        step("first-update", "First update, two files landed", "run", landed=["orders_2026-12-01_0900.json", "orders_2026-12-01_1000.json"])
        described = describe()
        step("no-new-data", "Second update, nothing new landed", "run")
        land("orders_2026-12-01_1100.json")
        step("new-data", "Third update, one new file landed", "run", landed=["orders_2026-12-01_1100.json"])
        land("orders_2026-12-01_1200_bad.json")
        step("gold-fails", "Fourth update, a negative price lands, gold_customer_sales fails", "run", fail_at="gold_customer", landed=["orders_2026-12-01_1200_bad.json"])
        land("orders_2026-12-01_1300_bad.json")
        step("silver-fails", "Fifth update, another negative price lands, silver_orders fails", "run", fail_at="silver", landed=["orders_2026-12-01_1300_bad.json"])
        step("after-fix", "Sixth update, the failing check is removed", "run")
        graph_probe = {"describe": described}
    finally:
        server.terminate()
        try:
            subprocess.run(["taskkill", "/PID", str(server.pid), "/T", "/F"], capture_output=True)
        except Exception:
            pass

    meta = {
        "sparkVersion": pyspark.__version__,
        "python": sys.version.split()[0],
        "platform": "Windows laptop, Spark Connect server local[2]",
        "specYml": (PROJECT / "spark-pipeline.yml").read_text().replace(str(SCRATCH.as_uri()), "file:///sdp"),
        "pipelineSource": (HERE / "sdp_pipeline" / "transformations" / "orders_pipeline.py").read_text(encoding="utf-8"),
        "files": {n: (LANDING / n).read_text() if (LANDING / n).exists() else "" for n in ORDERS},
    }
    (OUTDIR / "sdp.json").write_text(json.dumps({"meta": meta, "updates": updates, **graph_probe}, indent=1), encoding="utf-8")
    print("written", OUTDIR / "sdp.json")
    shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    main()
