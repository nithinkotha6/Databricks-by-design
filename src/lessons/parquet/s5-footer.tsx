"use client";

import { motion, useTransform } from "framer-motion";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { usePassed, useT } from "@/sim/context";
import { project, W } from "@/sim/iso";
import { useAlong } from "@/sim/path";
import { Bot } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COLUMNS, FOOTER, GROUPS, fmtInt } from "../ledger-room/artifacts";
import { ParquetCrate, PQ_BOX } from "./bench";
import { ScanWave } from "./crate";
import { COL } from "./data";
import { DecodedTab, FooterTab, LayoutTab } from "./footer";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet } from "./store";
import { STATIONS } from "./world";

/* Step 5 · Inspect — the footer: a reader opens the end of the crate first, and the Inspect drawer shows the real footer. */

const ST = STATIONS.inspect;
const T = { arrive: 1200, slip: 1200, inspect: 2000, end: 2800 } as const;
const ROUTE = [[39.8, 12.6], [36.2, 12.6], [36.2, 11.0]] as const;
const MID = [(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2] as const;

/** The file's real name, split in two so a plate can hold it. */
const [NAME_A, NAME_B] = (() => {
  const cut = FOOTER.file.indexOf("-", Math.floor(FOOTER.file.length / 2));
  return [FOOTER.file.slice(0, cut + 1), FOOTER.file.slice(cut + 1)];
})();

const openDrawer = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Reader() {
  const { x, y } = useAlong(ROUTE, 0, T.arrive);
  return (
    <motion.g style={{ x, y }}>
      <Hoverable info={{ objectId: "reader-bot", factory: "READER", real: "A reader of the file", description: "Opens the end of the crate first: the last 8 bytes, then the footer" }}>
        <Bot c={0} r={0} kind="reader" light="blue" bob={false} />
      </Hoverable>
    </motion.g>
  );
}

function Scene() {
  const t = useT();
  const scan = useTransform(t, [T.slip, T.slip + 600], [0, 1], { clamp: true });
  const scanOn = useTransform(t, (v): number => (v >= T.slip && v <= T.slip + 700 ? 1 : 0));
  const glow = useTransform(t, [T.slip + 500, T.slip + 800], [0, 1], { clamp: true });
  const read = usePassed([T.slip + 500]) > 0;
  const top = project(ST, MID[0], MID[1], PQ_BOX.h);
  const [x0, y0] = W(PQ_BOX.c0, PQ_BOX.r1, 0);
  const [x1] = W(PQ_BOX.c1, PQ_BOX.r0, 0);
  const [, yTop] = W(MID[0], MID[1], PQ_BOX.h + 0.2);
  const items: PlateItem[] = [
    { id: "slip", at: [MID[0], MID[1], PQ_BOX.h], dx: -150, dy: -52, ring: read ? "var(--info-fill)" : undefined, factory: ["PACKING SLIP"], technical: ["footer · FileMetaData", "min / max / null count per column chunk"] },
    { id: "crate", at: [PQ_BOX.c0, PQ_BOX.r1, 0.3], dx: -150, dy: 44, factory: ["SILVER CRATE"], technical: [NAME_A, NAME_B] },
  ];
  return (
    <>
      <World>
        <ParquetCrate glow={glow} onOpen={openDrawer} />
        <ScanWave x0={x0 - 30} x1={x1 + 30} y0={yTop - 10} y1={y0 + 16} k={scan} on={scanOn} />
        <Reader />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[616, top[1] - 38, 816, top[1] - 2]} show={usePassed([T.inspect]) > 0} leader={{ from: [616, top[1] - 20], to: [top[0], top[1] - 4] }}>
          <button type="button" onClick={openDrawer} className="flex h-full w-full items-center justify-center rounded-2 border border-plate-border bg-plate-bg px-3 type-label font-semibold text-plate-text shadow-e1 hover:bg-surface-hover">
            Inspect · Open the footer
          </button>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const key = useParquet((s) => s.footerKey);
  const chunk = useParquet((s) => s.footerChunk);
  const line = useParquet((s) => s.footerLine);
  const set = useParquet((s) => s.set);
  // Show me opens the drawer on the Footer tab with the row group that can hold a 12:00 order picked out.
  const showMe = () => {
    set({ footerKey: key + 1, footerChunk: [1, COL.order_ts] });
    openDrawer();
  };
  return (
    <>
      <MiniOverlay label="Footer" value={`${fmtInt(FOOTER.footerBytes)} bytes`} />
      <ControlsOverlay>
        <ControlButton onClick={openDrawer}>Open the footer</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        key={key}
        title="The footer"
        tabs={[
          { id: "footer", label: "Footer", content: <FooterTab chunk={chunk} onChunk={(c) => set({ footerChunk: c })} /> },
          { id: "decoded", label: "Decoded", content: <DecodedTab selected={line} onSelect={(i) => set({ footerLine: i })} /> },
          { id: "layout", label: "File layout", content: <LayoutTab /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const inspect = usePassed([T.inspect]) > 0;
  const facts: Fact[] = [
    { id: "footer", label: "Footer", value: FOOTER.footerBytes, unit: "bytes", sub: "the last bytes of the file" },
    { id: "share", label: "Share of the file", value: `${((FOOTER.footerBytes / FOOTER.sizeBytes) * 100).toFixed(3)}%`, sub: `of ${fmtInt(FOOTER.sizeBytes)} bytes` },
    { id: "groups", label: "Row groups", value: GROUPS, sub: "listed in the footer" },
    { id: "columns", label: "Columns", value: COLUMNS.length, sub: "in the schema" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[T.arrive, T.arrive + 300, T.slip + 600, T.inspect]} action={inspect ? <InspectCard label="Open the footer" onOpen={openDrawer} /> : undefined} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Crate",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "reader", label: "Reader arrives", at: 0 },
      { id: "slip", label: "Slip", at: T.slip },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip", "crate", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
