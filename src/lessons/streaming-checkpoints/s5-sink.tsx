"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, Mover, pageAt, SINK_TABLE_F, trayPath, usePassedEach, viewOf, type LogRow } from "../conveyor-hall";
import { BATCH, BATCH_VERSION, DELTA_TXN, FIRST_VERSION, ROWS_AFTER, ROWS_BEFORE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Hall } from "./run";
import { txnTab } from "./drawer";
import { useCk, type Arrival } from "./store";

/* Step 5 · Mechanism — the Delta sink stamps each commit with the query id and the batch number: a batch it already has is skipped. (The txn action is documented, not captured.) */

const ST = viewOf({ c0: 20, c1: 39, r0: 2, r1: 14, h: 0 }, 220, 350);
const T = { arrive: 1500, check: 1900, write: 2400, seal: 3000, done: 3500, end: 4600 } as const;
const HISTORY: LogRow[] = [4, 5, 6].map((n) => ({ n, planned: true, done: true }));
const OLD_PAGES = Array.from({ length: 6 }, (_, i) => FIRST_VERSION + i);

const OPTIONS: Array<{ value: Arrival; label: string }> = [
  { value: "first", label: "First time" },
  { value: "again", label: "Again" },
];

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const stampAt = pageAt(6);

function Scene() {
  const arrival = useCk((s) => s.arrival);
  const again = arrival === "again";
  const [checked, written, sealed, done] = usePassedEach([T.check, T.write, T.seal, T.done]);
  const has = again || sealed;
  const log: LogRow[] = [...HISTORY, { n: BATCH, planned: true, done }];
  const items: PlateItem[] = [
    { id: "txn", at: [stampAt[0] + 0.3, stampAt[1] + 0.4, 0.3], dx: -150, dy: 86, factory: ["THE LEDGER KEEPS", "QUERY ID + BATCH NUMBER"], technical: ["txn action", "appId + version (documented)"] },
    ...(checked && !again && !sealed ? [{ id: "new", at: [SINK_TABLE_F.c0 - 0.2, 8, 0.8] as const, dx: -170, dy: -36, ring: "var(--info-text)", factory: [`BATCH ${BATCH}: NO STAMP`, "NEW: WRITE IT"], technical: [`batch ${BATCH} > stored version`, "write and stamp"] }] : []),
    ...(checked && again ? [{ id: "seen", at: [SINK_TABLE_F.c0 - 0.2, 8, 0.8] as const, dx: -170, dy: -36, ring: "var(--skipped-text)", factory: [`BATCH ${BATCH}: STAMP FOUND`, "SEEN: SKIP IT"], technical: [`batch ${BATCH} <= stored version`, "skip: nothing written"] }] : []),
    ...(sealed && !again ? [{ id: "page", at: [stampAt[0] + 0.3, stampAt[1] + 0.4, 0.3] as const, dx: -150, dy: 40, ring: "var(--success-text)", factory: [`PAGE v${BATCH_VERSION}`, "STAMPED B7"], technical: [`commit v${BATCH_VERSION}`, `txn version ${BATCH}`] }] : []),
  ];
  return (
    <>
      <World>
        <Hall belt="running" gate="closed" log={log} pages={has ? OLD_PAGES.concat(BATCH_VERSION) : OLD_PAGES} rows={has ? 14 : 12} folder={written && !sealed && !again ? 1 : 0} />
        <Mover path={trayPath("line2", "sink")} t0={300} t1={T.arrive} ease={false} showBefore>
          <BatchTray n={BATCH} state={done ? "committed" : "processing"} rows={4} />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const arrival = useCk((s) => s.arrival);
  const line = useCk((s) => s.line);
  const set = useCk((s) => s.set);
  const restart = (choice: Arrival) => {
    player.reset();
    set({ arrival: choice });
    player.play();
  };
  const [sealed] = usePassedEach([T.seal]);
  return (
    <>
      <MiniOverlay label="Sink table" value={`${arrival === "again" || sealed ? ROWS_AFTER : ROWS_BEFORE} rows`} />
      <ControlsOverlay>
        <ControlSegmented<Arrival> label={`Batch ${BATCH} arrives`} value={arrival} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(arrival)}>Run it again</ControlButton>
        <ShowMeLink onClick={open}>Open the commit</ShowMeLink>
      </ControlsOverlay>
      <InspectDrawer title="A Delta commit with its txn stamp (documented)" tabs={[txnTab(line, (l) => set({ line: l }))]} />
    </>
  );
}

function Panel() {
  const arrival = useCk((s) => s.arrival);
  const again = arrival === "again";
  const [checked, sealed, done] = usePassedEach([T.check, T.seal, T.done]);
  const facts: Fact[] = [
    { id: "stamp", label: "Stamp on the ledger", value: `${DELTA_TXN.txn.appId.slice(0, 8)}… · ${BATCH}`, sub: "query id · batch (placeholders)" },
    { id: "verdict", label: "The sink says", value: checked ? (again ? "seen: skip" : "new: write") : "checking…", sub: checked ? (again ? "stamp found for batch 7" : "no stamp for batch 7 yet") : "looking at the stamps", live: !checked },
    { id: "written", label: "Rows written", value: checked ? (again ? 0 : sealed ? 24 : "…") : "—", unit: checked && (again || sealed) ? "rows" : undefined, sub: "illustrative: 24 a batch" },
    { id: "table", label: "Rows in the table", value: again || sealed ? ROWS_AFTER : ROWS_BEFORE, unit: "rows", sub: done ? "each row once" : "illustrative", live: !done },
  ];
  const log = useTimedLog("s5", [
    { at: T.arrive, line: `● B${BATCH} arrives at the sink` },
    { at: T.check, line: "● The sink checks the stamps for this query id" },
    { at: again ? T.check : T.seal, line: again ? "⦸ Seen batch: skipped, nothing written" : `✓ New batch: written, stamped v${BATCH_VERSION}, committed` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} action={<InspectCard label="Open the commit (documented)" onOpen={open} />} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Sink",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "B7 arrives", at: T.arrive },
      { id: "check", label: "Check the stamps", at: T.check },
      { id: "commit", label: "Commit or skip", at: T.seal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger", "ledger-page", "batch-tray", "table-bay"]), context: [] },
  realNames: REAL_NAMES[5],
};
