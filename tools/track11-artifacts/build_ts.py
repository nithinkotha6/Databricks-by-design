"""
Builds src/lessons/tuning-artifacts/artifacts.generated.ts from the intermediate JSON files that make_small_files.py (11.01),
make_skipping.py (11.02), make_layout.py (11.03) and make_skew.py (11.04) write to %TEMP%\\track11, plus the DOCUMENTED shapes below.

    python tools/track11-artifacts/build_ts.py

A missing JSON file is recorded in ENGINE.missing (nothing captured for it). Run it after any of the make_*.py scripts.
"""

from __future__ import annotations

import json
import tempfile
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "src" / "lessons" / "tuning-artifacts" / "artifacts.generated.ts"
TMP = Path(tempfile.gettempdir()) / "track11"
KEEP_TASKS = 16


def load(name: str):
    p = TMP / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def prov(meta: dict, what: str) -> str:
    return (f"captured from a real run of Delta Lake {meta['deltaVersion']} on Apache Spark {meta['sparkVersion']} (local mode, 4 cores, one Windows laptop): {what}. "
            "Wall-clock times are from that laptop and are not typical of a cluster; counts (files, tasks, records, bytes) are the engine's own. "
            "Databricks adds Photon, deletion vectors and different default file sizes, so exact numbers will differ.")


def compact_tasks(tasks: list[dict]) -> list[dict]:
    """All tasks when few; otherwise the slowest 8, a few from the middle and the 3 fastest (sorted slowest first)."""
    if len(tasks) <= KEEP_TASKS:
        return tasks
    mid = len(tasks) // 2
    return tasks[:8] + tasks[mid - 2:mid + 2] + tasks[-4:]


