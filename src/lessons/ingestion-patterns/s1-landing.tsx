"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cartBack, cartPath, DELIVERIES, DeliveryCart, FileEnvelope, LANDING, Mover, slotAt, slotOfFile, TARGET, usePassedEach } from "../receiving-docks";
import { PANELS, REAL_NAMES } from "./panels";
import { LANDING_VIEW } from "./stations";
import { useIngest } from "./store";
import { At } from "./parts";

/* Step 1 · Setup: files land in a landing zone (an illustrative scenario: change files from Qlik Replicate). */

const ST = LANDING_VIEW;
const START = 400;
const GAP = 1900;
const DRIVE = 1400;
const BACK = 1200;
const STAGGER = 120;
const END = 9600;

type Count = "3" | "6" | "11";

function planOf(count: number) {
  const files = DELIVERIES.filter((f) => f.kind !== "redelivery").slice(0, count);
  const lanes = [...new Set(files.map((f) => f.lane))];
  return lanes.map((lane, g) => {
    const t0 = START + g * GAP;
    const t1 = t0 + DRIVE;
    return { lane, files: files.filter((f) => f.lane === lane), t0, t1, back: t1 + 200 + BACK };
  });
}

const landTimes = (count: number) => planOf(count).flatMap((g) => g.files.map((_, i) => g.t1 + i * STAGGER));

function Scene() {
  const count = useIngest((s) => s.count);
  const plan = planOf(count);
  const times = landTimes(count);
  const landed = usePassedEach(times).filter(Boolean).length;
  const done = landed === times.length;
  const last = plan[plan.length - 1];
  const items: PlateItem[] = [
    { id: "src", at: [6.6, 3.5, 1], dx: -230, dy: 14, factory: ["THE SOURCE WRITES FILES", "NOBODY RINGS A BELL"], technical: ["Qlik Replicate writes change files", "illustrative scenario"] },
    { id: "lot", at: [...slotAt(0, 9), 0], dx: 0, dy: -52, factory: ["LANDING ZONE", "FILES WAIT HERE"], technical: ["abfss://landing@contosolake", ".dfs.core.windows.net/qlik_replicate/orders/"] },
    { id: "done", at: [...slotAt(2, 9), 0], dx: -60, dy: -50, ring: "var(--focus-ring)", factory: [`${times.length} FILES · NONE LOADED YET`], technical: [`${times.length} files in the folder`, `0 rows in ${TARGET.table}`] },
  ];
  return (
    <>
      <World>
        {plan.map((g) => {
          const end = g.files[g.files.length - 1];
          return (
            <g key={g.lane}>
              <Mover path={cartPath("A", g.lane, end.slot)} t0={g.t0} t1={g.t1} showAfter={false}>
                <DeliveryCart state="arriving" load={g.files.length} />
              </Mover>
              <Mover path={cartBack("A", g.lane, end.slot)} t0={g.t1 + 200} t1={g.back} showAfter={false}>
                <DeliveryCart state="unloaded" />
              </Mover>
              {g.files.map((f, i) => {
                const [c, r] = slotOfFile(f);
                return (
                  <At key={f.id} t={g.t1 + i * STAGGER}>
                    <FileEnvelope c={c} r={r} name={f.name} format={f.format} bytes={f.bytes} label={f.id === "f1" || f === last.files[last.files.length - 1]} />
                  </At>
                );
              })}
            </g>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "done" ? done : p.id === "lot" ? landed > 0 : true)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const count = useIngest((s) => s.count);
  const set = useIngest((s) => s.set);
  const landed = usePassedEach(landTimes(count)).filter(Boolean).length;
  const restart = (c: number) => {
    player.reset();
    set({ count: c });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Files in the landing zone" value={`${landed} of ${count}`} />
      <ControlsOverlay>
        <ControlSegmented<Count>
          label="Files today"
          value={String(count) as Count}
          onChange={(v) => restart(Number(v))}
          options={[
            { value: "3", label: "3" },
            { value: "6", label: "6" },
            { value: "11", label: "11" },
          ]}
        />
        <ControlButton onClick={() => restart(count)}>Deliver again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const count = useIngest((s) => s.count);
  const plan = planOf(count);
  const times = landTimes(count);
  const landed = usePassedEach(times).filter(Boolean).length;
  const facts: Fact[] = [
    { id: "landed", label: "Files in the landing zone", value: landed, unit: `of ${count}`, sub: "illustrative day of files", live: landed < count },
    { id: "loaded", label: "Rows loaded into bronze", value: 0, sub: TARGET.table },
    { id: "source", label: "Who tells us a file landed?", value: "No one", sub: "the files are just there" },
    { id: "path", label: "Landing zone", value: LANDING.folder, sub: "illustrative scenario, not Contoso's plan" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[START, plan[0].t1, times[times.length - 1], END - 200]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Landing zone",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "write", label: "Source writes", at: 0 },
      { id: "wait", label: "Waiting", at: END - 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["source-depot", "delivery-cart", "landing-lot", "raw-delivery"]), context: [] },
  realNames: REAL_NAMES[1],
};
