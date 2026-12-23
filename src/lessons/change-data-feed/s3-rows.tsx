"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { HallBase, keyTag, stripAt, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { RowsCard } from "./cards";
import { VERSION_OPTIONS } from "./controls";
import { Strips } from "./feed";
import { CHANGE_GLOSS, boardIndices, clockOf, commitOf, countTypes, rowsOfCommit, stripOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdf } from "./store";
import { BOARD } from "./world";

/* Step 3 · Change rows: pick a commit and a row; each strip on the board is one change row with its `_change_type`, `_commit_version` and `_commit_timestamp`. */

const ST = BOARD;
const T = { post: 800, end: 4600 } as const;
const GAP = 240;

function useRows() {
  const commit = useCdf((s) => s.commit);
  const row = useCdf((s) => s.row3);
  const rows = rowsOfCommit(commit);
  const idx = boardIndices(rows);
  return { commit, row, rows, idx, shown: idx.map((i) => rows[i]) };
}

function Scene() {
  const { commit, row, rows, idx, shown } = useRows();
  const set = useCdf((s) => s.set);
  const end = T.post + shown.length * GAP + 700;
  const [started, posted] = usePassedEach([T.post, end]);
  const picked = row === null ? null : rows[row];
  const slot = row === null ? -1 : idx.indexOf(row);
  const items: PlateItem[] = [
    { id: "board", at: [35, 19.4, 3.4], dx: -280, dy: -44, factory: [`COMMIT v${commit}`, `${rows.length} CHANGE ROWS`], technical: [`_commit_version = ${commit}`, `${rows.length} change rows`] },
    ...(picked && slot >= 0 && posted
      ? [{ id: "row", at: stripAt(slot), dx: slot % 2 ? 40 : -300, dy: slot % 2 ? -10 : 40, ring: "var(--focus-ring)", factory: [`${picked._change_type.toUpperCase()} ${keyTag(picked.order_id)}`, CHANGE_GLOSS[picked._change_type].toUpperCase()], technical: [`_change_type = ${picked._change_type}`, `_commit_timestamp ${clockOf(picked._commit_timestamp)}`] } satisfies PlateItem]
      : []),
    ...(picked && slot < 0
      ? [{ id: "row", at: [35, 19.4, 1.4] as const, dx: -300, dy: 70, ring: "var(--focus-ring)", factory: [`ROW ${(row ?? 0) + 1} OF ${rows.length}`, "NO ROOM ON THE BOARD"], technical: [`row ${(row ?? 0) + 1}: ${picked._change_type}`, "not drawn"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <g key={commit}>
          <HallBase zones={["bulletin"]} belt="stopped" bulletin={{ posting: started && !posted, gold: { crates: 2 } }} />
          <Strips strips={shown.map(stripOf)} from={T.post} gap={GAP} />
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RowsCard y={560} version={commit} rows={rows} row={row} onRow={(i) => set({ row3: i })} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { commit, rows, row } = useRows();
  const set = useCdf((s) => s.set);
  const restart = (v: number) => {
    player.reset();
    set({ commit: v, row3: null });
    player.play();
  };
  const showMe = () => {
    const pairs = rows.findIndex((r) => r._change_type === "update_preimage");
    [0, pairs, pairs + 1, rows.length - 1].filter((i, k, a) => i >= 0 && a.indexOf(i) === k).forEach((i, k) => schedule(() => set({ row3: i }), 600 + k * 1400));
  };
  return (
    <>
      <MiniOverlay label="Commit" value={`v${commit} · ${rows.length} rows${row === null ? "" : ` · row ${row + 1} picked`}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Commit" value={String(commit)} onChange={(v) => restart(Number(v))} options={VERSION_OPTIONS} />
        <ControlButton onClick={() => restart(commit)}>Post it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { commit, rows, row } = useRows();
  const n = countTypes(rows);
  const c = commitOf(commit);
  const picked = row === null ? null : rows[row];
  const facts: Fact[] = [
    { id: "commit", label: "Commit", value: `v${commit}`, sub: `${clockOf(c.timestamp)} UTC (illustrative)` },
    { id: "rows", label: "Change rows", value: rows.length, sub: `${n.insert} insert · ${n.update_preimage + n.update_postimage} update · ${n.delete} delete` },
    { id: "pairs", label: "Updates", value: n.update_preimage, sub: "each one is a before row and an after row" },
    { id: "picked", label: "Row picked", value: picked ? picked._change_type : "none", sub: picked ? `${keyTag(picked.order_id)} · v${picked._commit_version}` : "pick one on the card" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● MERGE v${commit} commits and posts its change rows` },
    { at: T.post + 400, line: `● ${n.update_preimage} updates posted as ${n.update_preimage * 2} rows: before and after` },
    { at: T.end - 600, line: `✓ ${rows.length} change rows, each with its type, version and time` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Change rows",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "commit", label: "Commit", at: 0 },
      { id: "post", label: "Rows posted", at: T.post },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bulletin-board", "change-strip", "change-slip", "table-bay"]), context: [] },
  realNames: REAL_NAMES[3],
};
