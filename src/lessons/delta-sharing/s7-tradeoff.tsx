"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { Envelope, Crate } from "@/sim/primitives/objects";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useSchedule } from "../ledger-room/hooks";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DOMAIN_F, DOMAIN_IDS, DOMAINS, MESH_HUB, PickupWindow, domainWindowAt } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { Card, Meter } from "./parts";
import { meshView, ST, T7 } from "./model";
import { useShare } from "./store";

/* Step 7 · Trade-off: central governance vs domain autonomy. The slider's bars, the queue and the copies are MODELLED (the kit's meshIndices). */

const STN = ST.mesh;
const copyAt = (i: number): [number, number] => {
  const f = DOMAIN_F[DOMAIN_IDS[i % 3]];
  return [f.c0 + Math.floor(i / 3) * 1.2 + 0.4, f.r1 + 1.5];
};

function Scene() {
  const autonomy = useShare((s) => s.autonomy);
  const v = meshView(autonomy);
  const items: PlateItem[] = [
    ...(v.queue > 0 ? [{ id: "queue", at: [MESH_HUB.c0 + 2, 19.2, 0.4] as const, dx: 30, dy: 10, factory: [`${v.queue} ${v.queue === 1 ? "REQUEST WAITS" : "REQUESTS WAIT"} FOR THE CENTRAL TEAM`], technical: ["modelled queue", "central approval"] } satisfies PlateItem] : []),
    ...(v.copies > 0 ? [{ id: "copies", at: [copyAt(0)[0], copyAt(0)[1], 0.8] as const, dx: -20, dy: 52, ring: "var(--warning-text)", factory: [`${v.copies} DUPLICATE ${v.copies === 1 ? "COPY" : "COPIES"} OF THE SAME DATA`], technical: ["modelled duplication", "each domain made its own"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {DOMAIN_IDS.map((d, i) => {
          const [c, r] = domainWindowAt(d);
          return <PickupWindow key={d} c={c + 0.7} r={r} face="e" kiosk state={i < v.published ? "open" : "closed"} share={DOMAINS[d].products[0].share} />;
        })}
        {Array.from({ length: v.queue }, (_, i) => (
          <Envelope key={i} c={MESH_HUB.c0 + i * 0.8} r={18.6} />
        ))}
        {Array.from({ length: v.copies }, (_, i) => (
          <Crate key={i} c={copyAt(i)[0]} r={copyAt(i)[1]} layer="crate" size={0.8} />
        ))}
      </World>
      <AnchoredPlates station={STN} items={items} />
      <Screen>
        <Callout rect={[32, 150, 342, 310]}>
          <Card title="WHAT THE SLIDER DOES · MODELLED">
            <Meter label="Consistency" value={v.consistency} tone="bg-navy-700" text={String(v.consistency)} />
            <Meter label="Speed" value={v.speed} tone="bg-navy-700" text={String(v.speed)} />
            <Meter label="Duplication" value={v.duplication} tone={v.duplication > 40 ? "bg-warning-fill" : "bg-navy-700"} text={String(v.duplication)} />
            <p className="type-mono-xs text-text-secondary">Higher is better, except duplication. Illustrative 0 to 100 scale.</p>
          </Card>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const autonomy = useShare((s) => s.autonomy);
  const set = useShare((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ autonomy: 0 });
    schedule(() => set({ autonomy: 50 }), 1200);
    schedule(() => set({ autonomy: 100 }), 2400);
  };
  return (
    <>
      <MiniOverlay label="Domain autonomy (modelled)" value={`${autonomy} of 100`} />
      <ControlsOverlay>
        <Slider label="Domain autonomy" value={autonomy} min={0} max={100} step={5} onChange={(x) => set({ autonomy: x })} format={(x) => (x === 0 ? "0 · central team" : x === 100 ? "100 · each domain" : String(x))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const autonomy = useShare((s) => s.autonomy);
  const v = meshView(autonomy);
  const facts: Fact[] = [
    { id: "consistency", label: "Consistency (modelled)", value: v.consistency, sub: "one set of rules for every product", better: "higher" },
    { id: "speed", label: "Speed to publish (modelled)", value: v.speed, sub: `${v.published} of ${DOMAIN_IDS.length} products published`, better: "higher" },
    { id: "duplication", label: "Duplication (modelled)", value: v.duplication, sub: v.copies > 0 ? `${v.copies} extra copies on the lot` : "no extra copies", better: "lower" },
    { id: "queue", label: "Requests waiting", value: v.queue, sub: v.queue > 0 ? "for the central team" : "none: domains decide", better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={7} facts={facts} times={[T7.open + 200, 600, T7.end - 100]} />;
}

export const step7: StepDef = {
  station: STN,
  zone: "Governance",
  script: {
    duration: T7.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "central", label: "Central team", at: T7.open },
      { id: "slide", label: "Slide", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["domain-flag", "catalog-building", "pickup-window", "crate", "envelope"]), context: [] },
  realNames: REAL_NAMES[7],
};
