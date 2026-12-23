"use client";

import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, fmtMB } from "../ledger-room/artifacts";
import { commit, file, fileOfLine, sumBytes, sumRows } from "../ledger-room/story";
import { commitTab, folderTab, statsTab } from "./drawer";
import { RestingPage, RestingYard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useDelta } from "./store";
import { at, crateSlot, STATIONS, pageSlot } from "./world";

/* Step 4 · Inspect — open …001.json: each `add` carries per-file statistics. */

const ST = STATIONS.inspect;
const T = { lift: 600, inspect: 1000, end: 2600 } as const;
const PAGE = commit(1);
const ADDED = PAGE.adds;

function RaisedPage() {
  const t = useT();
  const y = useTransform(t, [0, T.lift], [0, -12], { clamp: true });
  return (
    <motion.g style={{ y }}>
      <RestingPage v={1} ring />
    </motion.g>
  );
}

function Scene() {
  const line = useDelta((s) => s.line);
  const picked = fileOfLine(1, line);
  const slot = pageSlot(1);
  const items: PlateItem[] = [
    // The raised station lifts the yard's north corner under the view toggle, so this plate stands at the west corner.
    { id: "yard", at: at("yard", 0.3, 5.5, 0), dx: -76, dy: -12, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "page", at: at("room", slot.u + 0.3, slot.v + 0.4, 0.5), dx: 24, dy: -40, ring: "var(--focus-ring)", factory: ["PAGE 1"], technical: ["00000000000000000001.json", `${fmtInt(PAGE.bytes)} bytes`] },
    ...(picked
      ? [
          {
            id: "file",
            at: at("yard", crateSlot(file(picked).slot).u + 0.45, crateSlot(file(picked).slot).v + 0.45, 1),
            // The yard's first row stands near the top of this raised station, so the plate hangs below the crate, over the empty floor.
            dx: -90,
            dy: 58,
            ring: "var(--focus-ring)",
            factory: [`FILE ${picked}`, `${fmtInt(file(picked).rows)} ROWS`],
            technical: [file(picked).short, `numRecords ${fmtInt(file(picked).rows)}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <RestingYard version={1} rings={picked ? [picked] : []} />
        <RestingPage v={0} />
        <RaisedPage />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const line = useDelta((s) => s.line);
  const set = useDelta((s) => s.set);
  const picked = fileOfLine(1, line);
  const showMe = () => {
    set({ line: PAGE.lineOf.B ?? null });
    open();
  };
  return (
    <>
      <MiniOverlay label="Page size" value={`${fmtInt(PAGE.bytes)} bytes`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open …001.json</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Commit 1" tabs={[commitTab(1, line, (l) => set({ line: l })), statsTab(ADDED, picked), folderTab(1)]} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "size", label: "Commit size", value: `${fmtInt(PAGE.bytes)} bytes`, sub: "the whole page" },
    { id: "data", label: "Data it describes", value: fmtMB(sumBytes(ADDED)), sub: "two Parquet files" },
    { id: "rows", label: "Rows added", value: sumRows(ADDED), unit: "rows", sub: "B and C together" },
    { id: "entries", label: "Entries on the page", value: PAGE.kinds.length, sub: "commitInfo · add · add" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[0, 500, 1000, 1600]} action={<InspectCard label="Open …001.json" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "raised", label: "Page raised", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger-page", "packing-slip", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[4],
};
