"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { hashDest } from "../spark-floor";
import { Mover, Pallet, palletAt, SkewDock, SKEW, TOWER_AT, ZONES, type HotKind } from "../tuning-shop";
import { KIND_LABEL, runOf, SHARE_STOPS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST } from "./world";

/* Step 2 · Mechanism — hash partitioning: every row with the same key lands on the same pallet. A sample of ten rows flies in; the hot key's share is the learner's. */

const OPTIONS = [
  { value: "null" as const, label: KIND_LABEL.null.short },
  { value: "mega" as const, label: KIND_LABEL.mega.short },
];
const IDS = ["204", "4410", "95", "7731", "318", "2290", "6", "881", "1503", "3127"];
const ROWS = IDS.length;
const T = { first: 500, gap: 380, fly: 1400, end: 6600 } as const;
const FROM: readonly [number, number, number] = [ZONES.dock.c0 + 0.6, ZONES.dock.r0 + 7, 0.3];

function useRun() {
  const kind = useSkew((s) => s.kind);
  const shareIdx = useSkew((s) => s.shareIdx);
  const share = SHARE_STOPS[shareIdx];
  return { kind, shareIdx, share, run: runOf({ kind, share, fix: null }) };
}

function Scene() {
  const { kind, share, run } = useRun();
  const hot = run.base.hot;
  const hotRows = Math.max(1, Math.round(share * ROWS));
  const label = KIND_LABEL[kind];
  const rows = Array.from({ length: ROWS }, (_, i) => {
    const isHot = Math.floor(((i + 1) * hotRows) / ROWS) > Math.floor((i * hotRows) / ROWS);
    const dest = isHot ? hot : hashDest(IDS[i], run.sizes.length);
    const [c, r] = dest === hot ? TOWER_AT : palletAt(dest);
    return { i, isHot, dest, to: [c, r, dest === hot ? 1.2 : 0.35] as const, tag: isHot ? label.tag : IDS[i] };
  });
  const [gc, gr] = palletAt(70);
  const items: PlateItem[] = [
    { id: "hot", at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: 30, dy: -26, ring: "var(--warning-text)", factory: [`EVERY ${label.tag} ROW → PALLET P${hot}`, `${Math.round(share * 100)}% OF THE ROWS`], technical: [`toy hash(${label.tag}) mod ${run.sizes.length} = ${hot}`, `${Math.round(share * 100)}% of the rows · illustrative`] },
    { id: "rest", at: [gc, gr, 0.4], dx: -250, dy: 30, factory: ["OTHER KEYS SPREAD OUT"], technical: ["hash(key) mod 200"] },
  ];
  return (
    <>
      <World>
        <SkewDock sizes={run.sizes} hot={hot} bar={false} />
        {rows.map((row) => (
          <Mover key={`${kind}-${row.i}`} path={[FROM, [row.to[0] - 1.2, row.to[1], 0.3], row.to]} t0={T.first + row.i * T.gap} t1={T.first + row.i * T.gap + T.fly} showAfter={false}>
            <Pallet c={0} r={0} size="small" scale={0.4} label={row.tag} hover={false} />
          </Mover>
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { kind, shareIdx, share, run } = useRun();
  const set = useSkew((s) => s.set);
  const showMe = () => {
    set({ shareIdx: 0 });
    schedule(() => set({ shareIdx: 3 }), 1800);
    schedule(() => set({ kind: kind === "null" ? "mega" : "null" }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Hot key's partition" value={`P${run.base.hot} · ${Math.round(share * 100)}%`} />
      <ControlsOverlay>
        <ControlSegmented<HotKind> label="Hot key" value={kind} onChange={(v) => set({ kind: v })} options={OPTIONS} />
        <Slider label="Share of the rows" value={shareIdx} min={0} max={SHARE_STOPS.length - 1} step={1} onChange={(v) => set({ shareIdx: v })} format={(v) => `${Math.round(SHARE_STOPS[v] * 100)}%`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, share, run } = useRun();
  const facts: Fact[] = [
    { id: "key", label: "Hot key", value: KIND_LABEL[kind].short, sub: KIND_LABEL[kind].key },
    { id: "dest", label: "Its partition (toy hash)", value: `P${run.base.hot}`, sub: `hash mod ${run.sizes.length} · every row of the key` },
    { id: "share", label: "Rows with that key", value: `${Math.round(share * 100)}%`, sub: `default scenario ${Math.round(SKEW.hotShare * 100)}% · illustrative` },
    { id: "ratio", label: "Hot ÷ median partition", value: `${run.before.ratio.toFixed(1)}×`, sub: "modelled", better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: T.first, line: "● A sample of rows leaves the map side, each with its key" },
    { at: T.first + 3 * T.gap, line: `● Every ${KIND_LABEL[kind].tag} row is sent to pallet P${run.base.hot}` },
    { at: T.first + ROWS * T.gap + T.fly, line: "✓ Same key, same hash, same partition: one key cannot be split" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "The dock",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "rows", label: "Rows leave", at: T.first },
      { id: "land", label: "Rows land", at: T.first + 5 * T.gap + T.fly },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "work-order-tag", "shuffle-bin"]), context: [] },
  realNames: REAL_NAMES[2],
};
