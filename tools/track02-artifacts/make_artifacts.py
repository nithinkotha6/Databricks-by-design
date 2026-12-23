"""
Real artifacts for lessons 02.01 (Parquet) and 02.02 (The Transaction Log).

Writes a small, deterministic "Contoso orders" Delta table with a real Delta writer (delta-rs),
reads back the files it produced, and emits them as a TypeScript module:

    src/lessons/ledger-room/artifacts.generated.ts

Nothing in that module is typed by hand: the commit files are the bytes delta-rs wrote, the
Parquet footer is decoded from the data file it wrote, and every size and statistic is measured.
Re-run this only when the lessons' story changes (the committed output is what the app uses).

    python -m venv .venv && .venv\\Scripts\\activate     (or source .venv/bin/activate)
    pip install -r tools/track02-artifacts/requirements.txt
    python tools/track02-artifacts/make_artifacts.py

Needs about 1 GB of free temporary disk space and about two minutes.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import sys
import tempfile
from datetime import date

import numpy as np
import pyarrow as pa
import pyarrow.csv as pacsv
import pyarrow.parquet as pq
import deltalake
from deltalake import DeltaTable, WriterProperties, write_deltalake
from deltalake.schema import Field, PrimitiveType

ROWS_PER_DAY = 6_000_000
ROW_GROUP_ROWS = 2_000_000
CATCH_UP_TARGET = 45_000_000  # bytes: splits the two-day catch-up commit into two files
MIN_CRATE_BYTES = 32 * 1024 * 1024  # Visual Bible 15.3: smaller files are drawn as envelopes, not crates
SEED = 20261201
CHECKPOINT_AT = 10
LAST_VERSION = 12

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "src", "lessons", "ledger-room", "artifacts.generated.ts"))

COLUMNS = ["order_id", "order_ts", "customer_id", "region", "status", "price"]


def _pick(rng, values: list[str], p: list[float], n: int) -> pa.Array:
    """A string column drawn from a few values, built from small integer codes to keep memory low."""
    codes = rng.choice(len(values), size=n, p=p).astype(np.int8)
    return pa.DictionaryArray.from_arrays(pa.array(codes), pa.array(values)).dictionary_decode()


def day_table(d: int, channel: bool = False) -> pa.Table:
    """One day of order lines. `d` = days after 2026-12-01. Appended in time order, like a real feed."""
    n = ROWS_PER_DAY
    rng = np.random.default_rng(SEED + d)
    secs = np.sort(rng.integers(0, 86_400, n))
    ts = (np.datetime64("2026-12-01T00:00:00") + secs.astype("timedelta64[s]") + np.timedelta64(d, "D")).astype("datetime64[us]")
    cols = {
        "order_id": pa.array(np.arange(1_000_000_001 + d * n, 1_000_000_001 + (d + 1) * n, dtype=np.int64)),
        "order_ts": pa.array(ts, pa.timestamp("us", tz="UTC")),
        "customer_id": pa.array(rng.integers(100_000, 4_000_000, n)),
        "region": _pick(rng, ["West", "South", "North", "East"], [0.28, 0.27, 0.25, 0.20], n),
        "status": _pick(rng, ["placed", "shipped", "delivered", "returned"], [0.12, 0.33, 0.50, 0.05], n),
        "price": pa.array(np.round(rng.lognormal(3.5, 0.6, n), 2)).cast(pa.decimal128(10, 2), safe=False),
    }
    if channel:
        cols["channel"] = _pick(rng, ["web", "store", "app"], [0.55, 0.30, 0.15], n)
    return pa.table(cols)


def props(compression: str = "ZSTD", dictionary: bool = True) -> WriterProperties:
    kw = {"compression": compression, "max_row_group_size": ROW_GROUP_ROWS}
    if not dictionary:
        from deltalake import ColumnProperties

        kw["default_column_properties"] = ColumnProperties(dictionary_enabled=False)
    return WriterProperties(**kw)


def log_dir(t: str) -> str:
    return os.path.join(t, "_delta_log")


def read_text(p: str) -> str:
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def data_files(t: str) -> list[str]:
    return sorted(f for f in os.listdir(t) if f.endswith(".parquet"))


def _stat(v):
    if isinstance(v, bytes):
        return v.decode("utf-8", "replace")
    if hasattr(v, "isoformat"):
        return v.isoformat().replace("+00:00", "Z")
    if hasattr(v, "as_tuple"):  # Decimal
        return str(v)
    return v


def _logical(lt) -> str | None:
    """Parquet logical type in the spec's short notation (pyarrow prints a long debug string)."""
    s = str(lt)
    if lt is None or s == "None":
        return None
    if s.startswith("Timestamp"):
        unit = {"milliseconds": "MILLIS", "microseconds": "MICROS", "nanoseconds": "NANOS"}[re.search(r"timeUnit=(\w+)", s).group(1)]
        return f"TIMESTAMP({unit}, {'UTC' if 'isAdjustedToUTC=true' in s else 'local'})"
    m = re.match(r"Decimal\(precision=(\d+), scale=(\d+)\)", s)
    if m:
        return f"DECIMAL({m.group(1)},{m.group(2)})"
    return s.upper()


