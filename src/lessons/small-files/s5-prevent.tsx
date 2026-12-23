"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CompactionPress, EnvelopeSwarm, fmtCount, Mover, PRESS_AT, SWARM_F } from "../tuning-shop";
import type { StepDef } from "../types";
import { APPENDS, LANDED, TASKS_PER_APPEND, type Setting } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HEAP, useClimb, useCount, Writer, WRITER_AT, YARD_PRESS } from "./shop";
import { useSmall } from "./store";

/* Step 5 · Prevent it — the captured run: 30 appends of 20 write tasks land under each setting. The end counts are real; the climb in between is only the animation. */

const ST = YARD_PRESS;
const T = { land0: 500, land1: 4700, done: 5600 } as const;
const OPTIONS: Array<{ value: Setting; label: string }> = [
  { value: "off", label: "Off" },
  { value: "writes", label: "Opt. writes" },
  { value: "compact", label: "Auto compact" },
];
const lane = [
  [WRITER_AT[0] + 0.6, WRITER_AT[1], 0.5],
  [SWARM_F.c0 - 0.3, WRITER_AT[1], 0.5],
  [HEAP.c - 2, HEAP.r, 0.5],
] as const;

function useLanded() {
  const setting = useSmall((s) => s.setting);
  const frac = useClimb(T.land0, T.land1, APPENDS);
  const real = LANDED[setting];
  const appends = Math.round(APPENDS * frac);
  const files = setting === "off" ? TASKS_PER_APPEND * appends : setting === "writes" ? appends : Math.round(real.files * frac);
  return { setting, frac, real, appends, files };
}

function Scene() {
  const { setting, frac, real, files } = useLanded();
  const landing = frac < 1 && frac > 0;
  const writer: Record<Setting, [string[], string[]]> = {
    off: [["PLAIN WRITER", `${TASKS_PER_APPEND} FILES PER APPEND`], ["Plain append", `${TASKS_PER_APPEND} write tasks, one file each`]],
    writes: [["OPTIMIZED WRITES", "SHUFFLE FIRST: 1 FILE PER APPEND"], ["Optimized writes", "data is shuffled before it is written"]],
    compact: [["AUTO COMPACTION", "A PRESS RIGHT AFTER THE WRITE"], ["Auto compaction", "OPTIMIZE after the write, on the writer's cluster"]],
  };
  const items: PlateItem[] = [
    { id: "writer", at: [WRITER_AT[0], WRITER_AT[1], 1.6], dx: 30, dy: -24, factory: writer[setting][0], technical: writer[setting][1] },
    { id: "heap", at: [HEAP.c, HEAP.r + 3.6, 0.2], dx: -50, dy: 62, factory: [`${APPENDS} APPENDS × ${TASKS_PER_APPEND} TASKS`, "CAPTURED: THE END COUNT IS REAL"], technical: ["Captured run", "Delta Lake on a laptop: counts are the engine's own"] },
    ...(setting === "compact" ? [{ id: "press", at: [PRESS_AT[0], PRESS_AT[1], 1.2] as const, dx: -40, dy: -56, factory: ["AUTO COMPACTION", `${real.autoCommits} AUTO OPTIMIZE COMMITS`], technical: ["OPTIMIZE with auto = true", `${real.autoCommits} commits in the run`] }] : []),
  ];
  return (
    <>
      <World>
        <Writer />
        {files > 0 && <EnvelopeSwarm c={HEAP.c} r={HEAP.r} size={HEAP.size} count={files} />}
        {Array.from({ length: 8 }, (_, i) => (
          <Mover key={`${setting}-${i}`} path={lane} t0={T.land0 + i * 500} t1={T.land0 + i * 500 + 800} showAfter={false}>
            <EnvelopeSwarm count={setting === "writes" ? 1 : 3} size={[0.9, 0.6]} label={false} hover={false} />
          </Mover>
        ))}
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state={setting === "compact" && landing ? "pressing" : "idle"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { setting, real } = useLanded();
  const set = useSmall((s) => s.set);
  const shown = useCount(T.land0, T.land1, 0, real.files, fmtCount);
  const apply = (next: Setting) => {
    player.reset();
    set({ setting: next });
    player.play();
  };
  const showMe = () => {
    apply("off");
    schedule(() => apply("writes"), 5600);
    schedule(() => apply("compact"), 11200);
  };
  return (
    <>
      <MiniOverlay label="Files · end is captured" value={shown} />
      <ControlsOverlay>
        <ControlSegmented<Setting> label="Setting" value={setting} onChange={apply} options={OPTIONS} />
        <ControlButton onClick={() => apply(setting)}>Land the appends again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { setting, real } = useLanded();
  const facts: Fact[] = [
    { id: "files", label: `Files after ${APPENDS} appends`, value: fmtCount(real.files), sub: "captured", better: "lower" },
    { id: "auto", label: "Auto OPTIMIZE commits", value: real.autoCommits, sub: setting === "compact" ? "operation OPTIMIZE, auto true (captured)" : "none made by this setting" },
    { id: "tasks", label: "Spark tasks, same query", value: real.tasks, sub: "captured, before any manual OPTIMIZE", better: "lower" },
    { id: "write", label: "Write time vs plain", value: `×${real.writeRatio.toFixed(1)}`, sub: "laptop ratio: not typical of a cluster", better: "lower" },
  ];
  const log = useTimedLog("s5", [
    { at: T.land0, line: PANELS[5].log[0] },
    { at: T.land0 + 1500, line: PANELS[5].log[1] },
    { at: T.land1, line: `✓ ${fmtCount(real.files)} files${real.autoCommits ? `, ${real.autoCommits} automatic OPTIMIZE commits` : ""} (captured)` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "land", label: "Appends land", at: T.land0 },
      { id: "end", label: "End counts", at: T.land1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["worker-bot", "envelope", "compaction-press", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[5],
};
