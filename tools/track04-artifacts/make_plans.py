"""
Real Spark query plans for Track 04 (the query lifecycle, Catalyst, AQE, Photon).

Runs a real Apache Spark (local mode) over a small local copy of the course's `contoso.silver.orders`
schema, captures what the engine prints, and emits it as a TypeScript module:

    src/lessons/query-engine/plans.generated.ts

Nothing in that module is typed by hand: every plan, error message, generated-code line and size is
output of the engine. Only the local data folder is replaced by `file:/data` (the path would otherwise
expose the temp folder of whoever ran the tool). Photon cannot run locally: its entry has source "none".
Re-run this only when the lessons change (the committed output is what the app uses).

Setup (no admin rights; keep the downloads OUTSIDE the repo):

 1. A JDK 17 (Spark needs Java). Download the zip from
      https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse
    (about 190 MB) and extract it to %TEMP%\\jdk17 so that %TEMP%\\jdk17\\bin\\java.exe exists.
    The tool finds it there, or uses JAVA_HOME / java on PATH.
 2. A virtual environment and the packages (pyspark 4 works on Python 3.14; if yours does not, use 3.12):
      python -m venv %TEMP%\\t04venv
      %TEMP%\\t04venv\\Scripts\\pip install -r tools/track04-artifacts/requirements.txt
 3. Run (PowerShell, from the repo root):
      %TEMP%\\t04venv\\Scripts\\python tools/track04-artifacts/make_plans.py

Takes about two minutes and under 100 MB of temporary disk space. The local session logs a few
winutils/HADOOP_HOME warnings on Windows; reading local Parquet works without them, but only through temp views
over explicit file paths: listing a folder or creating a catalog table needs hadoop.dll, so ANALYZE TABLE and the
cost-based join reordering example are not captured (ENGINE.skipped says so). Photon cannot run outside Databricks.
"""

from __future__ import annotations

import contextlib
import getpass
import io
import json
import os
import platform
import re
import shutil
import statistics
import sys
import tempfile
from datetime import date

import numpy as np
import pyarrow as pa
import pyarrow.parquet as pq

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "src", "lessons", "query-engine", "plans.generated.ts"))

SEED = 20261204
ORDER_ROWS = 200_000
ORDER_FILES = 4
SKEW_FILES = 8
ROW_GROUP_ROWS = 12_500
CUSTOMER_ROWS = 2_000
HOT_CUSTOMER = 1  # the "guest checkout" id that piles up in the skewed copy of orders
HOT_SHARE = 0.6
CODEGEN_LINES = 40

REGIONS = ["West", "South", "North", "East"]
STATUSES = ["placed", "shipped", "delivered", "returned"]
SEGMENTS = ["Enterprise", "Mid-Market", "Small Business", "Consumer"]
COUNTRIES = ["US", "CA", "MX", "GB", "DE", "FR", "NO", "SE", "JP", "AU", "BR", "IN"]

BASE_SETTINGS = {
    "spark.master": "local[4]",
    "spark.ui.enabled": "false",
    "spark.sql.session.timeZone": "UTC",
    "spark.driver.extraJavaOptions": "-Duser.timezone=UTC",
    "spark.sql.maxMetadataStringLength": "1000",
}

# Read back from the engine inside each plan's settings, so the lessons can show the defaults that mattered.
EFFECTIVE_KEYS = [
    "spark.sql.adaptive.enabled",
    "spark.sql.shuffle.partitions",
    "spark.sql.autoBroadcastJoinThreshold",
    "spark.sql.adaptive.autoBroadcastJoinThreshold",
    "spark.sql.adaptive.coalescePartitions.enabled",
    "spark.sql.adaptive.advisoryPartitionSizeInBytes",
    "spark.sql.adaptive.skewJoin.enabled",
    "spark.sql.adaptive.skewJoin.skewedPartitionFactor",
    "spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes",
    "spark.sql.optimizer.excludedRules",
]

CAT = "org.apache.spark.sql.catalyst.optimizer."
NAIVE_RULES = [
    "PushDownPredicates",
    "PushPredicateThroughNonJoin",
    "PushPredicateThroughJoin",
    "ReorderJoin",
    "InferFiltersFromConstraints",
    "ColumnPruning",
    "ConstantFolding",
    "CombineFilters",
    "CollapseProject",
    "BooleanSimplification",
]