def footer_of(path: str) -> dict:
    """Decode a Parquet footer into the shape the lesson shows."""
    pf = pq.ParquetFile(path)
    md = pf.metadata
    schema = []
    for i in range(md.num_columns):
        c = md.schema.column(i)
        schema.append(
            {
                "name": c.name,
                "physical": str(c.physical_type),
                "logical": _logical(c.logical_type),
                "maxDefinitionLevel": c.max_definition_level,
            }
        )
    groups = []
    for g in range(md.num_row_groups):
        rg = md.row_group(g)
        chunks = []
        for j in range(rg.num_columns):
            c = rg.column(j)
            st = c.statistics
            has = st is not None and st.has_min_max
            chunks.append(
                {
                    "column": c.path_in_schema,
                    "physical": str(c.physical_type),
                    "encodings": sorted(str(e) for e in c.encodings),
                    "compression": str(c.compression),
                    "compressed": c.total_compressed_size,
                    "uncompressed": c.total_uncompressed_size,
                    "min": _stat(st.min) if has else None,
                    "max": _stat(st.max) if has else None,
                    "nullCount": st.null_count if st is not None else None,
                    "dictionaryPage": c.has_dictionary_page,
                }
            )
        groups.append({"index": g, "numRows": rg.num_rows, "totalByteSize": rg.total_byte_size, "chunks": chunks})
    with open(path, "rb") as fh:
        head = fh.read(4)
        fh.seek(-8, os.SEEK_END)
        tail = fh.read(8)
    return {
        "file": os.path.basename(path),
        "sizeBytes": os.path.getsize(path),
        "magicHead": head.decode("ascii"),
        "tailHex": tail.hex(" ").upper(),  # 4-byte little-endian footer length, then the closing magic
        "createdBy": md.created_by,
        "formatVersion": md.format_version,
        "numRows": md.num_rows,
        "numRowGroups": md.num_row_groups,
        "footerBytes": md.serialized_size,
        "schema": schema,
        "rowGroups": groups,
    }


def variant_sizes(table: pa.Table, scratch: str, name: str, **kw) -> list[list[int]]:
    """Chunk sizes (bytes) per row group and column for one writer setting."""
    t = os.path.join(scratch, name)
    # One file, so the three variants hold the same rows in the same row groups (delta-rs splits at 100 MB by default)
    write_deltalake(t, table, mode="error", writer_properties=props(**kw), target_file_size=4 * 1024**3)
    files = data_files(t)
    assert len(files) == 1, files
    f = footer_of(os.path.join(t, files[0]))
    assert f["numRows"] == table.num_rows and f["numRowGroups"] == 3, (f["numRows"], f["numRowGroups"])
    return [[c["compressed"] for c in rg["chunks"]] for rg in f["rowGroups"]]


def sample_rows(table: pa.Table, n: int = 8) -> list[list[str]]:
    rows = []
    for r in table.slice(0, n).to_pylist():
        rows.append(
            [
                str(r["order_id"]),
                r["order_ts"].strftime("%H:%M:%S"),
                str(r["customer_id"]),
                r["region"],
                r["status"],
                f"{r['price']:.2f}",
            ]
        )
    return rows


MAP_KEYS = {"partitionValues", "options", "configuration", "tags"}


def _clean(o, key=None):
    """Checkpoint rows come back as nested dicts full of nulls and maps as pair lists; keep only what is set."""
    if key in MAP_KEYS and isinstance(o, list):
        return {k: _clean(v) for k, v in o if v is not None}
    if isinstance(o, dict):
        return {k: _clean(v, k) for k, v in o.items() if v is not None}
    if isinstance(o, list):
        return [_clean(v) for v in o]
    if hasattr(o, "isoformat"):
        return o.isoformat()
    return o


KIND_ORDER = {"protocol": 0, "metaData": 1, "add": 2, "remove": 3}


