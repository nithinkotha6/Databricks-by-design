"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { cardSlot, usePassedEach } from "../change-desk";
import { AFTER_ONE, answering, cityOf, fabOf, FAB, SLIP_MOVE, slotOf, ST, STOPS, under, verSlot } from "./model";
import { Others, Overwrite, RangesCard, Replace, SlipIn, SlipOnCard, VersionCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScd, type Mode } from "./store";

/* Step 3 · Mechanism: Type 2. The old row is expired (valid_to stamped, is_current false), a new row is inserted. Toggle the type, drag the as-of date. */

const T = { slip: 400, tray: 1400, expire: 2200, insert: 2800, done: 3500, end: 4000 } as const;
const ROWS = fabOf(AFTER_ONE);
const FROM = "88 Harbor Rd, Seattle WA";
const NEW = SLIP_MOVE.image.address;

function Scene() {
  const mode = useScd((s) => s.mode);
  const stop = useScd((s) => s.stop3);
  const [expired, filed, done] = usePassedEach([T.expire, T.insert, T.done]);
  const date = STOPS[stop];
  const hit = answering(AFTER_ONE, date);
  const type2 = mode === "type2";
  const [fc, fr] = cardSlot(slotOf(FAB));
  const slotOfRow = verSlot;
  const items: PlateItem[] = [];
  if (type2 && expired && !done) {
    const [c, r] = slotOfRow(1);
    items.push({ id: "end", at: [c, r, 0.8], ...under(1), ring: "var(--info-text)", factory: ["OLD CARD ENDED", `STAMPED ${ROWS[1].valid_to}`], technical: [`valid_to = ${ROWS[1].valid_to}`, "is_current = false"] });
  }
  if (type2 && filed && !done) {
    const [c, r] = slotOfRow(2);
    items.push({ id: "new", at: [c, r, 0.8], ...under(2), ring: "var(--success-text)", factory: ["NEW CARD FILED", "TRUE UNTIL FURTHER NOTICE"], technical: [`valid_from = ${ROWS[2].valid_from}`, "valid_to = NULL · is_current = true"] });
  }
  if (type2 && done) {
    hit.forEach((row) => {
      const i = ROWS.findIndex((x) => x.valid_from === row.valid_from);
      const [c, r] = slotOfRow(i);
      items.push({ id: "ans", at: [c, r, 0.8], ...under(i), ring: "var(--success-text)", factory: ["THIS CARD ANSWERS", cityOf(row.address).toUpperCase()], technical: [`${row.valid_from} ≤ ${date}`, `${date} < ${row.valid_to ?? "open"}`] });
    });
  }
  if (!type2 && done) {
    items.push({ id: "one", at: [fc, fr, 0.7], dx: -190, dy: -30, ring: "var(--warning-text)", factory: ["ONE CARD ONLY", "NO PAST TO ASK ABOUT"], technical: ["no valid_from / valid_to", "answers for today only"] });
  }
  return (
    <>
      <World>
        <Others except={[FAB]} />
        {type2 ? (
          <>
            <Replace id={FAB} name="Fabrikam" from={cityOf(FROM)} to={cityOf(NEW)} expireAt={T.expire} insertAt={T.insert} />
            <VersionCard slot={0} row={ROWS[0]} />
            <VersionCard slot={1} row={ROWS[1]} retireAt={T.expire} ring={done && hit.includes(ROWS[1])} />
            <VersionCard slot={2} row={ROWS[2]} appearAt={T.insert} ring={done && hit.includes(ROWS[2])} />
          </>
        ) : (
          <Overwrite id={FAB} name="Fabrikam" from={cityOf(FROM)} to={cityOf(NEW)} at={T.expire} />
        )}
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE.seq} t0={T.slip} t1={T.tray} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE.seq} slot={slotOf(FAB)} t0={T.tray} t1={T.expire} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[28, 164, 380, 326]} show={type2 && done}>
          <RangesCard rows={AFTER_ONE} date={date} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const mode = useScd((s) => s.mode);
  const stop = useScd((s) => s.stop3);
  const set = useScd((s) => s.set);
  const [done] = usePassedEach([T.done]);
  const restart = (patch: Partial<{ mode: Mode; stop3: number }> = {}) => {
    const next = { mode, stop3: stop, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ mode: "type2", stop3: 3 });
    schedule(() => set({ stop3: 5 }), T.done + 1400);
    schedule(() => set({ stop3: 3 }), T.done + 3000);
  };
  return (
    <>
      <MiniOverlay label="Rows for Fabrikam" value={mode === "type1" ? 1 : done ? 3 : 2} />
      <ControlsOverlay>
        <ControlSegmented<Mode>
          label="Apply as"
          value={mode}
          onChange={(v) => restart({ mode: v })}
          options={[
            { value: "type1", label: "Type 1" },
            { value: "type2", label: "Type 2" },
          ]}
        />
        <Slider label="As of" value={stop} min={0} max={STOPS.length - 1} step={1} onChange={(v) => set({ stop3: v })} format={(v) => STOPS[v]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const mode = useScd((s) => s.mode);
  const stop = useScd((s) => s.stop3);
  const [expired, , done] = usePassedEach([T.expire, T.insert, T.done]);
  const date = STOPS[stop];
  const row = answering(AFTER_ONE, date)[0];
  const type2 = mode === "type2";
  const facts: Fact[] = [
    { id: "rows", label: "Rows for Fabrikam", value: type2 ? (done ? 3 : 2) : 1, unit: "rows", sub: type2 ? "one per version" : "Type 1 keeps one" },
    { id: "current", label: "Rows with is_current = true", value: 1, sub: type2 ? "the new row" : "the only row" },
    { id: "kept", label: "Old address kept", value: type2 ? (expired ? "Yes" : "not yet") : "No", sub: type2 ? "retired, with its end date" : "overwritten", live: type2 && !expired },
    { id: "asof", label: `Answer as of ${date}`, value: !done ? "—" : type2 ? cityOf(row.address) : "today only", sub: !done ? "after the change" : type2 ? `valid ${row.valid_from} to ${row.valid_to ?? "now"}` : "no history to read" },
  ];
  const log = useTimedLog("s3", [
    { at: T.slip, line: PANELS[3].log[0] },
    { at: type2 ? T.expire : undefined, line: PANELS[3].log[1] },
    { at: type2 ? T.insert : undefined, line: PANELS[3].log[2] },
    { at: type2 ? undefined : T.expire, line: "✓ Card overwritten in place: nothing expired, nothing inserted" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Type 2",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slip", label: "Slip arrives", at: T.slip },
      { id: "expire", label: "Old row expired", at: T.expire },
      { id: "insert", label: "New row inserted", at: T.insert },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["history-drawer", "history-card", "record", "change-slip"]), context: [] },
  realNames: REAL_NAMES[3],
};
