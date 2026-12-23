"use client";

import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt } from "../ledger-room/artifacts";
import { commit, file } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { commitTab } from "../delta-log/drawer";
import { at, pageSlot } from "../delta-log/world";
import { bytesTab, constructedTab, dvTab, LINE, type InspectStmt } from "./drawer";
import { DELETE_ONE, NEXT_VERSION, outcome, UPDATE_ONE } from "./model";
import { PageAt, SlotRing } from "./parts";
import { bytesFact, RunWorld } from "./run";
import { PANELS, REAL_NAMES } from "./panels";
import { useDml } from "./store";
import { plateAt, slotTop, STATIONS } from "./world";

/* Step 4 · Inspect — one changed row is one `remove` and one `add` of a whole file: the constructed page beside the real v4 `remove` and a real `add`. */

const ST = STATIONS.inspect;
const T = { lift: 600, inspect: 1000, end: 2600 } as const;
const A = file("A");
const H = file("H");
const SC = { UPDATE: UPDATE_ONE, DELETE: DELETE_ONE } as const;
const OPTIONS: Array<{ value: InspectStmt; label: string }> = [
  { value: "UPDATE", label: "UPDATE" },
  { value: "DELETE", label: "DELETE" },
];

function RaisedPage() {
  const t = useT();
  const y = useTransform(t, [0, T.lift], [0, -12], { clamp: true });
  return (
    <motion.g style={{ y }}>
      <PageAt v={NEXT_VERSION} ring />
    </motion.g>
  );
}

function Scene() {
  const stmt = useDml((s) => s.inspectStmt);
  const lineNew = useDml((s) => s.lineNew);
  const lineV4 = useDml((s) => s.lineV4);
  const lineAdd = useDml((s) => s.lineAdd);
  const sc = SC[stmt];
  const out = outcome(sc, false);
  const added = out.written[0];
  const page = pageSlot(NEXT_VERSION);
  // Each selected line names one crate: ring it and say which action it is.
  const picked: Array<{ id: string; slot: number; factory: string[]; technical: string[] }> = [
    ...(lineNew === LINE.remove ? [{ id: "new-remove", slot: H.slot, factory: ["REMOVE · FILE H"], technical: ["remove", H.short] }] : []),
    ...(lineNew === LINE.add ? [{ id: "new-add", slot: added.slot, factory: [`ADD · NEW FILE ${added.letter}`, "SIZE ASSUMED"], technical: ["add", "name illustrative"] }] : []),
    ...(lineV4 === commit(4).lineOf.A ? [{ id: "v4", slot: A.slot, factory: ["REAL v4 · REMOVE A"], technical: ["remove (v4)", A.short] }] : []),
    ...(lineAdd === commit(8).lineOf.H ? [{ id: "v8", slot: H.slot, factory: ["REAL v8 · ADD H"], technical: ["add (v8)", H.short] }] : []),
  ];
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 5.5, 0), dx: -76, dy: -12, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    { id: "page", at: at("room", page.u + 0.3, page.v + 0.4, 0.5), dx: 56, dy: 52, ring: "var(--focus-ring)", factory: [`PAGE ${NEXT_VERSION}`, "CONSTRUCTED"], technical: [`…0${NEXT_VERSION}.json`, "constructed, not real"] },
    ...picked.map((p, i) => ({ id: p.id, ...plateAt(slotTop(p.slot, 1, 0.1), 500, 176 + i * 44, ST), ring: "var(--focus-ring)", factory: p.factory, technical: p.technical }) satisfies PlateItem),
  ];
  return (
    <>
      <World>
        <RunWorld sc={sc} out={out} resting />
        <RaisedPage />
        {picked.map((p) => (
          <SlotRing key={p.id} slot={p.slot} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const schedule = useSchedule();
  const stmt = useDml((s) => s.inspectStmt);
  const lineNew = useDml((s) => s.lineNew);
  const lineV4 = useDml((s) => s.lineV4);
  const lineAdd = useDml((s) => s.lineAdd);
  const set = useDml((s) => s.set);
  const out = outcome(SC[stmt], false);
  const showMe = () => {
    set({ lineNew: LINE.remove });
    open();
    schedule(() => useDml.getState().set({ lineNew: LINE.add }), 1800);
  };
  return (
    <>
      <MiniOverlay label="Rows rewritten" value={fmtInt(out.rowsWritten)} />
      <ControlsOverlay>
        <ControlSegmented<InspectStmt> label="Statement" value={stmt} onChange={(v) => set({ inspectStmt: v })} options={OPTIONS} />
        <ControlButton onClick={open}>Open the constructed page</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title={`Commit ${NEXT_VERSION} (constructed)`}
        tabs={[constructedTab(stmt, lineNew, (l) => set({ lineNew: l })), commitTab(4, lineV4, (l) => set({ lineV4: l })), commitTab(8, lineAdd, (l) => set({ lineAdd: l })), bytesTab(stmt), dvTab(stmt)]}
      />
    </>
  );
}

function Panel() {
  const stmt = useDml((s) => s.inspectStmt);
  const out = outcome(SC[stmt], false);
  const b = bytesFact(out.bytes);
  const facts: Fact[] = [
    { id: "actions", label: "File actions on the page", value: out.removes + out.adds, sub: "one remove, one add" },
    { id: "rows", label: "Rows written", value: out.rowsWritten, unit: "rows", sub: `for ${out.rowsChanged} changed`, better: "lower" },
    { id: "bytes", label: "Bytes written", value: b.value, unit: b.unit, sub: `assumed: about the size of ${H.id}`, better: "lower" },
    { id: "changed", label: "Bytes of file H changed", value: 0, unit: "bytes", sub: "a file is never edited" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[0, 500, 1000, 1600]} action={<InspectCard label="Open the constructed page" onOpen={open} />} />;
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
