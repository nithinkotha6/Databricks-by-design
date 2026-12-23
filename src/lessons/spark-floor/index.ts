/*
 * Spark floor: the shared assembly floor of Track 03 (03.01 to 03.05). Import from "../spark-floor".
 * World: one 38 × 22 lot, c runs east, r runs south; goods flow west → east. Draw back to front (c + r).
 *   yard (input files) → staging line (queued pallets) → 8 bays in 2 rows (hub between the rows) → out lane → result tray;
 *   the control booth (driver) stands at the back. Position props (c, r) are part CENTERS; h = height of the surface under it.
 *
 * world.ts
 *   ZONES {floor, yard, staging, bays, booth, hub, out, tray}: Footprint; at(zone, u, v, h) -> [c, r, h]; box(zone, u0, u1, v0, v1, h)
 *   STATIONS: floor | booth | bays | hub | yard | tray | inspect (whole floor raised for the Inspect drawer);
 *             inspectOf(station) raises any station into the top 60%
 *   bay(i) -> Footprint (i 0–7: col = i >> 1, row = i % 2, so 2 executors sit one per row); BAY_H 0.75; bayCell(i)
 *   slot(i, k) -> [c, r] ground point of slot pad k (0–7, back row first); slotTop(i, k, lift?) -> [c, r, BAY_H + lift];
 *   slotOf(g, cores) -> {bay, core} for a global slot g = executor * cores + core (the slot index of model.schedule)
 *   yardSlot(i) -> [c, r] centre of input-file slot i (0–39); crateCorner(i, size) for <Crate c r>; queueSlot(q) -> [c, r] (0–29)
 *   BOOTH_DESK [c, r, h] (blueprint roll); GAUGE_AT [c, r] (stage gauge); hubIn(k 0–3) / hubOut(k 0–2) door points; TRAY_AT
 *   Lanes for <Mover path>: intake(yardIdx, q), toSlot(i, k, from?), dealPath(i, k) (booth → pad, for tags),
 *     fromSlot(i, k, door) (pad → hub inbound door), hubToSlot(i, k, door) (hub outbound door → pad), slotToOut(i, k) (pad → tray),
 *     LANES.out (hub → tray), LANES.aisleBack/aisleFront; AISLE [back r, front r]
 *
 * parts.tsx (all draw in <World>; every part has a hover card with the factory AND the real name; `hover={false}` drops it)
 *   <FloorBase executors={1–8} cores={1–8} busy={n | SlotState[]} ready beacons boothState hub tray yard dim />  (put in Base)
 *     SlotState "idle" | "busy" | "waiting" | "lost"; BoothState "idle" | "planning" | "scheduling" | "overloaded" | "failed"
 *   <Pallet c r h? size="small|medium|large|huge" state="idle|queued|running|done|spilled|ghost" scale? label? count? tab? skewed? />
 *     PAD_SCALE (0.45) when it sits on a slot pad; keyColor(k) = key-palette color
 *   <WorkOrderTag c r h? state="queued|running|done|failed" label? speculative? retry? scale? />
 *   <LineSegment f label? state="pending|running|complete" boundary="start|end|both" boundaryColor? />   (f: any footprint)
 *   <SortingHub state="idle|writing|fetching|jammed" open? count? jammedDoor? />   (fixed at ZONES.hub)
 *   <ShuffleBin c r h? n state="filling|fetched|overflowing" fill? scale? />
 *   <ReferenceSheet c r h? state="copied|tooBig" scale? />, <ReferenceSheets executors shown? state? driver? /> (one per bay)
 *   <SpillPuddle c r h? size="small|large" scale? />, <BlueprintRoll c r h? state="rolled|released" job? scale? />
 *   <StageGauge c r h? state="measuring|read" sizes? />, <ResultTray c r fill? state="filling|complete" />,
 *   <PartitionRoom f label state="scanned|pruned" />  (a TABLE partition, never a Spark partition)
 *   <Mover path t0 t1 ease? arc? showBefore? showAfter?>{part drawn at c=0, r=0}</Mover>  (playhead-driven travel along a lane)
 *   usePassedEach(times) -> boolean[]; useStateAt([[ms, state], ...], initial) -> state at the playhead
 *
 * model.ts (pure)
 *   KB MB GB TB; SPARK_DEFAULTS {maxPartitionBytes 128 MB, openCostInBytes 4 MB, shufflePartitions 200, autoBroadcastJoinThreshold 10 MB}; fmtSize(bytes)
 *   waves(tasks, slots) = ceil(tasks / slots); parallelism(tasks, slots) = min(tasks, slots)
 *   schedule(taskMs[], slots, startMs?) -> {slot, startMs, endMs}[]; makespan(taskMs, slots); utilization(taskMs, slots); runningAt(runs, tMs)
 *   splitBytes(fileBytes[], {maxPartitionBytes?, openCostInBytes?, cores, splittable?}) -> maxSplitBytes
 *   inputPartitions(fileBytes[], conf) -> {index, bytes, pieces[{file, offset, length}], files}[]
 *   hashDest(key, n) (illustrative FNV-1a mod n); shuffleStats(M, N, bytes, executors?) -> {blocks, writeBytes, readBytes, bytesPerReducer, bytesPerBlock, remoteBytes}
 *   broadcastBytes(tableBytes, executors)
 */

export * from "./world";
export * from "./parts";
export * from "./model";
