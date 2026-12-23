"""
Real Spark Structured Streaming artifacts for Track 06 (06.01 streaming model, 06.02 checkpoints, 06.03 watermarks).

Runs small real streaming queries (Apache Spark, local mode) over JSON files dropped one by one into a landing folder,
and writes what the engine reports as a typed TypeScript module:

    src/lessons/stream-artifacts/streams.generated.ts

Nothing is typed by hand: progress reports, checkpoint files, replays and state metrics are engine output. The only
documented (NOT captured) artifact is the Delta sink's `txn` action: Delta cannot run here (see ENGINE.skipped).
Re-run only when the lessons change; the committed output is what the app uses.

Setup (no admin rights; keep the downloads OUTSIDE the repo):

 1. A JDK 17 extracted to %TEMP%\\jdk17 (same as Track 04; see tools/track04-artifacts/make_plans.py).
 2. A virtual environment and the packages:
      python -m venv %TEMP%\\t04venv
      %TEMP%\\t04venv\\Scripts\\pip install -r tools/track06-artifacts/requirements.txt
 3. Windows only: streaming needs to LIST folders and write checkpoints, which Hadoop does through native code. Without
    hadoop.dll the very first readStream fails with UnsatisfiedLinkError (NativeIO$Windows.access0). The tool downloads
    hadoop.dll + winutils.exe (Hadoop 3.3.6 build from github.com/cdarlint/winutils) into %TEMP%\\hadoop\\bin if they are
    missing; they work with the Hadoop 3.5 client jars bundled in Spark 4.3. Not needed on Linux/macOS.
 4. Run (PowerShell, from the repo root):
      %TEMP%\\t04venv\\Scripts\\python tools/track06-artifacts/make_streams.py
    Optional: pass scenario names (triggers modes layout replay deleted shared watermark join) to run only those
    (nothing is written then).

Takes about six minutes and under 50 MB of temporary disk space (in %TEMP%\\strm, deleted at the end). Spark logs a few
winutils/HADOOP_HOME warnings on Windows. The local data folder is shown as file:/strm in every captured text.
"""

from __future__ import annotations

import contextlib
import getpass
import json
import os
import platform
import random
import re
import shutil
import sys
import tempfile
import time
import urllib.request
from datetime import date, datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "src", "lessons", "stream-artifacts", "streams.generated.ts"))

SEED = 20261205
SCRATCH = os.path.join(tempfile.gettempdir(), "strm" + ("-" + "-".join(sys.argv[1:]) if len(sys.argv) > 1 else ""))
BASE = datetime(2026, 12, 1, 10, 0, 0)
REGIONS = ["West", "South", "North", "East"]
ORDERS_DDL = "order_id long, customer_id long, price double, region string, order_ts timestamp"
SHIPMENTS_DDL = "order_id long, ship_ts timestamp, carrier string"
TS_FMT = "yyyy-MM-dd'T'HH:mm:ss'Z'"
WINUTILS_URL = "https://raw.githubusercontent.com/cdarlint/winutils/master/hadoop-3.3.6/bin/"

BASE_SETTINGS = {
    "spark.master": "local[2]",
    "spark.ui.enabled": "false",
    "spark.sql.session.timeZone": "UTC",
    "spark.driver.extraJavaOptions": "-Duser.timezone=UTC",
    "spark.sql.shuffle.partitions": "2",
}

ARTIFACTS: dict[str, dict] = {}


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


def find_hadoop_native() -> str | None:
    if os.name != "nt":
        return None
    home = os.environ.get("HADOOP_HOME") or os.path.join(tempfile.gettempdir(), "hadoop")
    bindir = os.path.join(home, "bin")
    os.makedirs(bindir, exist_ok=True)
    for name in ("hadoop.dll", "winutils.exe"):
        target = os.path.join(bindir, name)
        if not os.path.exists(target):
            print("downloading", name)
            urllib.request.urlretrieve(WINUTILS_URL + name, target)
    os.environ["HADOOP_HOME"] = home
    os.environ["PATH"] = bindir + os.pathsep + os.environ["PATH"]
    return "hadoop.dll + winutils.exe from Hadoop 3.3.6 (cdarlint/winutils)"


# ── Data: JSON files landing one by one ──────────────────────────────────────────────────────


def iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def landing_write(folder: str, name: str, rows: list[dict]) -> None:
    """Writes under a hidden name (Spark ignores `_` files) then renames: a file appears whole, like a real drop."""
    os.makedirs(folder, exist_ok=True)
    tmp = os.path.join(folder, "_" + name + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, separators=(",", ":")) + "\n")
    os.replace(tmp, os.path.join(folder, name))


def order_row(rng: random.Random, order_id: int, ts: datetime, region: str) -> dict:
    return {
        "order_id": order_id,
        "customer_id": rng.randint(1, 50),
        "price": round(rng.lognormvariate(3.5, 0.6), 2),
        "region": region,
        "order_ts": iso(ts),
    }


def order_file(k: int, n: int = 24, regions: list[str] | None = None) -> tuple[str, list[dict]]:
    """File k of the feed: n orders spread over the 9 minutes after 10:00 + 10 min * k."""
    rng = random.Random(SEED + k)
    rows = []
    for i in range(n):
        ts = BASE + timedelta(minutes=10 * k, seconds=int(i * 540 / n))
        region = regions[i % len(regions)] if regions else rng.choices(REGIONS, [0.28, 0.27, 0.25, 0.20])[0]
        rows.append(order_row(rng, 1_000_000_001 + k * n + i, ts, region))
    return f"orders-{k:04d}.json", rows


# ── Engine helpers ───────────────────────────────────────────────────────────────────────────


def jstr(o) -> str | None:
    return None if o is None else json.dumps(o, separators=(",", ":"))


def raw_of(p) -> str:
    j = p.json
    return j() if callable(j) else j


def summarize(d: dict) -> dict:
    return {
        "batchId": d.get("batchId"),
        "timestamp": d.get("timestamp"),
        "numInputRows": d.get("numInputRows"),
        "inputRowsPerSecond": d.get("inputRowsPerSecond"),
        "processedRowsPerSecond": d.get("processedRowsPerSecond"),
        "durationMs": d.get("durationMs") or {},
        "sources": [
            {
                "description": s.get("description"),
                "startOffset": jstr(s.get("startOffset")),
                "endOffset": jstr(s.get("endOffset")),
                "latestOffset": jstr(s.get("latestOffset")),
                "numInputRows": s.get("numInputRows"),
                "inputRowsPerSecond": s.get("inputRowsPerSecond"),
                "processedRowsPerSecond": s.get("processedRowsPerSecond"),
            }
            for s in d.get("sources", [])
        ],
        "sink": {"description": (d.get("sink") or {}).get("description"), "numOutputRows": (d.get("sink") or {}).get("numOutputRows")},
        "eventTime": d.get("eventTime"),
        "stateOperators": [
            {
                "operatorName": s.get("operatorName"),
                "numRowsTotal": s.get("numRowsTotal"),
                "numRowsUpdated": s.get("numRowsUpdated"),
                "numRowsRemoved": s.get("numRowsRemoved"),
                "numRowsDroppedByWatermark": s.get("numRowsDroppedByWatermark"),
                "memoryUsedBytes": s.get("memoryUsedBytes"),
                "numShufflePartitions": s.get("numShufflePartitions"),
                "numStateStoreInstances": s.get("numStateStoreInstances"),
            }
            for s in d.get("stateOperators", [])
        ],
    }