def histogram(tasks: list[dict], buckets: int = 10) -> list[dict]:
    ds = [t["durationMs"] for t in tasks]
    lo, hi = min(ds), max(ds)
    width = max(1, -(-(hi - lo + 1) // buckets))
    out = [{"fromMs": lo + i * width, "toMs": lo + (i + 1) * width, "tasks": 0} for i in range(buckets)]
    for d in ds:
        out[min(buckets - 1, (d - lo) // width)]["tasks"] += 1
    return out


DOCUMENTED = {
    "predictiveOptimization": {
        "id": "predictive-optimization-doc",
        "title": "Predictive optimization (Databricks, Unity Catalog managed tables)",
        "lesson": "11.01",
        "source": "documented",
        "provenance": "NOT captured: predictive optimization is a Databricks-only service for Unity Catalog managed tables, it does not exist in open-source Delta Lake. "
                      "Written from the Azure Databricks docs page 'Predictive optimization for Unity Catalog managed tables'. Values are placeholders.",
        "enableSql": "ALTER TABLE contoso.silver.orders ENABLE PREDICTIVE OPTIMIZATION;",
        "schemaLevelSql": "ALTER SCHEMA contoso.silver ENABLE PREDICTIVE OPTIMIZATION;",
        "operations": ["OPTIMIZE (compaction and, for liquid clustering tables, clustering)", "VACUUM", "ANALYZE (statistics)"],
        "historyTable": "system.storage.predictive_optimization_operations_history",
        "exampleRow": {"catalog_name": "contoso", "schema_name": "silver", "table_name": "orders", "operation_type": "OPTIMIZE", "operation_status": "SUCCESSFUL", "start_time": "<UTC timestamp>", "end_time": "<UTC timestamp>"},
    },
    "clusterByAuto": {
        "id": "cluster-by-auto-doc",
        "title": "CLUSTER BY AUTO (Databricks only)",
        "lesson": "11.03",
        "source": "documented",
        "provenance": "NOT captured: automatic liquid clustering is Databricks-only (Unity Catalog managed tables, predictive optimization). Written from the Databricks docs; the open-source engine rejects the syntax (see layout.clusterByAuto for the real error).",
        "createSql": "CREATE TABLE contoso.silver.orders (order_id BIGINT, customer_id BIGINT, order_date DATE) CLUSTER BY AUTO;",
        "alterSql": "ALTER TABLE contoso.silver.orders CLUSTER BY AUTO;",
        "note": "Databricks picks and changes the clustering keys from the query history; the learner sees keys appear without naming them.",
    },
}


def main() -> None:
    small, skip, layout, skew = (load(n) for n in ("small_files.json", "skipping.json", "layout.json", "skew.json"))
    missing = [n for n, v in (("small_files.json", small), ("skipping.json", skip), ("layout.json", layout), ("skew.json", skew)) if v is None]
    first = next((v for v in (small, skip, layout, skew) if v), None)
    meta = first["meta"] if first else {"sparkVersion": "?", "deltaVersion": "?"}

    data: dict = {
        "ENGINE": {
            "engine": "Delta Lake on Apache Spark local mode (4 cores, one JVM)",
            "sparkVersion": meta["sparkVersion"], "deltaVersion": meta["deltaVersion"],
            "note": "Captured on a Windows laptop, local mode, UTC. Wall-clock times are not typical of a cluster. Databricks-only features (predictive optimization, CLUSTER BY AUTO) are DOCUMENTED, not captured.",
            "missing": missing,
        },
        "DOCUMENTED": DOCUMENTED,
        "SMALL_FILES": None, "SKIPPING": None, "LAYOUT": None, "SKEW": None,
    }
    if small:
        m = small["meta"]
        data["SMALL_FILES"] = {
            "id": "small-files-optimize", "title": "Tiny appends, OPTIMIZE, optimized writes and auto compaction", "lesson": "11.01", "source": "captured",
            "provenance": prov(m, f"{m['batches']} appends x {m['partitionsPerBatch']} write tasks x {m['rowsPerBatch']} invented orders, then OPTIMIZE; the same appends again with optimized writes and with auto compaction"),
            **{k: v for k, v in small.items() if k != "meta"}, "meta": m,
        }
    if skip:
        m = skip["meta"]
        data["SKIPPING"] = {
            "id": "data-skipping", "title": "Per-file statistics, clustered vs random layout, columns without statistics", "lesson": "11.02", "source": "captured",
            "provenance": prov(m, f"{m['rows']} invented orders written as about {m['files']} files, clustered by order_date vs randomly spread, with delta.dataSkippingNumIndexedCols = 3"),
            **{k: v for k, v in skip.items() if k != "meta"}, "meta": m,
        }
    if layout:
        m = layout["meta"]
        data["LAYOUT"] = {
            "id": "data-layout", "title": "Partitioning, Z-ORDER and liquid clustering on the same orders", "lesson": "11.03", "source": "captured",
            "provenance": prov(m, f"{m['rows']} invented orders laid out five ways (unpartitioned, PARTITIONED BY date, PARTITIONED BY customer_id, ZORDER, CLUSTER BY), then a query mix"),
            **{k: v for k, v in layout.items() if k != "meta"}, "meta": m,
        }
    if skew:
        m = skew["meta"]
        strategies = {}
        for k, s in skew["strategies"].items():
            s = dict(s)
            s["histogram"] = histogram(s["tasks"])
            s["tasksTotal"] = len(s["tasks"])
            s["tasks"] = compact_tasks(s["tasks"])
            strategies[k] = s
        data["SKEW"] = {
            "id": "data-skew", "title": "A skewed join on customer_id and five ways to fix it", "lesson": "11.04", "source": "captured",
            "provenance": prov({**m, "deltaVersion": meta["deltaVersion"]}, f"a sort-merge join of {m['rows']} invented orders (NULL customer_id on {m['measuredShare']['nullShare']:.0%} of rows, customer {m['hotCustomer']} on {m['measuredShare']['hotShare']:.0%}) with a {m['customers']}-row customer table; per-task numbers read from the Spark UI REST API (stages/<id>/<attempt>/taskSummary and taskList) while the application ran"),
            "meta": m, "strategies": strategies,
        }
    body = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "// Generated by tools/track11-artifacts/build_ts.py; do not edit: re-run the tools.\n"
        "// Real Delta Lake / Spark output (captured) plus documented Databricks-only shapes (lessons 11.01 to 11.04).\n"
        f"// Generated {date.today().isoformat()}.\n"
        f"export const TUNING_DATA = {body};\n",
        encoding="utf-8",
    )
    print("written", OUT, round(len(body) / 1024), "KB", "missing:", missing)


if __name__ == "__main__":
    main()
