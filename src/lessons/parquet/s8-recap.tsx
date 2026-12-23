"use client";

import { useEffect } from "react";
import { useTransform } from "framer-motion";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ExplodedCrate, explodedGeometry, type PartTag } from "@/components/lesson/ExplodedCrate";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { COLUMNS, GROUPS, fmtMB } from "../ledger-room/artifacts";
import { ParquetCrate, PQ_BOX } from "./bench";
import { chunkTitle, EX_COLUMNS, EX_FOOTER, EX_TRAYS } from "./crate-data";
import { COL, FILE_MB, QPLAN } from "./data";
import { useSchedule } from "../ledger-room/hooks";
import { CrateLens, frameAt, PauseAmbient, useLens } from "./lens";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet } from "./store";
import { LENS, STATIONS } from "./world";

/* Step 8 · Recap — columnar, self-describing, immutable: drop each idea onto the part of the crate it describes. */

const ST = STATIONS.bench;
const T = { open: 0, trays: 500, chunks: 800, footer: 1200, recap: 1700, end: 2200 } as const;
const GHOSTED = 0;

const CHIPS: RecapChipRule[] = [
  { id: "group", label: "Row group", objectId: "row-group-tray", accepts: EX_TRAYS.map((_, g) => `tray-${g}`), keepLabel: true, hint: "A row group is a whole tray: drop it on the tray, not on one compartment." },
  { id: "chunk", label: "Column chunk", objectId: "column-compartment", accepts: EX_TRAYS.map((_, g) => `chunks-${g}`), keepLabel: true, hint: "A column chunk is one compartment inside a tray." },
  { id: "footer", label: "Footer (schema + statistics)", objectId: "packing-slip", accepts: ["footer"], keepLabel: true, hint: "The schema and the min and max statistics live in the footer, the strip under the stack." },
  { id: "skipped", label: "Skipped by statistics", objectId: "row-group-tray", accepts: [`tray-${GHOSTED}`], keepLabel: true, hint: "Skipped by statistics is the tray whose min and max rule the query out: the ghosted one." },
  { id: "immutable", label: "Immutable file", objectId: "crate", accepts: ["crate"], keepLabel: true, hint: "Immutable describes the whole file: the sealed crate in the world." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { group: "tray-1", chunk: "chunks-2", footer: "footer", skipped: `tray-${GHOSTED}`, immutable: "crate" };
/** Tags a correct drop leaves: [Factory name, Technical name]. */
const TAG: Record<string, [string, string]> = { group: ["tray", "row group"], chunk: ["compartment", "column chunk"], footer: ["packing slip", "footer"], skipped: ["skipped", "skipped by min/max"], immutable: ["sealed", "immutable"] };

const GEO = explodedGeometry(EX_TRAYS);
const origin = [LENS.cx - LENS.r, LENS.cy - LENS.r] as const;
const rect = (b: { x: number; y: number; w: number; h: number }): readonly [number, number, number, number] => [origin[0] + b.x - 3, origin[1] + b.y - 3, origin[0] + b.x + b.w + 3, origin[1] + b.y + b.h + 3];
const bandOf = (g: number) => {
  const first = GEO.chunks[g][0];
  const last = GEO.chunks[g][GEO.chunks[g].length - 1];
  return { x: first.x, y: first.y, w: last.x + last.w - first.x, h: first.h };
};
const TARGETS: DropTarget[] = [
  ...EX_TRAYS.map((_, g) => ({ id: `tray-${g}`, label: `Tray ${g + 1}`, shape: { kind: "rect", rect: rect(GEO.trays[g]) } as const })),
  ...EX_TRAYS.map((_, g) => ({ id: `chunks-${g}`, label: `The compartments of tray ${g + 1}`, shape: { kind: "rect", rect: rect(bandOf(g)) } as const })),
  { id: "footer", label: "The footer strip", shape: { kind: "rect", rect: rect(GEO.footer) } },
  { id: "crate", label: "The sealed crate", shape: { kind: "rect", rect: silhouette(ST, PQ_BOX) } },
];

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useParquet.getState();
    const chip = CHIPS.find((c) => c.id === chipId);
    if (chip?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const t = useT();
  const placed = useParquet((s) => s.placed);
  const placedAt = useParquet((s) => s.placedAt);
  const picked = useParquet((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const lens = useLens(true);
  const technical = useSweptView(LENS.cx) === "technical";
  const trays = useTransform(t, [T.trays, T.trays + 620], [0, 1], { clamp: true });
  const chunks = useTransform(t, [T.chunks, T.chunks + 700], [0, 1], { clamp: true });
  const footer = useTransform(t, [T.footer, T.footer + 400], [0, 1], { clamp: true });
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const target = frameAt(ST, (PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h);
  const name = (id: string) => TAG[id][technical ? 1 : 0];
  const tags: PartTag[] = placed.flatMap((id): PartTag[] => {
    const at = placedAt[id];
    if (!at || at === "crate") return [];
    if (at === "footer") return [{ part: { kind: "footer" as const }, text: name(id) }];
    const g = Number(at.split("-")[1]);
    return at.startsWith("tray") ? [{ part: { kind: "tray" as const, g }, text: name(id) }] : [{ part: { kind: "chunk" as const, g, c: COL.customer_id }, text: name(id) }];
  });
  const items: PlateItem[] = [
    { id: "crate", at: [(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h], dx: -50, dy: -34, ring: placed.includes("immutable") ? "var(--success-text)" : undefined, factory: placed.includes("immutable") ? ["SEALED CRATE", "IMMUTABLE"] : ["SEALED CRATE"], technical: placed.includes("immutable") ? ["Parquet file", "immutable"] : ["Parquet file"] },
  ];
  return (
    <>
      <World>
        <PauseAmbient on={lens.open}>
          <ParquetCrate />
          <CheckRing f={PQ_BOX} show={done} />
        </PauseAmbient>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CrateLens open={lens.open} target={target} label="Inside the crate: three trays, the first one ghosted, and the footer. Drop each idea on its part.">
          <ExplodedCrate
            columns={EX_COLUMNS}
            trays={EX_TRAYS}
            footer={EX_FOOTER}
            technical={technical}
            reveal={{ trays, chunks, footer }}
            trayState={(g) => (g === GHOSTED ? { ghost: true, note: technical ? "skipped by min/max" : "skipped" } : {})}
            chunkTitle={(g, c) => chunkTitle(g, c, technical)}
            tags={tags}
            caption={[`${GROUPS} row groups · ${GROUPS * COLUMNS.length} column chunks`, technical ? "footer: schema + min/max statistics" : "drop each idea on its part"]}
          />
        </CrateLens>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useParquet.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useParquet((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useParquet.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useParquet((s) => s.placed);
  const picked = useParquet((s) => s.picked);
  const hint = useParquet((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "groups", label: "Row groups", value: GROUPS, sub: "trays in the crate" },
    { id: "chunks", label: "Column chunks", value: GROUPS * COLUMNS.length, sub: `${COLUMNS.length} per row group` },
    { id: "query", label: "Bytes read by the step 6 query", value: `${fmtMB(QPLAN.bytes)} of ${FILE_MB}`, sub: "row group 3, three compartments" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useParquet.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Crate",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "row-group-tray", "column-compartment", "packing-slip", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
