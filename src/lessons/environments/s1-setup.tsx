"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { WorldLine } from "@/sim/primitives/shapes";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../security-office";
import { BlueprintTube, RevisionStamp } from "../campus-blueprint";
import { door, ENV_LABEL, hallMid, journey, lawn, LANE1, ST_HALLS as ST, START1, T1, type RideStop } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HazardMark, Ride } from "./parts";
import { useEnv } from "./store";

/* Step 1 · Setup: a change walks straight into prod, or is tried in dev and test first. */

type First = "prod" | "dev";

function Scene() {
  const first = useEnv((s) => s.first);
  const bug = useEnv((s) => s.bug);
  const visits = journey(first, bug);
  const arrived = usePassedEach(visits.map((v) => v.at));
  const stops: RideStop[] = [
    { p: [START1[0], LANE1, 0.2], arrive: 0, leave: T1.go },
    ...visits.map((v): RideStop => ({ p: [hallMid(v.env), LANE1, 0.2], arrive: v.at, leave: v.at + 500 })),
  ];
  const items: PlateItem[] = [
    { id: "start", at: [START1[0], LANE1, 0.2], dx: -10, dy: 74, factory: ["THE CHANGE", "A COMMIT IN GIT"], technical: ["A commit", "a1b2c3d"] },
    ...visits.map((v, i): PlateItem => {
      const [dc, dr] = door(v.env);
      const final = i === visits.length - 1;
      const where = ENV_LABEL[v.env];
      const text = v.ok
        ? final && v.env === "prod"
          ? { f: ["PASSED EVERY HALL", "SAFE IN PROD"], t: ["prod workspace", "ran dev, test, then prod"] }
          : { f: [`TRIED IN ${where}`, "NO BUG FOUND"], t: [`${v.env} workspace`, "the run passes"] }
        : v.env === "prod"
          ? { f: ["THE BUG REACHES", "THE REPORTS"], t: ["prod workspace", "no earlier run caught it"] }
          : { f: [`THE TESTS CATCH`, "THE BUG IN " + where], t: [`${v.env} workspace`, "tests fail: nothing reaches prod"] };
      return { id: `v${i}`, at: [dc, dr, 0.3], dx: -70, dy: 74 + (i % 2) * 6, ring: v.ok ? "var(--success-text)" : "var(--danger-text)", factory: text.f, technical: text.t };
    }),
  ];
  return (
    <>
      <World>
        <WorldLine points={[[START1[0], LANE1], [hallMid("prod"), LANE1]]} stroke="var(--scene-lane)" width={1.25} dash="6 5" />
        <RevisionStamp c={START1[0] - 0.6} r={LANE1 + 0.1} />
        {visits.map((v, i) => {
          const [lc, lr] = lawn(v.env);
          return arrived[i] ? (
            <g key={v.env}>
              <BlueprintTube c={lc} r={lr} state="deployed" rev={null} hover={false} />
              {!v.ok && <HazardMark at={[hallMid(v.env) + 1.8, door(v.env)[1] + 1.2]} wide={30} />}
            </g>
          ) : null;
        })}
        <Ride stops={stops}>
          <BlueprintTube state="packed" rev={null} />
        </Ride>
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "start" ? true : arrived[Number(p.id.slice(1))] ?? false)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const first = useEnv((s) => s.first);
  const bug = useEnv((s) => s.bug);
  const set = useEnv((s) => s.set);
  const visits = journey(first, bug);
  const arrived = usePassedEach(visits.map((v) => v.at));
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Halls tried" value={`${arrived.filter(Boolean).length} of ${visits.length}`} />
      <ControlsOverlay>
        <ControlSegmented<First>
          label="Runs first in"
          value={first}
          onChange={(v) => restart({ first: v })}
          options={[
            { value: "prod", label: "Prod" },
            { value: "dev", label: "Dev, then test" },
          ]}
        />
        <Switch label="The change has a bug" checked={bug} onChange={(v) => restart({ bug: v })} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ first: "dev", bug: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const first = useEnv((s) => s.first);
  const bug = useEnv((s) => s.bug);
  const visits = journey(first, bug);
  const arrived = usePassedEach(visits.map((v) => v.at));
  const done = arrived[arrived.length - 1] ?? false;
  const hit = first === "prod" && bug;
  const facts: Fact[] = [
    { id: "first", label: "Runs first in", value: first === "prod" ? "Prod" : "Dev", sub: first === "prod" ? "no hall before it" : "then test, then prod" },
    { id: "bug", label: "The change has a bug", value: bug ? "Yes" : "No", sub: "illustrative" },
    { id: "halls", label: "Halls tried", value: `${arrived.filter(Boolean).length} of ${visits.length}`, sub: bug && first === "dev" ? "it stops where the tests fail" : "in order" },
    { id: "reports", label: "Reports see the bug", value: done ? (hit ? "Yes" : "No") : "Not yet", sub: hit ? "nothing caught it first" : "caught or clean before prod", better: "lower" },
  ];
  const log = useTimedLog("s1", [
    { at: T1.go, line: "● A change leaves the repo" },
    ...visits.map((v) => ({
      at: v.at,
      line: v.ok ? `✓ ${v.env}: passes` : v.env === "prod" ? "✕ prod: the bug reaches the reports" : `✕ ${v.env}: the tests catch the bug, prod is never touched`,
    })),
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Halls",
  script: {
    duration: T1.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "leave", label: "Leaves the repo", at: T1.go },
      { id: "result", label: "Result", at: T1.test },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "blueprint-tube", "revision-stamp"]), context: [] },
  realNames: REAL_NAMES[1],
};
