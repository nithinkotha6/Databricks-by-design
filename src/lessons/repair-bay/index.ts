/*
 * Repair Bay: the shared kit of Track 14 (14.01 spark-ui, 14.02 slow-query-triage, 14.03 oom-spill, 14.04 error-signatures, 14.05 incident-drill). Import from "../repair-bay".
 * World: one 64 × 52 lot, c runs east, r runs south; five zones that never overlap (names at most 11 characters):
 *   wall (the control-room monitor wall: a `control-screen` big enough for the Spark UI replica, and the MODEL FLOOR in front: one pad per task of stages S15–S18) · bay (the incident console and the RCA
 *   desk) · line (a compact whole-factory strip: dock, bronze / silver / gold, tower, counter and report screen) · bench (the workbench with its sliding divider, the spill floor, the foreman's desk) ·
 *   queue (four alert slots with beacons and bells, and a replay floor).
 * Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to c = 0, r = 0 so they can ride a `Mover`); every part carries a hover card with the factory AND the
 * real name (`hover={false}` drops it); in-world UI ("pinned" cards: the monitor, the decision tree, the RCA card, the chain board) keeps its on-screen size at every zoom, so it looks right only at the
 * step's resting station (STATIONS.wall / console / rca / bay). Colours only through CSS variables: both themes work.
 *
 * estate.ts   the single data truth (typed constants and PURE functions). 14.01: the demo query's REAL captured jobs / stages / tasks (tuning-artifacts, the 11.04 skewed join), the SQL plan as a PlanNode
 *             tree with per-operator metrics (each tagged captured / derived / modelled), the query profile (shape from the docs), the four missions and `answerOf` / `isCorrect`. 14.02: five step profiles,
 *             three mystery profiles, `classify` (the decision tree), `LEVERS` (with links to earlier lessons) and `applyLever` (modelled before / after, captured evidence beside it). 14.03: Spark's unified
 *             memory (`memoryLayout`, `memoryState`, `perTaskMemory`, `spillOf`, `executorOom`), executor and driver scenarios (`collect()` on 50 million rows, a 4 GB broadcast, `toPandas()`) and the error
 *             signatures (STAND-INS until ../repair-artifacts). 14.04: the four incidents with mechanism, fix options and recovery (`recover`), the run-as privilege chain. 14.05: the story, ordered clues,
 *             the chain graph, the four fixes (`chainState`, `factoryState`), the RCA fields (`rcaProgress`). Everything invented is labelled illustrative or modelled (`Basis`).
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt, stageStation, taskStation, slotStation), sites (MONITOR_AT, stageF, taskAt, CONSOLE_AT, RCA_AT, STATION_F, BENCH_F, padAt, DESK_F, SLOT_*, …),
 *             lanes for `Mover` (taskToBench, taskToDesk, benchToFloor, slotToConsole, stationLane)
 * parts.tsx   MonitorWall, SparkUiScreen, QueryProfileScreen, SparkUiView, QueryProfileView, TaskSummaryTable, PlanMetricsTree, IncidentConsole, AlertSlot, RcaCard, ChainBoard, FactoryStrip,
 *             WorkbenchMemory (+ benchState), DriverDesk, AndonBeacon, StageFloor (re-exports Mover, Pallet, SpillPuddle, LineSegment, AlarmBell, PowerMeter, Hovered, info, Plaque, useMark)
 * bases.tsx   WallBase, BayBase, LineBase, BenchBase, QueueBase, RepairLotBase: put them in the lesson's `Base`, driven by store state only
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
