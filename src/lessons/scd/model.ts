import { CUSTOMER_BATCH, CUSTOMER_HISTORY, CUSTOMERS_N1, overlappingRanges, scd2Apply, STATIONS, type CustomerVersion } from "../change-desk";

/*
 * The data of lesson 08.03 (SCD Type 1 vs Type 2). Everything comes from the change-desk estate: `contoso.silver.customers` (illustrative rows), the batch of
 * address changes, `scd1Apply` / `scd2Apply` (the unordered variant is MODELLED) and `asOf`. Only display helpers live here.
 */

export const ST = STATIONS.deskHist;

export const FAB = CUSTOMER_BATCH[0].key;
export const TAILSPIN = CUSTOMER_BATCH[2].key;
export const LUCERNE = CUSTOMER_BATCH[3].key;
/** The two Fabrikam changes (the break-it), the Tailspin move and the new customer. */
export const [SLIP_MOVE, SLIP_MOVE2, SLIP_TAIL, SLIP_NEW] = CUSTOMER_BATCH;

/** Card slot of each customer on the desk floor (the new customer takes the next free slot). */
const SLOT_ORDER = [...CUSTOMERS_N1.map((c) => c.customer_id), LUCERNE];
export const slotOf = (id: number): number => SLOT_ORDER.indexOf(id);

/** The first word of a customer name (a card is small) and the part of an address after its last comma. */
export const shortName = (name: string): string => name.split(" ")[0];
export const cityOf = (address: string): string => (address.includes(",") ? address.slice(address.lastIndexOf(",") + 1).trim() : address);

/**
 * Where version i of Fabrikam stands: a 2 × 2 grid south of the drawer. The kit's `histSlot` fans cards so that each hides the one before it at this lesson's
 * station; this grid steps 1.75 tiles along the screen's horizontal and 2 tiles down, so no card covers another.
 */
export const verSlot = (i: number): [number, number] => [22.6 + 1.75 * (i % 2) + 2 * Math.floor(i / 2), 27.0 - 1.75 * (i % 2) + 2 * Math.floor(i / 2)];

/** A plate for version card i hangs below the grid (the floor south of it is empty): the offsets to pass to `PlateItem`. */
export const under = (slot: number): { dx: number; dy: number } => ({ dx: -50, dy: slot < 2 ? 106 : 76 });

/** The slip's key as a short tag. */
export const keyTagOf = (id: number): string => (id === FAB ? "FAB" : id === TAILSPIN ? "TAI" : id === LUCERNE ? "LUC" : "···");

/** Fabrikam's versions in time order. */
export const fabOf = (rows: readonly CustomerVersion[]): CustomerVersion[] => rows.filter((r) => r.customer_id === FAB).sort((a, b) => a.valid_from.localeCompare(b.valid_from));

/** The table before the batch (one retired Fabrikam card, the rest current), and after each way of applying changes. */
export const BEFORE = CUSTOMER_HISTORY;
export const AFTER_ONE = scd2Apply(BEFORE, [SLIP_MOVE]);
export const AFTER_ALL = scd2Apply(BEFORE, CUSTOMER_BATCH);
export const AFTER_TWO = (ordered: boolean) => scd2Apply(BEFORE, [SLIP_MOVE, SLIP_MOVE2], { ordered });

/** The dates the as-of slider offers: the one the lesson asks about is `STOPS[Q]`. */
export const STOPS = ["2024-09-01", "2025-06-01", "2026-02-14", "2026-03-01", "2026-04-09", "2026-04-10", "2026-04-19", "2026-04-20", "2026-06-01"] as const;
export const Q = 3;
/** Where the overlap of the break-it is asked about. */
export const OVERLAP_DATE = "2026-04-15";

/** Every row that answers "what was true on `date`": valid_from <= date < valid_to (an open row has no end). More than one means the history is broken. */
export const answering = (rows: readonly CustomerVersion[], date: string): CustomerVersion[] =>
  fabOf(rows).filter((r) => r.valid_from <= date && (r.valid_to === null || date < r.valid_to));

export const overlapCount = (rows: readonly CustomerVersion[]): number => overlappingRanges(fabOf(rows)).length;
export const currentCount = (rows: readonly CustomerVersion[]): number => fabOf(rows).filter((r) => r.is_current).length;

export const sameRow = (a: CustomerVersion, b: CustomerVersion): boolean => a.address === b.address && a.valid_from === b.valid_from;

/** The staged-union MERGE of lesson 08.03 (the pattern in the Delta Lake docs for SCD Type 2), broken into short lines. */
export const STAGED_SQL: readonly string[] = [
  "MERGE INTO contoso.silver.customers t",
  "USING (",
  "  SELECT s.customer_id AS merge_key, s.*",
  "  FROM changes s",
  "  UNION ALL",
  "  SELECT NULL AS merge_key, s.*",
  "  FROM changes s JOIN contoso.silver.customers c",
  "    ON c.customer_id = s.customer_id",
  "  WHERE c.is_current AND c.address <> s.address",
  ") s",
  "ON t.customer_id = s.merge_key",
  "WHEN MATCHED AND t.is_current",
  "  AND t.address <> s.address THEN",
  "  UPDATE SET is_current = false,",
  "             valid_to = s.effective_date",
  "WHEN NOT MATCHED THEN",
  "  INSERT (customer_id, customer_name, address,",
  "          valid_from, valid_to, is_current)",
  "  VALUES (s.customer_id, s.customer_name,",
  "          s.address, s.effective_date, NULL, true)",
];
