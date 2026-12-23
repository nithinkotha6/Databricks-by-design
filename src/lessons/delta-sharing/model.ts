import {
  DOMAINS,
  PROVIDER_YARD,
  RECIPIENTS,
  STATIONS,
  exportVsShare,
  meshIndices,
  recipientCan,
  viewOf,
  type DomainId,
  type RecipientId,
  type ShareItem,
} from "../campus-blueprint";

/*
 * Lesson 13.03 · the pure data of Delta Sharing and the data mesh: stations, step timings (ms of the playhead), the illustrative table behind the share, the
 * pre-signed URL countdown, who pays what (the docs' cost FAQ), the access rules per recipient type and the data-mesh trade-off. The campus, the share, the
 * recipients and the domains are the shared kit's estate (../campus-blueprint/estate.ts); everything invented is ILLUSTRATIVE and everything computed is MODELLED.
 */

/** The camera stations: both campuses side by side, the provider's pickup window and yard, the whole lot, and the domain buildings. */
export const ST = {
  both: viewOf({ c0: 52, c1: 108, r0: 0, r1: 14.5, h: 0 }, 120),
  window: STATIONS.window,
  all: STATIONS.partners,
  mesh: STATIONS.mesh,
} as const;

/* -- The table behind the share (illustrative) ---------------------------------------------------- */

/** The shared table's data files (illustrative count) and how many a filtered query needs. */
export const TABLE_FILES = 8;
export const NEEDED_FILES = 2;
export const TABLE = "contoso.gold.revenue";

/** Where each data file's crate stands in the provider's yard (four columns, two rows). */
export const fileAt = (i: number): [number, number] => [PROVIDER_YARD.c0 + 1.3 + (i % 4) * 2.6, PROVIDER_YARD.r0 + 3.0 + Math.floor(i / 4) * 1.6];

export const fmtFiles = (n: number): string => (n === 1 ? "1 file" : `${n} files`);

/* -- Recipient types -------------------------------------------------------------------------------- */

export type { RecipientId };

export const RECIPIENT_OPTIONS = [
  { value: "fabrikam", label: "Databricks" },
  { value: "wingtip", label: "Open" },
] as const;

/** Short labels for the two kinds of recipient. */
export const KIND_LABEL: Record<RecipientId, string> = { fabrikam: "Databricks-to-Databricks", wingtip: "Open sharing" };

/**
 * What a recipient can read in the share. Volumes are Databricks-to-Databricks only (docs). Views reach open recipients too, but the provider has to
 * filter and materialise them first (docs: the cost FAQ), so a view is readable by both and costs the provider something for an open recipient.
 */
export const canRead = (recipient: RecipientId, item: ShareItem): boolean => item.kind === "view" || recipientCan(recipient, item);

export const READ_NOTE: Record<ShareItem["kind"], Record<RecipientId, string>> = {
  table: { fabrikam: "reads in place", wingtip: "reads in place" },
  view: { fabrikam: "reads the underlying data", wingtip: "the provider filters it first" },
  volume: { fabrikam: "reads the files", wingtip: "not for open recipients" },
};

/* -- Step 1 · the lot --------------------------------------------------------------------------------- */

export const T1 = { truck: 500, arrive: 2500, domains: 2800, end: 3600 } as const;

/* -- Step 2 · Break it: the nightly export ------------------------------------------------------------- */

export type Delivery = "export" | "share";

export const DELIVERY_OPTIONS = [
  { value: "export", label: "Nightly export" },
  { value: "share", label: "Live share" },
] as const;

/** The nightly export runs at 02:00 (the kit's model); `hour` is the time of day the consumers look. */
export const EXPORT_HOUR = 2;
export const T2 = { load: 500, drive: 1000, arrive: 2600, neworders: 3000, end: 4200 } as const;

export const hourText = (h: number): string => `${String(Math.floor(h)).padStart(2, "0")}:00`;

export function delivery(hour: number, consumers: number, mode: Delivery) {
  const d = exportVsShare(hour, consumers);
  return { ...d, now: mode === "export" ? d.export : d.share, mode };
}

/* -- Step 3 · providers, shares and recipients --------------------------------------------------------- */

export type Access = "granted" | "revoked";

export const T3 = { share: 500, recipient: 1500, grant: 2500, travel: 2700, deliver: 3500, truck: 3300, end: 5200 } as const;

/* -- Step 4 · under the hood ---------------------------------------------------------------------------- */

export type Query = "filtered" | "whole";
export type Pickup = "prompt" | "late";

export const QUERY_OPTIONS = [
  { value: "filtered", label: "Filtered" },
  { value: "whole", label: "Whole table" },
] as const;
export const PICKUP_OPTIONS = [
  { value: "prompt", label: "Prompt" },
  { value: "late", label: "Late" },
] as const;

