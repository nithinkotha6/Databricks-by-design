import type { PanelSpec } from "../kit";

/*
 * Lesson 05.01 · Metastore and the three-level namespace: the teaching-panel copy (Depth 2). Mirrors docs/learning-map.md (entry 05.01).
 * The Synapse bridge card and the step 3 Synapse note are generated from the learning map, not written here. Facts checked against
 * "What is Unity Catalog?", "Unity Catalog securable objects reference", "Workspace-catalog binding", "Work with the legacy Hive metastore
 * alongside Unity Catalog", "Connect to external databases and catalogs", "Run federated queries on Microsoft SQL Server" and the
 * INFORMATION_SCHEMA reference (learn.microsoft.com/azure/databricks). Every name in the scenes (the metastore, workspaces, tables, the
 * SQL Server source) is illustrative, from the course's Contoso estate.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "A **registry** is the list of names a workspace can query: which tables exist and where their files are. Before Unity Catalog, each workspace kept its own. Prod had one registry and dev had another. A table in one was not in the other, even when the names matched."],
      ["para", "That caused three problems. The same name could mean two different tables. A join between the two offices failed, because the data was only reachable where it had been registered. And access rules pointed at each workspace's own local users and groups, so every office kept its own. Run it: the asking office finds `silver.orders` in its own registry, but not in the other's."],
      ["para", "Then one **metastore** takes over. It is a single directory held at the account level, not inside any workspace. Both offices ask it, and one name leads to one table. The tables in the two registries are **illustrative**."],
      ["note", "Real name", "The old per-workspace registry is the legacy **Hive metastore**. It still shows up beside Unity Catalog as a catalog called `hive_metastore`. Unity Catalog's metastore is an account-level object; the Hive metastore is workspace-level."],
    ],
    log: ["● Two offices, each with its own registry", "● The asking office finds `silver.orders` in its own registry", "▲ The other office's registry is out of sight", "✓ One metastore: both offices ask the same directory"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "The **metastore** is the top of the directory. It holds every catalog and the objects under them, and the objects that govern storage and outside connections. One metastore covers one cloud region, and an organization needs one for each region it works in."],
      ["para", "Workspaces **attach** to it, like satellite offices wired to one directory. Several workspaces in the same region can attach to the same metastore. A grant made on the metastore's objects applies in every attached workspace, so one rule covers prod and dev."],
      ["para", "Ask from both offices: each gets the same answer for `contoso.silver.orders`. Switch the dev office to Not attached and run it again: its question never reaches the directory. The metastore's name and region here are **illustrative**."],
      ["note", "Real name", "The directory board is the **metastore**. Attaching a workspace to it is also called assigning the workspace to the metastore."],
    ],
    log: [],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Every governed object has a three-part name: `catalog.schema.object`. The catalog is a **building**, the schema is a **floor** in it, and the object is a **room** on that floor. `contoso.silver.orders` is the room `orders` on the floor `silver` of the building `contoso`."],
      ["para", "Rooms are not only tables. A **view** is a saved query. A **volume** holds files that are not tables. A **function** is reusable logic. A **model** is a registered AI model. They share the same name pattern, and you can grant access on each of them."],
      ["para", "Your turn: resolve `contoso.silver.orders`. Pick the building, then the floor, then the room, from the control panel or by clicking the map. A wrong pick tells you what you chose and what the name says."],
      ["note", "Real name", "This is the **three-level namespace**. Catalogs, schemas, tables, views, volumes, functions and models are **securable objects**: privileges can be granted on each of them."],
    ],
    log: ["● Building, floor, room: catalog, schema, object", "▲ Pick the building, then the floor, then the room", "✓ `contoso.silver.orders` resolved"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "By default, every catalog is open to every workspace attached to the metastore. A **workspace-catalog binding** overrides that: the catalog is then open only to the workspaces you list. This is how environments stay apart: `contoso` bound to prod, `contoso_dev` bound to dev."],
      ["para", "An unbound workspace is turned away, even for a user who holds `SELECT` on the table. The catalog also drops out of that workspace's catalog lists, and its building shows faded with a dashed outline."],
      ["para", "Try it. Look from the dev office: `contoso` is shut. Set `contoso` to Open and watch the door open. Set it back to Bound: prod to bind it again. Which catalogs are bound here is illustrative."],
      ["note", "Real name", "A catalog's **isolation mode** is `OPEN` (the default) or `ISOLATED` with a list of workspaces. A binding can also be read-only. The catalog owner, a metastore admin, or a user with `MANAGE` sets it."],
    ],
    log: [],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "Not all data lives in Databricks. A **foreign catalog** mirrors a database that lives elsewhere, here a SQL Server database, into the directory. Its schemas and tables get three-part names like any other catalog, so you grant on them and query them the same way."],
      ["para", "Two objects make it work: a **connection** (where the database is and how to sign in) and a foreign catalog built on it. A query is not copied in. It is **pushed down** to the database: the source runs part of it and Databricks runs the rest. The data stays in the source, and access is read-only."],
      ["para", "The compute needs a network path to the database. Switch the connection to Down and run it again: the query cannot get through. The database, its host and its tables are **illustrative**."],
      ["note", "Real name", "This is **Lakehouse Federation**, in its query federation form. You run `CREATE CONNECTION` and then `CREATE FOREIGN CATALOG`. Supported sources include SQL Server, Azure SQL Database and Azure SQL Managed Instance."],
    ],
    log: [],
  },
  6: {
    kind: "Inspect",
    blocks: [
      ["para", "The directory is not only a picture: you can query it. In the `system` catalog, `system.information_schema` describes every catalog in the metastore. Each catalog also has its own `information_schema` that describes only that catalog. Its views include `catalogs`, `schemata` and `tables`."],
      ["para", "You only see what you may see. Results are filtered by your Unity Catalog privileges, and `catalogs` lists only the catalogs bound to the workspace you ask from. Switch the office and watch which buildings answer. Click a row to light its building, floor or room."],
      ["para", "The column names come from the Azure Databricks docs. The rows are **placeholders** built from this course's illustrative estate, not captured output."],
      ["note", "Real name", "`INFORMATION_SCHEMA` is the SQL-standard way to read metadata. You need no separate `SELECT` grant: access follows your privileges on the objects. In `tables`, the `table_type` column says `MANAGED`, `EXTERNAL`, `VIEW` or `FOREIGN`."],
    ],
    log: [],
  },
  7: {
    kind: "Recap",
    blocks: [
      ["para", "One regional metastore holds the directory. Every workspace in the region attaches to it, so `contoso.silver.orders` means the same table in every office. A name has three levels: catalog (a building), schema (a floor) and object (a room)."],
      ["para", "Bindings decide which offices can reach which buildings. A foreign catalog brings an outside database into the same directory. And `information_schema` lets you query the directory itself."],
      ["recap", "Drop each idea on the part of the campus it describes."],
      ["note", "Note", "Next: lesson 05.02 follows one query through the access check: identity, privileges, and the short-lived credential Unity Catalog hands to compute."],
    ],
    log: ["● Recap: the directory, the three-level name, bindings, federation", "✓ `catalog.schema.object`, everywhere · 7 of 7 steps"],
  },
};

/** The Technical View chips per step: the real names in the scene. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["hive_metastore", "workspace-level registry", "Unity Catalog metastore"],
  2: ["metastore", "one per region", "attached workspace"],
  3: ["catalog.schema.object", "securable object", "view", "volume", "function", "registered model"],
  4: ["workspace-catalog binding", "isolation mode", "OPEN · ISOLATED"],
  5: ["Lakehouse Federation", "connection", "foreign catalog", "query pushdown"],
  6: ["system.information_schema", "information_schema", "catalogs", "schemata", "tables"],
  7: ["metastore", "catalog.schema.object", "workspace-catalog binding", "foreign catalog", "information_schema"],
};
