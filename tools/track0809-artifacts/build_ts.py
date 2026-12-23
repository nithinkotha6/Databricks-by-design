"""
Builds src/lessons/delta-pipeline-artifacts/artifacts.generated.ts from the intermediate JSON files that
make_pipeline.py (Track 09.01, Spark Declarative Pipelines) and make_delta.py (Track 08, Delta MERGE / change data feed)
write to %TEMP%\\track0809, plus the DOCUMENTED shapes (event log, SQL Server CDC, Debezium) defined below.

    python tools/track0809-artifacts/build_ts.py

Run it after make_pipeline.py and/or make_delta.py. A missing JSON file is recorded in ENGINE.missing.
"""

from __future__ import annotations

import json
import re
import tempfile
from datetime import date, datetime, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "src" / "lessons" / "delta-pipeline-artifacts" / "artifacts.generated.ts"
TMP = Path(tempfile.gettempdir()) / "track0809"
MAX_ROWS = 40


def load(name: str):
    p = TMP / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def trim_update(u: dict) -> dict:
    lines = [ln for ln in u["events"] if not ln.startswith("WARNING") and "NativeCodeLoader" not in ln]
    tables = None
    if u.get("tables"):
        tables = {k: {**v, "rows": v["rows"][:MAX_ROWS]} for k, v in u["tables"].items()}
    return {
        "key": u["key"], "title": u["title"], "command": u["command"], "failAt": u["failAt"], "exitCode": u["exitCode"],
        "seconds": u["seconds"], "landed": u["landed"], "lines": lines, "errorLines": u["errorTail"], "tables": tables,
    }


EVENT_LOG_DOC = {
    "id": "databricks-event-log-row",
    "title": "Databricks pipeline event log: row shape",
    "lesson": "09.01",
    "source": "documented",
    "provenance": "NOT captured: written from the Azure Databricks docs page 'Pipeline event log schema' "
                  "(learn.microsoft.com/azure/databricks/ldp/monitor-event-log-schema). The open-source engine prints only a message per event; "
                  "Databricks stores one row per event with these columns. Values below are placeholders.",
    "columns": [
        {"name": "id", "type": "string", "description": "Unique id of the event log record."},
        {"name": "sequence", "type": "string (JSON)", "description": "Metadata to identify and order events."},
        {"name": "origin", "type": "string (JSON)", "description": "Cloud, region, pipeline id and name, update id, flow name, dataset name, batch id."},
        {"name": "timestamp", "type": "timestamp", "description": "When the event was recorded, UTC."},
        {"name": "message", "type": "string", "description": "Human readable message."},
        {"name": "level", "type": "string", "description": "INFO, WARN, ERROR or METRICS (METRICS rows are not shown in the UI)."},
        {"name": "maturity_level", "type": "string", "description": "STABLE, NULL (old rows), EVOLVING or DEPRECATED."},
        {"name": "error", "type": "string (JSON)", "description": "Error details when something failed."},
        {"name": "details", "type": "string (JSON)", "description": "Structured details; the shape depends on event_type."},
        {"name": "event_type", "type": "string", "description": "See eventTypes."},
    ],
    "eventTypes": [
        {"name": "create_update", "description": "Full configuration used to start an update."},
        {"name": "update_progress", "description": "Lifecycle of the whole update: starting, running, completed or failed."},
        {"name": "flow_progress", "description": "Lifecycle of one flow: queued, starting, running, completed, failed, skipped ... with row and data quality metrics."},
        {"name": "flow_definition", "description": "Schema and query plan of a flow: the edges of the dataflow graph (lineage)."},
        {"name": "dataset_definition", "description": "A dataset (streaming table or materialized view) that a flow reads or writes."},
        {"name": "planning_information", "description": "Why a materialized view was refreshed incrementally or fully."},
        {"name": "user_action", "description": "Who created, started or cancelled the pipeline."},
        {"name": "cluster_resources", "description": "Classic compute only: task slots and autoscaling."},
    ],
    "exampleRow": {
        "id": "<uuid>", "sequence": "{\"control_plane_seq_no\": 1}", "origin": "{\"pipeline_id\": \"<pipeline-id>\", \"update_id\": \"<update-id>\", \"flow_name\": \"silver_orders\", \"dataset_name\": \"silver_orders\"}",
        "timestamp": "2026-12-01T10:00:00.000Z", "message": "Flow 'silver_orders' has COMPLETED.", "level": "INFO", "maturity_level": "STABLE",
        "error": None, "details": "{\"flow_progress\": {\"status\": \"COMPLETED\", \"metrics\": {\"num_output_rows\": 9}}}", "event_type": "flow_progress",
    },
}