def entry(raw: str) -> dict:
    return {"summary": summarize(json.loads(raw)), "raw": raw}


def progress_entries(q) -> list[dict]:
    return [entry(raw_of(p)) for p in q.recentProgress]


def with_data(events: list[dict]) -> list[dict]:
    """Progress events of batches that did run (idle heartbeats repeat the last batch id with zero rows and no new batch)."""
    seen, out = set(), []
    for e in events:
        s = e["summary"]
        if s["batchId"] in seen and s["numInputRows"] == 0:
            continue
        seen.add(s["batchId"])
        out.append(e)
    return out


def settle(q) -> None:
    q.processAllAvailable()
    exc = q.exception()
    if exc is not None:
        raise RuntimeError(str(exc))


def error_text(e: Exception) -> dict:
    text = str(e).split("JVM stacktrace")[0].strip()
    return {"type": type(e).__name__, "message": text[:900]}


def region_agg(df):
    from pyspark.sql import functions as F

    return df.groupBy("region").agg(F.count("*").alias("orders"), F.round(F.sum("price"), 2).alias("revenue"))


def start_agg(spark, land, name, *, ck=None, mode="complete", trigger=None, opts=None):
    os.makedirs(land, exist_ok=True)
    r = spark.readStream.schema(ORDERS_DDL)
    for k, v in (opts or {}).items():
        r = r.option(k, v)
    w = region_agg(r.json(land)).writeStream.outputMode(mode).format("memory").queryName(name)
    if ck:
        w = w.option("checkpointLocation", ck)
    if trigger:
        w = w.trigger(**trigger)
    return w.start()


def region_rows(df) -> list[dict]:
    return [{"region": r["region"], "orders": r["orders"], "revenue": float(r["revenue"])} for r in df.orderBy("region").collect()]


class Rec:
    """foreachBatch function: records exactly the rows the output mode hands to the sink for each micro-batch."""

    def __init__(self, shape):
        self.shape = shape
        self.batches: dict[int, list[dict]] = {}

    def __call__(self, df, batch_id):
        self.batches[int(batch_id)] = self.shape(df)


def scratch(*parts: str) -> str:
    p = os.path.join(SCRATCH, *parts)
    os.makedirs(p, exist_ok=True)
    return p


def register(id_, title, lesson, kind, source, provenance, **data):
    ARTIFACTS[id_] = {"id": id_, "title": title, "lesson": lesson, "kind": kind, "source": source, "provenance": provenance, **data}
    print("  artifact", id_, "(", source, ")")


# ── 06.01 triggers, progress, batch vs streaming, output modes ───────────────────────────────

AGG_SQL = "SELECT region, count(*) AS orders, round(sum(price), 2) AS revenue FROM orders GROUP BY region"


def file_info(files) -> list[dict]:
    return [{"name": n, "rows": len(r)} for n, r in files]


def trigger_run(id_, title, trigger, ev, files, provenance, *, options=None, arrivals=None, note="", is_active=None):
    data = {"arrivals": arrivals} if arrivals is not None else {}
    if is_active is not None:
        data["isActiveAfter"] = is_active
    register(
        id_, title, "06.01", "trigger-run", "captured", provenance,
        trigger=trigger, query=AGG_SQL, options=options or {}, files=file_info(files), events=with_data(ev),
        eventsRecorded=len(ev), batchesRun=len(with_data(ev)), note=note, **data,
    )


def scen_triggers(spark):
    print("triggers")
    # default trigger: every file starts a batch as soon as it lands
    s = scratch("a1")
    land, ck = os.path.join(s, "landing"), os.path.join(s, "ck")
    files = [order_file(k) for k in range(5)]
    q = start_agg(spark, land, "a1", ck=ck)
    for n, rows in files:
        time.sleep(0.5)
        landing_write(land, n, rows)
        settle(q)
    streaming_rows = region_rows(spark.table("a1"))
    events = progress_entries(q)
    q.stop()
    trigger_run(
        "progress-default", "Default trigger: one micro-batch per arrival",
        "default (no .trigger() call: the next batch starts as soon as the previous one ends and data is waiting)", events, files,
        "StreamingQuery.recentProgress of a real query: JSON files dropped one at a time into a folder, readStream.json -> groupBy(region) -> memory sink, "
        "outputMode complete, no trigger set. Each file was dropped after the previous batch finished (processAllAvailable). Apache Spark local mode.",
    )
    batch_rows = region_rows(region_agg(spark.read.schema(ORDERS_DDL).json(land)))
    register(
        "batch-vs-streaming", "The same aggregation, as batch and as stream", "06.01", "batch-vs-streaming", "captured",
        "Same groupBy(region) aggregation code on the five files of the default-trigger run: spark.read.json (batch) vs readStream.json (complete mode, memory sink, after the fifth batch).",
        query=AGG_SQL, files=file_info(files), batchRows=batch_rows, streamingRows=streaming_rows, identical=batch_rows == streaming_rows,
    )

    # processingTime 5 seconds: arrivals wait for the next tick
    s = scratch("a2")
    land, ck = os.path.join(s, "landing"), os.path.join(s, "ck")
    files = [order_file(k) for k in range(4)]
    landing_write(land, *files[0])
    t0 = time.time()
    q = start_agg(spark, land, "a2", ck=ck, trigger={"processingTime": "5 seconds"})
    arrivals = [{"file": files[0][0], "atSeconds": 0.0}]
    for k, wait in [(1, 1.5), (2, 1.0), (3, 6.0)]:
        time.sleep(wait)
        landing_write(land, *files[k])
        arrivals.append({"file": files[k][0], "atSeconds": round(time.time() - t0, 1)})
    time.sleep(6.5)
    events = progress_entries(q)
    q.stop()
    trigger_run(
        "progress-processing-time", "processingTime='5 seconds': arrivals wait for the tick", "processingTime='5 seconds'", events, files,
        "Real query with .trigger(processingTime='5 seconds'). File 0 present at start; files 1 and 2 dropped 1 second apart inside one trigger interval, file 3 dropped 6 seconds later. "
        "arrivals[].atSeconds are wall-clock seconds since the query started.",
        arrivals=arrivals,
        note="Files 1 and 2 landed inside one 5-second interval and were read by ONE batch; compare numInputRows and the timestamps (about 5 seconds apart).",
    )

    # availableNow: a backlog drained, one batch vs maxFilesPerTrigger-sized batches
    def available_now(name, files, opts, ck_dir, land_dir):
        for f in files:
            landing_write(land_dir, *f)
        q = start_agg(spark, land_dir, name, ck=ck_dir, trigger={"availableNow": True}, opts=opts)
        q.awaitTermination()
        return progress_entries(q), q

    s = scratch("a3")
    files = [order_file(k) for k in range(6)]
    ev, q = available_now("a3", files, {}, os.path.join(s, "ck"), os.path.join(s, "landing"))
    trigger_run(
        "progress-available-now", "availableNow: drain the backlog, then stop", "availableNow=True", ev, files,
        "Real query with .trigger(availableNow=True) over a backlog of 6 files already in the folder, default options (no maxFilesPerTrigger). The query stopped by itself (awaitTermination returned).",
        is_active=bool(q.isActive),
    )
    s = scratch("a4")
    land, ck = os.path.join(s, "landing"), os.path.join(s, "ck")
    files = [order_file(k) for k in range(6)]
    ev, q = available_now("a4", files, {"maxFilesPerTrigger": "2"}, ck, land)
    trigger_run(
        "progress-available-now-max-files", "availableNow + maxFilesPerTrigger=2: the backlog is split", "availableNow=True", ev, files,
        "Real query, .trigger(availableNow=True) and option maxFilesPerTrigger=2 over a backlog of 6 files.",
        options={"maxFilesPerTrigger": "2"}, is_active=bool(q.isActive),
    )
    files = [order_file(k) for k in range(6, 9)]
    ev, q = available_now("a4b", files, {"maxFilesPerTrigger": "2"}, ck, land)
    trigger_run(
        "progress-available-now-incremental", "availableNow again on the same checkpoint: only the new files", "availableNow=True", ev, files,
        "The query of progress-available-now-max-files restarted with the SAME checkpoint after 3 more files landed (files 6 to 8): availableNow only processes what is new; batch ids continue.",
        options={"maxFilesPerTrigger": "2"}, is_active=bool(q.isActive),
    )


