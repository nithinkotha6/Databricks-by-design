"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, plural } from "../ledger-room/artifacts";
import { FILES, file, LAST_VERSION } from "../ledger-room/story";
import { Actor, RestingPage, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, pageSlot, standAt } from "../delta-log/world";
import { KEY, LIVE, TABLE_ROWS } from "./model";
import { DmlCrate, SlotMark, SlotRing } from "./parts";
import { originalInfo, WRITER_HOVER } from "./run";
import { PANELS, REAL_NAMES } from "./panels";
import { plateAt, RIGHT, slotTop, STATIONS } from "./world";

/* Step 1 · Setup — immutable files, mutable table: a job tries to edit file H in place, and the sealed crate refuses. */

const ST = STATIONS.rest;
const T = { walk: 400, ask: 1200, try: 3300, ledger: 5000, end: 6600 } as const;
const H = file("H");

const START = standAt("yard", 5.6, 6.3);
const WALK = route(T.walk, 2.4, [START, [6.0, 16.9], [6.0, 16.2], [4.8, 13.7]]);
const JOB: Key[] = [[0, START[0], START[1]], ...WALK.keys];

function Scene() {
  const [asked, tried, ledger] = usePassedEach([T.ask, T.try, T.ledger]);
  const page = pageSlot(LAST_VERSION);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/"] },
    ...(asked && !tried ? [{ id: "ask", ...plateAt(slotTop(H.slot, 1, 0.1), RIGHT.x0, RIGHT.bottoms[0]), ring: "var(--focus-ring)", factory: ["THE ORDER IS IN FILE H"], technical: [`order_id ${KEY.H}`, "in file H"] } satisfies PlateItem] : []),
    ...(tried ? [{ id: "try", ...plateAt(slotTop(H.slot, 1, 0.5), RIGHT.x0, RIGHT.bottoms[0]), ring: "var(--warning-text)", factory: ["SEALED: FILES NEVER CHANGE"], technical: ["Parquet is immutable", "no in-place edit"] } satisfies PlateItem] : []),
    ...(ledger ? [{ id: "ledger", at: at("room", page.u + 0.3, page.v + 0.4, 0.2), dx: 30, dy: 38, ring: "var(--success-text)", factory: ["THE LEDGER CAN CHANGE"], technical: ["a new commit", "= a new table version"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {FILES.map((f) => (
          <DmlCrate key={f.id} slot={f.slot} info={originalInfo(f.id, f.removedAt !== null ? "Removed at v4; it stays in the yard until VACUUM" : "In the table")} life={f.removedAt !== null ? { removeAt: -1 } : {}} />
        ))}
        <SlotRing slot={H.slot} from={T.ask} />
        <SlotMark slot={H.slot} kind="lock" at={T.try} />
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <RestingPage key={v} v={v} ring={ledger && v === LAST_VERSION} />
        ))}
        <Actor keys={JOB} lights={[[T.try, "amber"]]} hover={WRITER_HOVER} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const [tried] = usePassedEach([T.try]);
  return (
    <>
      <MiniOverlay label="Edit in place" value={tried ? "refused" : "—"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Try to edit file H</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const [tried, ledger] = usePassedEach([T.try, T.ledger]);
  const facts: Fact[] = [
    { id: "live", label: "Live files", value: LIVE.length, unit: plural(LIVE.length, "file"), sub: `${LIVE[0]} to ${LIVE[LIVE.length - 1]}; A was removed at v4` },
    { id: "rows", label: "Rows in the table", value: TABLE_ROWS, unit: "rows", sub: "in the live files" },
    { id: "change", label: "Rows to change", value: 1, unit: "row", sub: `of ${fmtInt(TABLE_ROWS)}` },
    { id: "edit", label: "Edit in place", value: tried ? "refused" : "—", sub: ledger ? "the ledger can change instead" : tried ? "files are immutable" : "about to try", live: !tried },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[200, T.ask, T.try, T.try + 500, T.ledger]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "wall", label: "The wall", at: 0 },
      { id: "ask", label: "Find the order", at: T.ask },
      { id: "try", label: "Try to edit", at: T.try },
      { id: "ledger", label: "The ledger", at: T.ledger },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "worker-bot", "ledger-page", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[1],
};
