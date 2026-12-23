"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { SPLITTER_AT, type JobKind } from "../tuning-shop";
import { CaptureCard } from "./cards";
import { CAP, RECORDS_RATIO, ratio, shuffleRead, stageVs, strategy } from "./captured";
import { DockWorld, fixRows, useStageText } from "./dock";
import { fmtMs, runOf, SALT_STOPS, SHARE_STOPS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST, TL } from "./world";

/* Step 8 · Trade-off — salting adds rows and a second aggregation (MODELLED on the dock; the REAL capture shows salting made the stage slower on a laptop). */

const JOB_OPTIONS = [
  { value: "join" as const, label: "Join" },
  { value: "aggregate" as const, label: "Aggregation" },
];
const N_OPTIONS = SALT_STOPS.map((n, i) => ({ value: String(i), label: String(n) }));
const mib = (b: number) => `${(b / 1048576).toFixed(1)} MiB`;

function useChoice() {
  const saltIdx = useSkew((s) => s.saltIdx);
  const job = useSkew((s) => s.job);
  const shareIdx = useSkew((s) => s.shareIdx);
  const n = SALT_STOPS[saltIdx];
  const share = SHARE_STOPS[shareIdx];
  return { saltIdx, job, shareIdx, n, share, run: runOf({ kind: "null", share, fix: "salt", n, job }) };
}

function Scene() {
  const { run, n, job } = useChoice();
  const items: PlateItem[] = [
    { id: "extra", at: [SPLITTER_AT[0], SPLITTER_AT[1], 1.2], dx: -80, dy: -46, ring: "var(--warning-text)", factory: job === "join" ? [`SMALL SIDE × ${n}`, "ONE COPY PER SALT"] : ["TWO PASSES", "BY KEY AND SALT, THEN BY KEY"], technical: job === "join" ? [`${n} copies of the small side`, "join on (customer_id, salt)"] : ["groupBy(key, salt), then groupBy(key)", `${n} partial rows per key`] },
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
  const { saltIdx, job, shareIdx, run } = useChoice();
  const set = useSkew((s) => s.set);
  const text = useStageText(run);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { saltIdx?: number; job?: JobKind; shareIdx?: number } = {}) => {
    player.reset();
    set({ saltIdx, job, shareIdx, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ shareIdx: 3, saltIdx: 2, job: "join" });
    schedule(() => restart({ shareIdx: 0 }), TL.end);
    schedule(() => restart({ job: "aggregate" }), TL.end * 2 - 1200);
  };
  return (
    <>
      <MiniOverlay label="Stage 3 tasks (modelled)" value={text} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Sub-keys (N)" value={String(saltIdx)} onChange={(v) => restart({ saltIdx: Number(v) })} options={N_OPTIONS} />
        <ControlSegmented<JobKind> label="Job" value={job} onChange={(v) => restart({ job: v })} options={JOB_OPTIONS} />
        <Slider label="Hot key's share" value={shareIdx} min={0} max={SHARE_STOPS.length - 1} step={1} onChange={(v) => set({ shareIdx: v })} format={(v) => `${Math.round(SHARE_STOPS[v] * 100)}%`} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { run, n, job, share } = useChoice();
  const salt = strategy("salting");
  const gain = run.stats.stageMs > 0 ? run.before.stageMs / run.stats.stageMs : 1;
  const facts: Fact[] = [
    { id: "extra", label: job === "join" ? "Small side rows" : "Second aggregation", value: job === "join" ? `× ${n}` : `${n} per key`, sub: job === "join" ? "one copy per salt" : "partial rows to add up again" },
    { id: "stage", label: "Extra stage", value: job === "join" ? "None" : "1", sub: job === "join" ? "a join needs no second pass" : "groupBy by key after the salted one" },
    { id: "gain", label: "Stage time (modelled)", value: `${fmtMs(run.before.stageMs)} → ${fmtMs(run.stats.stageMs)}`, sub: `${gain.toFixed(1)}× faster for a ${Math.round(share * 100)}% key · the extra work is not in this number`, better: "lower" },
    { id: "real", label: "Real run: stage vs baseline", value: `${stageVs("salting").toFixed(2)}×`, sub: `rows max ÷ median ${ratio(RECORDS_RATIO)} → ${ratio(salt.maxOverMedianRecords)} · N = ${CAP.salts}` },
  ];
  const fixLine = `● The hot key is salted into ${n} sub-keys${job === "join" ? ` and the small side copied ${n} times` : ", with a second aggregation to add them up"}`;
  const log = useTimedLog("s8", fixRows(run, fixLine));
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-2">
          <CaptureCard keys={["baseline", "salting"]} title="Real run: what salting cost" />
          <p className="type-mono-xs text-text-secondary">
            Shuffle read of the join stage: {mib(shuffleRead("baseline"))} → {mib(shuffleRead("salting"))}.
          </p>
        </div>
      }
    />
  );
}

export const step8: StepDef = {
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
  realNames: REAL_NAMES[8],
};
