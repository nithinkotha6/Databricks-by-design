"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { inspectOf, SCHEMA_CARD_AT, SCHEMA_HINTS, schemaLocationFile, schemaOf, STATIONS, type SchemaColumn } from "../receiving-docks";
import { PANELS, REAL_NAMES } from "./panels";
import { Line } from "./scene";
import { useDrift } from "./store";

/* Step 6 · Inspect — _schemas/0 and _schemas/1: each schema version is a numbered file; shown as the documented DDL string, not the file's own format. */

const ST = inspectOf(STATIONS.template);
const END = 1800;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

const NOTE = "Placeholder: the docs name the _schemas folder but do not show what is inside a file, so each version is shown as the schema string you would write in DDL. The path is illustrative.";
const ddl = (cols: readonly SchemaColumn[]): string[] => cols.map((c, i) => `${c.name} ${c.type}${i < cols.length - 1 ? "," : ""}`);
const V0 = schemaOf(0).columns;
const V1 = schemaOf(1).columns;

function Block({ lines, mark }: { lines: string[]; mark?: (i: number) => boolean }) {
  return (
    <pre className="overflow-x-auto rounded-2 border border-border-subtle bg-surface-sunk p-3 type-mono-xs text-text-primary">
      {lines.map((l, i) => (
        <div key={i} className={cn("px-1", mark?.(i) && "bg-success-tint text-success-text")}>
          {mark?.(i) ? "+ " : "  "}
          {l}
        </div>
      ))}
    </pre>
  );
}

function VersionTab({ ver }: { ver: 0 | 1 }) {
  const cols = schemaOf(ver).columns;
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        <span className="font-mono text-text-primary">{schemaLocationFile(ver)}</span> · {NOTE}
      </p>
      <Block lines={ddl(cols)} mark={ver === 1 ? (i) => cols[i].name === "discount_code" : undefined} />
      <p className="type-body-s text-text-secondary">{schemaOf(ver).change}.</p>
    </div>
  );
}

function CompareTab() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">One line is new, at the end, and no existing type changed. Same placeholder DDL as the two files.</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <h4 className="type-overline text-text-secondary">_schemas/0</h4>
          <Block lines={ddl(V0)} />
        </div>
        <div>
          <h4 className="type-overline text-text-secondary">_schemas/1</h4>
          <Block lines={ddl(V1)} mark={(i) => V1[i].name === "discount_code"} />
        </div>
      </div>
    </div>
  );
}

function CodeTab() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">The options that create and evolve the schema (names from the docs; paths illustrative).</p>
      <Block
        lines={[
          'spark.readStream.format("cloudFiles")',
          '  .option("cloudFiles.format", "json")',
          '  .option("cloudFiles.schemaLocation", "<schema-location>")',
          `  .option("cloudFiles.schemaHints", "${SCHEMA_HINTS}")`,
          '  .option("cloudFiles.schemaEvolutionMode", "addNewColumns")',
        ]}
      />
    </div>
  );
}

function Scene() {
  const ver = useDrift((s) => s.ver);
  const items: PlateItem[] = [
    { id: "board", at: [52.5, 5.75, 2.6], dx: -230, dy: -20, ring: "var(--info-text)", factory: [`TEMPLATE v${ver}`], technical: [`_schemas/${ver}`, ver === 1 ? "discount_code added at the end" : "inferred from the first files"] },
    { id: "card", at: [...SCHEMA_CARD_AT(ver), 0.9], dx: 40, dy: -50, factory: [`CARD v${ver}`, ver === 1 ? "THE NEWEST" : "SUPERSEDED"], technical: ["a numbered file in _schemas"] },
  ];
  return (
    <>
      <World>
        <Line belt={false} tpl={{ fields: schemaOf(ver).columns, version: ver, cards: 2, current: ver }} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const ver = useDrift((s) => s.ver);
  const set = useDrift((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    set({ ver: 0 });
    schedule(() => set({ ver: 1 }), 2200);
  };
  return (
    <>
      <MiniOverlay label="Schema file" value={`_schemas/${ver}`} />
      <ControlsOverlay>
        <ControlSegmented<"0" | "1">
          label="Show on the board"
          value={String(ver) as "0" | "1"}
          onChange={(v) => set({ ver: v === "1" ? 1 : 0 })}
          options={[
            { value: "0", label: "_schemas/0" },
            { value: "1", label: "_schemas/1" },
          ]}
        />
        <ControlButton onClick={open}>Open the schema files</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="SCHEMA FILES"
        tabs={[
          { id: "v0", label: "_schemas/0", content: <VersionTab ver={0} /> },
          { id: "v1", label: "_schemas/1", content: <VersionTab ver={1} /> },
          { id: "diff", label: "Compare", content: <CompareTab /> },
          { id: "code", label: "Options", content: <CodeTab /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const ver = useDrift((s) => s.ver);
  const facts: Fact[] = [
    { id: "files", label: "Schema versions on file", value: 2, unit: "files", sub: "_schemas/0 and _schemas/1 (illustrative scenario)" },
    { id: "shown", label: "Shown on the board", value: `v${ver}`, sub: `${schemaOf(ver).columns.length} columns` },
    { id: "diff", label: "Difference", value: "+ discount_code", sub: "STRING, merged to the end; existing types unchanged" },
    { id: "where", label: "Kept in", value: "_schemas", sub: "inside cloudFiles.schemaLocation (path illustrative)" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Two schema versions are on file" },
    { at: 800, line: `● Board shows v${ver}: _schemas/${ver}` },
    { at: 1400, line: "● The file's own format is not in the docs: shown as DDL" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open the schema files" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "cards", label: "Two cards", at: 0 },
      { id: "inspect", label: "Inspect", at: 1000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-template", "schema-card"]), context: [] },
  realNames: REAL_NAMES[6],
};