/** The countdown ring is ILLUSTRATIVE: the docs say a pre-signed URL is valid for up to one hour; here the ring runs a few seconds. */
export const T4 = { leave: 400, ask: 1500, check: 2000, urls: 3200, read: 4600, readEnd: 5800, expire: 7200, lateRead: 7600, lateEnd: 8800, end: 9400 } as const;

export const ringAt = (ms: number): number => Math.min(1, Math.max(0, 1 - (ms - T4.urls) / (T4.expire - T4.urls)));

export const neededFiles = (q: Query): number => (q === "filtered" ? NEEDED_FILES : TABLE_FILES);

/* -- Step 5 · Predict: who pays ------------------------------------------------------------------------- */

export type Asset = "table" | "view";
export type Region = "same" | "other";

export const ASSET_OPTIONS = [
  { value: "table", label: "A table" },
  { value: "view", label: "A view" },
] as const;
export const REGION_OPTIONS = [
  { value: "same", label: "Same region" },
  { value: "other", label: "Other region" },
] as const;

export type Payer = "recipient" | "provider" | "none";

export interface CostLine {
  kind: "compute" | "storage" | "egress";
  label: string;
  payer: Payer;
  /** One short sentence, from the docs' cost FAQ. */
  text: string;
}

export const PAYER_LABEL: Record<Payer, string> = { recipient: "Recipient", provider: "Provider", none: "Nobody" };

/**
 * Who pays what for a recipient querying a shared asset, from the Azure Databricks cost FAQ. For a TABLE the recipient reads with its own compute (the docs
 * say cost arises when sharing and accessing views, materialized views and streaming tables). For a VIEW the docs' table decides: a Databricks recipient pays,
 * an open-sharing connector makes the PROVIDER filter and pay. Storage stays the provider's. Egress: none inside a region; across regions or clouds the
 * cloud vendor may charge for the data leaving the provider's storage.
 */
export function costsOf(recipient: RecipientId, asset: Asset, region: Region): CostLine[] {
  const open = RECIPIENTS[recipient].type === "open";
  const providerFilters = asset === "view" && open;
  return [
    {
      kind: "compute",
      label: "Compute for the queries",
      payer: providerFilters ? "provider" : "recipient",
      text: providerFilters
        ? "The provider filters the view on its interactive serverless compute first, and pays for it"
        : asset === "view"
          ? "The recipient pays, whether it reads the data directly or the provider filters it for it"
          : "The recipient's own compute reads the files: the provider's clusters are not used",
    },
    {
      kind: "storage",
      label: "Storage of the shared data",
      payer: "provider",
      text: providerFilters ? "One copy stays in the provider's storage, plus a temporary materialised copy of the view" : "One copy stays in the provider's storage: nothing is replicated",
    },
    {
      kind: "egress",
      label: "Data egress",
      payer: region === "same" ? "none" : "provider",
      text: region === "same" ? "None inside one region" : "The cloud vendor may charge for data shared across regions or clouds",
    },
  ];
}

export const PREDICT_CORRECT = "1";

/* -- Step 6 and 7 · the mesh ---------------------------------------------------------------------------- */

export type Reader = "inside" | "outside";

export const READER_OPTIONS = [
  { value: "inside", label: "Same metastore" },
  { value: "outside", label: "Outside" },
] as const;

export const DOMAIN_OPTIONS = [
  { value: "sales", label: "Sales" },
  { value: "finance", label: "Finance" },
  { value: "supply-chain", label: "Supply" },
] as const;

export const T6 = { sales: 600, finance: 1500, supply: 2400, links: 3300, end: 4500 } as const;
export const PUBLISH_AT: Record<DomainId, number> = { sales: T6.sales, finance: T6.finance, "supply-chain": T6.supply };

export const productOf = (d: DomainId) => DOMAINS[d].products[0];

/** MODELLED: what the autonomy slider changes on the lot. */
export function meshView(autonomy: number) {
  const idx = meshIndices(autonomy);
  return {
    ...idx,
    /** Domains whose data product is published (the central team approves them one at a time when autonomy is low). */
    published: autonomy < 34 ? 1 : autonomy < 67 ? 2 : 3,
    /** Requests waiting for the central team. */
    queue: Math.round((100 - autonomy) / 20),
    /** Duplicate copies of the same data that domains made for themselves. */
    copies: Math.round(idx.duplication / 14),
  };
}

export const T7 = { open: 0, end: 1200 } as const;

/* -- Step 8 · Recap -------------------------------------------------------------------------------------- */

export const T8 = { recap: 1200, end: 1800 } as const;