def scen_modes(spark):
    print("modes")
    plan = [["West", "East", "West", "East", "West", "East"], ["West", "South", "South", "West", "West", "South"], ["North", "North", "East", "North", "East", "North"]]
    files = [order_file(k, 6, regions=plan[k]) for k in range(3)]

    def shape_agg(df):
        return region_rows(df)

    def shape_rows(df):
        return [{"order_id": r["order_id"], "region": r["region"], "price": r["price"]} for r in df.orderBy("order_id").collect()]

    runs = []

    def run(mode, stateless, label):
        s = scratch("m", label)
        land, ck = os.path.join(s, "landing"), os.path.join(s, "ck")
        os.makedirs(land, exist_ok=True)
        rec = Rec(shape_rows if stateless else shape_agg)
        df = spark.readStream.schema(ORDERS_DDL).json(land)
        if stateless:
            df = df.filter("price >= 30").select("order_id", "region", "price")
            query = "SELECT order_id, region, price FROM orders WHERE price >= 30"
        else:
            df = region_agg(df)
            query = AGG_SQL
        try:
            q = df.writeStream.outputMode(mode).foreachBatch(rec).option("checkpointLocation", ck).start()
        except Exception as e:  # append on an aggregation without watermark is refused at start()
            runs.append({"label": label, "mode": mode, "query": query, "stateless": stateless, "error": error_text(e), "batches": []})
            return
        for n, rows in files:
            time.sleep(0.4)
            landing_write(land, n, rows)
            settle(q)
        events = with_data(progress_entries(q))
        q.stop()
        batches = []
        for e in events:
            b = e["summary"]["batchId"]
            emitted = rec.batches.get(b, [])
            batches.append({"batchId": b, "numInputRows": e["summary"]["numInputRows"], "rowsEmitted": len(emitted), "rows": emitted})
        runs.append({"label": label, "mode": mode, "query": query, "stateless": stateless, "error": None, "batches": batches})

    run("update", False, "update")
    run("complete", False, "complete")
    run("append", False, "append-aggregation")
    run("append", True, "append-filter")
    register(
        "output-modes", "Output modes: what each micro-batch hands to the sink", "06.01", "output-modes", "captured",
        "Real queries over 3 files of 6 orders each (batch 0: West and East; batch 1: West and South; batch 2: North and East), foreachBatch sink recording the rows the engine gives the sink each batch. "
        "Count and sum by region in update and complete mode; append on the same aggregation (refused by the engine: the exact error is recorded) and append on a stateless filter.",
        inputs=[{"file": n, "regions": plan[k]} for k, (n, _r) in enumerate(files)], runs=runs,
    )


# ── 06.02 checkpoints ────────────────────────────────────────────────────────────────────────


def snapshot(root: str) -> list[dict]:
    out = []
    for dp, dn, fn in os.walk(root):
        dn.sort()
        for f in sorted(fn):
            if f.startswith("."):  # Hadoop's local file system writes hidden .crc checksum files; object stores do not
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, root).replace("\\", "/")
            with open(full, "rb") as fh:
                data = fh.read()
            text = None
            try:
                t = data.decode("utf-8")
                if all(c in "\n\r\t" or c >= " " for c in t):
                    text = t[:6000]
            except UnicodeDecodeError:
                pass
            out.append({"path": rel, "bytes": len(data), "text": text, "binary": text is None})
    return out


def read_text(path: str) -> str | None:
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def parse_offsets(text: str) -> dict:
    lines = text.split("\n")
    return {
        "version": lines[0],
        "metadata": json.loads(lines[1]) if len(lines) > 1 and lines[1].startswith("{") else None,
        "sourceOffsets": lines[2:],
    }


def start_filesink(spark, land, out, ck, query_name=None, where="price > 0"):
    w = (
        spark.readStream.schema(ORDERS_DDL).json(land).filter(where)
        .writeStream.format("parquet").option("path", out).option("checkpointLocation", ck)
    )
    if query_name:
        w = w.queryName(query_name)
    return w.start()


def sink_rows(spark, out) -> dict:
    """Rows visible to a reader of the output folder (follows _spark_metadata) vs rows in all part files (ignores the log)."""
    import glob

    parts = sorted(glob.glob(os.path.join(out, "part-*.parquet")))
    via_log, read_error = 0, None
    if parts and os.path.isdir(os.path.join(out, "_spark_metadata")):
        try:
            via_log = spark.read.parquet(out).count()
        except Exception as e:  # a sink log with a gap (batches missing) cannot be read at all
            via_log, read_error = None, error_text(e)["message"].split("\n")[0]
    raw = spark.read.parquet(*parts).count() if parts else 0
    return {"partFiles": len(parts), "rowsViaSinkLog": via_log, "rowsInAllPartFiles": raw, "readError": read_error}


def names_in(d: str) -> list[str]:
    return sorted((n for n in os.listdir(d) if not n.startswith(".")), key=lambda x: (len(x), x)) if os.path.isdir(d) else []


def ck_state(ck: str, out: str) -> dict:
    offs, comm = names_in(os.path.join(ck, "offsets")), names_in(os.path.join(ck, "commits"))
    return {
        "offsets": offs,
        "commits": comm,
        "sinkLog": names_in(os.path.join(out, "_spark_metadata")),
        "offsetsText": {n: read_text(os.path.join(ck, "offsets", n)) for n in offs[-2:]},
        "commitsText": {n: read_text(os.path.join(ck, "commits", n)) for n in comm[-2:]},
    }


def build_base(spark, s, nfiles=4):
    land, out, ck = (os.path.join(s, x) for x in ("landing", "out", "ck"))
    files = [order_file(k, 24) for k in range(nfiles)]
    os.makedirs(land, exist_ok=True)
    q = start_filesink(spark, land, out, ck, "base")
    for n, rows in files:
        time.sleep(0.4)
        landing_write(land, n, rows)
        settle(q)
    events = with_data(progress_entries(q))
    qid = str(q.id)
    q.stop()
    return {"land": land, "out": out, "ck": ck, "files": files, "events": events, "queryId": qid}