def main() -> int:
    scratch = tempfile.mkdtemp(prefix="track02-")
    print("scratch:", scratch)
    try:
        t = os.path.join(scratch, "orders")
        day0 = day_table(0)

        # The commit history (v0 … v12)
        write_deltalake(t, day0, mode="error", writer_properties=props())  # v0
        two = pa.concat_tables([day_table(1), day_table(2)])
        write_deltalake(t, two, mode="append", writer_properties=props(), target_file_size=CATCH_UP_TARGET)  # v1
        DeltaTable(t).alter.add_columns([Field("channel", PrimitiveType("string"))])  # v2
        write_deltalake(t, day_table(3, channel=True), mode="append", writer_properties=props())  # v3
        DeltaTable(t).delete("order_ts < '2026-12-02T00:00:00Z'")  # v4: drops the whole of file A
        for d in range(4, 4 + (LAST_VERSION - 4)):  # v5 … v12
            write_deltalake(t, day_table(d, channel=True), mode="append", writer_properties=props())
            if DeltaTable(t).version() == CHECKPOINT_AT:
                # Explicit: delta-rs checkpoints every 100 commits by default (open-source Delta Lake: 10; Azure Databricks tunes its own).
                DeltaTable(t).create_checkpoint()
        assert DeltaTable(t).version() == LAST_VERSION, DeltaTable(t).version()

        # Commits as written
        commits = []
        for v in range(LAST_VERSION + 1):
            name = f"{v:020d}.json"
            text = read_text(os.path.join(log_dir(t), name))
            lines = [ln for ln in text.split("\n") if ln]
            kinds = [next(iter(json.loads(ln))) for ln in lines]
            commits.append({"version": v, "file": name, "lines": lines, "actions": kinds, "bytes": len(text.encode("utf-8"))})

        listing = sorted(os.listdir(log_dir(t)))
        cp_name = f"{CHECKPOINT_AT:020d}.checkpoint.parquet"
        assert cp_name in listing, listing
        cp_path = os.path.join(log_dir(t), cp_name)
        cp = pq.read_table(cp_path)
        cp_rows = []
        for row in cp.to_pylist():
            for kind, body in row.items():
                if body is not None:
                    cp_rows.append({kind: _clean(body, kind)})
        # A checkpoint has no required row order; group by action kind (and file age) so it reads top to bottom
        cp_rows.sort(key=lambda r: (KIND_ORDER[next(iter(r))], next(iter(r.values())).get("modificationTime", next(iter(r.values())).get("deletionTimestamp", 0))))
        last_checkpoint = read_text(os.path.join(log_dir(t), "_last_checkpoint"))

        # Which version added each data file
        added_in = {}
        for c in commits:
            for ln in c["lines"]:
                o = json.loads(ln)
                if "add" in o:
                    added_in[o["add"]["path"]] = c["version"]

        # The featured crate: the file added by v0, plus three writer settings for the encoding story
        a_name = next(p for p, v in added_in.items() if v == 0)
        footer = footer_of(os.path.join(t, a_name))
        sizes = {
            "plain": variant_sizes(day0, scratch, "v-plain", compression="UNCOMPRESSED", dictionary=False),
            "dictionary": variant_sizes(day0, scratch, "v-dict", compression="UNCOMPRESSED", dictionary=True),
            "zstd": [[c["compressed"] for c in rg["chunks"]] for rg in footer["rowGroups"]],
        }
        csv_path = os.path.join(scratch, "day0.csv")
        pacsv.write_csv(day0, csv_path)
        csv_bytes = os.path.getsize(csv_path)
        file_sizes = {p: os.path.getsize(os.path.join(t, p)) for p in data_files(t)}
        small = {p: s for p, s in file_sizes.items() if s < MIN_CRATE_BYTES}
        if small:
            raise SystemExit(f"Files under 32 MiB would be drawn as envelopes; adjust the story scale: {small}")
        if sum(1 for v in added_in.values() if v == 1) < 2:
            raise SystemExit("Commit v1 must add at least two files; lower CATCH_UP_TARGET")

        out = {
            "tool": {"deltalake": deltalake.__version__, "pyarrow": pa.__version__, "generated": date.today().isoformat()},
            "table": {"name": "contoso.silver.orders", "rowsPerDay": ROWS_PER_DAY, "rowGroupRows": ROW_GROUP_ROWS},
            "parquet": {
                "footer": footer,
                "chunkBytes": sizes,
                "csvBytes": csv_bytes,
                "sampleRows": sample_rows(day0),
                "columns": COLUMNS,
            },
            "delta": {
                "commits": commits,
                "listing": listing,
                "checkpoint": {"file": cp_name, "bytes": os.path.getsize(cp_path), "rows": cp_rows, "columns": cp.schema.names},
                "lastCheckpoint": last_checkpoint,
                "addedIn": added_in,
                "fileSizes": file_sizes,
                "checkpointInterval": CHECKPOINT_AT,
            },
        }
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write("// Generated by tools/track02-artifacts/make_artifacts.py. Do not edit: re-run the tool.\n")
            f.write("// Real files written by a Delta writer (delta-rs) for the Contoso orders sample (lessons 02.01 and 02.02).\n")
            f.write("export const ARTIFACT_DATA = ")
            f.write(json.dumps(out, indent=1, ensure_ascii=False))
            f.write(";\n")
        print("wrote", OUT, os.path.getsize(OUT), "bytes")
        print("crate", footer["file"], footer["sizeBytes"], "rows", footer["numRows"], "row groups", footer["numRowGroups"], "csv", csv_bytes)
        for k, v in sizes.items():
            print(" ", k, sum(map(sum, v)))
        return 0
    finally:
        shutil.rmtree(scratch, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
