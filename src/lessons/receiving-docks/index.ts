/*
 * Receiving Docks: the shared kit of Track 07 (07.01 to 07.03, Auto Loader and ingestion). Import from "../receiving-docks".
 * World: one 68 × 24 lot, c runs east, r runs south; goods flow west → east through five zones: depot (source depots, the delivery road, the
 * supplier), yard (the landing lot: four lanes of file slots, the listing clerk's walk), dock (the dock wall with four doors, bells, the clerk desk
 * with the receipt roll and ticket queue, intake belts), template (packing-template board, scan gate, schema-card rack, rescued bin) and exit
 * (the sink gate and the bronze bay). Door k is the lane k and the ingestion dock k of 07.01. Position props (c, r) are part CENTRES and h the
 * height of the surface under them. Every part carries a hover card with the factory AND the real name (`hover={false}` drops it); text and marks
 * keep their on-screen size at every zoom.
 *
 * estate.ts     the single data truth (typed constants and selectors): the landing zone (an illustrative Qlik Replicate scenario), the 12 file
 *               deliveries (late file, duplicate), the receipt roll, the schema-drift files, schema versions v0 and v1, the rescued-data shape, the
 *               evolution modes, the four ingestion docks and their MODELLED cost, the discovery cost model (LIST calls vs file events)
 * world.ts      ZONES, STATIONS (+ inspectOf, frameAt), the named sites (doors, lanes, slots, desk, template, exit) and the lanes for `Mover`
 * parts.tsx     files, carts, depots, truck, landing lot, listing clerk, receiving dock, doorbell, ticket queue, receipt roll, checkoff list, packing
 *               template, schema card, rescued bin, sink gate, bronze bay (+ Chip and Stamp helpers)
 * bases.tsx     one persistent Base per zone (+ CampusBase): put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