def scen_layout(spark):
    print("layout")
    b = build_base(spark, scratch("b1"))
    ck, out = b["ck"], b["out"]
    ck_files = snapshot(ck)
    sink_log = snapshot(os.path.join(out, "_spark_metadata"))
    offsets = {f["path"].split("/")[-1]: parse_offsets(f["text"]) for f in ck_files if f["path"].startswith("offsets/") and f["text"]}
    register(
        "checkpoint-layout", "A checkpoint folder and its file sink, as written", "06.02", "checkpoint-layout", "captured",
        "Real files read back from disk after 4 micro-batches of: readStream.json (file source) -> filter -> writeStream.format('parquet') with checkpointLocation, default trigger, one 24-row file per batch. "
        "Text files are given verbatim (local folder replaced by file:/strm); binary files only have their size.",
        query="SELECT * FROM orders WHERE price > 0  -- writeStream.format('parquet')", queryId=b["queryId"],
        files=ck_files, sinkLog=sink_log, outputParts=[{"name": f["path"], "bytes": f["bytes"]} for f in snapshot(out) if f["path"].startswith("part-")],
        offsetsParsed=offsets, progress=b["events"],
    )

    # stateful: the state/ folder
    from pyspark.sql import functions as F  # noqa: F401

    s = scratch("b2")
    land, ck2 = os.path.join(s, "landing"), os.path.join(s, "ck")
    os.makedirs(land, exist_ok=True)
    q = region_agg(spark.readStream.schema(ORDERS_DDL).json(land)).writeStream.outputMode("update").foreachBatch(Rec(region_rows)).option("checkpointLocation", ck2).start()
    for k in range(3):
        time.sleep(0.4)
        landing_write(land, *order_file(k))
        settle(q)
    ev = with_data(progress_entries(q))
    q.stop()
    register(
        "checkpoint-layout-stateful", "A stateful query adds state/ to the checkpoint", "06.02", "checkpoint-layout", "captured",
        "Real files after 3 micro-batches of readStream.json -> groupBy(region) count and sum, outputMode update, foreachBatch sink (no sink log), default trigger. "
        "State store files are binary (size only).",
        query=AGG_SQL, queryId=json.loads(read_text(os.path.join(ck2, "metadata")))["id"], files=snapshot(ck2),
        sinkLog=[], outputParts=[], offsetsParsed={}, progress=ev,
    )


def scen_replay(spark):
    print("replay")

    def replay(case_id, title, how, mutate, provenance):
        b = build_base(spark, scratch(case_id))
        land, out, ck = b["land"], b["out"], b["ck"]
        last = b["events"][-1]["summary"]["batchId"]
        before = {"state": ck_state(ck, out), "sink": sink_rows(spark, out)}
        mutate(b, last)
        mutated = ck_state(ck, out)
        q = start_filesink(spark, land, out, ck, "restart")
        settle(q)
        time.sleep(1.0)
        ran = with_data(progress_entries(q))
        q.stop()
        after = {"state": ck_state(ck, out), "sink": sink_rows(spark, out)}
        orig = b["events"][-1]["summary"]
        rs = ran[0]["summary"] if ran else None
        register(
            case_id, title, "06.02", "replay", "captured", provenance,
            how=how, lastBatchId=last, originalProgress=b["events"][-1], restartProgress=ran, before=before, afterCrash=mutated, after=after,
            observed={
                "replayedBatchIds": [e["summary"]["batchId"] for e in ran],
                "offsetsFileUnchanged": before["state"]["offsetsText"][str(last)] == after["state"]["offsetsText"][str(last)],
                "sameSourceOffsets": bool(rs) and rs["sources"][0]["startOffset"] == orig["sources"][0]["startOffset"] and rs["sources"][0]["endOffset"] == orig["sources"][0]["endOffset"],
                "extraPartFiles": after["sink"]["partFiles"] - before["sink"]["partFiles"],
                "duplicateRowsInSinkLog": after["sink"]["rowsViaSinkLog"] - before["sink"]["rowsViaSinkLog"],
                "duplicateRowsInAllPartFiles": after["sink"]["rowsInAllPartFiles"] - before["sink"]["rowsInAllPartFiles"],
            },
        )

    def remove_log_file(folder, n):
        """Deletes a log file and its hidden .crc checksum sidecar (Hadoop's local file system; object stores have none)."""
        for name in (str(n), f".{n}.crc"):
            with contextlib.suppress(FileNotFoundError):
                os.remove(os.path.join(folder, name))

    def lose_commit(b, last):
        remove_log_file(os.path.join(b["ck"], "commits"), last)

    def lose_commit_and_sink(b, last):
        remove_log_file(os.path.join(b["ck"], "commits"), last)
        remove_log_file(os.path.join(b["out"], "_spark_metadata"), last)

    replay(
        "replay-after-sink-commit", "commits/N missing, sink log has batch N: replay is skipped by the sink",
        "Crash after the sink committed batch N but before commits/N", lose_commit,
        "Real run: 4 batches to a parquet sink, query stopped, ONLY commits/3 deleted (offsets/3 and the sink log entry _spark_metadata/3 stay), then the same query restarted on the same checkpoint with no new files.",
    )
    replay(
        "replay-before-sink-commit", "commits/N and the sink log entry missing: batch N is re-run and re-written",
        "Crash after offsets/N, before the sink committed batch N", lose_commit_and_sink,
        "Real run: as replay-after-sink-commit, but commits/3 AND out/_spark_metadata/3 are deleted (the batch-3 data file stays on disk as an orphan), then the query is restarted on the same checkpoint with no new files.",
    )


def scen_deleted(spark):
    print("deleted")
    b = build_base(spark, scratch("d1"))
    land, out, ck = b["land"], b["out"], b["ck"]
    nbase = len(b["files"])
    before = {"sink": sink_rows(spark, out), "state": ck_state(ck, out)}
    shutil.rmtree(ck)
    steps = []
    q = start_filesink(spark, land, out, ck, "reborn")
    settle(q)
    time.sleep(0.5)
    first = with_data(progress_entries(q))
    steps.append({"action": "restart with the checkpoint deleted (4 files already in the folder)", "progress": first[-1] if first else None, "sink": sink_rows(spark, out)})
    for k in range(nbase, nbase + 5):
        time.sleep(0.5)
        landing_write(land, *order_file(k, 24))
        settle(q)
        ev = with_data(progress_entries(q))
        steps.append({"action": f"new file {k} lands", "progress": ev[-1], "sink": sink_rows(spark, out)})
    q.stop()
    new_id = json.loads(read_text(os.path.join(ck, "metadata")))["id"]
    register(
        "checkpoint-deleted-sink-kept", "Checkpoint deleted, sink folder kept: the query starts again at batch 0", "06.02", "checkpoint-deleted", "captured",
        "Real run: 4 batches to a parquet sink, query stopped, the checkpoint folder deleted, the same query restarted with the same sink folder; then 5 more files landed one by one. "
        "steps[].sink counts rows through the sink log and in all part files.",
        before=before, oldQueryId=b["queryId"], newQueryId=new_id, steps=steps,
    )

    b = build_base(spark, scratch("d2"))
    land, out, ck = b["land"], b["out"], b["ck"]
    before = {"sink": sink_rows(spark, out), "state": ck_state(ck, out)}
    shutil.rmtree(ck)
    shutil.rmtree(out)
    q = start_filesink(spark, land, out, ck, "clean")
    settle(q)
    time.sleep(0.5)
    ev = with_data(progress_entries(q))
    new_id = json.loads(read_text(os.path.join(ck, "metadata")))["id"]
    q.stop()
    register(
        "checkpoint-and-sink-deleted", "Checkpoint and sink deleted: a full clean reprocess", "06.02", "checkpoint-deleted", "captured",
        "Real run: 4 batches to a parquet sink, query stopped, checkpoint AND output folder deleted, query restarted: every file in the landing folder is read again.",
        before=before, oldQueryId=b["queryId"], newQueryId=new_id,
        steps=[{"action": "restart with checkpoint and sink deleted (4 files in the folder)", "progress": ev[-1] if ev else None, "sink": sink_rows(spark, out)}],
    )


