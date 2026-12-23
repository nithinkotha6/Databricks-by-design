"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { WorldLine } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { BELT_H, BELT_R, ChangeSlip, HallBase } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fieldsTab, rawTab, SHAPE_NAME } from "./drawer";
import { PART_ORDER, PARTS, SLIP, VENDOR_PART } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdc, type Part, type Shape } from "./store";
import { BIG_SLIP_AT, ST } from "./world";

/* Step 4 · Inspect — a documented shape (SQL Server change table or Debezium envelope) in the Inspect drawer: each field lights the part of the slip it carries. Placeholder values. */

const T = { end: 1800, inspect: 900 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const AT: Record<Part, { dx: number; dy: number }> = { op: { dx: -300, dy: -20 }, key: { dx: 20, dy: -70 }, seq: { dx: 40, dy: 45 }, image: { dx: -300, dy: 40 } };

function Scene() {
  const shape = useCdc((s) => s.shape);
  const part = useCdc((s) => s.shapePart);
  const plate = (p: Part): PlateItem => ({
    id: p,
    at: BIG_SLIP_AT,
    ...AT[p],
    ring: "var(--focus-ring)",
    factory: [PARTS[p].label.toUpperCase(), `CARRIED BY ${VENDOR_PART[shape][p].toUpperCase()}`],
    technical: [VENDOR_PART[shape][p], SHAPE_NAME[shape]],
  });
  return (
    <>
      <World>
        <HallBase />
        <WorldLine points={[[BIG_SLIP_AT[0], BELT_R, BELT_H], [BIG_SLIP_AT[0], BELT_R, BIG_SLIP_AT[2]]]} stroke="var(--mat-paper-edge)" dash="2 3" opacity={0.8} />
        <ChangeSlip c={BIG_SLIP_AT[0]} r={BIG_SLIP_AT[1]} h={BIG_SLIP_AT[2]} op={SLIP.op} k={SLIP.key} seq={SLIP.seq} scale={2.2} />
      </World>
      <AnchoredPlates station={ST.inspect} items={PART_ORDER.map(plate)} show={(p) => p.id === part} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const shape = useCdc((s) => s.shape);
  const part = useCdc((s) => s.shapePart);
  const set = useCdc((s) => s.set);
  const showMe = () => {
    open();
    PART_ORDER.forEach((p, i) => schedule(() => useCdc.getState().set({ shapePart: p }), 600 + i * 1500));
  };
  return (
    <>
      <MiniOverlay label="Shape on show" value={part ? `${shape === "sqlserver" ? "SQL Server" : "Debezium"} · ${PARTS[part].label}` : shape === "sqlserver" ? "SQL Server" : "Debezium"} />
      <ControlsOverlay>
        <ControlSegmented<Shape>
          label="Shape"
          value={shape}
          onChange={(v) => set({ shape: v, shapePart: null })}
          options={[
            { value: "sqlserver", label: "SQL Server" },
            { value: "debezium", label: "Debezium" },
          ]}
        />
        <ControlButton onClick={open}>Open the record</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="A change record: documented shape" tabs={[fieldsTab(shape, part, (p) => set({ shapePart: p })), rawTab(shape)]} />
    </>
  );
}

function Panel() {
  const shape = useCdc((s) => s.shape);
  const part = useCdc((s) => s.shapePart);
  const v = VENDOR_PART[shape];
  const facts: Fact[] = [
    { id: "shape", label: "Shape on show", value: SHAPE_NAME[shape], sub: "from the vendor docs; values are placeholders" },
    { id: "update", label: "Records for one update", value: shape === "sqlserver" ? 2 : 1, sub: shape === "sqlserver" ? "old values (3) and new values (4)" : "before and after in one envelope" },
    { id: "op", label: "Operation field", value: v.op, sub: shape === "sqlserver" ? "1 delete · 2 insert · 3 · 4 update" : "c create · u update · d delete · r read" },
    { id: "seq", label: "Sequence field", value: part === "seq" ? v.seq : shape === "sqlserver" ? "__$start_lsn" : "source.change_lsn", sub: "the log sequence number (LSN)" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● A change record reached the belt" },
    { at: 500, line: `● Shape on show: ${SHAPE_NAME[shape]} (documented, not captured)` },
    { at: T.inspect, line: "✓ Operation, key, sequence number and row image are all there" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<InspectCard label="Open the record" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST.inspect,
  zone: "Change record",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "slip", label: "Slip raised", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["change-slip", "source-depot", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[4],
};