SQLSERVER_CDC_DOC = {
    "id": "sqlserver-cdc-change-row",
    "title": "SQL Server CDC change table row (cdc.<capture_instance>_CT)",
    "lesson": "08.04",
    "source": "documented",
    "provenance": "NOT captured: written from the SQL Server documentation for change data capture tables (learn.microsoft.com/sql/relational-databases/system-tables/cdc-capture-instance-ct-transact-sql). "
                  "Placeholder values; the five __$ metadata columns come first, then the captured source columns.",
    "table": "cdc.dbo_orders_CT",
    "metadataColumns": [
        {"name": "__$start_lsn", "type": "binary(10)", "description": "Commit LSN of the transaction; orders changes between transactions."},
        {"name": "__$end_lsn", "type": "binary(10)", "description": "Reserved, NULL."},
        {"name": "__$seqval", "type": "binary(10)", "description": "Orders changes inside one transaction."},
        {"name": "__$operation", "type": "int", "description": "1 delete, 2 insert, 3 update (row before), 4 update (row after)."},
        {"name": "__$update_mask", "type": "varbinary", "description": "Bit mask of the captured columns that changed (updates only)."},
    ],
    "sourceColumns": ["order_id", "customer_id", "price", "region", "order_ts"],
    "rows": [
        {"__$start_lsn": "0x0000003A000001C80003", "__$seqval": "0x0000003A000001C80002", "__$operation": 2, "__$update_mask": "0x1F", "order_id": 1001, "customer_id": 501, "price": 120.5, "region": "West", "order_ts": "2026-12-01T09:01:00"},
        {"__$start_lsn": "0x0000003A000002100004", "__$seqval": "0x0000003A000002100002", "__$operation": 3, "__$update_mask": "0x04", "order_id": 1001, "customer_id": 501, "price": 120.5, "region": "West", "order_ts": "2026-12-01T09:01:00"},
        {"__$start_lsn": "0x0000003A000002100004", "__$seqval": "0x0000003A000002100003", "__$operation": 4, "__$update_mask": "0x04", "order_id": 1001, "customer_id": 501, "price": 125.0, "region": "West", "order_ts": "2026-12-01T09:01:00"},
        {"__$start_lsn": "0x0000003A000003400005", "__$seqval": "0x0000003A000003400002", "__$operation": 1, "__$update_mask": "0x1F", "order_id": 1002, "customer_id": 502, "price": 80.0, "region": "South", "order_ts": "2026-12-01T09:05:00"},
    ],
}

DEBEZIUM_DOC = {
    "id": "debezium-change-event",
    "title": "Debezium change event envelope (SQL Server connector, JSON converter)",
    "lesson": "08.04",
    "source": "documented",
    "provenance": "NOT captured: written from the Debezium documentation (debezium.io/documentation, SQL Server connector 'change events'). "
                  "Placeholder values. op is c (create), u (update), d (delete) or r (snapshot read); before is null for c and r, after is null for d.",
    "events": [
        {"op": "c", "payload": {
            "before": None,
            "after": {"order_id": 1001, "customer_id": 501, "price": 120.5, "region": "West", "order_ts": "2026-12-01T09:01:00Z"},
            "source": {"version": "<debezium-version>", "connector": "sqlserver", "name": "<server-name>", "ts_ms": 1764579660000, "snapshot": "false", "db": "<database>", "schema": "dbo", "table": "orders",
                       "change_lsn": "0000003a:000001c8:0003", "commit_lsn": "0000003a:000001c8:0004", "event_serial_no": 1},
            "op": "c", "ts_ms": 1764579661000, "transaction": None}},
        {"op": "u", "payload": {
            "before": {"order_id": 1001, "customer_id": 501, "price": 120.5, "region": "West", "order_ts": "2026-12-01T09:01:00Z"},
            "after": {"order_id": 1001, "customer_id": 501, "price": 125.0, "region": "West", "order_ts": "2026-12-01T09:01:00Z"},
            "source": {"version": "<debezium-version>", "connector": "sqlserver", "name": "<server-name>", "ts_ms": 1764579720000, "snapshot": "false", "db": "<database>", "schema": "dbo", "table": "orders",
                       "change_lsn": "0000003a:00000210:0003", "commit_lsn": "0000003a:00000210:0004", "event_serial_no": 2},
            "op": "u", "ts_ms": 1764579721000, "transaction": None}},
        {"op": "d", "payload": {
            "before": {"order_id": 1002, "customer_id": 502, "price": 80.0, "region": "South", "order_ts": "2026-12-01T09:05:00Z"},
            "after": None,
            "source": {"version": "<debezium-version>", "connector": "sqlserver", "name": "<server-name>", "ts_ms": 1764579900000, "snapshot": "false", "db": "<database>", "schema": "dbo", "table": "orders",
                       "change_lsn": "0000003a:00000340:0005", "commit_lsn": "0000003a:00000340:0006", "event_serial_no": 1},
            "op": "d", "ts_ms": 1764579901000, "transaction": None}},
    ],
}


