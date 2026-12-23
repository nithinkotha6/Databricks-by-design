import type { PanelSpec } from "../kit";
import { countOf, scanColumns, SPARK } from "./data";

/*
 * Lesson 04.01 · From SQL Text to Running Tasks: the teaching-panel copy (Depth 2: the model and why it matters, no rule internals).
 * Spark facts are from the Spark SQL guide (EXPLAIN, whole-stage codegen) and the Catalyst design; the plans, the error and the Java
 * are the real capture in ../query-engine (open-source Apache Spark, local mode). The Synapse Bridge card comes from the learning map.
 */

const PARSED = countOf("parsed");
const ANALYZED = countOf("analyzed");
const OPTIMIZED = countOf("optimized");
const PHYSICAL = countOf("physical");
const SCAN = scanColumns();

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "You write SQL, and Spark does not run it as written. First the **driver** turns the text into a plan, improves it, and chooses how to run it. All of that happens in the **planning office**, and no task has started."],
      ["para", "Watch one query card walk through the rooms. It leaves each room as a new plan: **parsed**, **analyzed**, **optimized**, **physical**. A fifth room turns the physical plan into generated code, and the desk hands the job to the floor."],
      ["para", "The next five steps stop in each room. Press `Send it again` to watch the whole walk once more."],
      ["note", "Real name", "The office is **Catalyst**, Spark's query optimizer, running on the driver. `EXPLAIN EXTENDED` prints the four plans: you read them in step 7."],
    ],
    log: ["● Query card at the intake", "● Parser: plan 1 written up", "● Analyzer: plan 2 checked", "● Optimizer: plan 3 re-engineered", "● Physical planner: plan 4 chosen", "● Codegen: one machine per stage built", "✓ At the booth desk · 0 tasks run"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **parser** reads the SQL text and builds a **tree**. `SELECT` and `GROUP BY` make the `Aggregate` at the top, `WHERE` makes a `Filter`, `JOIN` makes a `Join`, and each table in `FROM` becomes a leaf."],
      ["para", "The names in this tree are only text. The parser has not looked for a table called `orders` or a column called `price`, so Spark marks them **unresolved**: a leading quote on the card, and `UnresolvedRelation` for a table. Only a syntax error, such as a missing comma, stops a query here."],
      ["para", "Click a card to see the part of the SQL it came from."],
      ["note", "Real name", "This is the **Parsed Logical Plan**, the first section of `EXPLAIN EXTENDED`. It is a **logical** plan: it says what to compute, not how."],
    ],
    log: ["● Query card reaches the transcription desk", "● Parser reads the SQL text, line by line", "● Clauses become the nodes of a tree", `✓ Plan 1 written: ${PARSED} nodes, names unresolved`],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **analyzer** checks every name. It looks each table up in the catalog (on Databricks, **Unity Catalog**), reads its columns and their types, and ties every name in the query to a real column. That is why `price` becomes `price#5`: the number is the id the analyzer gives that column."],
      ["para", "Now the tree is **resolved**: no quotes are left, and every table ends in a relation with its real columns."],
      ["para", "Pick `prce` and run the query again. The analyzer finds no such column and stops: the driver raises the error, and no task has run."],
      ["note", "Real name", "A misspelled name raises an `AnalysisException`. The text shown is the real one, captured from Apache Spark: its error class is `UNRESOLVED_COLUMN.WITH_SUGGESTION`."],
    ],
    log: ["● Query card reaches the directory check", "● Analyzer looks up orders: 6 columns", "● Analyzer looks up customers: 3 columns", `✓ Plan 2 checked: ${ANALYZED} nodes, every name resolved`],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **optimizer** rewrites the logical plan into one that gives the same answer with less work. It uses **rules**: small recipes that each rewrite one pattern in the tree. Catalyst applies them in batches, repeating until the plan stops changing."],
      ["para", "Press `Run the rules`. The `Filter` moves from above the join down to the table it filters, `Project` cards appear so only the needed columns travel on, and the `SubqueryAlias` and `View` cards, which have done their job, drop out."],
      ["para", "You do not pick the rules: Catalyst does. The next lesson opens the rulebook."],
      ["note", "Real name", "This is the **Optimized Logical Plan**. It is still logical: it does not say yet how the join will run."],
    ],
    log: ["● Query card reaches the engineering room", "● Plan 2 on the bench, waiting for the rules", "● Rules fire: the tree is rewritten", `✓ Plan 3 re-engineered: ${ANALYZED} nodes became ${OPTIMIZED}`],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **physical planner** turns the logical plan into operators that can really run, and where Spark has a choice it picks. For the join it picked a **broadcast hash join**: `customers` is small, so a copy goes to every worker and `orders` stays where it is."],
      ["para", "The plan also gets an `Exchange`, a **shuffle**: the `GROUP BY` needs every row of one segment in one place, so the rows are redistributed first. When the plan runs, an `Exchange` is where it is cut into stages."],
      ["para", "Pick what to look at. The card under the room shows the real line Spark printed."],
      ["note", "Real name", "This is the **Physical Plan**, the last section of `EXPLAIN EXTENDED` and the only one plain `EXPLAIN` prints. Adaptive query execution was off for this capture; on Databricks it is on, so the plan starts with `AdaptiveSparkPlan` and can change while the query runs."],
    ],
    log: ["● Query card reaches the routing desk", `● Optimized plan in hand: ${OPTIMIZED} nodes`, "● Join strategy chosen: broadcast hash join", "● Shuffle added for the GROUP BY", `✓ Plan 4 chosen: ${PHYSICAL} operators`],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Running a plan by calling one operator after another for every row is slow. **Whole-stage code generation** avoids it: Spark generates one piece of Java for each stage, with all of the stage's operators fused into one loop."],
      ["para", "Press `Fuse the stage`. Three machines become one, and the real code Spark generated appears: one class holds the state of the aggregate, the join and the scan together. The `*(n)` numbers on the cards say which operators share a stage, and an `Exchange` ends a stage. Pick another stage to see its class."],
      ["para", "These `*(n)` numbers belong to code generation: they are not the stage numbers you see in the Spark UI."],
      ["note", "Real name", `**Whole-stage codegen** is on by default (\`spark.sql.codegen.wholeStage\`). The Java shown is real output from Apache Spark ${SPARK}. On Databricks, Photon runs many operators natively instead: that is lesson 04.04.`],
    ],
    log: ["● Query card reaches the machine shop", "● Three stages found in the physical plan", "● Stage 2 on three separate machines", "● Stage 2 fused into one machine", "✓ One generated loop per stage"],
  },
  7: {
    kind: "Inspect",
    blocks: [
      ["para", "`EXPLAIN EXTENDED` prints the four plans you just watched, one after the other. Read them from the top: parsed (quotes and `UnresolvedRelation`), analyzed (`#` ids), optimized (filters and projects moved), physical (operators, `Exchange`, `*(n)`)."],
      ["para", `Open EXPLAIN and pick a section: its room lights up in the office. Click a line to select it. The plan has ${PARSED}, ${ANALYZED}, ${OPTIMIZED} and ${PHYSICAL} operator lines.`],
      ["note", "Real name", "On Databricks, put `EXPLAIN EXTENDED` in front of a query in a notebook or the SQL editor, or call `df.explain(True)` in PySpark."],
    ],
    log: ["● Query finished planning · no task has run", "● EXPLAIN EXTENDED printed four sections"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Everything in this lesson happened on the driver, before any task started. Parsing, analysis, optimization, planning and code generation are usually quick and use no workers. Running the plan on the floor is where a cluster's time and money go."],
      ["para", "So read the plan before you tune the cluster: a typo fails at analysis for almost nothing, and a plan that reads too much or shuffles too much shows in `EXPLAIN` before it runs."],
      ["recap", "Drop each idea on the room it belongs to."],
      ["note", "Note", "Next: lesson 04.02 opens the optimizer and shows the rules that rewrite the plan."],
    ],
    log: ["● Recap: the query card is at the desk", "✓ Plan handed to the floor · 8 of 8 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Catalyst", "driver", "EXPLAIN EXTENDED"],
  2: ["Parser", "unresolved logical plan", "UnresolvedRelation"],
  3: ["Analyzer", "Unity Catalog", "AnalysisException", "UNRESOLVED_COLUMN"],
  4: ["Optimizer", "rule", "optimized logical plan"],
  5: ["physical plan", "BroadcastHashJoin", "Exchange", "spark.sql.autoBroadcastJoinThreshold"],
  6: ["whole-stage codegen", "*(n) stage", "spark.sql.codegen.wholeStage"],
  7: ["EXPLAIN EXTENDED", "Parsed Logical Plan", "Physical Plan"],
  8: ["Catalyst", "driver", "physical plan", "codegen"],
};

/** Step 5's one-line reason for each thing the learner can look at. */
export const LOOK_WHY: Record<"join" | "shuffle" | "scan", { title: string; why: string }> = {
  join: { title: "Join strategy", why: "customers is small (under the 10 MB broadcast limit), so a copy goes to every worker and orders is not moved." },
  shuffle: { title: "Shuffle", why: "The GROUP BY needs all rows of one segment together: 200 is the default number of shuffle partitions." },
  scan: { title: "Scan of orders", why: `The scan reads ${SCAN.read} of the table's ${SCAN.of} columns, and the filters are pushed into it.` },
};
