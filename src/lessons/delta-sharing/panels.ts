import type { PanelSpec } from "../kit";

/*
 * Lesson 13.03 · Data Mesh & Delta Sharing: the teaching-panel copy. Mirrors docs/learning-map.md (entry 13.03). Facts are from the Azure Databricks docs (what is
 * OpenSharing, create shares, create recipients, grant access, the cost FAQ, monitor and manage egress costs, audit logs, Unity Catalog best practices). The
 * pre-signed URL countdown, the table's files, the partners, the domains and every cost-free number are illustrative or modelled. The Synapse Bridge card is
 * generated from the learning map, not written here.
 */

export const PANELS: Record<number, PanelSpec> = {
  1: {
    kind: "Setup",
    blocks: [
      ["para", "Your lakehouse holds data other people want. Some of them are other teams in your company: sales, finance, supply chain. Some are partners outside it. They all need to read it, and none of them should get a stale copy or a key to your storage."],
      ["para", "The campus has two sides. Contoso is the **provider**: its data sits in its own storage yard, behind a security office. A partner truck is the **recipient**. Watch it drive to the pickup window, then look at the three domain buildings, which publish their own data."],
      ["note", "Real name", "**Delta Sharing** is Databricks' open protocol for sharing live data with other teams and companies. The Azure Databricks docs now also call the feature OpenSharing; this course keeps the name Delta Sharing. The yard is Contoso's storage account `contosolake`. Partner and domain names are illustrative."],
    ],
    log: ["● The provider's data sits in its own yard", "● A partner truck leaves its campus", "✓ The truck reaches the pickup window", "● Three domains keep their own data"],
  },
  2: {
    kind: "Break it",
    blocks: [
      ["para", "The usual way to hand data to another team is an **export**: a nightly job writes a file or a table copy and sends it. Contoso's runs at 02:00 (illustrative). Every consumer gets its own copy."],
      ["para", "Then the day goes on. New orders land in the yard, but the copies stay as they were at 02:00: the later you look, the older they are. Every extra consumer is one more copy to store and keep in step, and once a copy has left, nothing follows where it went or who reads it. That is no lineage."],
      ["para", "Move the time of day and the number of consumers, then switch to a live share."],
      ["note", "Watch for", "Nothing fails. A stale copy looks exactly like a fresh one, so people read yesterday's numbers without knowing."],
    ],
    log: ["● 02:00: the nightly export loads the truck", "● The copies reach the consumers", "▲ New orders land: the copies do not have them"],
  },
  3: {
    kind: "Mechanism",
    blocks: [
      ["para", "Three objects make sharing work. The **provider** owns the data. A **share** is a read-only collection of what the provider chooses to give out, here a table, a view and a volume. A **recipient** is the organisation that receives it. The pickup window is the share: a Unity Catalog object that opens only for a recipient that has been granted it."],
      ["para", "There are two kinds of recipient. A **Databricks** recipient has its own Unity Catalog metastore: the provider names it by its sharing identifier, no token changes hands, and the recipient mounts the share as a catalog. An **open** recipient is anyone else: it gets a credential file and reads with Spark, pandas, Power BI or another connector."],
      ["para", "Switch the recipient type to see what each can read. Revoke access and the window closes: no new URLs are handed out."],
      ["note", "Real name", "`CREATE SHARE`, `ALTER SHARE ... ADD TABLE`, `CREATE RECIPIENT ... USING ID '<cloud>:<region>:<uuid>'`, then `GRANT SELECT ON SHARE ... TO RECIPIENT ...`. The recipient runs `CREATE CATALOG ... USING SHARE <provider>.<share>`. Volumes need a Databricks recipient. Names are illustrative."],
    ],
    log: ["● The provider creates the share", "● The provider creates the recipient", "● The recipient is granted the share: the window opens", "✓ The recipient can reach the share"],
  },
  4: {
    kind: "Mechanism",
    blocks: [
      ["para", "When the recipient queries, four things happen. Its client **asks** the provider's sharing server for a table in the share. The server **checks the grant**. It answers with **pre-signed URLs** for the table's data files, not with the data. The client **reads those files straight from the provider's ADLS**. Nothing is copied to the recipient first."],
      ["para", "A URL opens one file and works only for a short time. The docs say a pre-signed URL is valid for up to one hour, and each response carries the real expiry. The ring on the ticket is **illustrative**: it runs in seconds so you can watch it. With a filter, the client can pass hints and the server may return fewer files. Try a whole-table query, or send the truck late."],
      ["para", "For eligible Delta tables the docs describe a second mode, **directory-based access**: the server returns temporary, read-only cloud credentials for the table's directory, valid up to one hour, and the client reads the files with those. The picture is the same: short-lived, scoped, straight from the provider's storage."],
      ["note", "Real name", "URL-based access returns each file with a `url` and an `expirationTimestamp`; the server advertises `accessModes` `url` and `dir`. The response shape on screen is from the docs with placeholder values."],
    ],
    log: ["● The recipient asks for a table in the share", "● The server checks the grant", "✓ It issues pre-signed URLs for the files it needs", "● The truck reads the files in place"],
  },
  5: {
    kind: "Predict",
    blocks: [
      ["para", "Fabrikam, a Databricks recipient in the same cloud region as Contoso, queries the shared table `contoso.gold.revenue` all day. Think about where the files sit, whose compute reads them and where the traffic goes."],
      [
        "predict",
        "Who pays for compute, storage and egress?",
        [
          "Contoso pays for all three: the compute, the storage and the traffic",
          "Fabrikam pays for its compute, Contoso pays for the storage, and there is no egress charge inside one region",
          "Fabrikam pays for all three, because it asks for the data",
          "Contoso pays for compute and storage, and Fabrikam pays a fee for every file it reads",
        ],
      ],
      [
        "reveal",
        "Fabrikam pays for its compute, Contoso pays for the storage, and inside one region there is no egress charge. Fabrikam queries with its own compute, so none of Contoso's clusters are used. The one copy of the data stays in Contoso's storage account. Across regions or clouds the cloud vendor may charge for egress. Views, materialized views and streaming tables are the cases where sharing itself can add cost.",
      ],
      ["note", "Real name", "The docs' cost FAQ (*How do I incur and check OpenSharing costs?*) lists compute, storage and egress, and the billable usage system table can attribute it. To avoid cross-region egress the docs suggest `DEEP CLONE` replicas or syncing with the change data feed."],
    ],
    log: ["● Fabrikam queries the shared table", "● Compute: Fabrikam's own clusters", "● Storage: Contoso's account, one copy", "✓ Egress: none inside one region"],
  },
  6: {
    kind: "Mechanism",
    blocks: [
      ["para", "A **data mesh** organises data around the business: each domain (here sales, finance and supply chain) owns its data and publishes it as a **data product** for the others, instead of one central team owning everything. It is an idea, not a Databricks feature. Unity Catalog gives you the pieces."],
      ["para", "A domain is a **catalog**: the docs call catalogs the primary unit of data isolation. A data product is a set of tables in it that the domain promises to keep good, and its window is the share it is published through. Inside one metastore another domain simply reads it with a grant. A share is for readers outside the metastore. Switch the reader to see both."],
      ["para", "Pick a domain to see the product it publishes. All names are illustrative."],
      ["note", "Real name", "Domain = catalog (`sales`, `finance`, `supply_chain`); data product = tables plus a share (`sales_orders_product`). Readers in the same metastore use `USE CATALOG` and `SELECT` grants; Delta Sharing is for readers on another metastore or outside the organisation."],
    ],
    log: ["● Sales publishes its curated orders", "● Finance publishes its daily revenue", "● Supply chain publishes its shipments", "✓ Each domain reads the others' products"],
  },
  7: {
    kind: "Trade-off",
    blocks: [
      ["para", "A mesh moves decisions to the domains. Slide from one end to the other. With a central team in charge, every product follows the same rules and nothing is published twice, but each request waits in a queue. With every domain on its own, products ship fast, but domains make their own copies and their own rules."],
      ["para", "Both ends hurt, which is why the usual design sits between them: the platform sets the shared rules once, such as one metastore, naming, tags and who may grant, and each domain owns what it publishes. The bars are **modelled**: they show the direction, not a measurement."],
      ["note", "Watch for", "Autonomy does not switch governance off: every catalog is still in one metastore, under Unity Catalog grants. What you give up is one owner for every table."],
    ],
    log: ["● A central team approves every product", "● Move autonomy to the domains", "▲ Speed rises, and so do duplicate copies"],
  },
  8: {
    kind: "Recap",
    blocks: [
      ["para", "Share live data, not copies. A provider creates a share, a recipient reads it with its own compute through short-lived URLs, and the data stays in one place. Domains publish their products the same way."],
      ["recap", "Drop each idea on the object it describes."],
      ["note", "Note", "Check the recipient type and the region before you commit: they decide what can be shared and where egress costs can appear."],
    ],
    log: ["● Recap: the share, the recipient, the URL, the yard, the domain", "✓ Share live data, not copies · 8 of 8 steps"],
  },
};

/** Step 5's closing paragraph: it appears after the learner locks in an answer. */
export const STEP5_AFTER = "Try the what-ifs: change the recipient type, share a view instead of a table, or move the recipient to another region.";

/** The Technical View chips per step. */
export const REAL_NAMES: Record<number, string[]> = {
  1: ["Delta Sharing", "provider", "recipient", "Unity Catalog metastore"],
  2: ["export", "copy", "lineage"],
  3: ["CREATE SHARE", "CREATE RECIPIENT", "GRANT SELECT ON SHARE", "sharing identifier", "credential file"],
  4: ["pre-signed URL", "expirationTimestamp", "directory-based access", "accessModes"],
  5: ["compute", "storage", "egress", "DEEP CLONE"],
  6: ["catalog", "data product", "share", "data mesh"],
  7: ["central governance", "domain autonomy"],
  8: ["share", "recipient", "pre-signed URL", "data product"],
};
