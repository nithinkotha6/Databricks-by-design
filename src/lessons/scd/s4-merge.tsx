"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, TRAY_IN_AT, usePassedEach } from "../change-desk";
import { AFTER_ONE, cityOf, fabOf, FAB, LUCERNE, SLIP_MOVE, SLIP_NEW, SLIP_TAIL, slotOf, ST, TAILSPIN, under, verSlot } from "./model";
import { Appear, Others, Replace, SlipIn, SlipOnCard, SqlCard, VersionCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";

/* Step 4 · Mechanism: the staged-union MERGE. Each move is staged twice (key copy, NULL-key copy); one pass expires the old rows and inserts the new ones. */

const T = { in1: 300, in2: 700, in3: 1100, tray: 1900, stage: 2400, expire: 3200, insert: 4000, end: 4900 } as const;
const ROWS = fabOf(AFTER_ONE);
const LINES = {
  stage: [2, 3, 4, 5, 6, 7, 8],
  expire: [10, 11, 12, 13, 14],
  insert: [15, 16, 17, 18, 19],
} as const;
const FAB_OLD = "Seattle WA";
const TAIL_OLD = "Miami FL";

function Scene() {
  const [staged, expired, inserted] = usePassedEach([T.stage, T.expire, T.insert]);
  const hot = new Set<number>(inserted ? LINES.insert : expired ? LINES.expire : staged ? LINES.stage : []);
  const [lc, lr] = cardSlot(slotOf(LUCERNE));
  const [hc, hr] = verSlot(1);
  const [nc, nr] = verSlot(2);
  const items: PlateItem[] = [];
  if (staged && !expired) items.push({ id: "stage", at: [TRAY_IN_AT[0], TRAY_IN_AT[1], TRAY_IN_AT[2] + 0.2], dx: 30, dy: -50, ring: "var(--info-text)", factory: ["EACH MOVE IS STAGED TWICE", "KEY COPY + NULL-KEY COPY"], technical: ["UNION ALL", "merge_key = key  ·  merge_key = NULL"] });
  if (expired && !inserted) items.push({ id: "exp", at: [hc, hr, 0.8], ...under(1), ring: "var(--info-text)", factory: ["KEY COPY MATCHED", "OLD CARD EXPIRED"], technical: ["WHEN MATCHED → UPDATE", "is_current = false"] });
  if (inserted) {
    items.push({ id: "ins", at: [nc, nr, 0.8], ...under(2), ring: "var(--success-text)", factory: ["NULL-KEY COPY MATCHED NOTHING", "NEW CARD INSERTED"], technical: ["WHEN NOT MATCHED → INSERT", "is_current = true"] });
    items.push({ id: "new", at: [lc, lr, 0.7], dx: -230, dy: -30, ring: "var(--success-text)", factory: ["NEW CUSTOMER", "KEY COPY MATCHED NOTHING"], technical: ["no old row", "WHEN NOT MATCHED → INSERT"] });
  }
  return (
    <>
      <World>
        <Others except={[FAB, TAILSPIN]} />
        <Replace id={FAB} name="Fabrikam" from={FAB_OLD} to={cityOf(SLIP_MOVE.image.address)} expireAt={T.expire} insertAt={T.insert} />
        <Replace id={TAILSPIN} name="Tailspin" from={TAIL_OLD} to={cityOf(SLIP_TAIL.image.address)} expireAt={T.expire} insertAt={T.insert} />
        <Appear id={LUCERNE} name="Lucerne" value={cityOf(SLIP_NEW.image.address)} at={T.insert} />
        <VersionCard slot={0} row={ROWS[0]} />
        <VersionCard slot={1} row={ROWS[1]} retireAt={T.expire} />
        <VersionCard slot={2} row={ROWS[2]} appearAt={T.insert} />
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE.seq} t0={T.in1} t1={T.tray - 400} stay={!staged} />
        <SlipIn op="U" k="TAI" seq={SLIP_TAIL.seq} t0={T.in2} t1={T.tray - 200} stay={!staged} />
        <SlipIn op="I" k="LUC" seq={SLIP_NEW.seq} t0={T.in3} t1={T.tray} stay={!staged} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE.seq} slot={slotOf(FAB)} t0={T.stage} t1={T.expire} />
        <SlipOnCard op="U" k="TAI" seq={SLIP_TAIL.seq} slot={slotOf(TAILSPIN)} t0={T.stage} t1={T.expire} />
        <SlipOnCard op="U" k="NULL" seq={SLIP_MOVE.seq} slot={slotOf(FAB)} t0={T.stage} t1={T.insert} />
        <SlipOnCard op="U" k="NULL" seq={SLIP_TAIL.seq} slot={slotOf(TAILSPIN)} t0={T.stage} t1={T.insert} />
        <SlipOnCard op="I" k="LUC" seq={SLIP_NEW.seq} slot={slotOf(LUCERNE)} t0={T.stage} t1={T.insert} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[28, 160, 368, 458]}>
          <SqlCard hot={hot} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const again = () => {
    player.reset();
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Commits for the whole batch" value="1" />
      <ControlsOverlay>
        <ControlButton onClick={again}>Run it again</ControlButton>
        <ShowMeLink onClick={again} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const [staged, expired, inserted] = usePassedEach([T.stage, T.expire, T.insert]);
  const facts: Fact[] = [
    { id: "batch", label: "Changes in the batch", value: 3, sub: "two moves and a new customer" },
    { id: "staged", label: "Staged source rows", value: staged ? 5 : "—", sub: "3 key copies + 2 NULL-key copies", live: !staged },
    { id: "expired", label: "Rows expired", value: expired ? 2 : 0, sub: "the old Fabrikam and Tailspin rows", live: staged && !expired },
    { id: "inserted", label: "Rows inserted", value: inserted ? 3 : 0, sub: "two new versions and one new customer", live: expired && !inserted },
  ];
  const log = useTimedLog("s4", [
    { at: T.in3, line: PANELS[4].log[0] },
    { at: T.stage, line: PANELS[4].log[1] },
    { at: T.expire, line: PANELS[4].log[2] },
    { at: T.insert, line: PANELS[4].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "One MERGE",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: T.in1 },
      { id: "stage", label: "Staged twice", at: T.stage },
      { id: "expire", label: "Old rows expired", at: T.expire },
      { id: "insert", label: "New rows inserted", at: T.insert },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reconciliation-desk", "change-slip", "history-card", "record"]), context: [] },
  realNames: REAL_NAMES[4],
};
