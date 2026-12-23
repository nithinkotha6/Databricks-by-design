"use client";

import { GitMerge } from "lucide-react";
import { useGate, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, InventoryCard, TRAY_IN_AT, usePassedEach, useStateAt } from "../change-desk";
import { AFTER_TWO, answering, cityOf, currentCount, fabOf, FAB, OVERLAP_DATE, overlapCount, SLIP_MOVE, SLIP_MOVE2, ST, under, verSlot } from "./model";
import { DeskCard, Others, RangesCard, SlipIn, SlipOnCard, VersionCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScd } from "./store";

/* Step 5 · Break it: two changes for one customer in one batch. Applied in arrival order, each against the table as it was, they leave overlapping validity ranges (MODELLED). */

const G = 2200;
const T = { in1: 300, in2: 700, stage: G + 400, retire: G + 1200, newer: G + 1800, last: G + 2400, done: G + 3000, end: G + 3500 } as const;
const OLD = "Seattle WA";
const PORTLAND = cityOf(SLIP_MOVE.image.address);
const BOISE = cityOf(SLIP_MOVE2.image.address);

/** Slot 0 of the desk: Seattle, expired, then Portland; in sequence order Portland is then expired in turn and Boise takes the slot. */
function FabCard({ ordered }: { ordered: boolean }) {
  const phase = useStateAt<"seattle" | "gone" | "portland" | "gone2" | "boise">(
    [[T.retire, "gone"], [T.newer, "portland"], ...(ordered ? ([[T.last - 400, "gone2"], [T.last, "boise"]] as const) : [])],
    "seattle",
  );
  const value = phase === "seattle" || phase === "gone" ? OLD : phase === "portland" || phase === "gone2" ? PORTLAND : BOISE;
  return <DeskCard id={FAB} name="Fabrikam" value={value} state={phase === "seattle" ? "live" : phase === "gone" || phase === "gone2" ? "deleted" : "new"} />;
}

/** The second current card of the broken run: it stands beside the first one. */
function SecondCard() {
  const here = useStateAt<"no" | "yes">([[T.last, "yes"]], "no") === "yes";
  const [c, r] = cardSlot(8);
  return here ? <InventoryCard c={c} r={r} k="Fabrikam" value={BOISE} state="new" /> : null;
}

