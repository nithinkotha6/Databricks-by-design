/*
 * Dispatch Tower: the shared kit of Track 10 (10.01 jobs-dag, 10.02 job-compute, 10.03 job-triggers, 10.04 repair-runs). Import from "../dispatch-tower".
 * World: one 62 × 40 lot, c runs east, r runs south. The tower and its dispatch board (the readable DAG hangs in front of it) stand at the west end of the `board` zone; the
 * `timeline` zone is under the board; the `bell` zone (alarm bell, notification stalls) is east of the board; the `crews` zone holds three crew bays side by side
 * (0 job cluster · 1 serverless · 2 all-purpose); the `triggers` zone (clock tower, landing-zone gate with its doorbell, ledger watcher, continuous loop-sign belt) is the east wing.
 * Position props (c, r) are part CENTRES and h the height of the surface under them (parts default to c = 0, r = 0 so they can ride a `Mover`); every part carries a hover card with
 * the factory AND the real name (`hover={false}` drops it); text and marks keep their on-screen size at every zoom, so labels look right only at the step's resting station.
 *
 * estate.ts   the single data truth (typed constants and PURE functions): the jobs (NIGHTLY, PREDICT_JOB, REPAIR_JOB, COMPUTE_JOB), task types, the six run-if options and the docs' task
 *             statuses, `runDag` (statuses over time, retries, repair runs), `repairPlan`, notifications, the MODELLED compute and cost model with cluster policies, the trigger models
 *             (arrival patterns, scheduled / file arrival / table update / continuous, concurrency), a Quartz cron helper, and the shapes from the docs (Jobs API run object, runs/repair,
 *             system.billing.usage, system.lakeflow timelines). Modelled and illustrative values are labelled as such.
 * world.ts    ZONES, STATIONS (+ inspectOf, viewOf, frameAt), sites (TOWER_F, BOARD_AT, bayOf, crewOf, TRIGGER_AT, …) and lanes for `Mover` (fireLane, crewLane, ringLane, arrivalLane)
 * parts.tsx   DispatchTower, DispatchBoard, DagBoard (auto layout) + dagLayout / dagFrameOf / ticketsAt, DispatchTicket, RetryCounter, RepairWrench, DependencyArrow, BranchSwitch, FanOutRack,
 *             ValueTag, ClockTower, LandingGate, LedgerWatcher, LoopSign, ContinuousBelt, AlarmBell, NotifyStall, RunTimeline, RunStrip, JobClusterBay, ServerlessBay, AllPurposeBay, PowerMeter,
 *             BootBar (+ TicketCard, TicketIcon, StatusMark; re-exports Chip, Doorbell, PolicyPlate, Hovered, info, Lift, useMark, useProgress)
 * bases.tsx   BoardBase, TimelineBase, BellBase, CrewsBase, TriggersBase, LotBase: put them in the lesson's `Base`, driven by store state only
 *
 * `Mover` and the playhead helpers come from the Spark floor kit and are re-exported here so a lesson imports one place.
 */
export * from "./estate";
export * from "./world";
export * from "./parts";
export * from "./bases";
export { Mover, usePassedEach, useStateAt, type MoverProps } from "../spark-floor";
