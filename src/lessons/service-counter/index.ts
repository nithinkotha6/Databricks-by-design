/*
 * Service Counter: the shared kit of Track 12 (12.01 warehouse-anatomy, 12.02 warehouse-scaling, 12.03 caching, 12.04 bi-serving). Import from "../service-counter".
 * World: one 66 × 60 lot, c runs east, r runs south. Row 1: the dedicated `pool` (for the 12.02 comparison), the `counter` (showroom front + queue lane) and the `backroom` (up to 8 counter windows with
 * clerk bots and a manager bot); row 2: the `bi` zone (report screens, the connector plug and the counter's socket, the gold display case); row 3: the three warehouse `types` (classic, pro, serverless
 * warm pool); row 4: the `caches` (answer rack, stockroom, the bench with pinned stacks, the storage yard behind).
 * Position props (c, r) are part CENTRES and h the height of the surface under them; moving parts default to c = 0, r = 0 so they can ride a `Mover`; fixed parts default to their home site; every part
 * carries a hover card with the factory AND the real name (`hover={false}` drops it); text and marks keep their on-screen size at every zoom, so labels look right only at the step's resting station.
 *
 * estate.ts   the single data truth (typed constants and PURE functions): the T-shirt SIZES table and warehouse TYPES (DOCS), `simulateWarehouse` (MODELLED: queue, classic / pro load-based autoscaling with
 *             the docs' thresholds, serverless IWM, auto-stop, client timeouts), `simulateMorning` (the Contoso 4 to 8 a.m. peak built on ../migration/peak: the same load on the 30,000 DWU pool and on a
 *             warehouse), the caching models (result cache, disk cache, Spark cache), `simulateBi` (Power BI page: DirectQuery vs Import, gold materialized view, clustering, result cache, dedicated
 *             warehouse), and the shapes from the docs (system.query.history, system.compute.warehouse_events, the query profile). Modelled and illustrative values are labelled as such.
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt), sites (COUNTER_F, windowOf, typeBayOf, reportScreenAt, STOCKROOM_F, …) and lanes for `Mover` (arriveLane, queueLane, serveLane, fetchLane, …)
 * parts.tsx   ServiceCounter, CounterWindow, SizePlate, Shutter, QueueLane, QueryToken, QueryStream, AnswerRack, Stockroom, BenchPin, ReportScreen, WarehouseBay, TypeBay, PoolLot, ZoneTitle
 *             (+ re-exports PowerMeter, DisplayCase, Mover, usePassedEach, useStateAt, Chip, Hovered, info, Lift, useMark, useProgress)
 * bases.tsx   PoolBase, CounterBase, BackroomBase, BiBase, TypesBase, CachesBase, LotBase: put them in the lesson's `Base`, driven by store state only
 * charts.tsx  WarehouseChart, QueuedChart, PeakCompare (00.01's PeakChart beside the warehouse's queue chart): HTML overlays holding SVG
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export * from "./charts";