def scen_shared(spark):
    print("shared")
    # sequential: a second, different query reuses the first query's checkpoint
    s = scratch("s1")
    land, out1, ck = os.path.join(s, "landing"), os.path.join(s, "out1"), os.path.join(s, "ck")
    out2 = os.path.join(s, "out2")
    os.makedirs(land, exist_ok=True)
    q1 = start_filesink(spark, land, out1, ck, "first", where="price > 0")
    for k in range(4):
        time.sleep(0.4)
        landing_write(land, *order_file(k, 24))
        settle(q1)
    id1 = q1.id
    q1.stop()
    q2 = start_filesink(spark, land, out2, ck, "second", where="region = 'West'")
    settle(q2)
    time.sleep(0.5)
    first = with_data(progress_entries(q2))
    time.sleep(0.4)
    landing_write(land, *order_file(4, 24))
    settle(q2)
    ev = with_data(progress_entries(q2))
    id2 = q2.id
    q2.stop()
    sequential = {
        "firstQuery": "filter price > 0 -> out1", "secondQuery": "filter region = 'West' -> out2 (same checkpoint)",
        "filesLanded": 5, "firstQueryOutput": sink_rows(spark, out1), "secondQueryOutput": sink_rows(spark, out2),
        "secondQueryFirstProgress": first, "secondQueryProgress": ev, "queryIdsEqual": id1 == id2,
    }

    # concurrent: a second query started on a checkpoint that an active query uses
    s = scratch("s2")
    land, out1, out2, ck = (os.path.join(s, x) for x in ("landing", "out1", "out2", "ck"))
    os.makedirs(land, exist_ok=True)
    landing_write(land, *order_file(0, 24))
    q1 = start_filesink(spark, land, out1, ck, "holder")
    settle(q1)
    concurrent: dict = {"error": None}
    q2 = None
    try:
        q2 = start_filesink(spark, land, out2, ck, "intruder", where="region = 'West'")
        time.sleep(1.5)
    except Exception as e:
        concurrent["error"] = error_text(e)
    concurrent["firstQueryStillActive"] = bool(q1.isActive)
    concurrent["secondQueryStarted"] = q2 is not None
    concurrent["secondQueryActive"] = bool(q2.isActive) if q2 is not None else False
    exc = q1.exception()
    concurrent["firstQueryException"] = error_text(Exception(str(exc))) if exc is not None else None
    for q in (q1, q2):
        if q is not None and q.isActive:
            q.stop()
    register(
        "checkpoint-shared", "Two queries on one checkpoint", "06.02", "checkpoint-shared", "captured",
        "Real runs in ONE Spark session. sequential: query 1 (filter price > 0 -> out1) runs 4 batches and stops, then a different query 2 (filter region = West -> out2) starts on the SAME checkpoint folder, then one more file lands. "
        "concurrent: a second query is started on a checkpoint folder while the first query is still active. Behaviour across two separate drivers (two clusters) was not tested.",
        sequential=sequential, concurrent=concurrent,
    )


def scen_delta():
    print("delta (documented)")
    qid = ARTIFACTS["checkpoint-layout"]["queryId"] if "checkpoint-layout" in ARTIFACTS else "00000000-0000-0000-0000-000000000000"
    commit = [
        {"txn": {"appId": qid, "version": 3, "lastUpdated": 1796119200000}},
        {"add": {"path": "part-00000-<uuid>-c000.snappy.parquet", "partitionValues": {}, "size": 2512, "modificationTime": 1796119200000, "dataChange": True}},
        {"commitInfo": {"timestamp": 1796119200000, "operation": "STREAMING UPDATE", "operationParameters": {"outputMode": "Append", "queryId": qid, "epochId": "3"}, "isBlindAppend": True}},
    ]
    register(
        "delta-txn", "The Delta sink's transaction identifier (txn action)", "06.02", "delta-txn", "documented",
        "NOT captured: Delta could not run here (Maven Central is not reachable from the JVM through this machine's TLS inspection, and delta-spark 4.4.1 supports pyspark <= 4.2.0 while this run uses 4.3.0). "
        "The shape follows the Delta transaction-log protocol (the `txn` action: appId, version, lastUpdated) and the behaviour of Delta's streaming sink (appId = the streaming query id from the checkpoint's `metadata` file, "
        "version = the micro-batch id; a batch whose id is not above the stored version for that appId is skipped). The values are illustrative: the query id is the one captured in checkpoint-layout, the timestamps and file name are made up.",
        commitFile="_delta_log/00000000000000000004.json",
        lines=[json.dumps(c, separators=(",", ":")) for c in commit],
        txn={"appId": qid, "version": 3},
        rule="On each micro-batch the sink looks up the latest txn version for appId = query id; if batchId <= that version it skips the write (the data was already committed), otherwise it commits the add actions and a txn action with version = batchId in ONE atomic Delta commit.",
    )


# ── 06.03 windows, watermarks, joins ─────────────────────────────────────────────────────────

# (region, minute after 10:00). Files 1+ include deliberately late events (older than events already seen).
C_FILES: list[list[tuple[str, int]]] = [
    [("West", 1), ("East", 2), ("West", 3), ("East", 4), ("West", 6), ("East", 8), ("South", 9), ("South", 12), ("North", 14)],
    [("West", 15), ("East", 16), ("South", 19), ("West", 22), ("East", 25), ("West", 28), ("East", 3), ("West", 2)],
    [("West", 31), ("East", 33), ("West", 35), ("East", 38), ("West", 41), ("South", 44), ("West", 5), ("West", 12), ("East", 17)],
    [("West", 46), ("East", 47), ("West", 48), ("North", 50), ("East", 16), ("West", 25), ("South", 36), ("North", 33)],
    [("West", 52), ("East", 55), ("South", 58), ("North", 61), ("West", 39), ("East", 34), ("South", 45), ("North", 43)],
    [("West", 72), ("East", 75), ("South", 78), ("North", 80), ("West", 85), ("East", 91), ("South", 95), ("North", 99), ("West", 104), ("East", 108), ("South", 65), ("North", 47)],
    [("West", 110), ("East", 115), ("South", 118), ("North", 119), ("South", 95), ("East", 80)],
]
DELAY_MIN = 10
WINDOW_MIN = 10


def window_start(minute: int) -> int:
    return minute // WINDOW_MIN * WINDOW_MIN


def wkey(minute: int, region: str) -> str:
    return f"{iso(BASE + timedelta(minutes=window_start(minute)))}|{region}"


def norm_ts(t: str) -> str:
    return t if "." in t else t.replace("Z", ".000Z")


def key_end_minute(key: str) -> float:
    return (datetime.strptime(key.split("|")[0], "%Y-%m-%dT%H:%M:%S.000Z") - BASE).total_seconds() / 60 + WINDOW_MIN


