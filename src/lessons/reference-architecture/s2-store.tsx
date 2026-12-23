import { CAMPUS_SITES } from "../campus-blueprint";
import { makeBuildStep } from "./build-step";
import { RowsCard } from "./cards";
import { roof, VIEW } from "./model";

/* Step 2 · Mechanism: land and store: ADLS, the access connector, the metastore with its environment catalogs. */

const A = CAMPUS_SITES.adls;

export const step2 = makeBuildStep({
  n: 2,
  zone: "Store",
  station: VIEW.store,
  parts: ["adls", "access-connector", "metastore"],
  labels: { adls: "Build the storage yard (ADLS)", "access-connector": "Build the access connector", metastore: "Build the metastore and catalogs" },
  legend: ["storage-yard", "key-box", "campus-directory", "padlock-sign", "landing-lot"],
  cardRect: [40, 560, 440, 790],
  plates: (c) => [
    ...(c.standing.includes("adls") ? [{ id: "adls", at: [A.c0 + 4, A.r1 - 3, 0] as const, dx: -30, dy: -40, factory: ["STORAGE YARD", "ONE COPY OF THE DATA"], technical: ["ADLS Gen2 · contosolake", "tables and files"] }] : []),
    ...(c.standing.includes("access-connector") ? [{ id: "ac", at: roof("access-connector"), dx: 24, dy: -52, factory: ["KEY BOX", "NO KEYS IN CODE"], technical: ["Access connector", "managed identity"] }] : []),
    ...(c.standing.includes("metastore") ? [{ id: "ms", at: roof("metastore"), dx: -60, dy: -62, factory: ["CAMPUS DIRECTORY", "ONE PER REGION"], technical: ["Unity Catalog metastore", "contoso_dev · contoso_test · contoso"] }] : []),
  ],
  card: (c) => (
    <RowsCard
      title="WHAT YOU SET UP · ILLUSTRATIVE NAMES"
      rows={[
        { factory: "Storage account contosolake, with the containers landing and uc-managed", technical: "abfss://landing@contosolake.dfs.core.windows.net/\nabfss://uc-managed@contosolake.dfs.core.windows.net/", off: !c.standing.includes("adls") },
        { factory: "Access connector ac-contoso-uc: a managed identity with a role on the storage account", technical: "Access connector ac-contoso-uc\nstorage credential cred_contosolake", off: !c.standing.includes("access-connector") },
        { factory: "External location landing_zone: the landing folder, reached through the credential", technical: "CREATE EXTERNAL LOCATION landing_zone\n  URL 'abfss://landing@contosolake.dfs.core.windows.net/'\n  WITH (STORAGE CREDENTIAL cred_contosolake);", off: !c.standing.includes("metastore") },
        { factory: "Catalogs contoso_dev, contoso_test and contoso, each on managed storage", technical: "CREATE CATALOG contoso\n  MANAGED LOCATION 'abfss://uc-managed@contosolake.dfs.core.windows.net/contoso';", off: !c.standing.includes("metastore") },
      ]}
    />
  ),
});
