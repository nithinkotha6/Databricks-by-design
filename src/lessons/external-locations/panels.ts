import type { PanelSpec } from "../kit";
import { ACCOUNT, CONNECTOR, CREDENTIAL, EXTERNAL_TABLE, LANDING, LEGACY, MANAGED_TABLE, VOLUME, VOLUME_PATH } from "./model";

/*
 * Lesson 05.04 · External Locations & Volumes: the teaching-panel copy. Depth 2: define and explain. Names, paths and the account are
 * illustrative (the shared estate). The facts come from the Azure Databricks docs: storage credentials and access connectors (managed
 * identity, the Storage Blob Data Contributor role), external locations and their privileges, managed and external tables and volumes,
 * DROP TABLE and UNDROP (7-day default recovery period, configurable to 0 hours or 7 to 30 days in Public Preview, asynchronous purge),
 * and /Volumes paths. Steps with a what-if build their factory log from what the learner ran, so the `log` lines here are the default
 * story. The Synapse note and the Bridge card are generated from the learning map, not written here.
 */
const MANAGED = MANAGED_TABLE.full;
const EXTERNAL = EXTERNAL_TABLE.full;

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", `Every table is a folder of data files in cloud storage. On Azure that storage is an **ADLS Gen2** account, and each container is a fenced lot in the yard. Here the account is \`${ACCOUNT}\` (an illustrative name) with three lots.`],
      ["para", "Unity Catalog does not hold your data. It holds the name, the list of who may use it, and where the files are. Pick an object and a lookup walks to its lot."],
      ["para", "There are three answers. A **managed table** lives in the lot Unity Catalog manages, and it picks the path. An **external table** points at a folder you chose, and you still own the files. A **volume** is a governed folder for files that are not a table."],
      ["note", "Real name", `\`DESCRIBE EXTENDED ${MANAGED}\` shows the table's type and its location. A location is a cloud path such as \`abfss://<container>@<account>.dfs.core.windows.net/<path>\`.`],
    ],
    log: ["● Yard: 1 storage account, 3 lots (illustrative)", "● Lookup leaves the security office", "✓ Files found"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "Unity Catalog needs a key to open your storage. The key is an Azure **managed identity**, so there is no secret to keep or rotate. It lives in an **access connector**, an Azure resource that hangs in the key box on the office wall."],
      ["para", `Two more pieces make it work. In Azure, you give the managed identity a **role** on the storage account: \`${CONNECTOR.role}\` for read and write access. In Unity Catalog, you create a **storage credential** that wraps the access connector. Turn each one on and watch the key.`],
      ["para", "Without the role, the key opens nothing. Without the credential, Unity Catalog has no key to use. The credential still names no folder: that is the next step."],
      ["note", "Real name", `The Azure resource is **Access Connector for Azure Databricks** (\`${CONNECTOR.resourceType}\`). It has a system-assigned managed identity by default, or user-assigned ones. Create it in the storage account's region. A narrower option: \`Storage Blob Delegator\` on the account plus \`Storage Blob Data Contributor\` on one container.`],
    ],
    log: [`● Access connector ${CONNECTOR.name} exists (illustrative name)`, `● Role ${CONNECTOR.role} on the storage account`, `● Storage credential ${CREDENTIAL.name} wraps the connector`, "✓ Unity Catalog holds a key that opens the account"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", `An **external location** pairs one storage credential with one path. \`${LANDING.name}\` is the credential \`${CREDENTIAL.name}\` plus the \`${LANDING.container}\` container, where files from the sources, such as Qlik Replicate, arrive before ingestion. Several locations can share one credential: \`${LEGACY.name}\` uses the same one.`],
      ["para", "The location has its own grants, apart from any table. A new location is locked: nobody uses it until someone grants a privilege on it. `READ FILES` lets a group read files at the path. `CREATE EXTERNAL TABLE` lets it create external tables there, along with the usual rights on the schema."],
      ["para", "Pick a group and an action, and try. Then grant the privilege on the location to the group and try again."],
      ["note", "Real name", `\`GRANT READ FILES ON EXTERNAL LOCATION ${LANDING.name} TO <group>\`. A location also has \`WRITE FILES\` (it needs \`READ FILES\` too), \`CREATE EXTERNAL VOLUME\` and \`CREATE MANAGED STORAGE\`. Who may create locations is a grant on the credential: \`CREATE EXTERNAL LOCATION\`.`],
    ],
    log: [`● ${LANDING.name}: ${CREDENTIAL.name} + ${LANDING.url}`, "▲ Locked: no grants yet", "● Grant on the location", "✓ Allowed"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "Create a table with no `LOCATION` and you get a **managed table**. Unity Catalog picks where its files go, inside the managed storage of the schema, the catalog or the metastore. You never type a path."],
      ["para", "It also runs the lifecycle: reads, writes, file layout and clean-up. **Predictive optimization**, on by default for managed tables, tidies the layout, for example by compacting small files. Run it with optimization on, then off, and compare the files."],
      ["para", "Managed tables are the default, and the type Databricks recommends. Always use the table name. A path into the managed lot bypasses Unity Catalog, and it is not supported."],
      ["note", "Real name", `\`CREATE TABLE ${MANAGED} (...)\` with no \`LOCATION\` is managed. A catalog or schema can set where its managed files go with \`MANAGED LOCATION\`; the lowest level that sets one wins. The path is made of hashed folders under \`__unitystorage\`.`],
    ],
    log: [`● CREATE TABLE ${MANAGED}: no LOCATION`, "● Unity Catalog picks the path", "● Four small files arrive", "✓ Files tidied by predictive optimization"],
  },
  5: {
    kind: "Mechanism",
    blocks: [
      ["para", "An **external table** points at a path you choose with `LOCATION`. The path must sit under an external location you may use. Unity Catalog still governs who can query the table, but you own the files: where they are, how they are laid out, and when they are deleted."],
      ["para", `That suits data that already exists, such as \`shipments_raw\` on the \`${LEGACY.container}\` lake, and data that other tools must read or write directly. Register the table in place: the files do not move.`],
      ["para", "Nobody tidies the folder for you. And when another tool writes to it directly, Unity Catalog's privileges are not checked: that access is at the storage level."],
      ["note", "Watch for", `\`CREATE TABLE ${EXTERNAL} ... LOCATION 'abfss://...'\` needs \`CREATE EXTERNAL TABLE\` on the location, plus \`USE CATALOG\`, \`USE SCHEMA\` and \`CREATE TABLE\` on the schema. External tables can use Delta, Parquet, CSV, JSON, Avro, ORC or text files.`],
    ],
    log: [`● CREATE TABLE ${EXTERNAL} LOCATION '...'`, "● The files stay where they are", "● Another tool writes a file", "▲ Not checked by Unity Catalog"],
  },
  6: {
    kind: "Predict",
    blocks: [
      ["para", `Two tables are about to be dropped: the managed \`${MANAGED}\` and the external \`${EXTERNAL}\`. Think about their files before you run it.`],
      [
        "predict",
        "You run DROP TABLE on both tables. What happens to the files in storage?",
        [
          "Both sets of files are deleted at once.",
          "Managed: Unity Catalog keeps the files for a recovery period, then deletes them. External: the files stay where they are.",
          "Neither: DROP TABLE never touches files.",
          "Managed files stay. External files are deleted, because you own them.",
        ],
      ],
      [
        "reveal",
        "Option 2. For a managed table, Unity Catalog keeps the data files during a recovery period (7 days by default), then a purge deletes them. For an external table, Unity Catalog removes only the registration. The files stay in your storage until you delete them.",
      ],
      ["note", "Watch for", "Managed files are not deleted at the moment of the drop. That is what makes the next step possible."],
    ],
    log: ["● Both tables are live", "● DROP TABLE runs on both", "✓ Managed: files held for the recovery period", "✓ External: files stay in place"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", `Someone drops \`${MANAGED}\` by mistake. The managed files are not deleted at once. Unity Catalog holds them for a **recovery period**, 7 days by default, so \`UNDROP TABLE\` can bring the table back. When the period ends, the table can no longer be recovered, and a purge deletes the files.`],
      ["para", "Drop the external table instead and its files are never touched. They stay in storage with no table pointing at them: **orphaned**. Nobody deletes them for you, so they keep costing storage. (The docs say `UNDROP` also restores an external table's registration within the period.)"],
      ["para", "Pick what to drop, set the recovery period, move the days forward, then try `UNDROP`."],
      ["note", "Watch for", "`UNDROP` restores the table's metadata and privileges, but not its primary and foreign key constraints. The period is set with `ALTER CATALOG ... RETAIN DROPPED TO 30 DAYS` (Public Preview): 0 hours turns recovery off, otherwise 7 to 30 days. The purge runs after the period and can take up to about 23 more days."],
    ],
    log: [`● DROP TABLE ${MANAGED}`, "● Sign down, files held", "● UNDROP TABLE", "✓ Table restored"],
  },
  8: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **volume** governs files that are not a table: JSON and CSV drops, images, PDFs, libraries. It is the third level of the namespace, `catalog.schema.volume`. Its files are reached by a path: `/Volumes/catalog/schema/volume/path`."],
      ["para", `Like tables, volumes are **managed** (Unity Catalog stores the files, and keeps them for 7 days after a drop) or **external** (registered on an existing path under an external location, and the files stay when you drop it). \`${VOLUME.full}\` is an external volume on the landing lot. Each locker door is a folder.`],
      ["para", "Access is checked on the volume: `READ VOLUME` to read and `WRITE VOLUME` to write. Pick a folder and a group, and read a file."],
      ["note", "Real name", `\`${VOLUME_PATH}/orders/\` is a path inside the volume. Databricks recommends volumes for governing file access. An external volume's files can also be reached with a cloud URI, but reads and writes made that way are not checked by Unity Catalog.`],
    ],
    log: [`● Volume ${VOLUME.full} (external)`, "● Reader walks to the locker", "● READ VOLUME checked at the gate", "✓ File read"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Default to **managed tables**. Unity Catalog picks the path, tidies the files, and keeps dropped data for a recovery period (7 days by default), so a mistake can be undone."],
      ["para", "Use an **external location** when something else must own the files: a landing zone where files arrive before ingestion (in the Contoso estate, from Qlik Replicate), data you register in place, or a folder other tools write to directly. The chain is always the same: an access connector's managed identity, a storage credential, an external location, and grants on the location."],
      ["recap", "Drop each term onto the object it names."],
      ["note", "Tip", "Grant `READ FILES` or `CREATE EXTERNAL TABLE` on a location only to the people who need to create external tables, external volumes or managed storage there. Govern file access with volumes."],
    ],
    log: ["● Recap: key box, key tag, padlock sign, lots, lockers", "✓ Managed by default; external where something else owns the files · 9 of 9 steps"],
  },
};

/** The real names shown as chips in Technical View, per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["ADLS Gen2", "abfss://", "DESCRIBE EXTENDED", "managed storage location"],
  2: ["Access Connector for Azure Databricks", "managed identity", "Storage Blob Data Contributor", "storage credential"],
  3: ["external location", "READ FILES", "CREATE EXTERNAL TABLE", "GRANT ... ON EXTERNAL LOCATION"],
  4: ["managed table", "MANAGED LOCATION", "predictive optimization", "__unitystorage"],
  5: ["external table", "LOCATION", "CREATE EXTERNAL TABLE", "path-based access"],
  6: ["DROP TABLE", "managed table", "external table"],
  7: ["UNDROP TABLE", "SHOW TABLES DROPPED", "RETAIN DROPPED TO", "recovery period"],
  8: ["volume", "/Volumes/catalog/schema/volume/path", "READ VOLUME", "WRITE VOLUME"],
  9: ["access connector", "storage credential", "external location", "managed table", "external table", "volume"],
};

/** Step 6, after the answer is locked in. */
export const STEP6_AFTER = "Both signs came down. Only the managed files were put on a clock: the external files never moved.";
