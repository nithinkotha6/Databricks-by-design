"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { AUTO_CDC_SQL, MERGE_STRATEGIES, TARGET_N1, usePassedEach } from "../change-desk";
import { deskPlate, S, ST } from "./shared";
import { PANELS, REAL_NAMES } from "./panels";
import { RunCards, RunDesk, RunSlips } from "./parts";
import { FAST, layout, RULES } from "./run";
import { useAuto, type Case7 } from "./store";

/* Step 7 · Trade-off — three cases; each picks the desk that fits and shows why on a scorecard. */

interface Row {
  need: string;
  auto: { ok: boolean; text: string };
  merge: { ok: boolean; text: string };
}
interface CaseDef {
  label: string;
  story: string;
  desk: "auto" | "merge";
  rows: Row[];
  because: string;
  verdict: string;
}

const CASES: Record<Case7, CaseDef> = {
  plain: {
    label: "Plain",
    story: "A change feed of orders into a silver table in a pipeline: keys, an order, deletes, current state.",
    desk: "auto",
    rows: [
      { need: "Keys and order", auto: { ok: true, text: "KEYS + SEQUENCE BY" }, merge: { ok: true, text: "dedupe + guard: you write it" } },
      { need: "Deletes", auto: { ok: true, text: "APPLY AS DELETE WHEN" }, merge: { ok: true, text: "your delete branch" } },
      { need: "History (Type 2)", auto: { ok: true, text: "STORED AS SCD TYPE 2" }, merge: { ok: true, text: "you write expire + insert" } },
    ],
    because: "the job is exactly what the clauses describe",
    verdict: "AUTO CDC fits",
  },
  custom: {
    label: "Custom",
    story: "A rule of your own: apply a price change only if the new price is lower.",
    desk: "merge",
    rows: [
      { need: "Update only if the price is lower", auto: { ok: false, text: "no clause for a condition like this" }, merge: { ok: true, text: "WHEN MATCHED AND s.price < t.price" } },
      { need: "Keys, order, deletes", auto: { ok: true, text: "declared in clauses" }, merge: { ok: true, text: "you write them too" } },
    ],
    because: "your rule is not one of AUTO CDC's clauses",
    verdict: "Keep the MERGE",
  },
  outside: {
    label: "Outside",
    story: "The target is a Delta table that a notebook or job writes, not a pipeline streaming table.",
    desk: "merge",
    rows: [
      { need: "Where it runs", auto: { ok: false, text: "in a pipeline; target is a streaming table" }, merge: { ok: true, text: "any Delta table, from a job" } },
      { need: "Keys, order, deletes", auto: { ok: true, text: "declared in clauses" }, merge: { ok: true, text: "you write them" } },
    ],
    because: "AUTO CDC needs a pipeline streaming table as its target",
    verdict: "Keep the MERGE",
  },
};

const WAVES = [S("s2", "s4", "s7")];
const END = layout(TARGET_N1, WAVES, RULES.auto, FAST).end;
const lines = (sql: string) => sql.split("\n").filter((l) => l.trim() !== "").length;
const AUTO_LINES = lines(AUTO_CDC_SQL.type1);
const MERGE_LINES = lines(MERGE_STRATEGIES.dedupGuarded.sql);

function useRun() {
  const which = useAuto((s) => s.case7);
  const def = CASES[which];
  const lay = layout(TARGET_N1, WAVES, def.desk === "auto" ? RULES.auto : RULES.merge, FAST);
  return { which, def, lay };
}

function Scorecard({ def }: { def: CaseDef }) {
  return (
    <div className="absolute top-20 left-4 z-10 w-[19.5rem] rounded-3 border border-border-default bg-surface-raised p-3 shadow-e1 max-md:hidden" aria-label="Scorecard">
      <p className="type-overline text-text-secondary">The case</p>
      <p className="mt-1 type-mono-xs text-text-primary">{def.story}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {def.rows.map((r) => (
          <li key={r.need} className="font-mono text-[11px] leading-[1.4] text-text-primary">
            <span className="font-bold">{r.need}</span>
            <br />
            <span className={r.auto.ok ? undefined : "text-danger-text"}>
              {r.auto.ok ? "✓" : "✕"} AUTO CDC: {r.auto.text}
            </span>
            <br />
            <span className={r.merge.ok ? undefined : "text-danger-text"}>
              {r.merge.ok ? "✓" : "✕"} MERGE: {r.merge.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-border-subtle pt-2 type-mono-xs font-bold text-text-primary">{def.verdict}</p>
    </div>
  );
}

function Scene() {
  const { def, lay } = useRun();
  const [done] = usePassedEach([lay.end - 1500]);
  const items: PlateItem[] = [
    deskPlate(def.desk),
    ...(done ? [{ id: "call", at: [23.7, 7.6, 1.0], dx: 90, dy: -120, ring: def.desk === "auto" ? "var(--success-text)" : "var(--info-text)", factory: [def.verdict.toUpperCase()], technical: [def.desk === "auto" ? "AUTO CDC INTO …" : "MERGE INTO …", def.because] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunDesk lay={lay} desk={def.desk} />
        <RunCards lay={lay} />
        <RunSlips lay={lay} desk={def.desk} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { which, def } = useRun();
  const set = useAuto((s) => s.set);
  const restart = (c: Case7) => {
    player.reset();
    set({ case7: c });
    player.play();
  };
  return (
    <>
      <Scorecard def={def} />
      <MiniOverlay label="Desk that fits" value={def.desk === "auto" ? "AUTO CDC" : "Hand-written MERGE"} />
      <ControlsOverlay>
        <ControlSegmented<Case7>
          label="Your case"
          value={which}
          onChange={restart}
          options={(["plain", "custom", "outside"] as const).map((v) => ({ value: v, label: CASES[v].label }))}
        />
        <ControlButton onClick={() => restart(which)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { which, def, lay } = useRun();
  const facts: Fact[] = [
    { id: "tool", label: "The tool that fits", value: def.desk === "auto" ? "AUTO CDC" : "MERGE", sub: def.verdict },
    { id: "why", label: "Deciding factor", value: which === "plain" ? "the clauses fit" : which === "custom" ? "custom rule" : "no pipeline", sub: def.because },
    { id: "lines", label: "SQL lines in the course's example", value: which === "plain" ? `${AUTO_LINES} vs ${MERGE_LINES}` : "—", sub: which === "plain" ? "AUTO CDC flow vs dedupe + guarded MERGE" : "the line count does not decide this case" },
    { id: "pipe", label: "Needs a pipeline", value: def.desk === "auto" ? "yes" : "no", sub: def.desk === "auto" ? "serverless, or Pro or Advanced edition" : "any Delta table" },
  ];
  const log = useTimedLog("s7", [
    { at: lay.items[0].depart, line: `● Case: ${def.story}` },
    { at: lay.waves[0].applyStart, line: def.desk === "auto" ? "● The AUTO CDC desk takes the slips" : "● The hand-written MERGE desk takes the slips" },
    { at: lay.waves[0].applyEnd, line: `✓ ${def.verdict}: ${def.because}` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Slips arrive", at: 500 },
      { id: "file", label: "Filing", at: layout(TARGET_N1, WAVES, RULES.auto, FAST).waves[0].applyStart },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "reconciliation-desk", "change-slip"]), context: [] },
  realNames: REAL_NAMES[7],
};