TZ_SHIFT_HOURS = 6  # make_delta.py collects timestamps in the laptop's local time (US Central, UTC-6 in December); the data is UTC
SHIFT_KEYS = ("order_ts", "_commit_timestamp")


def to_utc(o):
    if isinstance(o, dict):
        return {k: (shift(v) if k in SHIFT_KEYS and isinstance(v, str) else to_utc(v)) for k, v in o.items()}
    if isinstance(o, list):
        return [to_utc(x) for x in o]
    return o


def shift(v: str) -> str:
    fmt = "%Y-%m-%d %H:%M:%S.%f" if "." in v else "%Y-%m-%d %H:%M:%S"
    t = datetime.strptime(v, fmt) + timedelta(hours=TZ_SHIFT_HOURS)
    return t.strftime(fmt)


def short_error(s):
    if not isinstance(s, str):
        return s
    s = re.sub(r"^An error occurred while calling [^\n]*\n: [\w.]+Exception: ", "", s)
    return s.split("\r\n\tat")[0].split("\n\tat")[0].replace("\r", "").strip()


def clean_delta(d: dict) -> dict:
    d = to_utc(d)
    d["duplicateSource"]["error"] = short_error(d["duplicateSource"]["error"])
    cf = d["changeFeed"]
    for v in cf["afterVacuum"].values():
        v["error"] = short_error(v["error"])
    cf["beforeEnabled"]["error"] = short_error(cf["beforeEnabled"]["error"])
    return d


def main() -> None:
    sdp = load("sdp.json")
    delta = load("delta.json")
    if delta:
        delta = clean_delta(delta)
    missing = [n for n, v in (("sdp.json", sdp), ("delta.json", delta)) if v is None]
    data: dict = {
        "ENGINE": {
            "sdp": {"engine": "Apache Spark Declarative Pipelines (pyspark.pipelines CLI)", "sparkVersion": sdp["meta"]["sparkVersion"], "python": sdp["meta"]["python"], "platform": sdp["meta"]["platform"]} if sdp else None,
            "delta": {"engine": "Delta Lake on Apache Spark local mode", "sparkVersion": delta["meta"]["sparkVersion"], "deltaVersion": delta["meta"]["deltaVersion"]} if delta else None,
            "note": "Captured on a Windows laptop, local mode, single JVM. Databricks adds an event log table, Photon, deletion vectors and other defaults; numbers and file names will differ.",
            "missing": missing,
        },
        "DOCUMENTED": {"eventLog": EVENT_LOG_DOC, "sqlServerCdc": SQLSERVER_CDC_DOC, "debezium": DEBEZIUM_DOC},
        "SDP": None,
        "DELTA": None,
    }
    if sdp:
        data["SDP"] = {
            "id": "sdp-orders-pipeline",
            "title": "A three-layer orders pipeline run with open-source Spark Declarative Pipelines",
            "lesson": "09.01",
            "source": "captured",
            "provenance": f"captured from a real run of open-source Spark Declarative Pipelines (Apache Spark {sdp['meta']['sparkVersion']}, `python -m pyspark.pipelines.cli`) on a laptop "
                          "against a local Spark Connect server; Databricks adds an event log table with more fields. The engine prints one line per event; timestamps of events are UTC, the CLI's own lines use the laptop's local time.",
            "specYml": sdp["meta"]["specYml"],
            "pipelineSource": sdp["meta"]["pipelineSource"],
            "landingFiles": [{"name": n, "content": c} for n, c in sdp["meta"]["files"].items()],
            "datasetDescriptions": sdp.get("describe", {}),
            "updates": [trim_update(u) for u in sdp["updates"]],
        }
    if delta:
        def prov(what: str) -> str:
            return (f"captured from a real run of Delta Lake {delta['meta']['deltaVersion']} on Apache Spark {delta['meta']['sparkVersion']} (local mode, laptop): {what}. "
                    "Databricks adds deletion vectors, Photon and different file sizes, so metrics and file names can differ.")
        for key in ("mergeMetrics", "duplicateSource", "lateData", "changeFeed"):
            part = delta[key]
            if "source" in part:
                part["sourceRows"] = part.pop("source")
            part["source"] = "captured"
            part["provenance"] = prov(key)
        data["DELTA"] = {"provenance": prov("MERGE, change data feed and VACUUM on a local Delta table"), **{k: v for k, v in delta.items() if k != "meta"}}
    body = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        "// Generated by tools/track0809-artifacts/build_ts.py; do not edit: re-run the tools.\n"
        "// Real Spark Declarative Pipelines and Delta Lake output (captured) plus documented shapes (lessons 08.02, 08.04, 09.01).\n"
        f"// Generated {date.today().isoformat()}.\n"
        f"export const PIPELINE_DATA = {body};\n",
        encoding="utf-8",
    )
    print("written", OUT, round(len(body) / 1024), "KB", "missing:", missing)


if __name__ == "__main__":
    main()
