import type { PanelSpec } from "../kit";
import { JOIN_RANGE, NO_WM_KEYS, SPARK, TOTAL_EVENTS } from "./data";

/*
 * Lesson 06.03 · State, Windows & Watermarks (Depth 2): the teaching-panel copy. The Synapse note and the Bridge card are generated from the
 * learning map, not written here. The orders, windows, watermarks, state rows and join rows on screen are from REAL captured runs of open-source
 * Apache Spark (see ../stream-artifacts); the slider settings other than 10 minutes are MODELLED from the same events, and the scene says so.
 * One note about the state-row numbers: in the captured runs the engine reports 2 state rows per window-and-region key (and 2 per buffered join row);
 * the copy points to the SHAPE (growing or bounded), never to the absolute size.
 */

export const STEP6_AFTER = "The rule is about the window, not the order: the engine keeps a window open until the watermark passes its end.";

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Every order has two times. The **event time** is when it happened: the `order_ts` stamped on the row. The **processing time** is when the stream got to it. Orders can arrive late from the source, so an order from 10:03 can show up after orders from 10:28."],
      ["para", "A count per 10 minutes must follow event time. Group by arrival instead and a late order lands in the wrong bucket. Switch the tally to see it. Orders that arrive after newer ones were already seen are **late** (the amber mark)."],
      ["para", `The orders are real: ${TOTAL_EVENTS} of them went through a real stream in this lesson's captured run. These are the first two batches.`],
      ["note", "Real name", "Event time is a timestamp column in your data (`order_ts`). Processing time is when the engine handles the row. Windows and watermarks work on event time."],
    ],
    log: ["● Batch B0 arrives: 9 orders, 10:01 to 10:14", "● Batch B2 arrives: 8 orders, 10:15 to 10:28", "▲ Two of them happened earlier: 10:03 and 10:02", "✓ Grouped by event time, they join their own window"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A count per window is **stateful**: to add a late order to a total, the stream must remember the total from the last batch. That memory is the **state store**, here a tally board with one column per window."],
      ["para", "Each micro-batch reads the board, adds its new rows, and writes it back. The changes are saved to the checkpoint (lesson 06.02), so a restart picks the board up again. In **update** mode the sink gets only the windows a batch changed."],
      ["para", "Try wiping the board between batches: the 10:00 count falls from 9 to 2, because the first batch's orders are forgotten."],
      ["note", "Real name", "The state store holds one row per key. Here the key is a window and a region. A progress report lists it under `stateOperators` (`numRowsTotal`, `numRowsUpdated`)."],
    ],
    log: ["● Batch B0: 9 orders added to the board", "● Board saved to the checkpoint", "● Batch B1 starts from the saved board", "✓ 10:00-10:10 total: 9 (7 + 2 late)"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **window** groups orders by event time. A **tumbling** window is a fixed slot: 10:00-10:10, then 10:10-10:20. Every order falls in exactly one."],
      ["para", "A **sliding** window overlaps the next one. A 10 minute window that slides every 5 minutes puts each order in two windows, so the board holds about twice as many rows. Use it for a rolling figure such as orders in the last 10 minutes, updated every 5."],
      ["para", "Drag the order time to see which windows count it. The counts are worked out by hand from the real orders: only the tumbling windows were run."],
      ["note", "Real name", "`window(order_ts, \"10 minutes\")` is tumbling. Add a slide, `window(order_ts, \"10 minutes\", \"5 minutes\")`, for sliding. Spark also has session windows, which this lesson does not cover."],
    ],
    log: ["● Windows laid on the rail", "● Orders counted in their windows", "● Sliding windows overlap", "✓ One order, two windows"],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "Without a watermark the stream cannot tell that an old window is finished: a late order might still arrive. So it keeps every window's row **forever**. Watch the board across seven real batches: it never loses a column and the memory bar only climbs."],
      ["para", "In **update** mode the query still runs and nothing is dropped, but the state only grows. Now switch to **append** mode, which writes a window once, when it is final. With no watermark nothing is ever final, so the engine refuses to start."],
      ["note", "Real name", "The captured error is `STREAMING_OUTPUT_MODE.UNSUPPORTED_OPERATION`: append is not supported for streaming aggregations without a watermark. The fix is step 5."],
    ],
    log: ["● Stream starts: no watermark, update mode", "● Batches B0 to B6 arrive", `▲ The board holds ${NO_WM_KEYS} window-and-region keys and none is ever removed`, "✕ Append mode: refused at start"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **watermark** is a line on the event-time rail: the **latest event time seen, minus the allowed delay**. With a 10 minute delay, once the newest order is 10:14 the watermark is 10:04. It only moves forward."],
      ["para", "A window that ends at or below the watermark is **final**: its result is written (append mode) and its row is wiped from the board. Move the delay to see where the line stands."],
      ["para", `Every batch that moves the watermark is followed by an empty batch with no new rows. Spark runs it on purpose, so finished windows are written and old state is cleared right away. The setting is \`spark.sql.streaming.noDataMicroBatches.enabled\`, true by default in Apache Spark ${SPARK}.`],
      ["note", "Real name", "In code: `.withWatermark(\"order_ts\", \"10 minutes\")`, before the aggregation. In a progress report: `eventTime.max` is the latest event time and `eventTime.watermark` the line."],
    ],
    log: ["● B0: newest order 10:14, so the next watermark is 10:04", "● B1 (empty batch): watermark 10:04", "● B2: newest order 10:28, so the next watermark is 10:18", "✓ B3 (empty batch): watermark 10:18, window 10:00-10:10 final"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", "Batch B4 brings three late orders. The watermark is 10:18. Decide the fate of one of them before you watch."],
      [
        "predict",
        "An order stamped 10:12 arrives in batch B4. Its window is 10:10-10:20 and the watermark is 10:18. Is it counted or dropped?",
        ["Counted: its window ends at 10:20, above the watermark.", "Dropped: 10:12 is older than the watermark, 10:18.", "Counted, but only in the next window."],
      ],
      [
        "reveal",
        "Counted. The rule in the real run: an order is counted if its **window ends above the watermark**, and dropped otherwise. The window 10:10-10:20 ends at 10:20, above 10:18, so it is still on the board and the order is added. It is older than the watermark and still counted. The order stamped 10:05 in the same batch is dropped: its window ended at 10:10.",
      ],
      ["note", "Real name", "The docs promise one direction: data less late than the delay is always counted. Data later than the delay may or may not be."],
    ],
    log: ["● B4 arrives: three late orders, watermark 10:18", "● 10:05: window 10:00-10:10 is final", "● 10:12 and 10:17: window 10:10-10:20 is still open", "✓ 10:05 dropped · 10:12 and 10:17 counted"],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "Join a stream of orders to a stream of shipments and each row must wait for its partner, which may arrive in a later batch. So the engine **buffers both sides in state**: the holding area. A matched pair leaves as output."],
      ["para", `A row leaves the holding area when it can no longer match. The join has a time rule: a shipment must come within ${JOIN_RANGE} minutes after its order. The watermark tells the engine when that is over, so rows that cannot match any more are dropped from state. Rows that never matched make no output in an inner join.`],
      ["para", "Step through the 11 real batches. Order 5 shipped 36 minutes after it was placed, too late to match. Orders 6, 8 and 9 never shipped."],
      ["note", "Real name", "A stream-stream join needs a watermark on each input and a time condition between them to bound its state. Joins write in append mode only. In the report each buffered row counts as 2 state rows."],
    ],
    log: ["● B0: six orders wait for their shipments", "● B1: three shipments arrive, three pairs match", "● B4 (empty batch): shipments that can no longer match are dropped", "✓ B10: eight pairs joined, the rest expired"],
  },
  8: {
    kind: "Trade-off",
    blocks: [
      ["para", "The delay is a business rule: how late can an order be and still count? A **short** delay gives results sooner and keeps the board small, but drops late orders. A **long** delay loses fewer orders, but every window waits longer to become final and the board holds more windows."],
      ["para", "Slide the delay. The captured run used 10 minutes; the other settings are modelled from the same real orders."],
      ["para", "Where the state lives is a separate choice. Spark's default state store keeps it in the executors' JVM memory, which can mean long garbage-collection pauses with millions of keys. The **RocksDB** state store keeps it in native memory and on local disk. On Databricks it is the default from Databricks Runtime 17.3 LTS; on earlier versions you turn it on in the Spark session. It does not make state smaller: the watermark does that."],
      ["note", "Real name", "Before Databricks Runtime 17.3 LTS: set `spark.sql.streaming.stateStore.providerClass` to `com.databricks.sql.streaming.state.RocksDBStateStoreProvider`."],
    ],
    log: ["● The stream replays with your delay", "● Windows fill and the watermark advances", "▲ Orders behind the watermark slide into the late chute", "✓ Dropped orders, board size and wait: the three prices of one delay"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "A watermark is the latest event time seen minus the allowed delay. That one line does two jobs: it decides which late orders still count, and it tells the engine which windows and join rows are finished, so their state can go."],
      ["para", "Without it the state grows forever and append mode is refused. With it the board stays bounded, and the price is a delay you chose. Set it as a business rule: how late can an order arrive?"],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Note", "Next, Track 07: how new files reach the stream in the first place."],
    ],
    log: ["● Recap: the board, the line, the chute and the holding area", "✓ Watermarks bound both state and lateness · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["event time", "processing time", "order_ts", "micro-batch"],
  2: ["state store", "stateOperators", "numRowsTotal", "update mode", "checkpoint"],
  3: ["window()", "tumbling window", "sliding window", "session window"],
  4: ["withWatermark", "append mode", "STREAMING_OUTPUT_MODE.UNSUPPORTED_OPERATION", "state"],
  5: ["withWatermark", "eventTime.watermark", "eventTime.max", "noDataMicroBatches"],
  6: ["late data", "watermark", "window end", "append mode"],
  7: ["stream-stream join", "time-range condition", "state", "watermark on both inputs"],
  8: ["RocksDB state store", "stateStore.providerClass", "watermark delay", "state size"],
  9: ["watermark", "state store", "window", "late data", "stream-stream join"],
};
