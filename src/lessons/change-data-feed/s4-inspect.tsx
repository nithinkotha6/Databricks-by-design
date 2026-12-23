"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { HallBase, keyTag, stripAt } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { VERSION_OPTIONS } from "./controls";
import { KIND_OPTIONS, ModelOutput, RealOutput } from "./drawer";
import { Strips } from "./feed";
import { CHANGE_GLOSS, boardIndices, clockOf, rowsBetween, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { REAL_CDF } from "./real";
import { useCdf, type Kind } from "./store";
import { BOARD_RAISED } from "./world";

/* Step 4 · Inspect: `table_changes('contoso.silver.orders', from)` in the Inspect drawer: the real captured rows of a Delta run, and this lesson's model rows (the ones on the board). */

const ST = BOARD_RAISED;
const T = { end: 1800, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function useOutput() {
  const from = useCdf((s) => s.from4);
  const kind = useCdf((s) => s.kind4);
  const row = useCdf((s) => s.row4);
  const rows = rowsBetween(from).filter((r) => kind === "all" || (kind === "update" ? r._change_type.startsWith("update") : r._change_type === kind));
  return { from, kind, row, rows };
}

function Scene() {
  const { rows, row } = useOutput();
  const idx = boardIndices(rows);
  const slot = row === null ? -1 : idx.indexOf(row);
  const picked = row === null ? null : rows[row];
  const items: PlateItem[] = [
    { id: "board", at: [35, 19.4, 3.4], dx: -300, dy: -40, factory: ["OUTBOUND BULLETIN", `${rows.length} ROWS, ${idx.length} SHOWN`], technical: ["table_changes output", `${rows.length} rows, ${idx.length} shown`] },
    ...(picked && slot >= 0
      ? [{ id: "row", at: stripAt(slot), dx: slot % 2 ? 40 : -300, dy: slot % 2 ? -8 : 36, ring: "var(--focus-ring)", factory: [`${picked._change_type.toUpperCase()} ${keyTag(picked.order_id)}`, CHANGE_GLOSS[picked._change_type].toUpperCase()], technical: [`_change_type = ${picked._change_type}`, `v${picked._commit_version} · ${clockOf(picked._commit_timestamp)}`] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <g key={`${rows.length}-${rows[0]?._commit_version}`}>
          <HallBase zones={["bulletin"]} belt="stopped" bulletin={{ gold: { crates: 2 } }} />
          <Strips strips={idx.map((i) => stripOf(rows[i]))} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { from, kind, row, rows } = useOutput();
  const set = useCdf((s) => s.set);
  const showMe = () => {
    open();
    [0, Math.max(0, rows.findIndex((r) => r._change_type === "update_postimage")), rows.length - 1].forEach((i, k) => schedule(() => set({ row4: i }), 600 + k * 1300));
  };
  const tabs = [
    ...(REAL_CDF ? [{ id: "real", label: "Captured run (real)", content: <RealOutput real={REAL_CDF} /> }] : []),
    {
      id: "model",
      label: "This lesson's rows (model)",
      content: <ModelOutput from={from} kind={kind} rows={rows} row={row} onKind={(k: Kind) => set({ kind4: k, row4: null })} onRow={(i) => set({ row4: i })} />,
    },
  ];
  return (
    <>
      <MiniOverlay label="table_changes" value={`from v${from} · ${rows.length} rows${row === null ? "" : ` · row ${row + 1}`}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Start version" value={String(from)} onChange={(v) => set({ from4: Number(v), row4: null })} options={VERSION_OPTIONS} />
        <ControlSegmented<Kind> label="Change types" value={kind} onChange={(k) => set({ kind4: k, row4: null })} options={KIND_OPTIONS} />
        <ControlButton onClick={open}>Open the output</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="table_changes output" tabs={tabs} />
    </>
  );
}

function Panel() {
  const { from, rows, row } = useOutput();
  const picked = row === null ? null : rows[row];
  const facts: Fact[] = [
    { id: "from", label: "Start version", value: `v${from}`, sub: "inclusive; the end is the latest" },
    { id: "rows", label: "Rows returned", value: rows.length, sub: "this lesson's model, illustrative" },
    { id: "cols", label: "Added columns", value: 3, sub: "_change_type, _commit_version, _commit_timestamp" },
    { id: "real", label: "Captured run", value: REAL_CDF ? `${REAL_CDF.rows.length} rows` : "none", sub: REAL_CDF ? "real Delta rows: see the first tab" : "not captured" },
    ...(picked ? [{ id: "picked", label: "Row picked", value: picked._change_type, sub: `${keyTag(picked.order_id)} · v${picked._commit_version}` } satisfies Fact] : []),
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} action={<InspectCard label="Open the output" onOpen={open} />} log={[]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "table_changes",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "query", label: "Query runs", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bulletin-board", "change-strip", "table-bay"]), context: [] },
  realNames: REAL_NAMES[4],
};
