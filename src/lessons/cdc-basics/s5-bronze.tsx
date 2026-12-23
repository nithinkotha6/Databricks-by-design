"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BRONZE_NAME, ChangeSlip, HallBase, Mover, ORDER_BATCHES, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BronzeCard } from "./cards";
import { BATCH_COUNT, BATCH_SIZES, bronzeRows, fileName, LAND, landEnd, repeatedKeys } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BronzeTable } from "./parts";
import { useCdc } from "./store";
import { BRONZE_F, dropToBronze, ST } from "./world";

/* Step 5 · Mechanism — ILLUSTRATIVE SCENARIO: change files land and are read into append-only bronze; each batch is a new file, every slip a new row, nothing is updated or removed. */

const END = landEnd(1) + 400;
const slipAt = (i: number) => LAND.first + i * LAND.gap;

function Scene() {
  const landed = useCdc((s) => s.landed);
  const batch = ORDER_BATCHES[landed - 1];
  const done = usePassedEach(batch.map((_, i) => slipAt(i) + LAND.ride));
  const before = bronzeRows(landed - 1).length;
  const shown = before + done.filter(Boolean).length;
  const files = Array.from({ length: landed }, (_, i) => ({ i, state: i < landed - 1 || done.every(Boolean) ? ("live" as const) : ("new" as const) })).filter((f) => f.i < landed - 1 || done[0]);
  const items: PlateItem[] = [
    { id: "files", at: [8, 8, 0.4], dx: -40, dy: -90, factory: ["CHANGE FILES LAND", "ILLUSTRATIVE SCENARIO"], technical: ["Auto Loader reads the files", `orders_changes/${fileName(landed)}`] },
    { id: "bronze", at: [(BRONZE_F.c0 + BRONZE_F.c1) / 2, BRONZE_F.r1, 0.9], dx: 60, dy: 20, factory: ["BRONZE: EVERY SLIP KEPT", "APPEND-ONLY"], technical: [BRONZE_NAME, "Delta table, append only"] },
    { id: "desk", at: [23.7, 8, 1.2], dx: -30, dy: -78, factory: ["THE DESK WAITS", "APPLYING IS A SEPARATE STEP"], technical: ["Apply to silver", "MERGE: lesson 08.02"] },
  ];
  return (
    <>
      <World>
        <HallBase />
        <BronzeTable files={files} />
        {batch.map((s, i) => (
          <Mover key={`${landed}-${s.id}`} path={dropToBronze()} t0={slipAt(i)} t1={slipAt(i) + LAND.ride} ease={false} showAfter={false}>
            <ChangeSlip op={s.op} k={s.key} seq={s.seq} />
          </Mover>
        ))}
      </World>
      <AnchoredPlates station={ST.landing} items={items} />
      <Screen>
        <BronzeCard landed={landed} shown={shown} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const landed = useCdc((s) => s.landed);
  const set = useCdc((s) => s.set);
  const land = (n: number) => {
    player.reset();
    set({ landed: n });
    player.play();
  };
  const showMe = () => {
    let at = 0;
    for (let n = 1; n <= BATCH_COUNT; n++) {
      schedule(() => land(n), at);
      at += landEnd(n) + 200;
    }
  };
  return (
    <>
      <MiniOverlay label="Records in bronze" value={`${bronzeRows(landed).length} · none changed`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Batches landed"
          value={String(landed)}
          onChange={(v) => land(Number(v))}
          options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))}
        />
        <ControlButton onClick={() => land(Math.min(BATCH_COUNT, landed + 1))} disabled={landed >= BATCH_COUNT}>
          Land the next batch
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const landed = useCdc((s) => s.landed);
  const rows = bronzeRows(landed);
  const facts: Fact[] = [
    { id: "rows", label: "Records in bronze", value: rows.length, sub: `${landed} ${landed === 1 ? "file" : "files"} of ${BATCH_SIZES.slice(0, landed).join(" + ")} (illustrative)` },
    { id: "ops", label: "Inserts · updates · deletes", value: `${rows.filter((s) => s.op === "I").length} · ${rows.filter((s) => s.op === "U").length} · ${rows.filter((s) => s.op === "D").length}`, sub: "a delete is a row, not a gap" },
    { id: "twice", label: "Keys that appear again", value: repeatedKeys(landed), sub: "same key, a later slip" },
    { id: "changed", label: "Rows updated or removed", value: 0, sub: "bronze only ever appends" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: `● Batch ${landed}: ${BATCH_SIZES[landed - 1]} change records land in a new file` },
    { at: LAND.first + LAND.ride, line: "● Each record is appended to bronze as a new row" },
    { at: landEnd(landed) - 400, line: "✓ Nothing was updated or removed: bronze kept every slip" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST.landing,
  zone: "Bronze",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "files", label: "Files land", at: 0 },
      { id: "append", label: "Appended", at: LAND.first + LAND.ride },
      { id: "kept", label: "Kept", at: END - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "table-bay", "conveyor-belt", "crate"]), context: [] },
  realNames: REAL_NAMES[5],
};