PHASE_NAMES = {
    "Parsed Logical Plan": "parsed",
    "Analyzed Logical Plan": "analyzed",
    "Optimized Logical Plan": "optimized",
    "Physical Plan": "physical",
}

Q_MAIN = """SELECT c.segment, sum(o.price) AS revenue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.order_ts >= TIMESTAMP '2026-12-01 17:00:00'
  AND o.region = 'West'
GROUP BY c.segment"""

Q_TYPO = """SELECT c.segment, sum(o.prce) AS revenue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.region = 'West'
GROUP BY c.segment"""

Q_PUSHABLE = """SELECT order_id, price
FROM orders
WHERE status = 'shipped'"""

Q_BLOCKED = """SELECT order_id, price
FROM orders
WHERE lower(status) = 'shipped'"""

Q_CONSTANT = """SELECT order_id, price * (60 * 60) AS price_x
FROM orders
WHERE price > 10 * 5 + 2
  AND 1 = 1
  AND region = 'We' || 'st'"""

Q_COALESCE = """SELECT region, status, sum(price) AS revenue
FROM orders
GROUP BY region, status"""

Q_BROADCAST = """SELECT c.segment, sum(o.price) AS revenue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE c.country = 'NO'
GROUP BY c.segment"""

Q_SKEW = """SELECT c.segment, count(*) AS orders, sum(o.price) AS revenue
FROM orders_skewed o
JOIN customers c ON o.customer_id = c.customer_id
GROUP BY c.segment"""


# ── Environment ──────────────────────────────────────────────────────────────────────────────


def find_java() -> str:
    home = os.environ.get("JAVA_HOME")
    if not home:
        cand = os.path.join(tempfile.gettempdir(), "jdk17")
        if os.path.exists(os.path.join(cand, "bin", "java.exe")) or os.path.exists(os.path.join(cand, "bin", "java")):
            home = cand
    if home:
        os.environ["JAVA_HOME"] = home
        os.environ["PATH"] = os.path.join(home, "bin") + os.pathsep + os.environ["PATH"]
    elif not shutil.which("java"):
        raise SystemExit("No Java found. See the setup steps at the top of this file (a JDK 17 in %TEMP%\\jdk17).")
    os.environ["PYSPARK_PYTHON"] = sys.executable
    os.environ["PYSPARK_DRIVER_PYTHON"] = sys.executable
    return home or "java on PATH"


# ── Data ─────────────────────────────────────────────────────────────────────────────────────


def _pick(rng, values: list[str], p: list[float], n: int) -> pa.Array:
    return pa.array(np.array(values, dtype=object)[rng.choice(len(values), size=n, p=p)], pa.string())


def orders_table(seed: int, n: int, hot_share: float = 0.0) -> pa.Table:
    """Order lines sorted by time over one day (2026-12-01), like a real append-only feed."""
    rng = np.random.default_rng(seed)
    secs = np.sort(rng.integers(0, 86_400, n))
    ts = (np.datetime64("2026-12-01T00:00:00") + secs.astype("timedelta64[s]")).astype("datetime64[us]")
    customer = rng.integers(1, CUSTOMER_ROWS + 1, n)
    if hot_share:
        customer[rng.random(n) < hot_share] = HOT_CUSTOMER
    return pa.table(
        {
            "order_id": pa.array(np.arange(1_000_000_001, 1_000_000_001 + n, dtype=np.int64)),
            "order_ts": pa.array(ts, pa.timestamp("us", tz="UTC")),
            "customer_id": pa.array(customer.astype(np.int64)),
            "region": _pick(rng, REGIONS, [0.28, 0.27, 0.25, 0.20], n),
            "status": _pick(rng, STATUSES, [0.12, 0.33, 0.50, 0.05], n),
            "price": pa.array(np.round(rng.lognormal(3.5, 0.6, n), 2)).cast(pa.decimal128(10, 2), safe=False),
        }
    )


def customers_table() -> pa.Table:
    rng = np.random.default_rng(SEED + 7)
    n = CUSTOMER_ROWS
    return pa.table(
        {
            "customer_id": pa.array(np.arange(1, n + 1, dtype=np.int64)),
            "segment": _pick(rng, SEGMENTS, [0.10, 0.25, 0.35, 0.30], n),
            "country": _pick(rng, COUNTRIES, [0.25, 0.10, 0.06, 0.08, 0.10, 0.08, 0.03, 0.05, 0.10, 0.05, 0.05, 0.05], n),
        }
    )


