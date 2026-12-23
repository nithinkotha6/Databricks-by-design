"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Race, useDoneText, useRaceRuns } from "./lines";
import { DEFAULT_BATCH, fmtX, gain, GC, GC_SHARE, pct, SIMDS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePhoton } from "./store";
import { beltAt, ST } from "./world";

/* Step 3 · Mechanism — native C++: SIMD handles several values per instruction, and the Photon line never stops for garbage collection. */

const T = { end: 11000, race: 3000 } as const;

function useNative() {
  const simd = usePhoton((s) => s.simd);
  const gc = usePhoton((s) => s.gc);
  return { simd, gc, ...useRaceRuns({ batch: DEFAULT_BATCH, simd, gc }) };
}

function Scene() {
  const { simd, gc, classic, front } = useNative();
  const items: PlateItem[] = [
    gc
      ? { id: "classic", at: beltAt("classic", 9), dx: 25, dy: -12, ring: "var(--warning-text)", factory: ["JVM GARBAGE COLLECTION", "THE LINE STOPS"], technical: ["JVM garbage collection", "pause · illustrative"] }
      : { id: "classic", at: beltAt("classic", 9), dx: 25, dy: -12, factory: ["CLASSIC · JVM", "PAUSES OFF"], technical: ["Classic engine · JVM", "garbage collection off"] },
    { id: "photon", at: beltAt("photon", 9), dx: -110, dy: -32, factory: [`SIMD · ${simd} ${simd === 1 ? "VALUE" : "VALUES"} AT ONCE`, "NO JVM PAUSES"], technical: ["Photon · native C++", `SIMD width ${simd} · illustrative`] },
  ];
  return (
    <>
      <World>
        <Race classic={classic} photon={front} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { simd, gc, classic, front } = useNative();
  const set = usePhoton((s) => s.set);
  const text = useDoneText(classic, front);
  const restart = (patch: { simd?: number; gc?: boolean }) => {
    const next = { simd, gc, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ simd: 1, gc: true });
    schedule(() => restart({ simd: 4, gc: true }), 6200);
  };
  return (
    <>
      <MiniOverlay label="Values done · modelled" value={text} />
      <ControlsOverlay>
        <Slider label="SIMD width" value={SIMDS.indexOf(simd as (typeof SIMDS)[number])} min={0} max={SIMDS.length - 1} step={1} onChange={(i) => restart({ simd: SIMDS[i] })} format={(i) => `${SIMDS[i]} ${SIMDS[i] === 1 ? "value" : "values"}`} />
        <ControlSegmented<string>
          label="JVM garbage collection"
          value={gc ? "on" : "off"}
          onChange={(v) => restart({ gc: v === "on" })}
          options={[
            { value: "off", label: "Pauses off" },
            { value: "on", label: "Pauses on" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { simd, gc, classic, front } = useNative();
  const facts: Fact[] = [
    { id: "simd", label: "SIMD width", value: simd, unit: simd === 1 ? "value" : "values", sub: "per instruction · illustrative" },
    { id: "race", label: "Front ÷ classic · modelled", value: fmtX(gain(DEFAULT_BATCH, simd, gc)), sub: "throughput, a toy model", better: "higher" },
    { id: "gc", label: "Classic line paused", value: gc ? pct(GC_SHARE) : "0%", sub: gc ? `${GC.len} ms in every ${GC.every} ms · illustrative` : "garbage-collection pauses are off" },
    { id: "pauses", label: "Photon line paused", value: "0%", sub: "no JVM garbage collection" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● SIMD width ${simd}: ${simd === 1 ? "one value" : `${simd} values`} per instruction` },
    { at: gc ? GC.first : undefined, line: "▲ Garbage collection: the classic line pauses" },
    { at: front.end, line: "✓ Photon line done (modelled)" },
    { at: classic.end, line: "✓ Classic line done (modelled)" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Native code",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "native", label: "Native", at: 0 },
      { id: "pause", label: "Pause", at: GC.first },
      { id: "race", label: "Race", at: T.race },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["photon-bot", "vector-strip", "worker-bot", "record"]), context: [] },
  realNames: REAL_NAMES[3],
};
