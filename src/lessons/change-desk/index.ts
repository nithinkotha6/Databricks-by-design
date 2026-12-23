/*
 * Change-Order Desk: the shared kit of Track 08 (08.01 to 08.04: CDC, MERGE, SCD, Change Data Feed) and 09.04 (AUTO CDC). Import from "../change-desk".
 * World: one 50 × 30 lot, c runs east, r south; change slips ride ONE belt (r = 8) west → east; six zones that never overlap:
 *   source (source database, snapshot cart lane) · belt (diff machine + snapshot binders, dedup funnel) · desk (reconciliation desk or auto-change desk, in/out trays,
 *   12 inventory-card slots) · target (the silver table `contoso.silver.orders`: file crates + the Delta ledger) · history (SCD2 history drawer, date timeline) ·
 *   bulletin (the outbound bulletin board for Change Data Feed + the downstream gold aggregator).
 * Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to c = 0, r = 0 so they can ride a `Mover`); footprint parts take `f`.
 * Every part carries a hover card with the factory AND the real name (do not wrap parts in your own `Hoverable`; `hover={false}` drops it); text and marks keep their
 * on-screen size at every zoom, so labels look right only at the step's resting station. Colours only through CSS variables: both themes work.
 *
 * estate.ts   the single data truth (typed constants and PURE functions): the 10-row target, four batches of change slips (duplicate keys, an out-of-order late slip, a delete),
 *             `mergeBatch` (naive / dedup / sequence guard / soft delete, with the Delta MERGE metrics), AUTO CDC, snapshots + `diffSnapshots` + the MODELLED cost,
 *             SCD1 / SCD2 with `asOf`, the Change Data Feed model (v12 to v15, `tableChanges`, the VACUUM case), shapes from the docs, the illustrative scenario
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt), SITES (BELT, DESK_F, cardSlot, fileAt, stripAt, …), lanes for `Mover`
 * parts.tsx   ChangeSlip, MergePoint, SnapshotBinder, DiffMachine, SourceDatabase, ReconciliationDesk, AutoChangeDesk, InventoryCard, HistoryDrawer, HistoryCard,
 *             BulletinBoard, ChangeStrip (+ SlipTile, SLIP_TINT, Chip, Stamp)
 * bases.tsx   SourceBase, BeltBase, DeskBase, TargetBase, HistoryBase, BulletinBase, HallBase (+ cardsOf): put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
