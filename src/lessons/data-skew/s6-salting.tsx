"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, pieceAt, SKEW, SPLITTER_AT, type HotKind } from "../tuning-shop";
import { CaptureCard } from "./cards";
import { CAP, RECORDS_RATIO, ratio, strategy } from "./captured";
import { DockWorld, fixRows, useStageText } from "./dock";
import { fmtMs, hotBytes, KIND_LABEL, runOf, SALT_STOPS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST, TL } from "./world";

/* Step 6 · Fix it — salting spreads the hot key across N sub-keys (MODELLED on the dock: the salt splitter fans the hot pallet over N lanes; the real capture is in the card). */

const SALT_OPTIONS = [
  { value: "on" as const, label: "On" },
  { value: "off" as const, label: "Off" },
];
const KIND_OPTIONS = [
  { value: "null" as const, label: KIND_LABEL.null.short },
  { value: "mega" as const, label: KIND_LABEL.mega.short },
];
const N_OPTIONS = SALT_STOPS.map((n, i) => ({ value: String(i), label: String(n) }));

function useChoice() {
  const kind = useSkew((s) => s.kind);
  const saltOn = useSkew((s) => s.saltOn);
  const saltIdx = useSkew((s) => s.saltIdx);
  const n = SALT_STOPS[saltIdx];
  return { kind, saltOn, saltIdx, n, run: runOf({ kind, share: SKEW.hotShare, fix: saltOn ? "salt" : null, n }) };
}

function Scene() {
  const { run, n, saltOn } = useChoice();
  const items: PlateItem[] = [
    { id: "splitter", at: [SPLITTER_AT[0], SPLITTER_AT[1], 1.2], dx: -60, dy: -44, ring: saltOn ? "var(--success-text)" : undefined, factory: saltOn ? [`SALT × ${n}`, "ONE KEY BECOMES N SUB-KEYS"] : ["SALT OFF", "ONE KEY, ONE LANE"], technical: saltOn ? [`salt 0 to ${n - 1}`, `${KIND_LABEL[run.opts.kind].key} → ${n} sub-keys`] : ["no salt column", "one key, one task"] },
    ...(saltOn ? [{ id: "pieces", at: [...pieceAt(n - 1, n), 0.3] as const, dx: -200, dy: 50, factory: [`${n} PIECES · ${fmtBytes(hotBytes(run) / n)} EACH`], technical: [`${n} sub-keys, ${fmtBytes(hotBytes(run) / n)} each`, "modelled"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <DockWorld run={run} splitter />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { kind, saltOn, saltIdx, run } = useChoice();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { kind?: HotKind; saltOn?: boolean; saltIdx?: number } = {}) => {
    player.reset();
    set({ kind, saltOn, saltIdx, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ saltOn: true, saltIdx: 0 });
    schedule(() => restart({ saltIdx: 2 }), TL.end);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off"> label="Salting" value={saltOn ? "on" : "off"} onChange={(v) => restart({ saltOn: v === "on" })} options={SALT_OPTIONS} />
        <ControlSegmented<string> label="Sub-keys (N)" value={String(saltIdx)} onChange={(v) => restart({ saltIdx: Number(v) })} options={N_OPTIONS} />
        <ControlSegmented<HotKind> label="Hot key" value={kind} onChange={(v) => restart({ kind: v })} options={KIND_OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run, n, saltOn } = useChoice();
  const salt = strategy("salting");
  const facts: Fact[] = [
    { id: "n", label: "Sub-keys (N)", value: saltOn ? n : 1, sub: saltOn ? `salt 0 to ${n - 1}` : "no salt: one key" },
    { id: "small", label: "Small side copies", value: saltOn ? `× ${n}` : "× 1", sub: "one copy per salt" },
    { id: "slow", label: "Slowest task (modelled)", value: fmtBytes(run.stats.max), sub: run.finishes ? `stage ${fmtMs(run.stats.stageMs)}` : "still too big: raise N", better: "lower" },
    { id: "real", label: `Real run: rows max ÷ median`, value: `${ratio(RECORDS_RATIO)} → ${ratio(salt.maxOverMedianRecords)}`, sub: `N = ${CAP.salts} · captured` },
  ];
  const fixLine = run.applied ? `● The salt splitter stamps the hot key's rows with a salt: ${n} sub-keys, ${n} lanes` : "● Salting is off: the hot key goes through as one lane";
  const log = useTimedLog("s6", fixRows(run, fixLine));
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<CaptureCard keys={["baseline", "salting"]} title="Real run: salting a join" />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Salt splitter",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Shuffle written", at: 0 },
      { id: "salt", label: "Salt", at: TL.fix },
      { id: "tasks", label: "Tasks start", at: TL.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["salt-splitter", "pallet", "line-segment"]), context: [] },
  realNames: REAL_NAMES[6],
};
