import type { PanelSpec } from "../kit";
import { ORPHANED_TABLE_COUNT } from "../security-office";
import { ANALYSTS } from "./model";

const ORPHANED = ORPHANED_TABLE_COUNT;

/*
 * Lesson 05.03 · Privileges, Ownership & Inheritance: the teaching-panel copy. Mirrors docs/learning-map.md (entry 05.03).
 * Privilege names, inheritance, ownership and the MANAGE privilege are from the Azure Databricks docs (Unity Catalog permissions
 * model concepts, privileges reference, Manage privileges). The grants, the row counts and the 400 tables are an illustrative scenario.
 * The Synapse note (step 5) and the Bridge card are generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Unity Catalog answers one question for every request: may this principal do this to that object? Three words cover it."],
      ["para", "A **securable** is an object you can protect. Here the catalog is the building, a schema is a floor and a table is a room. A **principal** is who asks: a person, a group of people, or a service principal that runs a job. A **privilege** is a permission, such as `SELECT` to read a table."],
      ["para", "A **grant** joins the three: this principal holds this privilege on this securable. Pick each kind on the board to see it."],
      ["note", "Real name", "Securables are catalogs, schemas, tables, views, volumes, functions and models. Principals are users, groups and service principals, usually synced from Microsoft Entra ID."],
    ],
    log: ["● Catalog contoso: four schema floors, a room for each object", "● Principals: a person, a group, a service principal", "● One grant: finance-analysts holds SELECT on contoso.silver", "✓ Securable + principal + privilege = a grant"],
  },
  2: {
    kind: "Mechanism",
    blocks: [
      ["para", "A grant on a **container** flows down to everything inside it. Catalogs and schemas are containers. Tables and views are not."],
      ["para", "Grant `SELECT` on the catalog and every table and view in it gets an outlined badge: it is covered without a grant of its own. Add a table afterwards and it is covered at once. A grant reaches current and future objects alike."],
      ["para", "Start with one table. Widen the grant to the schema, then to the catalog, and add a table after each change."],
      ["note", "Real name", "**Privilege inheritance.** `SELECT` applies to tables and views. Volumes use `READ VOLUME`, and functions and models use `EXECUTE`, so a `SELECT` grant leaves them out."],
    ],
    log: ["● finance-analysts holds the usage privileges on contoso and contoso.silver", "● SELECT granted: the badge floods down the building", "● A new table lands in silver"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "finance-analysts holds `SELECT` on the silver schema. Press **Send Maya in**: she is stopped at a door."],
      ["para", "Reading a table needs three privileges: `USE CATALOG` on its catalog, `USE SCHEMA` on its schema, and `SELECT` on the table itself. The two `USE` privileges are doors. They open the way but give no data. `SELECT` is the key to the room."],
      ["para", "Turn the doors on one at a time, and send her in again."],
      ["note", "Real name", "`USE CATALOG` and `USE SCHEMA` are **usage privileges**. Granted on a catalog, they cover every schema in it."],
    ],
    log: ["● finance-analysts holds SELECT on contoso.silver", "● Maya walks to the USE CATALOG door", "● Maya walks to the USE SCHEMA door", "● Maya walks to contoso.silver.orders"],
  },
  4: {
    kind: "Predict",
    blocks: [
      ["para", "The finance-analysts group holds `SELECT` on the whole catalog `contoso`, and has both doors. You now revoke `SELECT` on the table `contoso.silver.orders` from finance-analysts. Before you watch Maya try the table, decide what happens."],
      [
        "predict",
        "Can Maya, a member of finance-analysts, still read contoso.silver.orders?",
        [
          "No. Revoking on the table overrides the catalog grant.",
          "No. The group loses SELECT on the whole catalog.",
          "Yes. The grant on the catalog still covers the table.",
          "It depends on which grant was made first.",
        ],
      ],
      [
        "reveal",
        "Yes. A `REVOKE` removes only a grant made on that same object. The grant on the catalog is a separate one, and it still covers the table. Unity Catalog has no `DENY` for `SELECT` that could cut an exception out of an inherited grant. To close one table, revoke where the grant was made, or keep the table in a schema the group cannot use.",
      ],
      ["note", "Watch for", "Revoke undoes a grant. It does not say no. A revoke on the table removes only what was granted on the table."],
    ],
    log: ["● The group holds SELECT on contoso, USE CATALOG and USE SCHEMA", "● REVOKE SELECT on the table: stamped", "● Maya walks to the table", "✓ Maya reads contoso.silver.orders"],
  },
  5: {
    kind: "Trade-off",
    blocks: [
      ["para", "Grants only add access. There is no `DENY` to cut an exception out of a wide grant, so you design from the top: keep data with the same audience in the same schema, and grant that schema to a group."],
      ["para", `Compare the designs. A grant to each person on each table needs one row for every pair. A group on a schema needs three rows (\`USE CATALOG\`, \`USE SCHEMA\`, \`SELECT\`), however many tables the schema holds or people join.`],
      ["para", "The catalog costs the same three rows but reaches every schema, including `contoso.hr.employees`. The widest level is not the best one: pick the highest level whose contents all suit the audience."],
      ["note", "Note", `Row counts are modelled, and the table counts and the ${ANALYSTS} analysts are illustrative. A Beta ABAC DENY policy exists, but it can deny only \`MANAGE ACCESS CONTROL\`, not \`SELECT\`.`],
    ],
    log: ["● Design: grants to each person, on each table", "● One group and one schema: three rows", "▲ The catalog reaches contoso.hr.employees too"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "Every object has one **owner**: the principal that created it, until someone transfers it. The owner can do everything with the object: read and change it, grant and revoke access, transfer ownership and drop it."],
      ["para", "Choose who acts and what they try. Maya holds `SELECT` only, so each door stays shut for her. The owner's deed opens all three."],
      ["para", "Ownership does not flow down: owning the catalog does not make you the owner of its tables, although you can manage them. The `MANAGE` privilege lets other principals grant, transfer and drop without owning the object."],
      ["note", "Real name", "The owner can be a user, a group or a service principal. `DESCRIBE … EXTENDED` shows it and `ALTER … OWNER TO` transfers it."],
    ],
    log: ["● contoso.silver.orders is owned by raj.patel", "● An action arrives at the door", "✓ The owner's deed opens it", "✕ Without ownership, the door stays shut"],
  },
  7: {
    kind: "Break it",
    blocks: [
      ["para", `In this estate Raj Patel created everything. He owns the catalog, every schema and every table: ${ORPHANED} tables in this scenario (illustrative).`],
      ["para", "Switch **Raj has left** on. His account goes, but the deeds still carry his name. A grant can be made only by an owner, the owner of the catalog or schema above, someone with `MANAGE`, or a metastore admin. In this scenario Raj was all of those."],
      ["para", "Watch Maya's request stop at the door. Access already granted keeps working. What stops is every change: no new grants, no alterations and no drops, until an admin steps in."],
      ["note", "Watch for", "A person is the weakest owner. People change jobs and leave, and the objects they own should not depend on them."],
    ],
    log: ["● Maya asks for SELECT on contoso.gold.revenue", "● raj.patel answers: granted", "● raj.patel leaves the company", "✕ The request stops: nobody on the team can grant"],
  },
  8: {
    kind: "Fix it",
    blocks: [
      ["para", "Make ownership outlive any person. Give objects to a **group**, so members can come and go, or to a **service principal**, the identity that runs your pipelines. Grant access to groups too."],
      ["para", `Raj has gone, so a metastore admin does the transfer. Ownership does not flow down, so each of the ${ORPHANED} tables needs its own \`ALTER … OWNER TO\`, usually from a script. Pick the owner and how analysts get access, then press **Test: someone leaves**.`],
      ["note", "Real name", "An `ALTER TABLE … OWNER TO` statement transfers one table. For materialized views and streaming tables made by a Lakeflow pipeline, change the pipeline's run-as identity instead."],
    ],
    log: ["● Raj has gone: the deeds carry a name nobody answers to", "● Ownership moved to the new owner", "● A person leaves", "✓ Requests are still answered"],
  },
  9: {
    kind: "Recap",
    blocks: [
      ["para", "Three habits keep grants simple. **Grant to groups**: people join and leave and no grant changes. Grant at the **highest sensible level**: a schema whose tables share one audience, plus the two doors. Keep **least privilege**: give only what the job needs, because nothing can be denied afterwards."],
      ["para", "Own objects with groups or service principals, never with one person."],
      ["recap", "Drop each idea on the part of the board it describes."],
      ["note", "Note", "A group that may read a table but not every row or column needs a row filter or a column mask: lesson 05.05."],
    ],
    log: ["● Recap: one board, five ideas", "✓ Grants are simple · 9 of 9 steps"],
  },
};

/** Step 4's closing paragraph: it appears after the learner locks in an answer. */
export const STEP4_AFTER = "Try the what-ifs: grant on the table as well, or revoke on the catalog, and watch which rooms keep a badge.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["securable", "principal", "privilege", "grant"],
  2: ["privilege inheritance", "SELECT", "container object", "future objects"],
  3: ["USE CATALOG", "USE SCHEMA", "usage privileges"],
  4: ["REVOKE", "inherited privilege", "no DENY for SELECT"],
  5: ["GRANT", "no DENY", "Microsoft Entra ID group", "SHOW GRANTS"],
  6: ["owner", "MANAGE", "ALTER … OWNER TO", "DESCRIBE … EXTENDED"],
  7: ["ownership", "metastore admin", "MANAGE"],
  8: ["ALTER … OWNER TO", "group owner", "service principal", "run-as"],
  9: ["group", "inheritance", "least privilege", "owner"],
};
