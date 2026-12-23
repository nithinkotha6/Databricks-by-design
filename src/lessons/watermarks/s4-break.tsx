"use client";

import { useSim, usePassed, useTechnical } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, RAIL, TALLY_AT } from "../conveyor-hall";
import { Board, cOf, Provenance } from "./board";
import { ST, winCols } from "./common";
import { APPEND_REFUSED, EVENTS, FILES, FROM_REAL, NO_WM_KEYS, REFUSED_CODE, STATE_NO_WM, totals } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 4 · Break it — no watermark: the real no-watermark run (state rows per batch), and the real refusal of append mode. */

const T = { first: 600, gap: 700, end: 6600 } as const;
const BT = Array.from({ length: FILES }, (_, i) => T.first + i * T.gap);
const SCALE = 80;
const TRAY: [number, number] = [1.5, 19.8];

function useRun() {
  const mode = useWm((s) => s.mode);
  const k = usePassed(BT);
  const refused = mode === "append";
  const shown = refused ? 0 : k;
  const byWindow = totals(EVENTS.filter((e) => e.file < shown));
  const rows = shown > 0 ? STATE_NO_WM[shown - 1] : null;
  return { mode, refused, shown, byWindow, rows };
}

function RefusedCard() {
  const technical = useTechnical();
  return (
    <Screen>
      <Callout rect={[230, 190, 730, 320]}>
        <div className="h-full rounded-3 border-2 border-danger-border bg-surface-raised p-3 shadow-e2">
          <p className="type-overline text-danger-text">Refused at start</p>
          {technical ? (
            <>
              <p className="mt-1 type-mono-xs text-text-primary">{REFUSED_CODE}</p>
              <p className="mt-1 type-mono-xs text-text-secondary">{APPEND_REFUSED.message.replace(/ SQLSTATE.*$/, "")}</p>
            </>
          ) : (
            <p className="mt-1 type-body text-text-primary">Append writes a window once it is final. With no watermark, nothing is ever final, so the engine will not start the query.</p>
          )}
          <p className="mt-1 type-mono-xs text-text-secondary">{FROM_REAL}</p>
        </div>
      </Callout>
    </Screen>
  );
}

function Scene() {
  const { refused, shown, byWindow, rows } = useRun();
  const windows = byWindow.size;
  const items: PlateItem[] = refused
    ? []
    : [
        { id: "rail", at: [cOf(14), RAIL.r, 0.3], dx: 20, dy: -34, ring: "var(--danger-text)", factory: ["NO WATERMARK", "NOTHING IS EVER FINAL"], technical: ["no withWatermark()", "no window is ever final"] },
        ...(shown > 0
          ? [{ id: "board", at: [TALLY_AT[0] + 8, TALLY_AT[1], 2.4], dx: 24, dy: -40, factory: [`${windows} WINDOWS ON THE BOARD`, "NONE EVER REMOVED"], technical: [`${rows} state rows (the engine's count)`, "state never trimmed"] } satisfies PlateItem]
          : []),
      ];
  return (
    <>
      <World>
        <Board tally={winCols(byWindow)} tallyTitle={refused ? "STATE STORE · NOT STARTED" : "STATE STORE · NO WATERMARK"} meter={rows === null ? 0 : rows / SCALE} watermark={null} watermarkLabel="WM" late={null} />
        {!refused && shown > 0 && <BatchTray c={TRAY[0]} r={TRAY[1]} h={0.1} n={shown - 1} state="committed" rows={4} scale={0.8} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
      {refused ? <RefusedCard /> : <Provenance>{`${FROM_REAL}: the no-watermark run, update mode`}</Provenance>}
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { mode, refused, rows } = useRun();
  const set = useWm((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (m: "update" | "append") => {
    player.reset();
    set({ mode: m });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="State rows (engine's count)" value={refused ? "not started" : rows === null ? "—" : String(rows)} />
      <ControlsOverlay>
        <ControlSegmented<"update" | "append"> label="Output mode" value={mode} onChange={restart} options={[{ value: "update", label: "Update" }, { value: "append", label: "Append" }]} />
        <ShowMeLink onClick={() => restart("update")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { refused, shown, byWindow, rows } = useRun();
  const facts: Fact[] = [
    { id: "windows", label: "Windows on the board", value: refused ? "—" : byWindow.size, unit: refused ? undefined : "windows", sub: refused ? "the query never started" : "none is ever removed", live: !refused && shown < FILES, better: "lower" },
    { id: "rows", label: "State rows (the engine's count)", value: refused || rows === null ? "—" : rows, unit: refused || rows === null ? undefined : "rows", sub: `2 per key; ${NO_WM_KEYS} keys at the end of the run`, better: "lower" },
    { id: "dropped", label: "Orders dropped", value: refused ? "—" : 0, sub: "no watermark: every late order is counted" },
    { id: "mode", label: "Output mode", value: refused ? "append: refused" : "update", sub: refused ? REFUSED_CODE : "writes the windows each batch changed" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog(
    "s4",
    refused
      ? [
          { at: 300, line: "● Stream starts: no watermark, append mode" },
          { at: 900, line: `✕ Refused at start: ${REFUSED_CODE}` },
        ]
      : [
          { at: 300, line: l[0] },
          { at: BT[0] + 100, line: l[1] },
          { at: BT[6] + 400, line: l[2] },
        ],
  );
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "No watermark",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Stream starts", at: 0 },
      { id: "grow", label: "Board grows", at: BT[3] },
      { id: "end", label: "Batch B6", at: BT[6] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["tally-board", "window-band", "record"]), context: [] },
  realNames: REAL_NAMES[4],
};
