/*
 * Security Office: the shared kit of Track 05 (05.01 to 05.06, Unity Catalog and governance). Import from "../security-office".
 * World: one 64 × 30 campus lot, c runs east, r runs south; five zones (directory, gate, yard, bays, genealogy), never overlapping.
 * Position props (c, r) are part CENTRES and h the height of the surface under them; footprint parts take `f`. Every part carries a hover
 * card with the factory AND the real name (`hover={false}` drops it); text and marks keep their on-screen size at every zoom.
 *
 * estate.ts     the single data truth (typed constants and selectors): identities, the metastore, catalogs / schemas / objects, employees,
 *               storage, grants and the privilege walk, the lineage graph, audit rows. Everything is illustrative unless a comment says it
 *               comes from the docs.
 * world.ts      ZONES, STATIONS (+ inspectOf, frameAt), SITES (BUILDINGS, OFFICES, GATES, LOTS, BAYS, NODES, …), walkPath / rowPath lanes
 * parts.tsx     governance parts: identities, gate, desk, key-box, key tag, padlock sign, escort pass, grant badge, owner deed, filter screen,
 *               redaction bar, tag label, policy plate, lineage thread, CCTV, records board
 * buildings.tsx catalog and foreign buildings with schema floors and rooms, the campus directory, workspace offices, table bays, the
 *               employees bay and its rows, fenced yard lots, the off-campus database
 * bases.tsx     one persistent Base per zone (+ CampusBase): put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./buildings";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
