"use client";

import { useAfter } from "@/sim/context";
import { World } from "@/sim/Stage";
import { WorldLine } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { SortingHub } from "../spark-floor";
import { Chip, chipInfo, MapperPallet, palletTop } from "./parts";
import { FEATURED, M, ROWS, TOTAL_CHIPS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useShuffle } from "./store";
import { HUB, mapperAt, mapperChipAt, MAPPER_SCALE, ST } from "./world";

/* Step 1 · Setup — rows that share a key sit on different pallets: they have to meet. */

const T = { link: 1400, end: 3000 } as const;
const TOP = palletTop("large", MAPPER_SCALE);

function useCustomer() {
  return useShuffle((s) => s.customer);
}

function Scene() {
  const customer = useCustomer();
  const linked = useAfter(T.link);
  const key = FEATURED[customer].key;
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const featured = ROWS.map((rows, m) => {
    const row = rows.find((r) => r.featured === customer)!;
    const [c, r] = mapperChipAt(m, row.slot);
    return [c, r, TOP + 0.12] as const;
  });
  const [pc, pr] = mapperAt(1);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -50, dy: -34, factory: ["SORTING HUB"], technical: ["Exchange", "the shuffle"] },
    ...(linked ? [    { id: "key", at: [pc, pr, TOP], dx: -300, dy: 130, ring: "var(--focus-ring)", factory: [`${key}: A CHIP ON ALL ${M} PALLETS`], technical: [`customer_id = ${key}`, `rows in all ${M} partitions`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <SortingHub state="idle" />
        {ROWS.map((rows, m) => (
          <g key={m}>
            <MapperPallet m={m} />
            {rows.map((row) => {
              const [c, r] = mapperChipAt(m, row.slot);
              return <Chip key={row.slot} c={c} r={r} h={TOP} ring={linked && row.featured === customer ? "var(--focus-ring)" : undefined} hover={chipInfo(row, false)} />;
            })}
          </g>
        ))}
        {linked && <WorldLine points={featured} stroke="var(--focus-ring)" width={2} dash="5 4" />}
      </World>
      <AnchoredPlates station={ST.doors} items={items} />
    </>
  );
}

function Overlays() {
  const customer = useCustomer();
  const set = useShuffle((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ customer: 1 });
    schedule(() => set({ customer: 2 }), 1500);
    schedule(() => set({ customer: 0 }), 3000);
  };
  return (
    <>
      <MiniOverlay label={`Pallets with ${FEATURED[customer].key}`} value={`${M} of ${M}`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Customer" value={String(customer)} onChange={(v) => set({ customer: Number(v) })} options={FEATURED.map((f, i) => ({ value: String(i), label: f.key }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const customer = useCustomer();
  const key = FEATURED[customer].key;
  const linked = useAfter(T.link);
  const facts: Fact[] = [
    { id: "chips", label: "Chips on the pallets", value: TOTAL_CHIPS, unit: "chips", sub: "about 24 million rows (illustrative)" },
    { id: "key", label: `Pallets with ${key}`, value: `${M} of ${M}`, sub: "one chip on each" },
    { id: "alone", label: "Pallets that can total it", value: linked ? 0 : "?", sub: linked ? "it needs all four" : "…", live: !linked, better: "higher" },
    { id: "write", label: "Shuffle write", value: "0 MB", sub: "nothing has moved yet" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, T.link, T.link + 700, T.end - 300]} />;
}

export const step1: StepDef = {
  station: ST.doors,
  zone: "Sorting hub",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "pallets", label: "Four pallets", at: 0 },
      { id: "key", label: "One customer", at: T.link },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "pallet"]), context: [] },
  realNames: REAL_NAMES[1],
};
