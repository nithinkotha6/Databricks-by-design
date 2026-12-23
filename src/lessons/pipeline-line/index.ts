/*
 * Pipeline Line: the shared kit of Track 09 (09.01 to 09.03: declarative pipelines, streaming tables vs materialized views, expectations). Import from
 * "../pipeline-line". World: one 58 × 26 lot, c runs east, r runs south; the line runs west → east along the belt row r 15: an Auto Loader dock feeds
 * the bronze bay, flow belts join bronze → silver → gold, the spec sheet on its lectern and the control panel (event roll, update strip) stand behind
 * the line, the QC gate stands over the bronze → silver belt with the quarantine cage south of it, and a small sibling bay (the failure scenario's
 * independent flow) sits south of bronze. THE LINE ASSEMBLES ITSELF: bays draw on and fill in from a `progress` prop; nothing is placed by hand.
 * Every part carries a hover card with the factory AND the real name (`hover={false}` drops it); text and marks keep their on-screen size at every zoom.
 *
 * estate.ts     the single data truth: the pipeline's three definitions as real SQL, `inferGraph` (dependency graph, topological order from the table
 *               references), the update state machine and `updateTimeline`, the failing-flow scenario (retries, contained failure), the placeholder
 *               event-log rows (shape from the docs), triggered vs continuous and refresh facts, the streaming-table vs materialized-view correction
 *               scenario and refresh badges by query shape, the expectation rules over 12 invented rows with warn / drop / fail / quarantine results
 *               and the data-quality metrics the event log reports. Invented values are labelled illustrative or modelled.
 * world.ts      ZONES, STATIONS (+ inspectOf, frameAt), the named sites (bays, belts, gate, cage, panel, strip) and the lanes for `Mover`
 * parts.tsx     SpecSheet, AssemblingBay, IntakeHopper, DisplayCase, ViewFrame, FlowBelt, QcGate, QuarantineCage, EventRoll, UpdateStrip, ControlPanel,
 *               GraphOverlay (dependency arrows), AutoLoaderDock (+ Chip, eventRowOf, anchorsOf, useProgress)
 * bases.tsx     one persistent Base per zone (SpecBase, DockBase, LineBase, PanelBase, QcBase) and LotBase (everything): state-driven only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
