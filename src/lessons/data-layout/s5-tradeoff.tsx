"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { RackBay, ZBay } from "./bays";
import { fireScript } from "./common";
import { BIG, fmtBytes, GB, KEY_SET, maintenance, realOptimize } from "./model";
import { meterAt, ScanMeter } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useLayout, type LayoutEvent } from "./store";
import { ST } from "./world";

/* Step 5 · Trade-off — an append and a key change on the Z-path and on the rack. MODELLED rewrite sizes (kit `maintenance()`); the real OPTIMIZE counts are in the Facts. */

const S = ST.zRack;
const NEW_BYTES = 256 * GB;
const STALE = NEW_BYTES / (BIG.bytes + NEW_BYTES);
const EVENT_LABEL: Record<LayoutEvent, string> = { none: "nothing yet", append: "append 256 GB", changeKeys: "change the keys" };

interface CardText {
  value: string;
  fill: number;
  sub: string;
}

/** What each layout's card says after an event, and after OPTIMIZE has run. */
function cardOf(layout: "zorder" | "liquid", ev: LayoutEvent, ran: boolean): CardText {
  if (ev === "none") return { value: "—", fill: 0, sub: "pick an event" };
  const m = maintenance(layout, ev === "append" ? "append" : "changeKeys", NEW_BYTES);
  if (ev === "append") {
    return ran
      ? { value: `${fmtBytes(NEW_BYTES)} sorted`, fill: 0, sub: "OPTIMIZE ran · modelled" }
      : { value: `${fmtBytes(NEW_BYTES)} waiting`, fill: STALE, sub: layout === "zorder" ? "off the path until OPTIMIZE" : "unclustered until OPTIMIZE" };
  }
  if (layout === "zorder") return ran ? { value: `${fmtBytes(m.rewrittenNow)} re-sorted`, fill: 1, sub: "new columns: sorted again" } : { value: `${fmtBytes(m.rewrittenNow)} to re-sort`, fill: 1, sub: "to follow new columns · modelled" };
  return ran ? { value: "0 B rewritten", fill: 0, sub: `FULL would rewrite ${fmtBytes(m.ifFullRecluster)}` } : { value: "0 B rewritten", fill: 0, sub: "new keys apply to new writes" };
}

function Scene() {
  const ev = useLayout((s) => s.ev5);
  const ran = useLayout((s) => s.ran5);
  const busy = useLayout((s) => s.busy5);
  const z = cardOf("zorder", ev, ran);
  const l = cardOf("liquid", ev, ran);
  const zStale = ev === "append" && !ran ? STALE : 0;
  const swapped = ev === "changeKeys" && ran;
  const items: PlateItem[] = [
    { id: "z", at: [38.2, 20.6, 0.2], dx: -30, dy: -34, factory: ["Z-PATH"], technical: ["OPTIMIZE ... ZORDER BY (...)"] },
    { id: "rack", at: [49.6, 21.4, 0.2], dx: -10, dy: -34, factory: ["SHELVING RACK"], technical: [ev === "changeKeys" ? "ALTER TABLE ... CLUSTER BY (customer_id)" : "CLUSTER BY (order_date, customer_id)"] },
  ];
  return (
    <>
      <World>
        <ZBay lit={false} stale={zStale} axes={swapped ? ["customer_id", "order_date"] : ["order_date", "customer_id"]} />
        <RackBay lit={false} keys={ev === "changeKeys" ? ["customer_id"] : KEY_SET.both} rangesBy="date" state={busy ? "resorting" : "sorted"} />
        <ScanMeter at={meterAt("z")} title="Z-ORDER" value={z.value} fill={z.fill} sub={z.sub} />
        <ScanMeter at={meterAt("rack")} title="LIQUID CLUSTERING" value={l.value} fill={l.fill} sub={l.sub} />
      </World>
      <AnchoredPlates station={S} items={items} />
    </>
  );
}

function Overlays() {
  const ev = useLayout((s) => s.ev5);
  const ran = useLayout((s) => s.ran5);
  const set = useLayout((s) => s.set);
  const schedule = useSchedule();
  const pick = (v: LayoutEvent) => set({ ev5: v, ran5: false, busy5: false });
  const run = () => {
    set({ ran5: true, busy5: ev === "append" });
    schedule(() => set({ busy5: false }), 2400);
  };
  return (
    <>
      <MiniOverlay label="Event" value={EVENT_LABEL[ev]} />
      <ControlsOverlay>
        <ControlSegmented<LayoutEvent> label="Something changes" value={ev} onChange={pick} options={[{ value: "append", label: "Append 256 GB" }, { value: "changeKeys", label: "Change keys" }]} />
        <ControlButton onClick={run} disabled={ev === "none" || ran} title={ev === "none" ? "Choose an event first" : undefined}>
          Run OPTIMIZE
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const ev = useLayout((s) => s.ev5);
  const ran = useLayout((s) => s.ran5);
  const z = cardOf("zorder", ev, ran);
  const l = cardOf("liquid", ev, ran);
  const zo = realOptimize("zorder");
  const log = useTimedLog("s5", [
    { at: 1, line: "● Z-path and shelving rack: both laid out" },
    { at: ev === "none" ? undefined : 2, line: ev === "append" ? `▲ ${fmtBytes(NEW_BYTES)} of new files arrive (illustrative)` : "▲ The keys change (customer_id)" },
    { at: ran ? 3 : undefined, line: ev === "changeKeys" ? "✓ OPTIMIZE ran: Z-ORDER re-sorted the files, liquid clustering rewrote nothing" : "✓ OPTIMIZE ran: the new files are sorted into place" },
  ]);
  const facts: Fact[] = [
    { id: "z", label: "Z-ORDER", value: z.value, sub: z.sub },
    { id: "l", label: "Liquid clustering", value: l.value, sub: l.sub },
    { id: "real", label: "Real run: first Z-ORDER", value: `${zo.first.removed} out, ${zo.first.added} in`, sub: "files removed and added" },
    { id: "real2", label: "Real run: after an append", value: `${zo.append.removed} out, ${zo.append.added} in`, sub: "files removed and added" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: S,
  zone: "Z vs rack",
  script: { ...fireScript, beats: [{ id: "ready", label: "Ready", at: 0 }, { id: "done", label: "Done", at: 1600 }], duration: 1800 },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["z-path", "shelving-rack", "crate", "control-screen"]), context: [] },
  realNames: REAL_NAMES[5],
};
