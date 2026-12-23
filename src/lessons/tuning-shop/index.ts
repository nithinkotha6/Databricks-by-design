/*
 * Tuning Shop: the shared kit of Track 11 (11.01 to 11.04: small files, data skipping, data layout, data skew). Import from "../tuning-shop".
 * World: one 64 × 54 lot, c runs east, r runs south; six zones that never overlap:
 *   yard (the heap of tiny envelopes, the reader forklift, the latency meter) · press (the compaction press, its lanes, the ledger, the maintenance bot) ·
 *   wall (100 file labels on a standing board) · layout (three bays: partition rooms, Z-path, shelving rack) ·
 *   dock (200 pallets, the towering skewed pallet, the salt splitter and the fix lanes) · screen (the control screen: Spark UI / query profile).
 * Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to c = 0, r = 0 so they can ride a `Mover`); footprint parts take `f`.
 * Every part carries a hover card with the factory AND the real name (do not wrap parts in your own `Hoverable`; `hover={false}` drops it). In-world UI and text
 * keep their on-screen size at every zoom, so they look right only at the step's resting station. Colours only through CSS variables: both themes work.
 *
 * estate.ts   the single data truth: the illustrative small-file scenario, `optimize()` with the real metric names, prevention toggles, MERGE trade-off,
 *             the 100-file data-skipping table and `prune()`, the 1 TB layout model (`filesScanned`), the skew model (`skewSizes`, `applyFix`), `REAL_SKEW`.
 *             Everything not from the docs or a real run is labelled illustrative or modelled.
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt), SITES (SWARM_F, PRESS_AT, WALL_F, BAYS, palletAt, TOWER_AT, pieceAt, …), lanes for `Mover`
 * parts.tsx   EnvelopeSwarm, CompactionPress, MaintenanceBot, FileWall, PackingSlip, RoomField, ZPath, ShelvingRack, SaltSplitter, SkewDock, StageBar,
 *             TaskHistogram, ControlScreen, QueryProfileCard, LatencyMeter (+ re-exported Pallet, PartitionRoom, SpillPuddle, ReferenceSheet, StageGauge)
 * bases.tsx   YardBase, PressBase, WallBase, LayoutBase, DockBase, ScreenBase, ShopBase: put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
