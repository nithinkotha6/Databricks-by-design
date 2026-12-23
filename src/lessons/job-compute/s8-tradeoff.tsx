"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, bayOf } from "../dispatch-tower";
import { OPTIONS, feasible, fmtMin, needsAny, reasonOut, recommend, runOf, type Goal, type Needs, type Option } from "./model";
import { StaticBays } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 8 · Trade-off: cost per run against control. Say what the job needs (VM type, init script, Maven library); each need rules out crews; the scene recommends the best production crew left. */

const ST = STATIONS.crews;
const T = { end: 1800, pick: 900 } as const;
const MAXIDX = Math.max(...OPTIONS.map((o) => runOf(o.scn).index));

function useChoice() {
  const vm = useJc((s) => s.vm);
  const init = useJc((s) => s.init);
  const maven = useJc((s) => s.maven);
  const goal = useJc((s) => s.goal);
  const needs: Needs = { vm, init, maven };
  return { needs, goal, best: recommend(needs, goal) };
}

function Card({ needs, best, goal }: { needs: Needs; best: Option; goal: Goal }) {
  const x = 50;
  const y = 560;
  const w = 600;
  const bx = x + 188;
  const bw = 150;
  return (
    <g role="img" aria-label="Cost per run against control, by crew">
      <rect x={x} y={y} width={w} height={44 + OPTIONS.length * 28} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 14} y={y + 20} className="font-mono" fontSize={10} fontWeight={700} fill="#1B3139">
        COST PER RUN · MODELLED INDEX (JOB CLUSTER, SHARED = 100)
      </text>
      {OPTIONS.map((o, i) => {
        const r = runOf(o.scn);
        const ok = feasible(o, needs);
        const out = reasonOut(o, needs);
        const yy = y + 40 + i * 28;
        const isBest = o.id === best.id;
        return (
          <g key={o.id} opacity={ok ? 1 : 0.45}>
            {isBest && <rect x={x + 6} y={yy - 4} width={w - 12} height={26} rx={5} fill="none" stroke="var(--success-fill)" strokeWidth={2} />}
            <text x={x + 14} y={yy + 9} dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={isBest ? 800 : 600} fill="#1B3139">
              {o.label}
            </text>
            <rect x={bx} y={yy + 3} width={bw} height={10} rx={2} fill="var(--mat-paper-base)" opacity={0.6} />
            <rect x={bx} y={yy + 3} width={Math.max(2, (r.index / MAXIDX) * bw)} height={10} rx={2} fill={ok ? "var(--mat-machine-base)" : "var(--mat-machine-edge)"} opacity={0.7} />
            <text x={bx + bw + 8} y={yy + 9} dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={800} fill="#1B3139">
              {r.index}
            </text>
            <text x={bx + bw + 40} y={yy + 9} dominantBaseline="central" className="font-mono" fontSize={8.5} fill="#5A6F77">
              {out ? `out: ${out}` : !o.production ? "development only" : isBest ? `BEST · ${goal === "cost" ? "cheapest" : "quickest start"} · wait ${fmtMin(r.startupSec)}` : `wait ${fmtMin(r.startupSec)}`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Scene() {
  const { needs, goal, best } = useChoice();
  const b = bayOf(best.bay);
  const srv = bayOf(1);
  const items: PlateItem[] = [
    { id: "best", at: [(b.c0 + b.c1) / 2, b.r0 + 1.4, 2.4], dx: -20, dy: -56, ring: "var(--success-text)", factory: ["RECOMMENDED CREW", best.note.toUpperCase()], technical: [`recommended: ${best.label}`, goal === "cost" ? "lowest cost index that fits" : "shortest start-up that fits"] },
    ...(needsAny(needs) ? [{ id: "out", at: [(srv.c0 + srv.c1) / 2, srv.r0 + 1.4, 2.4] as const, dx: -20, dy: -56, ring: "var(--danger-text)", factory: ["NOT FOR THIS JOB", "NO VM CHOICE, SCRIPTS OR MAVEN"], technical: ["serverless: no VM type choice", "no init scripts, no Maven coordinates"] }] : []),
  ];
  return (
    <>
      <World>
        <StaticBays meters />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Card needs={needs} best={best} goal={goal} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { needs, goal, best } = useChoice();
  const set = useJc((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ vm: false, init: false, maven: false, goal: "cost" });
    schedule(() => set({ goal: "start" }), 1800);
    schedule(() => set({ init: true }), 3600);
    schedule(() => set({ vm: true, goal: "cost" }), 5400);
  };
  return (
    <>
      <MiniOverlay label="Recommended (modelled)" value={best.label} />
      <ControlsOverlay>
        <Switch label="I choose the VM type" checked={needs.vm} onChange={(v) => set({ vm: v })} />
        <Switch label="Init script needed" checked={needs.init} onChange={(v) => set({ init: v })} />
        <Switch label="Maven library needed" checked={needs.maven} onChange={(v) => set({ maven: v })} />
        <ControlSegmented<Goal>
          label="Optimise for"
          value={goal}
          onChange={(v) => set({ goal: v })}
          options={[
            { value: "cost", label: "Cost per run" },
            { value: "start", label: "Start-up wait" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { needs, goal, best } = useChoice();
  const r = runOf(best.scn);
  const out = OPTIONS.filter((o) => !feasible(o, needs)).length;
  const facts: Fact[] = [
    { id: "best", label: "Recommended crew", value: best.label, sub: goal === "cost" ? "cheapest production crew that fits" : "quickest-starting production crew that fits" },
    { id: "cost", label: "Cost index (modelled)", value: r.index, sub: "job cluster, shared = 100", better: "lower" },
    { id: "wait", label: "Start-up wait (modelled)", value: fmtMin(r.startupSec), sub: best.note, better: "lower" },
    { id: "out", label: "Crews ruled out", value: out, sub: needsAny(needs) ? "serverless gives no VM choice, scripts or Maven" : "nothing needed yet" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: "● Needs: none yet" },
    { at: 2, line: needsAny(needs) ? "▲ A need rules out the serverless crews" : "● Every production crew is possible" },
    { at: T.pick, line: `✓ Recommended: ${best.label}` },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "needs", label: "Needs", at: 0 },
      { id: "pick", label: "Pick the crew", at: T.pick },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "power-meter", "standby-pad", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[8],
};
