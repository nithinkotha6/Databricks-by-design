"use client";

import { useTransform } from "framer-motion";
import { usePassed, useSweptView, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ExplodedCrate, type PartRef } from "@/components/lesson/ExplodedCrate";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COLUMNS, GROUPS, ROWS_PER_GROUP, fmtInt, fmtMB } from "../ledger-room/artifacts";
import { ParquetCrate, PQ_BOX } from "./bench";
import { chunkLines, chunkTitle, EX_COLUMNS, EX_FOOTER, EX_TRAYS, wholeLines } from "./crate-data";
import { COL, LARGEST_CHUNK } from "./data";
import { CrateLens, frameAt, PauseAmbient, useLens } from "./lens";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet, type Highlight } from "./store";
import { LENS, STATIONS } from "./world";

/* Step 3 · Mechanism — row groups and column chunks: open the crate and it is trays of compartments. */

const ST = STATIONS.bench;
const T = { lid: 500, trays: 800, chunks: 1800, footer: 3000, end: 3700 } as const;
const CHUNKS = GROUPS * COLUMNS.length;

function Scene() {
  const t = useT();
  const sel = useParquet((s) => s.chunk);
  const mode = useParquet((s) => s.highlight);
  const set = useParquet((s) => s.set);
  const lid = useTransform(t, [0, T.lid], [0, 1], { clamp: true });
  const open = usePassed([T.lid]) > 0;
  const lens = useLens(open);
  const technical = useSweptView(LENS.cx) === "technical";
  const trays = useTransform(t, [T.trays, T.trays + 620], [0, 1], { clamp: true });
  const chunks = useTransform(t, [T.chunks, T.chunks + 1000], [0, 1], { clamp: true });
  const footer = useTransform(t, [T.footer, T.footer + 400], [0, 1], { clamp: true });
  const target = frameAt(ST, (PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h);
  const lit = (g: number, c: number) => !!sel && (mode === "tray" ? sel[0] === g : sel[1] === c);
  const caption = sel ? [...chunkLines(sel[0], sel[1], technical).slice(0, 2), technical ? chunkLines(sel[0], sel[1], true)[2] : wholeLines(mode, sel[0], sel[1])[0]] : [`${GROUPS} row groups · ${CHUNKS} column chunks`, technical ? "click a column chunk for its details" : "click a compartment"];
  const items: PlateItem[] = [{ id: "pq", at: [(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h], dx: -64, dy: -48, factory: ["SILVER CRATE"], technical: ["Parquet file", "lid off: being read"] }];
  const pick = (part: PartRef) => {
    if (part.kind !== "chunk") return;
    set({ chunk: sel && sel[0] === part.g && sel[1] === part.c ? null : [part.g, part.c] });
  };
  return (
    <>
      <World>
        <PauseAmbient on={lens.open}>
          <ParquetCrate lid={lid} onOpen={lens.show} />
        </PauseAmbient>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CrateLens open={lens.open} onClose={lens.close} target={target} label="Inside the crate: three trays of six compartments, and the footer">
          <ExplodedCrate
            columns={EX_COLUMNS}
            trays={EX_TRAYS}
            footer={EX_FOOTER}
            technical={technical}
            reveal={{ trays, chunks, footer }}
            trayState={(g) => ({ hot: mode === "tray" && sel?.[0] === g })}
            chunkState={(g, c) => ({ hot: lit(g, c) })}
            selected={sel ? { kind: "chunk", g: sel[0], c: sel[1] } : null}
            onSelect={pick}
            chunkTitle={(g, c) => chunkTitle(g, c, technical)}
            caption={caption}
          />
        </CrateLens>
      </Screen>
    </>
  );
}

function Overlays() {
  const t = useT();
  const mode = useParquet((s) => s.highlight);
  const set = useParquet((s) => s.set);
  const count = useTransform(t, [T.chunks, T.chunks + 1000], [0, CHUNKS], { clamp: true });
  const text = useTransform(count, (v) => `${Math.round(v)} of ${CHUNKS}`);
  return (
    <>
      <MiniOverlay label="Column chunks" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Highlight>
          label="What-if · Highlight"
          value={mode}
          onChange={(v) => set({ highlight: v })}
          options={[
            { value: "tray", label: "A tray" },
            { value: "column", label: "A column" },
          ]}
        />
        <ShowMeLink onClick={() => set({ highlight: "column", chunk: [0, COL.order_ts], lensForced: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "groups", label: "Row groups", value: GROUPS, sub: "trays in the crate" },
    { id: "chunks", label: "Column chunks", value: CHUNKS, sub: `${COLUMNS.length} per row group` },
    { id: "rows", label: "Rows per row group", value: ROWS_PER_GROUP, sub: `${fmtInt(ROWS_PER_GROUP)} rows` },
    { id: "largest", label: "Largest chunk", value: `${LARGEST_CHUNK.column}, ${fmtMB(LARGEST_CHUNK.bytes)}`, sub: "after compression" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[T.lid, T.trays + 620, T.chunks, T.chunks + 1000]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Crate",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "lid", label: "Lid off", at: 0 },
      { id: "trays", label: "Trays", at: T.trays },
      { id: "chunks", label: "Compartments", at: T.chunks },
      { id: "footer", label: "Footer", at: T.footer },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "row-group-tray", "column-compartment", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[3],
};
