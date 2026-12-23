"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { Callout } from "@/sim/primitives/plates";
import { Crate } from "@/sim/primitives/objects";
import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { RECIPIENT_F, RECIPIENTS, truckLane } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { along, Card, Meter, RecipientTruck, useRestart, YardFiles } from "./parts";
import { DELIVERY_OPTIONS, delivery, EXPORT_HOUR, fileAt, hourText, ST, T2, TABLE_FILES, type Delivery } from "./model";
import { useShare } from "./store";

/* Step 2 · Break it: the 02:00 export hands every consumer a copy; new orders land and the copies stay as they were. A live share has no copy to go stale. */

const STN = ST.both;
const NEW_AT = fileAt(TABLE_FILES - 1);
const NEW_ORDERS: [number, number] = [NEW_AT[0] + 2.6, NEW_AT[1]];
const copyAt = (i: number): [number, number] => [RECIPIENT_F.c0 + 2 + i * 1.7, 9];

const EXPORT_KEYS = along(truckLane("home"), T2.drive, T2.arrive);
const SHARE_KEYS = [...along(truckLane("approach"), T2.load, T2.drive + 600), ...along(truckLane("yard"), T2.neworders - 200, T2.neworders + 1200)];

function useRun() {
  const mode = useShare((s) => s.delivery);
  const hour = useShare((s) => s.hour);
  const consumers = useShare((s) => s.consumers);
  return { mode, hour, consumers, d: delivery(hour, consumers, mode) };
}

function Scene() {
  const { mode, d, consumers } = useRun();
  const delivered = usePassed([T2.arrive]) > 0;
  const fresh = usePassed([T2.neworders]) > 0;
  const exporting = mode === "export";
  const items: PlateItem[] = [
    { id: "export", at: [67, 9.6, 1.4], dx: -250, dy: 90, factory: [exporting ? "02:00 EXPORT" : "LIVE SHARE"], technical: [exporting ? "nightly job writes copies" : "a share, no copy"] },
    ...(fresh ? [{ id: "new", at: [NEW_ORDERS[0] + 0.45, NEW_ORDERS[1] + 0.45, 1.0] as const, dx: -40, dy: 76, ring: "var(--warning-text)", factory: ["NEW ORDERS SINCE 02:00"], technical: ["the yard has moved on"] } satisfies PlateItem] : []),
    ...(exporting && delivered ? [{ id: "copies", at: [copyAt(0)[0], copyAt(0)[1], 1.0] as const, dx: -10, dy: 62, ring: "var(--warning-text)", factory: [`${d.now.copies} COPIES · ${d.now.staleHours} H OLD`], technical: ["stale copies", "no lineage"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <YardFiles />
        {fresh && <Crate c={NEW_ORDERS[0]} r={NEW_ORDERS[1]} layer="gold" size={0.9} />}
        {exporting && delivered && Array.from({ length: consumers }, (_, i) => <Crate key={i} c={copyAt(i)[0]} r={copyAt(i)[1]} layer="crate" size={0.9} />)}
        <RecipientTruck keys={exporting ? EXPORT_KEYS : SHARE_KEYS} name={RECIPIENTS.fabrikam.name.split(" ")[0]} loadAt={exporting ? T2.load : T2.neworders + 1200} />
      </World>
      <AnchoredPlates station={STN} items={items} />
      <Screen>
        <Callout rect={[32, 170, 322, 300]}>
          <Card title={`${exporting ? "THE COPY" : "THE LIVE SHARE"} AT ${hourText(d.hourOfDay)} · MODELLED`}>
            <Meter label="Age" value={d.now.staleHours} max={24} tone={d.now.staleHours > 0 ? "bg-warning-fill" : "bg-success-fill"} text={`${d.now.staleHours} h`} />
            <Meter label="Copies" value={d.now.copies} max={5} tone={d.now.copies > 0 ? "bg-warning-fill" : "bg-success-fill"} text={String(d.now.copies)} />
            <p className="type-mono-xs text-text-secondary">{exporting ? "A copy has left Unity Catalog: no lineage." : "One governed copy. Access is recorded."}</p>
          </Card>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { mode, hour, consumers, d } = useRun();
  const set = useShare((s) => s.set);
  const restart = useRestart();
  const { player } = useSim();
  return (
    <>
      <MiniOverlay label={mode === "export" ? "Copy age" : "Data age"} value={`${d.now.staleHours} h`} />
      <ControlsOverlay>
        <ControlSegmented<Delivery> label="What-if · Delivery" value={mode} onChange={(v) => restart({ delivery: v })} options={DELIVERY_OPTIONS.map((o) => ({ ...o }))} />
        <Slider label="Time of day" value={hour} min={0} max={23} onChange={(v) => set({ hour: v })} format={hourText} />
        <Slider label="Consumers" value={consumers} min={1} max={5} onChange={(v) => set({ consumers: v })} format={(v) => `${v} ${v === 1 ? "consumer" : "consumers"}`} />
        <ControlButton onClick={() => player.replay()}>Run the night again</ControlButton>
        <ShowMeLink onClick={() => restart({ delivery: mode === "export" ? "share" : "export" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, d, hour } = useRun();
  const exporting = mode === "export";
  const log = useTimedLog("s2", [
    { at: exporting ? T2.load : undefined, line: "● 02:00: the nightly export loads the truck" },
    { at: exporting ? T2.arrive : undefined, line: `● ${d.consumers} ${d.consumers === 1 ? "copy reaches its consumer" : "copies reach their consumers"}` },
    { at: exporting ? undefined : T2.load, line: "● The recipient reads the table in place" },
    { at: T2.neworders, line: exporting ? "▲ New orders land: the copies do not have them" : "✓ New orders land: the next read has them" },
  ]);
  const facts: Fact[] = [
    { id: "age", label: `Data age at ${hourText(hour)}`, value: `${d.now.staleHours} h`, sub: exporting ? `exported at ${hourText(EXPORT_HOUR)}` : "read from the current table", better: "lower" },
    { id: "copies", label: "Copies to store and keep", value: d.now.copies, sub: exporting ? `one per consumer (${d.consumers})` : "the data stays in one place", better: "lower" },
    { id: "trace", label: "Where the data went", value: exporting ? "Unknown" : "Recorded", sub: exporting ? "no lineage once a copy leaves" : "access is written to the audit log" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: STN,
  zone: "Stale copies",
  script: {
    duration: T2.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "export", label: "02:00 export", at: T2.load },
      { id: "copies", label: "Copies arrive", at: T2.arrive },
      { id: "orders", label: "New orders", at: T2.neworders },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "partner-truck", "storage-yard", "pickup-window"]), context: [] },
  realNames: REAL_NAMES[2],
};
