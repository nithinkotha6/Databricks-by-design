"use client";

import { motion, useTransform } from "framer-motion";
import { usePassed, useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { WorldLine } from "@/sim/primitives/shapes";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredCount, AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Actor, FilingPage, route, Verdict, YardCrate, type Key } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { at, NEXT_SLOT, standAt, STATIONS, YARD } from "./world";

/* Step 1 · Setup — a folder of files is not a table: the ledger says which files count. */

const ST = STATIONS.rest;
const T = { list: 1200, walk: 2800, pages: 4900, verdict: 6300, end: 8200 } as const;

const START = standAt("yard", 5.6, 6.3);
const WALK = route(T.walk, 2.2, [START, [9.95, 17.3], [9.95, 14.9], [10.4, 14.9]]);
const READER: Key[] = [[0, START[0], START[1]], ...WALK.keys];
const IN_TABLE = ["A", "B", "C"] as const;

function ScanLine() {
  const t = useT();
  const k = useTransform(t, [T.list, T.list + 1100], [0, 1], { clamp: true });
  const x = useTransform(k, (a): number => -a * 5.2 * 32);
  const y = useTransform(k, (a): number => a * 5.2 * 16);
  const opacity = useTransform(t, [T.list, T.list + 150, T.list + 950, T.list + 1100], [0, 1, 1, 0], { clamp: true });
  const [c0, r0] = at("yard", YARD.u0, YARD.v0);
  const [c1] = at("yard", YARD.u1, YARD.v0);
  return (
    <motion.g style={{ x, y, opacity }}>
      <WorldLine points={[[c0, r0], [c1, r0]]} stroke="var(--info-fill)" width={2.5} />
    </motion.g>
  );
}

function Scene() {
  const listed = usePassed([T.list + 1100]) > 0;
  const verdict = usePassed([T.verdict]) > 0;
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders", "4 Parquet files"] },
    { id: "room", at: at("room", 5.7, 0.3, 0), dx: -90, dy: -26, factory: ["LEDGER ROOM"], technical: ["_delta_log/", "the transaction log"] },
    ...(!verdict ? [{ id: "q", at: at("yard", 0.3, 3.2, 0.4), dx: -160, dy: -4, ring: "var(--info-text)", factory: ["WHICH ARE THE TABLE?"], technical: ["a folder cannot say", "which files count"] }] : []),
    ...(verdict ? [{ id: "out", at: at("yard", 4.2, 0.8, 0.9), dx: 40, dy: -28, ring: "var(--warning-text)", factory: ["NOT IN THE TABLE"], technical: ["no commit references", "this file"] }] : []),
  ];
  return (
    <>
      <World>
        {IN_TABLE.map((id, i) => (
          <YardCrate key={id} slot={i} file={id} />
        ))}
        <YardCrate slot={NEXT_SLOT} file={null} life={{ sealAt: null }} />
        <ScanLine />
        <FilingPage v={0} draftAt={T.pages} sealAt={T.pages + 1} />
        <FilingPage v={1} draftAt={T.pages + 350} sealAt={T.pages + 351} />
        {IN_TABLE.map((id, i) => (
          <Verdict key={id} slot={i} kind="in" at={T.verdict} />
        ))}
        <Verdict slot={NEXT_SLOT} kind="out" at={T.verdict + 250} />
        <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Lists the folder, then asks the ledger" }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      {listed && (
        <Screen>
          <AnchoredCount station={ST} at={at("yard", 3, 3.4, 0.3)} count={4} />
        </Screen>
      )}
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const verdict = usePassed([T.verdict]) > 0;
  return (
    <>
      <MiniOverlay label="Files in the table" value={verdict ? "3 of 4" : "?"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Ask the ledger again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pages = usePassed([T.pages]) > 0;
  const verdict = usePassed([T.verdict]) > 0;
  const facts: Fact[] = [
    { id: "folder", label: "Files in the folder", value: 4, unit: "files", sub: "Parquet, in the yard" },
    { id: "table", label: "Files in the table", value: verdict ? 3 : "?", sub: verdict ? "A, B, C: named by a page" : "the folder cannot say", live: !verdict },
    { id: "pages", label: "Pages in the ledger", value: pages ? 2 : 0, sub: "v0 and v1" },
    { id: "orphan", label: "Files on no page", value: verdict ? 1 : "?", sub: "no page names it", better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.list + 600, T.pages, T.verdict, T.verdict + 400]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "folder", label: "A folder", at: 0 },
      { id: "list", label: "Four files", at: T.list },
      { id: "ask", label: "Ask the ledger", at: T.walk },
      { id: "verdict", label: "The verdict", at: T.verdict },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "ledger", "ledger-page", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[1],
};
