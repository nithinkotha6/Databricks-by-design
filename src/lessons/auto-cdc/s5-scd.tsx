"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DESK_F, HISTORY_F, HistoryCard, keyTag, Mover, STATIONS, TARGET_N1, usePassedEach, type LanePath } from "../change-desk";
import { deskPlate, S } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { ClauseCard, RunCards, RunDesk, RunSlips } from "./parts";
import { layout, RULES, scd2Versions, type Layout, type Timing, type Version } from "./run";
import { useAuto, type Scd } from "./store";

/* Step 5 · SCD Type 1 or 2 — the same six slips, one clause apart: overwrite the card, or retire it into the history drawer. */

const ST = STATIONS.deskHist;
const TM: Timing = { start: 500, gap: 450, ride: 1400, seq: 1200, applyGap: 650, file: 700, waveGap: 400 };
const SLIPS = S("s2", "s3", "s7", "s4", "s5", "s6");
const LAY = layout(TARGET_N1, [SLIPS], RULES.auto, TM);
const VERSIONS = scd2Versions(LAY);
const SLOT_OF = (v: Version) => VERSIONS.indexOf(VERSIONS.find((x) => x.key === v.key && x.from === v.from)!);
const FLY = 900;
/** Version cards sit in a 3 × 3 grid in front of the drawer, wider apart than the kit's slots (these cards are wide). */
const slotAt = (i: number): [number, number] => [21.4 + (i % 3) * 3.4, 23.6 + Math.floor(i / 3) * 3.0];
const toSlot = (i: number): LanePath => {
  const [c, r] = slotAt(i);
  return [[DESK_F.c0 + 1, DESK_F.r1 + 0.4, 0.9], [DESK_F.c0 + 1, HISTORY_F.r0 - 0.4, 0.9], [c, r - 0.2, 0.5]];
};

function VersionCard({ v, lay }: { v: Version; lay: Layout }) {
  const slot = SLOT_OF(v);
  const [retired] = usePassedEach([v.ended >= 0 ? lay.items[v.ended].done : Infinity]);
  const card = (c = 0, r = 0) => (
    <HistoryCard c={c} r={r} address={`${keyTag(v.key)} ${v.status}`} from={String(v.from)} to={retired && v.to !== null ? String(v.to) : null} state={retired ? "retired" : "current"} cols="auto" />
  );
  if (v.made < 0) {
    const [c, r] = slotAt(slot);
    return card(c, r);
  }
  const t0 = lay.items[v.made].out;
  return (
    <Mover path={toSlot(slot)} t0={t0} t1={t0 + FLY}>
      {card()}
    </Mover>
  );
}

function useRun() {
  const scd = useAuto((s) => s.scd5);
  return { scd, lay: LAY };
}

function Scene() {
  const { scd, lay } = useRun();
  const packed = VERSIONS.find((v) => v.key === lay.items[4].slip.key && v.status === "packed")!;
  const [late] = usePassedEach([lay.items[packed.made].done]);
  const [x, y] = slotAt(SLOT_OF(packed));
  const items: PlateItem[] = [
    deskPlate("auto"),
    scd === "2"
      ? { id: "drawer", at: [(HISTORY_F.c0 + HISTORY_F.c1) / 2, HISTORY_F.r1, 1.4], dx: -230, dy: -44, factory: ["HISTORY DRAWER", "__START_AT → __END_AT"], technical: ["STORED AS SCD TYPE 2", "__END_AT null = current"] }
      : { id: "drawer", at: [(HISTORY_F.c0 + HISTORY_F.c1) / 2, HISTORY_F.r1, 1.4], dx: -230, dy: -44, factory: ["SCD TYPE 1: NO HISTORY", "ONLY THE CURRENT CARD"], technical: ["STORED AS SCD TYPE 1", "no __START_AT or __END_AT"] },
    ...(scd === "2" && late ? [{ id: "fit", at: [x, y, 1], dx: 0, dy: 74, ring: "var(--success-text)", factory: ["#4: THE LATE SLIP FITS", "INTO ITS PLACE IN THE HISTORY"], technical: ["seq 5 inserted in sequence order", "pending 0-5, packed 5-7, shipped 7-"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunDesk lay={lay} desk="auto" />
        <RunCards lay={lay} />
        {scd === "2" && VERSIONS.map((v) => <VersionCard key={`${v.key}-${v.from}`} v={v} lay={lay} />)}
        <RunSlips lay={lay} desk="auto" from={17.5} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { scd, lay } = useRun();
  const set = useAuto((s) => s.set);
  const made = usePassedEach(VERSIONS.map((v) => (v.made < 0 ? 0 : lay.items[v.made].out))).filter(Boolean).length;
  const restart = (v: Scd) => {
    player.reset();
    set({ scd5: v });
    player.play();
  };
  return (
    <>
      <ClauseCard
        title="The flow's last clause"
        lines={[
          { text: "KEYS (order_id)" },
          { text: "APPLY AS DELETE WHEN op = 'D'" },
          { text: "SEQUENCE BY seq" },
          { text: "COLUMNS * EXCEPT (op, seq)" },
          { text: `STORED AS SCD TYPE ${scd};`, on: true },
        ]}
        note={scd === "2" ? "Optional: TRACK HISTORY ON * EXCEPT (price)" : "Type 1 is the default when the clause is left out."}
      />
      <MiniOverlay label="History cards" value={scd === "2" ? `${made} of ${VERSIONS.length}` : "none kept"} />
      <ControlsOverlay>
        <ControlSegmented<Scd>
          label="STORED AS"
          value={scd}
          onChange={restart}
          options={[
            { value: "1", label: "SCD TYPE 1" },
            { value: "2", label: "SCD TYPE 2" },
          ]}
        />
        <ControlButton onClick={() => restart(scd)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { scd, lay } = useRun();
  const [done] = usePassedEach([lay.end - 1500]);
  const facts: Fact[] = [
    { id: "stored", label: "Stored as", value: `SCD TYPE ${scd}`, sub: scd === "1" ? "the default" : "keeps every version" },
    { id: "cols", label: "Columns the table gains", value: scd === "2" ? "__START_AT, __END_AT" : "none", sub: scd === "2" ? "the SEQUENCE BY values; __END_AT null = current" : "only the current card" },
    { id: "v4", label: "Versions of order #4", value: done ? (scd === "2" ? 3 : 1) : "—", sub: scd === "2" ? "pending, packed (5-7), shipped (7-)" : "shipped" },
    { id: "rows", label: "Rows kept for the six slips' orders", value: done ? (scd === "2" ? VERSIONS.length : lay.table.filter((r) => lay.items.some((i) => i.slip.key === r.order_id)).length) : "—", sub: scd === "2" ? "including the retired and the removed" : "current cards only" },
  ];
  const log = useTimedLog("s5", [
    { at: lay.items[0].depart, line: "● Six slips leave the source" },
    { at: lay.waves[0].seqStart, line: "● The arm orders them by seq" },
    { at: lay.waves[0].applyStart, line: scd === "2" ? "● Each change retires a card into the history drawer" : "● Each change overwrites its card" },
    { at: lay.waves[0].applyEnd, line: scd === "2" ? "✓ The late seq 5 slip sits between pending and shipped" : "✓ Only the current cards remain" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "History",
  script: {
    duration: LAY.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Slips arrive", at: LAY.items[0].depart },
      { id: "sequence", label: "Sequencing", at: LAY.waves[0].seqStart },
      { id: "file", label: "Filing", at: LAY.waves[0].applyStart },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "history-drawer", "history-card", "record"]), context: [] },
  realNames: REAL_NAMES[5],
};
