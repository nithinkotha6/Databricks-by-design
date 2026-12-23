"use client";

import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CostBoxes } from "./chart";
import { costOf, fmtX, pct } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { LineBots } from "./parts";
import { usePhoton } from "./store";
import { beltAt, BELT_R, ST, stationC } from "./world";

/* Step 7 · Trade-off — Photon's own DBU rate on classic compute: the box of a run is time × hourly rate, and its area is the cost. All modelled. */

const T = { end: 3000 } as const;

function useCost() {
  const share = usePhoton((s) => s.share);
  const speed = usePhoton((s) => s.speed);
  const dbu = usePhoton((s) => s.dbu);
  return { share, speed, dbu, cost: costOf(share / 100, speed, dbu) };
}

function Scene() {
  const { share, speed, dbu, cost } = useCost();
  const worse = cost.cost > 1.005;
  const items: PlateItem[] = [
    { id: "classic", at: beltAt("classic", 9), dx: 25, dy: -12, factory: ["CLASSIC", "RATE 1.0×"], technical: ["Photon off", "DBU rate 1.0× (reference)"] },
    { id: "photon", at: [stationC(1), BELT_R.photon, 0.3], dx: 14, dy: -30, ring: worse ? "var(--warning-text)" : "var(--success-text)", factory: ["PHOTON", `RATE ${fmtX(dbu)} · ILLUSTRATIVE`], technical: ["Photon on · classic compute", `DBU rate ${fmtX(dbu)} · illustrative`] },
  ];
  return (
    <>
      <World>
        <LineBots line="classic" kind="worker" />
        <LineBots line="photon" kind="photon" />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CostBoxes cost={cost} share={share} speed={speed} dbu={dbu} />
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { share, speed, dbu, cost } = useCost();
  const set = usePhoton((s) => s.set);
  const showMe = () => {
    set({ share: 30, speed: 3, dbu: 2 });
    schedule(() => set({ share: 90 }), 1800);
    schedule(() => set({ dbu: 3 }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Cost vs classic · modelled" value={pct(cost.cost)} />
      <ControlsOverlay>
        <Slider label="Work on Photon" value={share} min={0} max={100} step={10} onChange={(v) => set({ share: v })} format={(v) => `${v}%`} />
        <Slider label="Photon speed-up" value={speed} min={1.5} max={6} step={0.5} onChange={(v) => set({ speed: v })} format={fmtX} />
        <Slider label="Photon DBU rate" value={dbu} min={1} max={3} step={0.1} onChange={(v) => set({ dbu: Math.round(v * 10) / 10 })} format={fmtX} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { share, speed, dbu, cost } = useCost();
  const facts: Fact[] = [
    { id: "time", label: "Run time vs classic · modelled", value: pct(cost.time), sub: `${share}% of the work ${fmtX(speed)} faster`, better: "lower" },
    { id: "rate", label: "Hourly rate vs classic", value: fmtX(cost.rate), sub: `DBU ${fmtX(dbu)}, VM unchanged · illustrative`, better: "lower" },
    { id: "cost", label: "Cost vs classic · modelled", value: pct(cost.cost), sub: cost.cost > 1.005 ? "Photon costs more here" : cost.cost < 0.995 ? "Photon costs less here" : "break-even", better: "lower" },
    { id: "even", label: "Break-even · modelled", value: `${pct(cost.breakEven)} of the time`, sub: "Photon must finish within this" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: `● Photon runs ${share}% of the work, ${fmtX(speed)} faster (modelled)` },
    { at: 900, line: `● Photon node rate: ${fmtX(dbu)} the DBUs, same VM (illustrative)` },
    { at: 1800, line: cost.cost > 1.005 ? `▲ Cost ${pct(cost.cost)} of classic: it does not pay off here` : `✓ Cost ${pct(cost.cost)} of classic (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "boxes", label: "Boxes", at: 0 },
      { id: "rate", label: "Rate", at: 900 },
      { id: "cost", label: "Cost", at: 1800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["photon-bot", "worker-bot", "workstation"]), context: [] },
  realNames: REAL_NAMES[7],
};
