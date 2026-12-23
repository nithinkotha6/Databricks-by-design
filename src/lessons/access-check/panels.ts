import type { PanelSpec } from "../kit";
import { CHRIS, TABLE } from "./model";

/*
 * Lesson 05.02 · Anatomy of an Access Check: the teaching-panel copy (Depth 3: what it is, why it exists, how it works, the real artifacts, the
 * benefit, the migration relevance). Mirrors docs/learning-map.md (entry 05.02); the Synapse bridge card and the step-5 note are generated from
 * the learning map, not written here. Facts checked against the Azure Databricks pages on Unity Catalog privileges, cloud storage and external
 * locations, credential vending, compute access modes (standard, dedicated, Lakeguard, fine-grained access control on dedicated compute),
 * serverless limitations and the audit-log reference, the Temporary Table Credentials REST reference, and the Azure Storage page "Create a
 * user delegation SAS". Names, grants, counts and ids are illustrative (the shared estate); the countdown is modelled.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `You run \`SELECT * FROM ${TABLE}\`. Before one file is read, Unity Catalog asks two questions: **who** is asking, and **what** do they want to do. Unity Catalog is the security office of Azure Databricks. This lesson follows one request from its door to the storage account.`],
      ["para", "The data sits in ADLS. If every cluster held a key to that storage, no office could stop anyone, so the office keeps the keys and compute holds none. The query token waits at the door, carrying Chris Foster's card and one request: read this table."],
      ["para", "Send it in. It walks to the badge desk, and the desk is where the checks begin."],
      ["note", "Real name", "The security office is **Unity Catalog**, the governance layer that operates beneath every query in a workspace, enforcing access control when you query a table. The people, groups and tables in this lesson are illustrative."],
    ],
    log: [`● Query: SELECT * FROM ${TABLE}`, `● Token at the door: ${CHRIS.name}, request to read`, "✓ At the badge desk: identity first"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The desk's first question is **who**. Unity Catalog knows three kinds of identity: a **user** (a person, drawn as initials with no face), a **group** (a stack of cards) and a **service principal** (an identity for a job or an app, with a gear and no person behind it)."],
      ["para", "Grants are rarely given to one person. Chris belongs to `finance-analysts`, so the desk reads his card and his group: a grant to either one counts. Switch to the nightly job to see an identity that has no group at all."],
      ["para", "All three come from Microsoft Entra ID, the source of record. When a group's members change there, Azure Databricks follows, and so do the grants made to the group."],
      ["note", "Real name", "These are account-level users, groups and service principals of Azure Databricks, synced from Microsoft Entra ID (automatic identity management). A grant names a service principal by its application ID."],
    ],
    log: ["● Identity arrives at the desk", "● Desk reads the card and its groups", "✓ Grants can name: the user or any of its groups"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "The second question is **what may they do**. To read a table the token must pass three checks, drawn as three turnstile gates: **USE CATALOG** on the catalog, **USE SCHEMA** on the schema, and **SELECT** on the table."],
      ["para", "A grant on a parent counts for what is inside it. `finance-analysts` hold SELECT on the schema `contoso.gold`, so the third gate opens by inheritance (the dashed badge). Pick another person and watch the token stop at the first privilege that is missing."],
      ["para", "The first two privileges open doors but give no data. The third reads the table."],
      ["note", "Real name", "To read a table you need `SELECT` on it, `USE CATALOG` on its catalog and `USE SCHEMA` on its schema. `ALL PRIVILEGES` on a parent covers all three for what it holds. The row of gates is how this lesson draws the checks: all three are needed."],
    ],
    log: ["● Token at the entrance", "● Desk reads the card and its groups", "✓ Walk finished"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", `Chris's group holds USE CATALOG on \`contoso\` and SELECT on the table \`${TABLE}\` itself. Nobody ever granted USE SCHEMA on \`contoso.gold\`. (Illustrative grants.)`],
      ["predict", "SELECT on the table but no USE SCHEMA: what happens?", [
        "The read succeeds: SELECT on the table is all it takes",
        "It is denied: the token stops at the USE SCHEMA gate",
        "It succeeds, but returns no rows",
        "It succeeds, but only for rows added before the grant",
      ]],
      ["reveal", "Denied. SELECT lets you read a table, but reaching anything inside a schema also needs USE SCHEMA, and the usage privileges give no data themselves. The lamp turns crimson at the schema gate. Grant USE SCHEMA on `contoso.gold` and the same token passes all three."],
      ["note", "Real name", "USE CATALOG and USE SCHEMA are *usage* privileges: they let you into the catalog or the schema and grant no access to data on their own. SELECT, on the table or inherited from its schema, is what reads it."],
    ],
    log: ["● Grants: USE CATALOG, SELECT on the table, no USE SCHEMA", "● USE CATALOG: the first gate opens", "✕ USE SCHEMA missing: the schema gate stays shut"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "The token passed, but the query still needs the files, and compute holds no key to storage. So the office uses the **access connector** (the key-box) and its **storage credential** (a key tag) to get a **short-lived** credential from Azure, and hands the compute an **escort pass** for this table's folder only."],
      ["para", "The pass is an Azure **user delegation SAS**: a query string that storage checks on every request. It names the folder it opens, what it allows (read, or read and write) and when it ends. Open the credential and read its parts. Minting a pass is also written to `system.access.audit`: who asked for which table, and when."],
      ["para", "The ring on the pass counts down. The countdown is modelled: the REST reference gives only an expiry time, so this scene shows no length."],
      ["note", "Real name", "The call is **Temporary Table Credentials**: its request carries `operation` (`READ` or `READ_WRITE`) and its response `azure_user_delegation_sas`, `expiration_time` and `url`. That API is documented for external engines and needs `EXTERNAL USE SCHEMA`; how Databricks compute gets its own credential is not documented in the same detail, and this scene draws it with the same shape."],
    ],
    log: ["● Three gates open: the request is cleared", "● Key tag taken from the key-box (storage credential)", "✓ Pass issued: one table folder, read only", `● Audit row: generateTemporaryTableCredential`, "● Pass handed to the compute"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "The executors carry the pass to storage. Azure Storage checks it on every request: the folder, the permission and the clock. Executors that read the table's own files get in."],
      ["para", "Try the two ways it fails. Ask for a neighbouring folder and storage refuses: the pass opens one path, not the lot. Let the ring run out and the pass opens nothing; to read more, compute must ask for a new pass."],
      ["para", "No executor ever held the account key. What it held was one pass, for one folder, for a short while."],
      ["note", "Real name", "A user delegation SAS is signed with Microsoft Entra credentials instead of the storage account key. Azure honours a request only within the SAS's folder, permissions and expiry."],
    ],
    log: ["● Executors leave the compute pad with the pass", "● Executors reach the table's folder", "✓ Files read: only what the pass opens"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", "Now go round the office. A notebook cell on the same compute reads the table's raw storage path: `spark.read.load('abfss://uc-managed@contosolake…')`. It carries no pass, so nothing opens. (The path is illustrative.)"],
      ["para", "Compute holds no standing storage keys, and Azure Databricks does not support direct storage access to a managed table. Switch to the table name and the same notebook gets through, because the office issues its pass."],
      ["para", "That is the design working: the only way to the data is through the catalog, so every read is checked in one place."],
      ["note", "Real name", "Databricks states it plainly: direct storage access is not supported for Unity Catalog managed tables. Path-based access to files goes through an external location and its `READ FILES` privilege, or a volume (lesson 05.04)."],
    ],
    log: ["● Notebook reads the raw abfss:// path", "✕ No pass: the path check refuses", "● Same notebook by table name: the office issues a pass", "✓ Table name: the read goes through"],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "The office decides the same way whichever compute asks. The **access mode** only changes where the data-level rules run when a table has a row filter or a column mask: they must run where user code cannot reach the unfiltered data."],
      ["para", "**Standard** and **serverless** compute isolate each user's code from the engine, so they apply the filter themselves. **Dedicated** compute shares the engine with user code, so for a filtered table it hands the query to serverless compute to filter. A plain table is read on the dedicated compute itself."],
      ["para", "Switch the mode and the table to see where the screen stands. Row filters are the subject of lesson 05.05."],
      ["note", "Real name", "Access mode is set when compute is created (`data_security_mode`); Auto picks Standard unless an ML runtime, a GPU or a runtime below 14.3 is chosen. The isolation is called Lakeguard. Filtering on dedicated compute needs Databricks Runtime 15.4 LTS or above and a serverless-enabled workspace."],
    ],
    log: ["● Query reaches the compute", "● Office clears it: the same check in every mode", "✓ Data returned"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "One request, start to finish: the desk read the identity (user, group or service principal, from Microsoft Entra ID); three gates checked USE CATALOG, USE SCHEMA and SELECT; the key stayed in the box; compute got a pass for one folder that runs out; a raw path got nothing."],
      ["para", "Governance lives in the catalog, not the cluster. When you migrate a workload, move each access rule it relies on into a grant on a catalog object, give it to a Microsoft Entra ID group, and keep storage keys out of people's and compute's hands."],
      ["recap", "Drop each term on the object it names."],
      ["note", "Note", "Next: privileges, ownership and inheritance (lesson 05.03)."],
    ],
    log: ["● Recap: identity, privileges, pass", "✓ The catalog decides · 9 of 9 steps"],
  },
};

/** Shown under the Predict card once the answer is locked. */
export const STEP4_AFTER = "Watch the token walk: the first gate opens, the second does not. Grant USE SCHEMA with the control and run it again.";

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Unity Catalog", "securable", "SELECT", "Microsoft Entra ID"],
  2: ["user", "group", "service principal", "application ID", "Microsoft Entra ID"],
  3: ["USE CATALOG", "USE SCHEMA", "SELECT", "privilege inheritance"],
  4: ["USE SCHEMA", "SELECT", "usage privilege"],
  5: ["access connector", "storage credential", "credential vending", "user delegation SAS", "system.access.audit"],
  6: ["executor", "user delegation SAS", "sr", "se"],
  7: ["abfss://", "managed table", "external location", "READ FILES"],
  8: ["access mode", "Lakeguard", "dedicated compute", "serverless compute", "row filter"],
  9: ["Unity Catalog", "storage credential", "access connector", "credential vending"],
};