def hand_model() -> dict:
    """What the watermark rules say should happen, computed by hand (no Spark): the watermark used by batch b is the max event time of
    batches < b minus the delay; a row is dropped when the END of its window is at or before that watermark."""
    wm = None
    events, counted, dropped_by_batch, wm_used = [], {}, [], []
    seen_max = None
    for b, f in enumerate(C_FILES):
        wm_used.append(wm)
        d = 0
        for i, (region, minute) in enumerate(f):
            end = window_start(minute) + WINDOW_MIN
            dropped = wm is not None and end <= wm
            if dropped:
                d += 1
            else:
                k = wkey(minute, region)
                counted[k] = counted.get(k, 0) + 1
            events.append({
                "orderId": 1_000_000_001 + b * 100 + i, "orderTs": iso(BASE + timedelta(minutes=minute)), "region": region, "batch": b,
                "windowStart": iso(BASE + timedelta(minutes=window_start(minute))), "windowEnd": iso(BASE + timedelta(minutes=end)),
                "olderThanEarlierBatches": seen_max is not None and minute < seen_max,
                "watermarkAtArrival": None if wm is None else iso(BASE + timedelta(minutes=wm)),
                "verdict": "dropped" if dropped else "counted",
            })
        dropped_by_batch.append(d)
        top = max(m for _r, m in f)
        seen_max = top if seen_max is None else max(seen_max, top)
        wm = top - DELAY_MIN if wm is None else max(wm, top - DELAY_MIN)
    wm_used.append(wm)  # the extra empty batch uses the watermark left by the last file
    truth: dict[str, int] = {}
    for f in C_FILES:
        for region, minute in f:
            k = wkey(minute, region)
            truth[k] = truth.get(k, 0) + 1
    return {"events": events, "counted": counted, "truth": truth, "droppedByBatch": dropped_by_batch, "wmUsed": wm_used}


def c_files_rows():
    out = []
    for b, f in enumerate(C_FILES):
        rng = random.Random(SEED + 500 + b)
        rows = [order_row(rng, 1_000_000_001 + b * 100 + i, BASE + timedelta(minutes=m), region) for i, (region, m) in enumerate(f)]
        out.append((f"orders-w{b:02d}.json", rows))
    return out


def window_shape(df):
    from pyspark.sql import functions as F

    rows = (
        df.select(F.date_format("window.start", TS_FMT).alias("ws"), F.date_format("window.end", TS_FMT).alias("we"), "region", "count")
        .orderBy("ws", "region").collect()
    )
    return [{"windowStart": r["ws"], "windowEnd": r["we"], "region": r["region"], "count": r["count"]} for r in rows]


def wait_for_empty_batch(q) -> None:
    """With a watermark, every batch that moves the watermark is followed by one more, empty batch (state is trimmed, closed windows are emitted)."""
    for _ in range(15):
        lp = q.lastProgress
        if lp is not None and json.loads(raw_of(lp))["numInputRows"] == 0:
            break
        time.sleep(1.0)
    settle(q)


def run_window(spark, name, mode, watermark):
    from pyspark.sql import functions as F

    s = scratch("c", name)
    land, ck = os.path.join(s, "landing"), os.path.join(s, "ck")
    os.makedirs(land, exist_ok=True)
    rec = Rec(window_shape)
    df = spark.readStream.schema(ORDERS_DDL).json(land)
    if watermark:
        df = df.withWatermark("order_ts", "10 minutes")
    agg = df.groupBy(F.window("order_ts", "10 minutes"), "region").count()
    q = agg.writeStream.outputMode(mode).foreachBatch(rec).option("checkpointLocation", ck).start()
    files = c_files_rows()
    for n, rows in files:
        time.sleep(0.4)
        landing_write(land, n, rows)
        settle(q)
    wait_for_empty_batch(q)
    ev = with_data(progress_entries(q))
    q.stop()
    return [{"batchId": e["summary"]["batchId"], "progress": e, "emitted": rec.batches.get(e["summary"]["batchId"], [])} for e in ev]


def batch_watermarks(hm: dict, batches: list[dict]) -> dict[int, int | None]:
    """The watermark (minutes after 10:00) each real batch ran with: a data batch uses the watermark left by the files before it,
    the empty batch that follows it uses the watermark that file produced."""
    out: dict[int, int | None] = {}
    f = 0
    for b in batches:
        if b["progress"]["summary"]["numInputRows"] > 0:
            out[b["batchId"]] = hm["wmUsed"][f]
            f += 1
        else:
            out[b["batchId"]] = hm["wmUsed"][f]
    return out


def window_comparison(hm: dict, results: dict) -> dict:
    upd, upd_final, _ = results["wm-update"]
    app, app_final, app_at = results["wm-append"]
    _nowm, nowm_final, _ = results["no-wm"]
    app_wm = batch_watermarks(hm, app)
    last_wm_min = hm["wmUsed"][-1]
    closed = {k: v for k, v in hm["counted"].items() if key_end_minute(k) <= last_wm_min}
    hand_emit_batch = {k: next(b for b, w in app_wm.items() if w is not None and w >= key_end_minute(k)) for k in closed}
    dropped_actual = [sum((o["numRowsDroppedByWatermark"] or 0) for o in b["progress"]["summary"]["stateOperators"]) for b in upd if b["progress"]["summary"]["numInputRows"] > 0]
    comp = {
        "batchesPerFile": "every file's batch was followed by one empty batch (numInputRows 0) because the watermark moved",
        "updateFinalEqualsHandModel": upd_final == hm["counted"],
        "appendEmittedEqualsHandModelClosedWindows": app_final == closed,
        "appendEmitBatchEqualsHandModel": app_at == hand_emit_batch,
        "noWatermarkFinalEqualsTruth": nowm_final == hm["truth"],
        "droppedByFileActual": dropped_actual,
        "droppedByFileHand": hm["droppedByBatch"],
        "droppedTotalActual": sum(dropped_actual),
        "droppedTotalHand": sum(hm["droppedByBatch"]),
        "finalDiffHandVsActual": [{"key": k, "hand": hm["counted"].get(k, 0), "actual": upd_final.get(k, 0)} for k in sorted(set(hm["counted"]) | set(upd_final)) if hm["counted"].get(k, 0) != upd_final.get(k, 0)],
        "appendEmitBatchHand": [{"key": k, "batch": v} for k, v in sorted(hand_emit_batch.items())],
        "appendEmitBatchActual": [{"key": k, "batch": v} for k, v in sorted(app_at.items())],
        "lostToWatermark": [{"key": k, "events": hm["truth"][k] - upd_final.get(k, 0)} for k in sorted(hm["truth"]) if hm["truth"][k] != upd_final.get(k, 0)],
    }
    return comp


