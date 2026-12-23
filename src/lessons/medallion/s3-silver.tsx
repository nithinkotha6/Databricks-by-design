"use client";

import { useSweptView, usePassed, useSim } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { Box } from "@/sim/primitives/shapes";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { Chip } from "../receiving-docks/parts";
import { QuarantineCage } from "../pipeline-line/parts";
import { useMark } from "../security-office/parts";
import { DayCrates, Ride, WorkRing, type DayState, type Stop } from "./parts";
import { MedPanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { AFTER_RULE, fmt, ROWS, SILVER_ROWS, TABLES } from "./model";
import { useMedallion } from "./store";
import { BELT_R, CAGE, CRATE, DAYS, MACHINES, slotCenter, STATIONS, type RuleId } from "./world";

/* Step 3 · Silver: typed, deduplicated, conformed, quality-checked. */

const ST = STATIONS.silver;
const ARRIVE = [1900, 3200, 4500, 5700] as const;
const LEAVE = [2700, 4000, 5200, 6500] as const;
const T = { pick: 500, home: 7300, end: 8000 } as const;
const EDGES = ARRIVE.flatMap((a, k) => [a, LEAVE[k]]);

const [FROM_C, FROM_R] = slotCenter("bronze", DAYS - 1);
const [TO_C, TO_R] = slotCenter("silver", DAYS - 1);
const belt = (at: number, c: number): Stop => ({ at, c, r: BELT_R, h: 0.1 });
const JOURNEY: Stop[] = [
  { at: T.pick, c: FROM_C, r: FROM_R },
  { at: T.pick + 250, c: 9.7, r: FROM_R },
  { at: 1100, c: 9.7, r: BELT_R, h: 0.1 },
  ...MACHINES.flatMap((m, k) => [belt(ARRIVE[k], m.c), belt(LEAVE[k], m.c)]),
  { at: T.home, c: TO_C, r: TO_R },
];
const REJECT: Stop[] = [
  { at: ARRIVE[0] + 300, c: MACHINES[0].c, r: 3.0, h: 0.9 },
  { at: LEAVE[0] + 100, c: CAGE.c0 + 0.8, r: 1.05, h: 0.3 },
];
const SILVER_BEFORE: DayState[] = Array.from({ length: DAYS }, (_, i) => (i < DAYS - 1 ? "ok" : "hidden"));

const RULE_PLATE: Record<RuleId, { factory: string[]; technical: string[] }> = {
  cast: { factory: ["CAST THE TYPES", `${ROWS.rejected} rows rejected`], technical: ["cast to proper types", `${ROWS.rejected} rows → quarantine`] },
  dedupe: { factory: ["REMOVE DUPLICATES", `${ROWS.duplicates} rows removed`], technical: ["one row per order", `${ROWS.duplicates} duplicates removed`] },
  conform: { factory: ["CONFORM THE KEYS", "one ID per customer"], technical: ["one customer_id format", "C-0042 → 42"] },
  join: { factory: ["JOIN REFERENCE DATA", "customer details added"], technical: ["join contoso.silver.customers", "adds the customer's region"] },
};

interface Example {
  title: string;
  before: string[];
  after: string[];
  say: string;
  code: string;
}
const EXAMPLES: Record<RuleId, Example> = {
  cast: { title: "Rule 1 · Cast the types", before: ['amount: "12.50" (text)', 'order_date: "2026-06-10" (text)', 'amount: "N/A" (text)'], after: ["amount: 12.50 (decimal)", "order_date: 2026-06-10 (date)", "N/A → quarantine"], say: "Every column gets its proper type. A row that cannot be cast is set aside.", code: "CAST(amount AS DECIMAL(12,2))" },
  dedupe: { title: "Rule 2 · Remove duplicates", before: ["order 1042 · row 1", "order 1042 · row 2 (same file again)"], after: ["order 1042 · one row"], say: "One order, one row, even if the file arrived twice.", code: 'df.dropDuplicates(["order_id"])' },
  conform: { title: "Rule 3 · Conform the keys", before: ['customer: "C-0042"', 'customer: "0042"', 'customer: "42"'], after: ["customer_id: 42 (all three)"], say: "One customer gets one ID format in every table.", code: "CAST(regexp_replace(customer, '^C-?0*', '') AS INT)" },
  join: { title: "Rule 4 · Join reference data", before: ["order 1042 · customer 42"], after: ["order 1042 · customer 42 · region West"], say: "Customer details are added from the reference table.", code: "orders JOIN customers USING (customer_id)" },
};
const RULE_LABEL: Record<RuleId, string> = { cast: "Cast", dedupe: "Dedupe", conform: "Conform", join: "Join" };

function RuleCard({ rule }: { rule: RuleId }) {
  const tech = useSweptView(180) === "technical";
  const e = EXAMPLES[rule];
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{e.title}</p>
      <p className={tech ? "mt-1.5 type-mono-xs text-text-primary" : "mt-1.5 type-body text-text-primary"}>{tech ? e.code : e.say}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {([["Before", e.before], ["After", e.after]] as const).map(([label, lines]) => (
          <div key={label}>
            <p className="type-overline text-text-secondary">{label}</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {lines.map((l) => (
                <li key={l} className="type-mono-xs text-text-primary">
                  {l}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-2 type-mono-xs text-text-secondary">illustrative values</p>
    </div>
  );
}

/** The day-10 crate on its way down the line: bronze-coloured until the join is done, with its row count above it. */
function Traveller() {
  const { px } = useMark();
  const rules = usePassed(LEAVE);
  const rows = rules === 0 ? ROWS.delivered : AFTER_RULE[rules - 1];
  return (
    <>
      <Crate c={-CRATE / 2} r={-CRATE / 2} layer={rules >= 4 ? "silver" : "bronze"} size={CRATE} />
      <Chip x={0} y={-19 - px(8)} text={`${fmt(rows)} rows`} size={px(6.5)} />
    </>
  );
}

/** Which machine the crate is at: 0 to 3, or −1 between machines. */
function useActive() {
  const edges = usePassed(EDGES);
  const follow = Math.max(0, Math.min(3, Math.floor((edges - 1) / 2)));
  return { edges, active: edges % 2 === 1 ? (edges - 1) / 2 : -1, follow: MACHINES[follow].id };
}

function Scene() {
  const rule = useMedallion((s) => s.rule);
  const { active, follow } = useActive();
  const rejected = usePassed([REJECT[1].at]) > 0;
  const shown = rule ?? follow;
  const m = MACHINES.find((x) => x.id === shown) ?? MACHINES[0];
  const items: PlateItem[] = [{ id: shown, at: [m.c, 3, 0.9], dx: -60, dy: -50, ring: "var(--info-text)", ...RULE_PLATE[shown] }];
  return (
    <>
      <World>
        {MACHINES.map((x, k) => (
          <WorkRing key={x.id} c={x.c} on={active === k} />
        ))}
        <DayCrates floor="silver" states={SILVER_BEFORE} />
        <QuarantineCage f={CAGE} count={rejected ? ROWS.rejected : 0} />
        <Ride stops={REJECT}>
          <Box f={{ c0: -0.2, c1: 0.2, r0: -0.15, r1: 0.15, h: 0.1 }} mat="paper" shadow={false} />
        </Ride>
        <Ride stops={JOURNEY}>
          <Traveller />
        </Ride>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 176, 330, 350]}>
          <RuleCard rule={shown} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const rule = useMedallion((s) => s.rule);
  const set = useMedallion((s) => s.set);
  const { follow } = useActive();
  const rows = usePassed(LEAVE);
  const schedule = useSchedule();
  const showMe = () => MACHINES.forEach((m, i) => schedule(() => set({ rule: m.id }), i * 1500));
  return (
    <>
      <MiniOverlay label="Rows in silver" value={`${fmt(rows === 0 ? 0 : AFTER_RULE[rows - 1])}`} />
      <ControlsOverlay>
        <ControlSegmented<RuleId>
          label="Inspect rule"
          value={rule ?? follow}
          onChange={(v) => set({ rule: v })}
          options={MACHINES.map((m) => ({ value: m.id, label: RULE_LABEL[m.id] }))}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const rules = usePassed(LEAVE);
  const rows = rules === 0 ? ROWS.delivered : AFTER_RULE[rules - 1];
  const facts: Fact[] = [
    { id: "in", label: "Rows in from bronze", value: fmt(ROWS.delivered), sub: "one day, as delivered · illustrative" },
    { id: "rejected", label: "Rows quarantined", value: rules >= 1 ? ROWS.rejected : "—", sub: "could not be cast", live: rules === 0 },
    { id: "dupes", label: "Duplicates removed", value: rules >= 2 ? ROWS.duplicates : "—", sub: "same order, delivered twice", live: rules === 1 },
    { id: "out", label: "Rows in silver", value: fmt(rows), sub: rules >= 4 ? `${TABLES.silver}: ${fmt(SILVER_ROWS)} for the day` : "after the rules so far" },
  ];
  return <MedPanel n={3} facts={facts} times={[T.pick, LEAVE[0], LEAVE[1], LEAVE[2], LEAVE[3]]} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Silver",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "cast", label: "Cast", at: ARRIVE[0] },
      { id: "dedupe", label: "Dedupe", at: ARRIVE[1] },
      { id: "conform", label: "Conform", at: ARRIVE[2] },
      { id: "join", label: "Join", at: ARRIVE[3] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "crate", "conveyor-belt", "quarantine-cage"]), context: [] },
  realNames: REAL_NAMES[3],
};