def write_table(table: pa.Table, folder: str, files: int) -> int:
    os.makedirs(folder, exist_ok=True)
    per = -(-table.num_rows // files)
    written = 0
    for i in range(files):
        part = table.slice(i * per, per)
        if part.num_rows:
            pq.write_table(part, os.path.join(folder, f"part-{i:04d}.parquet"), row_group_size=ROW_GROUP_ROWS, compression="snappy")
            written += 1
    return written


# ── Engine helpers ───────────────────────────────────────────────────────────────────────────


def captured(fn) -> str:
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        fn()
    return buf.getvalue()


@contextlib.contextmanager
def conf(spark, settings: dict[str, str]):
    old = {k: spark.conf.get(k, None) for k in settings}
    for k, v in settings.items():
        spark.conf.set(k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            if v is None:
                spark.conf.unset(k)
            else:
                spark.conf.set(k, v)


def effective(spark) -> dict[str, str]:
    out = {}
    for k in EFFECTIVE_KEYS:
        try:
            v = spark.conf.get(k)
        except Exception:
            v = None
        out[k] = "(unset)" if v is None else v
    return out


def sections(spark, sql: str) -> tuple[list[dict], str]:
    """`EXPLAIN EXTENDED` split into its sections; returns the phases and the analyzed plan's output-schema line."""
    text = spark.sql("EXPLAIN EXTENDED " + sql).collect()[0][0]
    parts = re.split(r"^== (.+?) ==\n", text, flags=re.M)
    phases, schema = [], ""
    for title, body in zip(parts[1::2], parts[2::2]):
        body = body.rstrip("\n")
        if title == "Analyzed Logical Plan":
            schema, _, body = body.partition("\n")
        phases.append({"name": PHASE_NAMES.get(title, title), "title": title, "text": body})
    assert [p["name"] for p in phases] == ["parsed", "analyzed", "optimized", "physical"], [p["title"] for p in phases]
    return phases, schema


def pick_phases(phases: list[dict], names: list[str]) -> list[dict]:
    return [p for p in phases if p["name"] in names]


def jlist(seq) -> list:
    return [seq.apply(i) for i in range(seq.size())]


def jname(node) -> str:
    return node.getClass().getSimpleName()


def jchildren(node) -> list:
    n = jname(node)
    if n == "AdaptiveSparkPlanExec":
        return [node.executedPlan()]
    if n.endswith("QueryStageExec"):
        return [node.plan()]
    return jlist(node.children())


def jwalk(node):
    yield node
    for c in jchildren(node):
        yield from jwalk(c)


def jmetrics(node) -> dict[str, int]:
    out: dict[str, int] = {}
    it = node.metrics().iterator()
    while it.hasNext():
        kv = it.next()
        out[str(kv._1())] = int(kv._2().value())
    return out


def run_stats(df) -> dict:
    """Per-operator metrics and per-stage shuffle partition sizes of an executed query, read from the engine."""
    root = df._jdf.queryExecution().executedPlan()
    operators, stages = [], []
    for node in jwalk(root):
        name = jname(node)
        m = jmetrics(node)
        if name.endswith("QueryStageExec"):
            entry = {"stage": int(node.id()), "kind": name.replace("ExecStage", "").replace("Exec", "")}
            ms = node.mapStats() if name == "ShuffleQueryStageExec" else None
            if ms is not None and ms.isDefined():
                sizes = [int(x) for x in ms.get().bytesByPartitionId()]
                nonzero = [s for s in sizes if s]
                entry["shufflePartitions"] = len(sizes)
                entry["nonEmptyPartitions"] = len(nonzero)
                entry["totalBytes"] = sum(sizes)
                entry["maxBytes"] = max(sizes)
                entry["medianBytes"] = int(statistics.median(sizes))
                entry["partitionBytes"] = sizes
            stages.append(entry)
        elif m and name not in ("AdaptiveSparkPlanExec",):
            op = {"operator": name.replace("Exec", ""), "metrics": m}
            if name == "AQEShuffleReadExec":
                op["partitions"] = [spec_of(s) for s in jlist(node.partitionSpecs())]
            operators.append(op)
    return {"stages": stages, "operators": operators}


def spec_of(spec) -> dict:
    """One output partition of an AQEShuffleRead: a range of shuffle partitions (coalesced) or a slice of one (skew split)."""
    kind = jname(spec)
    out = {"kind": kind}
    for field in ("startReducerIndex", "endReducerIndex", "reducerIndex", "startMapIndex", "endMapIndex", "dataSize"):
        try:
            v = getattr(spec, field)()
        except Exception:
            continue
        out[field] = v if isinstance(v, int) else (int(m.group(1)) if (m := re.fullmatch(r"Some\((\d+)\)", str(v))) else str(v))
    return out


def physical_text(df) -> str:
    return re.sub(r"^== Physical Plan ==\n", "", captured(lambda: df.explain()), count=1).rstrip("\n")


def aqe_case(spark, sql: str, settings: dict[str, str]) -> tuple[list[dict], dict]:
    with conf(spark, settings):
        eff = effective(spark)
        df = spark.sql(sql)
        before = physical_text(df)
        rows = df.collect()
        after = physical_text(df)
        stats = run_stats(df)
    assert "isFinalPlan=false" in before and "isFinalPlan=true" in after, (before[:200], after[:200])
    phases = [
        {"name": "before", "title": "Before execution (isFinalPlan=false)", "text": before},
        {"name": "after", "title": "After execution (isFinalPlan=true)", "text": after},
    ]
    return phases, {"resultRows": len(rows), "effective": eff, "run": stats}


def codegen_of(df) -> dict:
    text = captured(lambda: df.explain("codegen"))
    head = re.match(r"Found (\d+) WholeStageCodegen subtrees?\.", text)
    subtrees = []
    for block in re.split(r"^== Subtree (?=\d+ / \d+)", text, flags=re.M)[1:]:
        header, _, rest = block.partition("\n")
        plan, _, code = rest.partition("\nGenerated code:\n")
        lines = code.strip("\n").split("\n")
        subtrees.append(
            {
                "header": "== Subtree " + header.strip(),
                "plan": plan.strip("\n"),
                "codeLines": len(lines),
                "code": "\n".join(lines[:CODEGEN_LINES]),
            }
        )
    return {"count": int(head.group(1)) if head else len(subtrees), "linesShown": CODEGEN_LINES, "subtrees": subtrees}


def whole_stage_markers(physical: str) -> list[str]:
    return [ln.strip() for ln in physical.split("\n") if re.search(r"\*\(\d+\)", ln)]


def scrub(o, replacements: list[tuple[str, str]]):
    if isinstance(o, str):
        for a, b in replacements:
            o = o.replace(a, b)
        return o
    if isinstance(o, list):
        return [scrub(v, replacements) for v in o]
    if isinstance(o, dict):
        return {k: scrub(v, replacements) for k, v in o.items()}
    return o


# ── Main ─────────────────────────────────────────────────────────────────────────────────────


def main() -> int:
    find_java()
    from pyspark.errors import AnalysisException
    from pyspark.sql import SparkSession

    scratch = tempfile.mkdtemp(prefix="track04-")
    print("scratch:", scratch)
    spark = None
    try:
        data = os.path.join(scratch, "data")
        files = {
            "orders": write_table(orders_table(SEED, ORDER_ROWS), os.path.join(data, "orders"), ORDER_FILES),
            "orders_skewed": write_table(orders_table(SEED + 1, ORDER_ROWS, HOT_SHARE), os.path.join(data, "orders_skewed"), SKEW_FILES),
            "customers": write_table(customers_table(), os.path.join(data, "customers"), 1),
        }
        rows = {"orders": ORDER_ROWS, "orders_skewed": ORDER_ROWS, "customers": CUSTOMER_ROWS}
        rowgroups = {n: sum(pq.ParquetFile(os.path.join(data, n, f)).metadata.num_row_groups for f in os.listdir(os.path.join(data, n))) for n in files}
        print("data:", files, rowgroups)

        spark = (
            SparkSession.builder.master("local[4]")
            .appName("track04-plans")
            .config("spark.ui.enabled", "false")
            .config("spark.sql.session.timeZone", "UTC")
            .config("spark.driver.extraJavaOptions", "-Duser.timezone=UTC")
            .config("spark.sql.maxMetadataStringLength", "1000")
            .config("spark.driver.bindAddress", "127.0.0.1")
            .config("spark.driver.host", "127.0.0.1")
            .getOrCreate()
        )
        spark.sparkContext.setLogLevel("ERROR")
        # Temp views over explicit file paths: listing a folder (and any catalog table) needs hadoop.dll on Windows
        for name in files:
            parts = sorted(os.path.join(data, name, f) for f in os.listdir(os.path.join(data, name)))
            spark.read.parquet(*parts).createOrReplaceTempView(name)

        plans: dict[str, dict] = {}

        def add(pid: str, title: str, sql: str, settings: dict, phases: list[dict], extra: dict | None = None, note: str = ""):
            plans[pid] = {
                "title": title,
                "sql": sql,
                "settings": settings,
                "source": "spark-local",
                "note": note,
                "phases": phases,
                "extra": extra or {},
            }
            print("plan", pid, [p["name"] for p in phases])

        def explained(pid: str, title: str, sql: str, settings: dict, keep: list[str] | None = None, note: str = ""):
            with conf(spark, settings):
                phases, schema = sections(spark, sql)
                extra = {"analyzedSchema": schema, "effective": effective(spark)}
            add(pid, title, sql, settings, pick_phases(phases, keep) if keep else phases, extra, note)

        # (a) The lifecycle: AQE off so the physical plan is the static plan with its *(n) markers
        static = {"spark.sql.adaptive.enabled": "false"}
        with conf(spark, static):
            phases, schema = sections(spark, Q_MAIN)
            df = spark.sql(Q_MAIN)
            physical = next(p for p in phases if p["name"] == "physical")["text"]
            extra = {
                "analyzedSchema": schema,
                "effective": effective(spark),
                "formatted": captured(lambda: df.explain("formatted")).rstrip("\n"),
                "codegen": codegen_of(df),
                "wholeStageMarkers": whole_stage_markers(physical),
            }
            try:
                spark.sql(Q_TYPO)
                raise SystemExit("The misspelled column did not fail")
            except AnalysisException as e:
                extra["analysisError"] = {
                    "sql": Q_TYPO,
                    "errorClass": e.getCondition(),
                    "sqlState": e.getSqlState(),
                    "message": str(e),
                }
        add("lifecycle", "The life of one query: parse, analyze, optimize, plan", Q_MAIN, static, phases, extra)

        # (b) Catalyst rules
        naive = {**static, "spark.sql.optimizer.excludedRules": ",".join(CAT + r for r in NAIVE_RULES)}
        explained("rules-naive", "The same query with the Catalyst rules switched off", Q_MAIN, naive)
        explained("rules-optimized", "The same query with Catalyst's default rules", Q_MAIN, static)
        explained("rules-pushable", "A filter on the column itself can be pushed into the scan", Q_PUSHABLE, static)
        explained("rules-blocked", "A function on the filter column blocks pushdown", Q_BLOCKED, static)
        explained("rules-constant", "Constant folding: the engine does the arithmetic once", Q_CONSTANT, static)
        no_fold = {**static, "spark.sql.optimizer.excludedRules": ",".join(CAT + r for r in ["ConstantFolding", "BooleanSimplification"])}
        explained("rules-constant-off", "The same filter with ConstantFolding switched off", Q_CONSTANT, no_fold)

        # (c) Adaptive Query Execution (default AQE; only the settings below differ from the defaults)
        broadcast_settings = {
            "spark.sql.autoBroadcastJoinThreshold": "2k",
            "spark.sql.adaptive.autoBroadcastJoinThreshold": "256k",
            "spark.sql.shuffle.partitions": "8",
        }
        skew_settings = {
            "spark.sql.autoBroadcastJoinThreshold": "-1",
            "spark.sql.adaptive.autoBroadcastJoinThreshold": "-1",
            "spark.sql.shuffle.partitions": "20",
            "spark.sql.adaptive.advisoryPartitionSizeInBytes": "256k",
            "spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes": "256k",
            "spark.sql.adaptive.coalescePartitions.minPartitionSize": "1k",
        }
        for pid, title, sql, settings in [
            ("aqe-coalesce", "AQE coalesces many small shuffle partitions", Q_COALESCE, {}),
            ("aqe-broadcast", "AQE turns a sort-merge join into a broadcast join at run time", Q_BROADCAST, broadcast_settings),
            ("aqe-skew", "AQE splits a skewed join partition", Q_SKEW, skew_settings),
        ]:
            phases, extra = aqe_case(spark, sql, settings)
            add(pid, title, sql, settings, phases, extra)

        # Cost-based join reordering is not captured: it needs ANALYZE TABLE on a catalog table, and on Windows
        # without hadoop.dll/winutils the local file system cannot list a table folder (UnsatisfiedLinkError).
        skipped = [
            {
                "topic": "cost-based join reordering",
                "reason": "Needs ANALYZE TABLE on a registered table; on Windows without hadoop.dll/winutils Spark cannot list a table folder, so no catalog table could be created.",
            }
        ]

        # Photon cannot run outside Databricks compute: no plan is invented for it
        plans["photon"] = {
            "title": "The same query on Photon",
            "sql": Q_MAIN,
            "settings": {},
            "source": "none",
            "note": "Photon is a Databricks-only engine and could not be run locally: no plan was captured and none is invented here.",
            "phases": [],
            "extra": {},
        }

        spark_version = spark.version
        java_version = spark._jvm.System.getProperty("java.runtime.version")
        java_vendor = spark._jvm.System.getProperty("java.vendor")
        out = {
            "ENGINE": {
                "spark": spark_version,
                "java": f"{java_vendor} {java_version}",
                "python": platform.python_version(),
                "os": platform.platform(),
                "note": "Apache Spark in local mode (one JVM, 4 task slots) on a laptop, not Databricks: Databricks Runtime ships its own Spark build, "
                "so operator names and details can differ. The local data folder is shown as file:/data.",
                "settings": BASE_SETTINGS,
                "generated": date.today().isoformat(),
                "skipped": skipped,
            },
            "DATA": {
                "rows": rows["orders"],
                "files": files["orders"],
                "rowGroupsPerFile": rowgroups["orders"] // files["orders"],
                "note": "A local copy of the contoso.silver.orders columns written with pyarrow: 200,000 rows in 4 Parquet files of 4 row groups each "
                "(order_ts sorted over one day), plus 2,000 customers. The real table has 6,000,000-row files, so sizes and counts differ: "
                "the plans have the same shape, the numbers do not. The tables are temporary views named orders, customers and orders_skewed "
                "(a copy of orders where 60% of the lines belong to customer 1, to show skew), so a scan prints as FileScan parquet without a table name.",
                "tables": [
                    {"name": n, "rows": rows[n], "files": files[n], "rowGroups": rowgroups[n]}
                    for n in ["orders", "customers", "orders_skewed"]
                ],
                "columns": {
                    "orders": ["order_id bigint", "order_ts timestamp", "customer_id bigint", "region string", "status string", "price decimal(10,2)"],
                    "customers": ["customer_id bigint", "segment string", "country string"],
                },
            },
            "PLANS": plans,
        }

        data_uri = "file:/" + data.replace("\\", "/")
        reps = [
            (data_uri, "file:/data"),
            (data.replace("\\", "/"), "/data"),
            (data, "/data"),
            (scratch.replace("\\", "/"), "/scratch"),
            (scratch, "/scratch"),
        ]
        out = scrub(out, reps)
        blob = json.dumps(out, indent=1, ensure_ascii=False)
        for secret in {getpass.getuser(), os.path.expanduser("~"), os.path.expanduser("~").replace("\\", "/"), tempfile.gettempdir()}:
            if secret and secret in blob:
                raise SystemExit(f"Output still contains a local path or user name: {secret!r}")

        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write("// Generated by tools/track04-artifacts/make_plans.py. Do not edit: re-run the tool.\n")
            f.write("// Real Spark query plans, errors, generated code and sizes from a local Spark run (lessons of Track 04).\n")
            f.write("export const PLAN_DATA = ")
            f.write(blob)
            f.write(" as const;\n")
        print("wrote", OUT, os.path.getsize(OUT), "bytes; Spark", spark_version, "Java", java_version)
        return 0
    finally:
        if spark is not None:
            spark.stop()
        shutil.rmtree(scratch, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
