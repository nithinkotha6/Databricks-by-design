"use client";

import { useSim } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { BELT_R, CHUTE_AT, QC_C, type ExpectAction, type Rule } from "../pipeline-line";
import { BATCH_END, gateTime, planAction, pythonOf, RULE_OPTIONS, ruleNamed, sqlOf, tally, type RowPlan, type RuleName, type Tally } from "./model";
import { CodeCard, Gate, Rows, useGateLive, type GateLive } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useExp } from "./store";
import { GATE_STATION } from "./world";

/* Steps 1 to 4 share one scene: the gate on the bronze → silver belt tests twelve orders against one rule at one action. */

const ST = GATE_STATION;
const CARD: [number, number, number, number] = [48, 590, 470, 740];

export interface Ctx {
  rule: Rule;
  plan: RowPlan[];
  t: Tally;
  live: GateLive;
}

export interface RuleStepCfg {
  n: number;
  action: ExpectAction;
  zone: string;
  /** Card title in the Factory view and the Technical view. */
  card: [string, string];
  /** The extra line under the SQL (what the action does to a bad row). */
  effect: string;
  plates: (rule: Rule) => PlateItem[];
  mini: (c: Ctx) => [string, string];
  facts: (c: Ctx) => Fact[];
  log: (c: Ctx) => Array<{ at: number | undefined; line: string }>;
  legend: string[];
}

function useCtx(action: ExpectAction): Ctx {
  const name = useExp((s) => s.rule);
  const rule = ruleNamed(name);
  const plan = planAction(rule, action);
  const live = useGateLive(plan);
  return { rule, plan, t: tally(plan), live };
}

export const gatePlate = (rule: Rule): PlateItem => ({ id: "gate", at: [QC_C, BELT_R - 1.1, 1.6], dx: -250, dy: -10, factory: ["QC GATE"], technical: ["Expectation", rule.name] });
export const chutePlate: PlateItem = { id: "chute", at: [CHUTE_AT[0], CHUTE_AT[1], 0.1], dx: 40, dy: 4, factory: ["CHUTE"], technical: ["ON VIOLATION DROP ROW"] };

export function makeRuleStep(cfg: RuleStepCfg): StepDef {
  function Scene() {
    const c = useCtx(cfg.action);
    return (
      <>
        <World>
          <Gate lever={cfg.action} rule={c.rule.name} live={c.live} />
          <Rows plan={c.plan} />
        </World>
        <AnchoredPlates station={ST} items={cfg.plates(c.rule)} />
        <Screen>
          <Callout rect={CARD}>
            <CodeCard title={cfg.card[0]} technicalTitle={cfg.card[1]} sql={sqlOf(c.rule, cfg.action)} python={pythonOf(c.rule, cfg.action)} lines={[cfg.effect]} />
          </Callout>
        </Screen>
      </>
    );
  }

  function Overlays() {
    const { player } = useSim();
    const c = useCtx(cfg.action);
    const rule = useExp((s) => s.rule);
    const set = useExp((s) => s.set);
    const schedule = useSchedule();
    // Reset wipes the step's slice, so set the rule after it.
    const restart = (next: RuleName) => {
      player.reset();
      set({ rule: next });
      player.play();
    };
    const showMe = () => {
      restart("valid_customer");
      schedule(() => restart("valid_amount"), BATCH_END + 1500);
    };
    const [label, value] = cfg.mini(c);
    return (
      <>
        <MiniOverlay label={label} value={value} />
        <ControlsOverlay>
          <ControlSegmented<RuleName> label="Rule on the gate" value={rule} onChange={restart} options={RULE_OPTIONS} />
          <ControlButton onClick={() => restart(rule)}>Run the batch</ControlButton>
          <ShowMeLink onClick={showMe} />
        </ControlsOverlay>
      </>
    );
  }

  function Panel() {
    const c = useCtx(cfg.action);
    const log = useTimedLog(`s${cfg.n}`, cfg.log(c));
    return <MigPanel specs={PANELS} n={cfg.n} facts={cfg.facts(c)} log={log} />;
  }

  return {
    station: ST,
    zone: cfg.zone,
    script: {
      duration: BATCH_END,
      speeds: [0.5, 1, 2],
      beats: [
        { id: "enter", label: "Rows enter", at: 0 },
        { id: "gate", label: "Gate tests", at: gateTime(0) },
        { id: "counts", label: "Counts", at: gateTime(11) },
      ],
    },
    Scene,
    Overlays,
    Panel,
    legend: { focal: legendFromDictionary(cfg.legend), context: [] },
    realNames: REAL_NAMES[cfg.n],
  };
}
