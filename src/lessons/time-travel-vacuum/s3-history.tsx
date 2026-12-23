"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt, plural } from "../ledger-room/artifacts";
import { COMMITS, commit, file, FILES, fileOfLine, LAST_VERSION, type FileId } from "../ledger-room/story";
import { RestingCheckpoint } from "../delta-log/parts";
import { commitTab, folderTab } from "../delta-log/drawer";
import { at, pageSlot, STATIONS } from "../delta-log/world";
import { historyTab } from "./history";
import { REAL_SPAN_S, REMOVED } from "./model";
import { crateTop, FileCrate, kindAt, TtPage } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt } from "./store";

/* Step 3 · Inspect — DESCRIBE HISTORY: the commitInfo line of every page, as a table. */

const ST = STATIONS.inspect;
const T = { inspect: 1000, end: 2600 } as const;

const OPS = COMMITS.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.operation]: (acc[c.operation] ?? 0) + 1 }), {});
const OPS_TEXT = Object.entries(OPS)
  .map(([op, n]) => `${op} ×${n}`)
  .join(" · ");

function Scene() {
  const row = useTt((s) => s.row);
  const line = useTt((s) => s.line);
  const set = useTt((s) => s.set);
  const picked = row === null ? undefined : fileOfLine(row, line);
  const page = row === null ? null : commit(row);
  const ringOf = (id: FileId) => {
    if (id === picked) return "var(--focus-ring)";
    if (page?.adds.includes(id)) return "var(--success-text)";
    if (page?.removes.includes(id)) return "var(--warning-text)";
    return undefined;
  };
  const slot = row === null ? null : pageSlot(row);
  const items: PlateItem[] = [
    // The raised station lifts the yard's north corner under the view toggle, so this plate stands at the west corner.
    { id: "yard", at: at("yard", 0.3, 5.5, 0), dx: -76, dy: -12, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    ...(page && slot
      ? [
          {
            id: "page",
            at: at("room", slot.u + 0.3, slot.v + 0.4, 0.5),
            dx: slot.u >= 4.2 ? -120 : 24,
            dy: -40,
            ring: "var(--focus-ring)",
            factory: [`PAGE v${page.version}`, page.operation],
            technical: [page.name, `${page.operation} · ${page.kinds.filter((k) => k !== "commitInfo").join(", ") || "no file actions"}`],
          } satisfies PlateItem,
        ]
      : []),
    ...(picked && page
      ? [
          {
            id: "file",
            at: crateTop(picked),
            dx: -90,
            dy: 58,
            ring: "var(--focus-ring)",
            factory: [`FILE ${picked}`, `${fmtInt(file(picked).rows)} ROWS`],
            technical: [file(picked).short, `${page.kinds[page.lineOf[picked] ?? 0]} · numRecords ${fmtInt(file(picked).rows)}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        {FILES.map((f) => (
          <FileCrate key={f.id} id={f.id} kind={kindAt(f.id, LAST_VERSION)} ring={ringOf(f.id)} />
        ))}
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <TtPage key={v} v={v} lift={row === v ? 0.3 : 0} ring={row === v ? "var(--focus-ring)" : undefined} onActivate={() => set({ row: row === v ? null : v, line: null })} />
        ))}
        <RestingCheckpoint />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Overlays() {
  const row = useTt((s) => s.row);
  const line = useTt((s) => s.line);
  const set = useTt((s) => s.set);
  const showMe = () => {
    set({ row: REMOVED.removedAt, line: null });
    open();
  };
  return (
    <>
      <MiniOverlay label="History" value={`${COMMITS.length} versions`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open DESCRIBE HISTORY</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="DESCRIBE HISTORY"
        tabs={[historyTab(row, (v) => set({ row: v, line: null })), commitTab(row ?? LAST_VERSION, line, (l) => set({ line: l })), folderTab(LAST_VERSION)]}
      />
    </>
  );
}

function Panel() {
  const row = useTt((s) => s.row);
  const page = row === null ? null : commit(row);
  const facts: Fact[] = [
    { id: "versions", label: "Versions listed", value: COMMITS.length, unit: plural(COMMITS.length, "version"), sub: `v0 to v${LAST_VERSION}` },
    { id: "ops", label: "Operations", value: OPS_TEXT, sub: "from commitInfo.operation" },
    { id: "span", label: "First to last commit", value: `${REAL_SPAN_S.toFixed(1)} s`, sub: "real clock: later steps pretend days pass" },
    { id: "row", label: "Row picked", value: page ? `v${page.version} · ${page.operation}` : "none", sub: page ? `${page.adds.length} add · ${page.removes.length} remove` : "pick one" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} times={[0, 500, 1000, 1600]} action={<InspectCard label="Open DESCRIBE HISTORY" onOpen={open} />} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "pages", label: "Pages", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger", "ledger-page", "packing-slip", "crate"]), context: [] },
  realNames: REAL_NAMES[3],
};
