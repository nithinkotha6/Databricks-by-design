/*
 * Campus Blueprint: the shared kit of Track 13 (13.01 batch-streaming-patterns, 13.02 environments, 13.03 delta-sharing, 13.04 reference-architecture). Import from "../campus-blueprint".
 * World: one 110 x 64 lot, c runs east, r runs south; zones `patterns` (three blueprint bays: Lambda, Kappa, lakehouse), `halls` (metastore, catalog houses, dev / test / prod halls),
 * `rail` (the CI/CD shipping rail), `partners` (provider and recipient campuses, the pickup window, the truck, the data-mesh domains), `empty` and `campus` (the 13.04 lot, before and
 * after it is built). Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to c = 0, r = 0 so they can ride a `Mover`); every part carries
 * a hover card with the factory AND the real name (`hover={false}` drops it); text and marks keep their on-screen size at every zoom, so labels look right only at the step's resting station.
 *
 * estate.ts   the single data truth (typed constants and PURE functions; MODELLED and ILLUSTRATIVE values are labelled as such): the three blueprints and `lambdaDrift(days)`, Kappa's
 *             replay, the lakehouse triggers and SLAs, the modelled latency / cost / complexity indices; environments, bindings, the documented `databricks.yml`, the CI/CD stages and the
 *             hand-edit drift; the Delta Sharing provider, recipients, share, access sequence, who pays what, data-mesh domains; the reference architecture's brief, components, build order,
 *             dependency graph and `removeComponent(id)`
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, siteView, frameAt), sites (bayOf, HALL_F, CATALOG_F, RAIL_X, WINDOW_AT, DOMAIN_F, CAMPUS_SITES, ...) and lanes for `Mover` (lineLane,
 *             railLane, spurLane, truckLane, ticketLane)
 * parts.tsx   BlueprintTube, RevisionStamp, ShippingRail, WorkspaceHall, CatalogHouse, EnvBindings, PickupWindow, PartnerTruck, PickupTicket, DomainFlag, BlueprintBay
 * campus.tsx  CampusMap: simplified facades of every earlier zone on the 13.04 lot (light, grey out, break, plan outlines)
 * bases.tsx   PatternsBase, HallsBase, RailBase, PartnersBase, EmptyBase, CampusBase: put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./campus";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
