"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DRIFT_FILES, SCHEMA_HINTS, STATIONS, usePassedEach } from "../receiving-docks";
import { useRestart } from "./hooks";
import { CARD_AT, FULL, FULL_MS, leaveAt, SAMPLE_END, SETTING_LABEL, stringCount, typesOf, typeSource, type Fmt, type Setting } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Line, Ride } from "./scene";
import { useDrift } from "./store";

/* Step 3 · Mechanism — JSON and CSV infer every column as a string; inferColumnTypes and schema hints give real types; Parquet carries its own. */

const ST = STATIONS.template;
const SETTINGS: Setting[] = ["default", "infer", "hints"];
const SETTING_SHORT: Record<Setting, string> = { default: "Default", infer: "Infer types", hints: "Hints" };

const PLATE: Record<string, { factory: string[]; technical: string[] }> = {
  parquet: { factory: ["TYPES COME FROM THE FILE"], technical: ["Parquet files carry their types"] },
  default: { factory: ["EVERY FIELD IS TEXT"], technical: ["JSON infers every column as STRING"] },
  infer: { factory: ["TYPES FROM THE VALUES"], technical: ["cloudFiles.inferColumnTypes = true", "types shown are illustrative"] },
  hints: { factory: ["TYPES PINNED BY HINTS"], technical: ["cloudFiles.schemaHints"] },
};

function Scene() {
  const fmt = useDrift((s) => s.fmt);
  const setting = useDrift((s) => s.setting);
  const [filed] = usePassedEach([CARD_AT]);
  const cols = typesOf(fmt, setting);
  const unknown = cols.map((c) => ({ name: c.name, type: "?" }));
  const p = PLATE[fmt === "parquet" ? "parquet" : setting];
  const items: PlateItem[] = filed ? [{ id: "types", at: [52.5, 5.75, 2.6], dx: 90, dy: -34, ring: "var(--info-text)", factory: p.factory, technical: p.technical }] : [];
  return (
    <>
      <World>
        <Line tpl={{ fields: filed ? cols : unknown, cards: filed ? 1 : 0 }} />
        {[0, 1, 2].map((k) => (
          <Ride key={k} path={FULL} t0={leaveAt(k)} t1={leaveAt(k) + FULL_MS} name={DRIFT_FILES[k].name.replace(".json", `.${fmt}`)} format={fmt} showAfter={false} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const fmt = useDrift((s) => s.fmt);
  const setting = useDrift((s) => s.setting);
  const restart = useRestart();
  const cols = typesOf(fmt, setting);
  return (
    <>
      <MiniOverlay label="Text fields" value={`${stringCount(cols)} of ${cols.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Fmt>
          label="What-if · File format"
          value={fmt}
          onChange={(v) => restart({ fmt: v })}
          options={[
            { value: "json", label: "JSON" },
            { value: "parquet", label: "Parquet" },
          ]}
        />
        <ControlSegmented<Setting> label="Types from" value={setting} onChange={(v) => restart({ setting: v })} options={SETTINGS.map((s) => ({ value: s, label: SETTING_SHORT[s] }))} />
        <ShowMeLink onClick={() => restart({ fmt: "json", setting: setting === "hints" ? "default" : "hints" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const fmt = useDrift((s) => s.fmt);
  const setting = useDrift((s) => s.setting);
  const [filed] = usePassedEach([CARD_AT]);
  const cols = typesOf(fmt, setting);
  const strings = stringCount(cols);
  const facts: Fact[] = [
    { id: "format", label: "File format", value: fmt === "json" ? "JSON" : "Parquet", sub: fmt === "json" ? "does not record types" : "records a type for every column" },
    { id: "setting", label: "Types from", value: fmt === "parquet" ? "The file" : SETTING_LABEL[setting], sub: typeSource(fmt, setting), live: !filed },
    { id: "strings", label: "Fields typed as text", value: filed ? strings : "?", unit: filed ? `of ${cols.length}` : undefined, sub: filed ? (strings === 0 ? "every field has a real type" : "text accepts almost any value") : "the template is being filled" },
    { id: "hints", label: "Hint used", value: fmt === "json" && setting === "hints" ? "price DECIMAL(10,2) …" : "none", sub: fmt === "json" && setting === "hints" ? SCHEMA_HINTS : "cloudFiles.schemaHints, SQL DDL syntax" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● ${fmt === "json" ? "JSON" : "Parquet"} parcels roll in` },
    { at: CARD_AT, line: `✓ Template v0 filed: ${typeSource(fmt, setting)}` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: SAMPLE_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "sample", label: "Sample", at: 0 },
      { id: "types", label: "Types", at: CARD_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["raw-delivery", "packing-template", "schema-card"]), context: [] },
  realNames: REAL_NAMES[3],
};
