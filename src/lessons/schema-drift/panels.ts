import type { PanelSpec } from "../kit";
import { SCHEMA_HINTS } from "../receiving-docks";
import { SAMPLE_LIMIT } from "./model";

/*
 * Lesson 07.03 · Schema Drift & Rescued Data: the teaching-panel copy. The Bridge card is generated from the learning map, not written here.
 * Facts come from the Azure Databricks docs (Auto Loader schema inference and evolution; Delta schema enforcement and schema evolution); the
 * scenario (Qlik Replicate change files, `discount_code`, the file names and values) is illustrative and says so.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Parcels of order data roll in, packed the way the packing template says: `order_id`, `price`, `qty`, `order_ts`. The template is the **schema**. The scan gate checks each parcel against it."],
      ["para", "Sources change without warning. A new column appears, or a value arrives in the wrong shape. Pick one and watch: parcel 3 no longer fits, and the line holds it at the gate."],
      ["para", "In the Contoso estate this could be a column added in SQL Server that shows up in the next change file Qlik Replicate writes (illustrative scenario). The next steps show what Auto Loader does about it."],
      ["note", "Real name", "**Schema drift** is a source whose shape changes over time. **Auto Loader** (`cloudFiles`) is the streaming file source that infers, stores and evolves the schema."],
    ],
    log: [],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", `With no schema provided, Auto Loader infers one. It samples the first files it finds and merges what it sees into one schema. By default it samples the first ${SAMPLE_LIMIT.gb} GB or ${SAMPLE_LIMIT.files.toLocaleString("en-US")} files, whichever limit is crossed first.`],
      ["para", "Then it files the result in the **schema location**, a directory you name. The `_schemas` folder inside holds one numbered file per schema version: `_schemas/0` is the first card. You may use the same directory as the checkpoint."],
      ["para", "Choose how many files are waiting. Past 1,000 files the rest are not in the sample, and a difference in them is picked up later by schema evolution."],
      ["note", "Real name", "`cloudFiles.schemaLocation` turns on inference and evolution. The sample size is set with `spark.databricks.cloudFiles.schemaInference.sampleSize.numBytes` and `...numFiles`."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Look at the type column. JSON and CSV files do not say what type a value is, so by default Auto Loader infers every column as a **string**. Parquet and Avro files carry their types, so Auto Loader keeps them."],
      ["para", "Two ways to get real types for JSON. Set `cloudFiles.inferColumnTypes` to `true` and Auto Loader picks types from the sample values, the way plain Spark does. Or give **schema hints**: `price DECIMAL(10,2)` pins one column and leaves the rest inferred."],
      ["para", "Types matter later. A column typed as a string accepts almost any value, so nothing would ever be a mismatch. Step 7 shows a value that does not fit a hinted type."],
      ["note", "Real name", `\`cloudFiles.inferColumnTypes\` and \`cloudFiles.schemaHints\` (SQL DDL syntax, here \`${SCHEMA_HINTS}\`). The types shown for \`inferColumnTypes\` are illustrative.`],
    ],
    log: [],
  },
  4: {
    kind: "Break it",
    blocks: [
      ["para", "Parcel 3 carries a field the template does not have: `discount_code`. Auto Loader notices a new column while it processes data. The gate flashes amber and the belt stops."],
      ["para", "The stream stops with an `UnknownFieldException`. Just before it stops, Auto Loader infers the schema of the latest micro-batch and writes the new version to the schema location, with the new column added at the end. Card v1 is already filed, but the running stream still holds v0."],
      ["para", "Existing columns keep their types. Restarting the stream picks up v1. Databricks recommends running Auto Loader in a Lakeflow Job so it restarts by itself after a stop like this. Turn the job retry on and run it again."],
      ["note", "Watch for", "The stop is the default behaviour (`addNewColumns`) when no schema is provided. A new column is an expected event, not a bug."],
    ],
    log: [],
  },
  5: {
    kind: "Fix it",
    blocks: [
      ["para", "`cloudFiles.schemaEvolutionMode` is the policy. Pick a mode and send the same new column through it."],
      ["para", "`addNewColumns` stops once, adds the column to the schema, and loads it after the restart. `rescue` never changes the schema and never stops: the new column goes to the rescued data column. `failOnNewColumns` stops and stays stopped until you update the schema or remove the file. `none` ignores the column, and does not rescue it unless you set `rescuedDataColumn`."],
      ["para", "Which one fits depends on whether the table should grow with the source. `addNewColumns` suits a source you trust. `rescue` keeps the stream alive and the schema fixed. `failOnNewColumns` makes a person decide."],
      ["note", "Real name", "`addNewColumns` is the default when no schema is provided. When you provide a schema, the default is `none`, and `addNewColumns` is not allowed unless the schema is given as a hint. A fifth mode, `addNewColumnsWithTypeWidening`, is in Public Preview on Databricks Runtime 16.4 and above."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "Each schema version is one numbered file in `_schemas`. `_schemas/0` is the template from step 2. `_schemas/1` was written just before the stream stopped in step 4."],
      ["para", "The docs name the folder but do not show what is inside a file, so the drawer does not invent it. It shows each version as the schema string you would write in DDL, marked as a placeholder. Open both and compare: one line is new, at the end, and no type changed."],
      ["para", "Pick a version to put its card on the board. The stream reads the newest file when it starts."],
      ["note", "Real name", "`_schemas` inside `cloudFiles.schemaLocation`. The paths and the DDL text are illustrative."],
    ],
    log: [],
  },
  7: {
    kind: "Mechanism",
    blocks: [
      ["para", "The template says `price` is DECIMAL(10,2). Parcel 3 arrives with `price` as text: `12,50`. Auto Loader does not drop the value and the line does not stop. The typed column stays NULL and the text is kept in the **rescued data column**, `_rescued_data`."],
      ["para", "It collects anything that was not parsed: a column missing from the schema, a type mismatch, or a case mismatch. The value is a JSON text with the rescued columns and the source file path of the record."],
      ["para", "Auto Loader adds the column itself when it infers the schema. If you provide a schema, set the `rescuedDataColumn` option. Turn it off to see what the column is for."],
      ["note", "Real name", "`_rescued_data`. The shape shown (the `price` key and a `_file_path` key) is illustrative: the docs say only that it holds the rescued columns and the file path."],
    ],
    log: [],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "Auto Loader's schema belongs to the stream. The table has its own, and Delta checks every write against it. A column that is not in the table is rejected, and so is a type that cannot be cast to the table's."],
      ["para", "`mergeSchema` lets a write add the new columns to the table: they go at the end, and older rows read NULL. Changing a column's type is a different job. `overwriteSchema` belongs to an overwrite that rewrites the table: it is not a fix for a streaming append. When a type really changes, the table is rewritten, or the new values go to a new column. (Delta can widen some types, such as INT to LONG, when type widening is on; INT to an array is not one of them.)"],
      ["para", "So a new source column needs two decisions: the stream's evolution mode and the table's write option. Try each pairing."],
      ["note", "Real name", "`mergeSchema` and `overwriteSchema` are write options. Schema enforcement applies to Delta tables, not to JSON or CSV files in storage. The `qty` type clash is an illustrative case."],
    ],
    log: [],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Schema change is a policy, not an outage. Auto Loader infers a schema and keeps every version. A new column stops the stream once, or is rescued, or fails on purpose. A value that does not fit goes to `_rescued_data`. Delta checks the write at the sink."],
      ["para", "Nothing is dropped by accident. A new bronze column still has to be exposed by the layers above it: the Gold Views and Power BI will not show it unless you add it."],
      ["recap", "Drop each term onto the object that does the job."],
    ],
    log: ["● Schema history, hints, stop, rescue and the sink check", "✓ Every schema change has a policy"],
  },
};

export const REAL_NAMES: Record<number, string[]> = {
  1: ["schema drift", "Auto Loader", "cloudFiles", "schema"],
  2: ["cloudFiles.schemaLocation", "_schemas", "schema inference", "sample size"],
  3: ["cloudFiles.inferColumnTypes", "cloudFiles.schemaHints", "STRING", "DDL string"],
  4: ["UnknownFieldException", "addNewColumns", "Lakeflow Jobs", "_schemas/1"],
  5: ["cloudFiles.schemaEvolutionMode", "addNewColumns", "rescue", "failOnNewColumns", "none"],
  6: ["_schemas/0", "_schemas/1", "cloudFiles.schemaLocation", "schema version"],
  7: ["_rescued_data", "rescuedDataColumn", "type mismatch", "_file_path"],
  8: ["schema enforcement", "mergeSchema", "overwriteSchema", "Delta table"],
  9: ["_schemas", "schemaHints", "UnknownFieldException", "_rescued_data", "mergeSchema"],
};
