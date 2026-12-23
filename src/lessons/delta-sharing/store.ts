import { createLessonStore } from "../store";
import type { Access, Asset, Delivery, Pickup, Query, Reader, Region, RecipientId } from "./model";
import type { DomainId } from "../campus-blueprint";

/** Interactive state for lesson 13.03, one slice per step (Reset restores the step's defaults). */
interface ShareFields {
  // 2 · Break it
  delivery: Delivery;
  hour: number;
  consumers: number;
  // 3 · Providers, shares and recipients (recipient is also used by steps 4 and 5)
  recipient: RecipientId;
  access: Access;
  // 4 · Under the hood
  query: Query;
  pickup: Pickup;
  // 5 · Predict
  asset: Asset;
  region: Region;
  // 6 · The mesh
  reader: Reader;
  domain: DomainId;
  // 7 · Trade-off
  autonomy: number;
  // 8 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useShare, reset: resetShareStep } = createLessonStore<ShareFields>({
  1: { recipient: "fabrikam" },
  2: { recipient: "fabrikam", delivery: "export", hour: 17, consumers: 3 },
  3: { recipient: "fabrikam", access: "granted" },
  4: { recipient: "fabrikam", query: "filtered", pickup: "prompt" },
  5: { recipient: "fabrikam", asset: "table", region: "same" },
  6: { recipient: "fabrikam", reader: "inside", domain: "sales" },
  7: { recipient: "fabrikam", autonomy: 50 },
  8: { recipient: "fabrikam", placed: [], picked: null, hint: null },
});