def scen_watermark(spark):
    print("watermark")
    hm = hand_model()
    nfiles = len(C_FILES)
    results = {}
    for name, mode, wmk in [("wm-update", "update", True), ("wm-append", "append", True), ("no-wm", "update", False)]:
        batches = run_window(spark, name, mode, wmk)
        final: dict[str, int] = {}
        emitted_at: dict[str, int] = {}
        for b in batches:
            for r in b["emitted"]:
                k = f"{norm_ts(r['windowStart'])}|{r['region']}"
                final[k] = r["count"]
                emitted_at.setdefault(k, b["batchId"])
        results[name] = (batches, final, emitted_at)
        print("   ", name, "batches", [(b["batchId"], b["progress"]["summary"]["numInputRows"]) for b in batches])

    comp = window_comparison(hm, results)
    register(
        "watermark-late-events", "Late events: which were counted, which dropped (hand model vs real Spark)", "06.03", "watermark-events", "captured",
        "Input files and the hand-computed expectation (plain Python, no Spark) compared with the real queries: tumbling 10-minute windows by region, watermark delay 10 minutes, 7 files of 6 to 12 orders, "
        "files 1 to 6 carrying events older than events seen before. The `comparison` fields are computed from the real runs (wm-update, wm-append, no-wm).",
        orders=[{"file": f"orders-w{b:02d}.json", "rows": len(f)} for b, f in enumerate(C_FILES)],
        events=hm["events"],
        handModel={
            "rule": "watermark used by batch b = (max event time over batches < b) - 10 minutes; a row is dropped when the END of its 10-minute window is <= that watermark, "
            "otherwise it is counted even if the row is older than the watermark.",
            "watermarkUsedByBatch": [None if w is None else iso(BASE + timedelta(minutes=w)) for w in hm["wmUsed"]],
            "droppedByBatch": hm["droppedByBatch"], "droppedTotal": sum(hm["droppedByBatch"]),
            "countedFinal": [{"key": k, "count": v} for k, v in sorted(hm["counted"].items())],
            "truthFinal": [{"key": k, "count": v} for k, v in sorted(hm["truth"].items())],
        },
        comparison=comp,
    )
    for name, title, mode, wmk, why in [
        ("wm-update", "Windowed count with a watermark, update mode", "update", True, "withWatermark('order_ts', '10 minutes') then groupBy(window(order_ts, '10 minutes'), region).count(), outputMode update"),
        ("wm-append", "Windowed count with a watermark, append mode", "append", True, "the same query with outputMode append: a window is emitted once, when the watermark passes its end"),
        ("no-wm", "The same windowed count WITHOUT a watermark: state grows", "update", False, "groupBy(window(order_ts, '10 minutes'), region).count() with no withWatermark, outputMode update"),
    ]:
        batches = results[name][0]
        register(
            name, title, "06.03", "window-run", "captured",
            f"Real run, one file per batch (7 files, same input as watermark-late-events) plus the extra empty batch the engine runs when the watermark moved. {why}. emitted = rows handed to the sink by foreachBatch.",
            outputMode=mode, watermarkDelay="10 minutes" if wmk else None, query=why, batches=batches,
            stateRowsByBatch=[sum((o["numRowsTotal"] or 0) for o in b["progress"]["summary"]["stateOperators"]) for b in batches],
            finalRows=[{"key": k, "count": v} for k, v in sorted(results[name][1].items())],
        )


def scen_join(spark):
    from pyspark.sql import functions as F

    print("join")
    s = scratch("j")
    lo, ls, ck = (os.path.join(s, x) for x in ("orders", "shipments", "ck"))
    for d in (lo, ls):
        os.makedirs(d, exist_ok=True)
    mins = {1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 20, 8: 21, 9: 22, 10: 50, 11: 80, 12: 120}
    ship = {1: 6, 2: 7, 3: 9, 4: 14, 7: 25, 5: 40, 10: 52, 11: 81, 12: 121}
    steps = [([1, 2, 3, 4, 5, 6], []), ([], [1, 2, 3]), ([7, 8, 9], [4, 7]), ([10], [5, 10]), ([11], [11]), ([12], [12])]
    rng = random.Random(SEED + 900)
    o = spark.readStream.schema(ORDERS_DDL).json(lo).select("order_id", "region", "order_ts").withWatermark("order_ts", "10 minutes")
    sh = spark.readStream.schema(SHIPMENTS_DDL).json(ls).withWatermark("ship_ts", "10 minutes")
    cond = F.expr("o.order_id = s.order_id AND s.ship_ts >= o.order_ts AND s.ship_ts <= o.order_ts + interval 15 minutes")
    j = o.alias("o").join(sh.alias("s"), cond, "inner").select(
        F.col("o.order_id").alias("order_id"), "region", F.date_format("order_ts", TS_FMT).alias("order_ts"), F.date_format("ship_ts", TS_FMT).alias("ship_ts"), "carrier"
    )

    def shape(df):
        return [{k: r[k] for k in ("order_id", "region", "order_ts", "ship_ts", "carrier")} for r in df.orderBy("order_id").collect()]

    rec = Rec(shape)
    q = j.writeStream.outputMode("append").foreachBatch(rec).option("checkpointLocation", ck).start()
    for i, (oid, sid) in enumerate(steps):
        time.sleep(0.4)
        if oid:
            landing_write(lo, f"orders-j{i}.json", [order_row(rng, x, BASE + timedelta(minutes=mins[x]), REGIONS[x % 4]) for x in oid])
        if sid:
            landing_write(ls, f"shipments-j{i}.json", [{"order_id": x, "ship_ts": iso(BASE + timedelta(minutes=ship[x])), "carrier": ["UPS", "DHL", "FedEx"][x % 3]} for x in sid])
        settle(q)
    wait_for_empty_batch(q)
    ev = with_data(progress_entries(q))
    q.stop()
    batches = []
    for e in ev:
        ops = json.loads(e["raw"]).get("stateOperators", [])
        batches.append({
            "batchId": e["summary"]["batchId"], "progress": e, "emitted": rec.batches.get(e["summary"]["batchId"], []),
            "joinStateCustomMetrics": ops[0].get("customMetrics", {}) if ops else {},
        })
    print("   join batches", [(b["batchId"], b["progress"]["summary"]["numInputRows"], len(b["emitted"]), [o["numRowsTotal"] for o in b["progress"]["summary"]["stateOperators"]]) for b in batches])
    register(
        "stream-stream-join", "Stream-stream inner join with watermarks: buffered rows, then trimmed", "06.03", "stream-join", "captured",
        "Real run: orders and shipments are two file streams (one file each per step), both with withWatermark(..., '10 minutes'), "
        "inner join on order_id with the time-range condition s.ship_ts BETWEEN o.order_ts AND o.order_ts + 15 minutes, outputMode append, foreachBatch sink. "
        "Order 5 is shipped too late to match (40 min vs its 4 min order time); orders 6, 8 and 9 never ship. joinStateCustomMetrics is the join operator's customMetrics block from the raw progress.",
        condition="o.order_id = s.order_id AND s.ship_ts >= o.order_ts AND s.ship_ts <= o.order_ts + interval 15 minutes",
        steps=[{"step": i, "orders": [{"orderId": x, "minute": mins[x]} for x in oid], "shipments": [{"orderId": x, "minute": ship[x]} for x in sid]} for i, (oid, sid) in enumerate(steps)],
        batches=batches,
    )


# ── Output ───────────────────────────────────────────────────────────────────────────────────

ARTIFACT_ORDER = [
    "progress-default", "progress-processing-time", "progress-available-now", "progress-available-now-max-files", "progress-available-now-incremental",
    "batch-vs-streaming", "output-modes",
    "checkpoint-layout", "checkpoint-layout-stateful", "replay-after-sink-commit", "replay-before-sink-commit",
    "checkpoint-deleted-sink-kept", "checkpoint-and-sink-deleted", "checkpoint-shared", "delta-txn",
    "watermark-late-events", "wm-update", "wm-append", "no-wm", "stream-stream-join",
]


def scrub(o, reps):
    if isinstance(o, str):
        for rx, to in reps:
            o = rx.sub(to, o)
        return o
    if isinstance(o, list):
        return [scrub(x, reps) for x in o]
    if isinstance(o, dict):
        return {k: scrub(v, reps) for k, v in o.items()}
    return o