function Scene() {
  const ordered = useScd((s) => s.ordered);
  const [pair, staged, done] = usePassedEach([T.in2 + 1000, T.stage, T.done]);
  const rows = AFTER_TWO(ordered);
  const fab = fabOf(rows);
  const hit = answering(rows, OVERLAP_DATE);
  const items: PlateItem[] = [];
  if (pair && !staged) items.push({ id: "pair", at: [TRAY_IN_AT[0], TRAY_IN_AT[1], TRAY_IN_AT[2] + 0.2], dx: 30, dy: -50, ring: "var(--warning-text)", factory: ["ONE CUSTOMER, TWO CHANGES", "SEQ 1 AND SEQ 2"], technical: ["same key twice in one batch", "seq 1 (2026-04-10), seq 2 (2026-04-20)"] });
  if (done && !ordered) {
    const [pc, pr] = verSlot(3);
    items.push({ id: "two", at: [pc, pr, 0.8], ...under(3), ring: "var(--danger-text)", factory: ["TWO CURRENT CARDS", "THE RANGES OVERLAP"], technical: ["2 rows with is_current = true", `Seattle closed ${fab[1].valid_to}, overlapping`] });
  }
  if (done && ordered) {
    const [pc, pr] = verSlot(3);
    items.push({ id: "clean", at: [pc, pr, 0.8], ...under(3), ring: "var(--success-text)", factory: ["ONE CURRENT CARD", "RANGES CHAIN, NO OVERLAP"], technical: ["1 row with is_current = true", "valid_to = next valid_from"] });
  }
  return (
    <>
      <World>
        <Others except={[FAB]} />
        <FabCard ordered={ordered} />
        {!ordered && <SecondCard />}
        <VersionCard slot={0} row={fab[0]} />
        <VersionCard slot={1} row={fab[1]} retireAt={T.retire} ring={done && hit.includes(fab[1])} />
        <VersionCard slot={2} row={fab[2]} appearAt={T.newer} retireAt={fab[2].valid_to === null ? undefined : T.last} ring={done && hit.includes(fab[2])} />
        <VersionCard slot={3} row={fab[3]} appearAt={T.last} ring={done && hit.includes(fab[3])} />
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE.seq} t0={T.in1} t1={T.in1 + 1000} stay={!staged} />
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE2.seq} t0={T.in2} t1={T.in2 + 1000} stay={!staged} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE.seq} slot={0} t0={T.stage} t1={T.retire} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE2.seq} slot={0} t0={T.stage} t1={T.newer} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[28, 164, 380, 326]} show={done}>
          <RangesCard rows={rows} date={OVERLAP_DATE} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting, released } = useGate("apply");
  const ordered = useScd((s) => s.ordered);
  const set = useScd((s) => s.set);
  const [done] = usePassedEach([T.done]);
  // Reset wipes the step's slice, so set the choice after it; the learner already pressed the button once, so the rerun does not wait.
  const rerun = (choice: boolean) => {
    player.reset();
    set({ ordered: choice });
    player.release("apply");
  };
  const rows = AFTER_TWO(ordered);
  return (
    <>
      <MiniOverlay label="Current rows for Fabrikam" value={done ? currentCount(rows) : "—"} />
      <ControlsOverlay>
        <LargeControl
          icon={<GitMerge size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          label="Apply both changes"
          state={released ? "ran" : waiting ? "ready" : "wait"}
          disabled={!waiting}
          onClick={() => player.release("apply")}
          title={waiting ? undefined : "Both changes arrive first; then you apply them"}
        />
        <ControlSegmented<"unordered" | "ordered">
          label="What-if · Apply"
          value={ordered ? "ordered" : "unordered"}
          onChange={(v) => rerun(v === "ordered")}
          options={[
            { value: "unordered", label: "Unordered" },
            { value: "ordered", label: "By sequence" },
          ]}
        />
        <ControlButton onClick={() => rerun(ordered)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("apply")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const ordered = useScd((s) => s.ordered);
  const [done] = usePassedEach([T.done]);
  const rows = AFTER_TWO(ordered);
  const fab = fabOf(rows);
  const current = currentCount(rows);
  const overlaps = overlapCount(rows);
  const answers = answering(rows, OVERLAP_DATE).length;
  const facts: Fact[] = [
    { id: "current", label: "Rows with is_current = true", value: done ? current : "—", sub: "there should be exactly one", better: "lower", live: !done },
    { id: "overlap", label: "Overlapping pairs of rows", value: done ? overlaps : "—", sub: done ? (overlaps ? "ranges cover the same days" : "each range starts where the last ended") : "after the batch is applied", better: "lower" },
    { id: "answers", label: `Rows that answer ${OVERLAP_DATE}`, value: done ? answers : "—", sub: done ? (answers === 1 ? "one answer, as it should be" : "an ambiguous answer") : "after the batch is applied" },
    { id: "closed", label: "Seattle row closed on", value: fab[1].valid_to ?? "—", sub: ordered ? "the date of the first change" : "the date of the last change to arrive" },
  ];
  const log = useTimedLog("s5", [
    { at: T.in2, line: PANELS[5].log[0] },
    { at: ordered ? undefined : T.stage, line: PANELS[5].log[1] },
    { at: ordered ? undefined : T.done, line: PANELS[5].log[2] },
    { at: ordered ? T.stage : undefined, line: "● Applied by sequence: each change sees the result of the one before" },
    { at: ordered ? T.done : undefined, line: PANELS[5].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Break it",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Two changes arrive", at: T.in1 },
      { id: "apply", label: "Apply both changes", at: G, gate: "apply", soft: true },
      { id: "retire", label: "Seattle closed", at: T.retire },
      { id: "newer", label: "New rows filed", at: T.newer },
      { id: "result", label: "Result", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["history-card", "history-drawer", "change-slip", "record"]), context: [] },
  realNames: REAL_NAMES[5],
};
