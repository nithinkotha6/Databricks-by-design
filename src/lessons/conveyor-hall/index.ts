/*
 * Conveyor Hall: the shared kit of Track 06 (06.01 to 06.03, Structured Streaming). Import from "../conveyor-hall".
 * World: one 40 × 44 lot, c runs east, r runs south; goods flow west → east along ONE belt (r = 8); six zones that never overlap:
 *   intake (source + unbounded input table) · gate (trigger gate, stream logbook) · line (the assembly line: the same plan on every tray) ·
 *   sink (the silver Delta table and its ledger) · board (the event-time rail: window bands, tally board, watermark, late chute) ·
 *   join (two belts into a holding area). Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to
 *   c = 0, r = 0 so they can ride a `Mover`); footprint parts take `f`. Every part carries a hover card with the factory AND the real name
 *   (do not wrap parts in your own `Hoverable`; `hover={false}` drops it); text and marks keep their on-screen size at every zoom, so labels look
 *   right only at the step's resting station. Colours only through CSS variables: both themes work.
 *
 * estate.ts   the single data truth (typed constants and selectors): the stream's rows, batch numbering (B41, …), triggers and the MODELLED latency /
 *             cost function, the checkpoint layout, the replayable sources, event records with late events, windows, the watermark model
 *             (`runModel`), the stream-stream join model (`runJoin`). Everything not from the docs is labelled modelled or illustrative.
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt), SITES (BELT, GATE_AT, TRAY_AT, RAIL, timeC, windowBandF, HOLDING_F, …), lanes for `Mover`
 * parts.tsx   ConveyorBelt, TriggerGate, BatchTray, OffsetTick, MessageRail, StreamLogbook, TallyBoard, WindowBand, WatermarkLine, LateChute, HoldingArea,
 *             EventRecord, AssemblyLine
 * bases.tsx   IntakeBase, GateBase, LineBase, SinkBase, WindowsBase, JoinBase, HallBase: put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