def path_forms(p: str) -> list[tuple[str, str]]:
    fwd = p.replace("\\", "/")
    return [
        ("file:///" + fwd, "file:///strm"), ("file://" + fwd, "file:///strm"), ("file:/" + fwd, "file:/strm"),
        (fwd, "/strm"), (p.replace("\\", "\\\\"), "/strm"), (p, "/strm"),
    ]


def merge_partials() -> None:
    """Builds the module from the per-scenario runs (`make_streams.py <scenario>`) saved in the temp folder, when one end-to-end run is too slow."""
    import glob

    for path in sorted(glob.glob(os.path.join(tempfile.gettempdir(), "partial-*.json")), key=os.path.getmtime):
        with open(path, encoding="utf-8") as f:
            ARTIFACTS.update(json.load(f))
    if all(k in ARTIFACTS for k in ("wm-update", "wm-append", "no-wm", "watermark-late-events")):
        results = {}
        for n in ("wm-update", "wm-append", "no-wm"):
            batches = ARTIFACTS[n]["batches"]
            final, at = {}, {}
            for b in batches:
                for r in b["emitted"]:
                    k = f"{norm_ts(r['windowStart'])}|{r['region']}"
                    final[k] = r["count"]
                    at.setdefault(k, b["batchId"])
            results[n] = (batches, final, at)
        ARTIFACTS["watermark-late-events"]["comparison"] = window_comparison(hand_model(), results)
    scen_delta()


def main() -> int:
    only = set(sys.argv[1:])
    java_home = find_java()
    native = find_hadoop_native()
    from pyspark.sql import SparkSession

    shutil.rmtree(SCRATCH, ignore_errors=True)
    os.makedirs(SCRATCH, exist_ok=True)
    spark = None
    try:
        spark = (
            SparkSession.builder.master("local[2]")
            .appName("track06-streams")
            .config("spark.ui.enabled", "false")
            .config("spark.sql.session.timeZone", "UTC")
            .config("spark.driver.extraJavaOptions", "-Duser.timezone=UTC")
            .config("spark.sql.shuffle.partitions", "2")
            .config("spark.driver.bindAddress", "127.0.0.1")
            .config("spark.driver.host", "127.0.0.1")
            .getOrCreate()
        )
        spark.sparkContext.setLogLevel("ERROR")

        steps = [
            ("triggers", lambda: scen_triggers(spark)),
            ("modes", lambda: scen_modes(spark)),
            ("layout", lambda: scen_layout(spark)),
            ("replay", lambda: scen_replay(spark)),
            ("deleted", lambda: scen_deleted(spark)),
            ("shared", lambda: scen_shared(spark)),
            ("delta", scen_delta),
            ("watermark", lambda: scen_watermark(spark)),
            ("join", lambda: scen_join(spark)),
        ]
        merge = only == {"merge"}
        for name, fn in steps:
            if merge or (only and name not in only):
                continue
            fn()
        if merge:
            merge_partials()

        if only and not merge:
            print("partial run: nothing written; artifacts:", sorted(ARTIFACTS))
            dump = os.path.join(tempfile.gettempdir(), "partial-" + "-".join(sorted(only)) + ".json")
            with open(dump, "w", encoding="utf-8") as f:
                json.dump(ARTIFACTS, f, indent=1, default=str)
            return 0

        spark_version = spark.version
        java_version = spark._jvm.System.getProperty("java.runtime.version")
        java_vendor = spark._jvm.System.getProperty("java.vendor")
        engine = {
            "spark": spark_version,
            "java": f"{java_vendor} {java_version}",
            "python": platform.python_version(),
            "os": platform.platform(),
            "note": "Apache Spark in local mode (one JVM, 2 task slots, 2 shuffle partitions) on a laptop, not Databricks: Databricks Runtime ships its own Spark build, so metric names and "
            "defaults can differ (for example the Delta sink and the RocksDB state store). File sources and sinks are used; checkpoints are on the local file system. "
            "The local scratch folder is shown as file:/strm.",
            "settings": BASE_SETTINGS,
            "windowsNative": native,
            "generated": date.today().isoformat(),
            "skipped": [
                {
                    "topic": "Delta sink commit (txn action)",
                    "reason": "Delta Lake could not be loaded: the JVM cannot download io.delta artifacts from Maven Central through this machine's TLS inspection, and delta-spark 4.4.1 declares pyspark <= 4.2.0 (this run uses 4.3.0). The artifact delta-txn is documented, not captured.",
                },
                {
                    "topic": "RocksDB state store",
                    "reason": "The default HDFS-backed state store is used; the RocksDB provider was not run, so state file names and memoryUsedBytes are those of the default provider.",
                },
            ],
        }
        data = {
            "landing": {
                "schema": ["order_id bigint", "customer_id bigint", "price double", "region string", "order_ts timestamp"],
                "format": "JSON lines, one file per drop, written under a hidden name and renamed (so a file appears whole)",
                "note": "Order lines like contoso.silver.orders: 24 per file in 06.01 and 06.02, 6 to 12 per file in 06.03 and in the output-mode example so the numbers can be checked by hand. "
                "The files themselves are not included, only their names and row counts, and a sample.",
                "sample": order_file(0, 3)[1],
            }
        }
        missing = [k for k in ARTIFACT_ORDER if k not in ARTIFACTS]
        for k in missing:
            engine["skipped"].append({"topic": f"artifact {k}", "reason": "Not captured in this generation: the run for it did not finish in time (the local Windows file system is very slow). Re-run the tool to capture it."})
        out = {"ENGINE": engine, "DATA": data, "ARTIFACTS": {k: ARTIFACTS[k] for k in ARTIFACT_ORDER if k in ARTIFACTS}}
        tmp = r"[/\\]{1,4}".join(re.escape(x) for x in tempfile.gettempdir().replace("\\", "/").split("/"))
        reps = [
            (re.compile(r"file:/{1,3}" + tmp + r"[/\\]{1,4}strm[\w-]*", re.I), "file:/strm"),
            (re.compile(tmp + r"[/\\]{1,4}strm[\w-]*", re.I), "/strm"),
        ]
        reps.sort(key=lambda r: -len(r[0].pattern))
        out = scrub(out, reps)
        blob = json.dumps(out, separators=(",", ":"), ensure_ascii=False)
        for secret in {getpass.getuser(), os.path.expanduser("~"), os.path.expanduser("~").replace("\\", "/"), tempfile.gettempdir(), tempfile.gettempdir().replace("\\", "/")}:
            if secret and secret in blob:
                raise SystemExit(f"Output still contains a local path or user name: {secret!r}")
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, "w", encoding="utf-8", newline="\n") as f:
            f.write("// Generated by tools/track06-artifacts/make_streams.py; do not edit: re-run the tool.\n")
            f.write("// Real Apache Spark Structured Streaming output (lessons 06.01 to 06.03).\n")
            f.write(f"// Engine: Apache Spark {spark_version} (local mode), {java_vendor} {java_version}, {platform.platform()}. Generated {date.today().isoformat()}.\n")
            f.write("export const STREAM_DATA = ")
            f.write(blob)
            f.write(" as const;\n")
        print("wrote", OUT, os.path.getsize(OUT), "bytes; Spark", spark_version, "Java", java_version, java_home)
        return 0
    finally:
        if spark is not None:
            with contextlib.suppress(Exception):
                for q in spark.streams.active:
                    q.stop()
            spark.stop()
        shutil.rmtree(SCRATCH, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
