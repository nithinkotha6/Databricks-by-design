"use client";

import { Card } from "@/components/cards/Card";
import { SignalBadge } from "@/components/badges/SignalBadge";
import { Button } from "@/components/ui/Button";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { usePassed, useSim } from "@/sim/context";
import { W } from "@/sim/iso";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Floor } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { info, lineageNode, NODES, useMark, type LineageNodeId } from "../security-office";
import { CANDIDATES, CORRECT_PICKS, IMPACT, SOURCES } from "./data";
import { centerOf, grow, Impact, impactEnd, impactTimes, ST, useCountText } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage } from "./store";

/* Step 4 · Predict — which gold assets depend on bronze.orders.price? The learner marks assets on the graph (or in the card), then the lineage walk answers. */

/** The story starts after the Predict gate, so the learner answers before anything lights. */
const P = 900;
const T = { impact: P + 800, step: 420 } as const;
const SOURCE = SOURCES.orders.node;
const END = impactEnd(SOURCE, T.impact, T.step);
const DURATION = END + 900;
const TINT = "color-mix(in srgb, var(--gov-base) 14%, transparent)";

/** A candidate asset on the graph: a dashed ring to click, a solid ring with a check when marked. */
function Pick({ id, on, locked, onToggle }: { id: LineageNodeId; on: boolean; locked: boolean; onToggle: () => void }) {
  const { px } = useMark();
  const n = lineageNode(id);
  const [c, r] = centerOf(id);
  const [x, y] = W(c, r, 0.9);
  if (!n) return null;
  const hint = locked ? undefined : on ? "Marked as depending on the change. Click to unmark" : "Click to mark it as depending on the change";
  return (
    <Hoverable
      info={info(n.objectId, n.label.toUpperCase(), n.real, hint)}
      focusable={!locked}
      onActivate={locked ? undefined : onToggle}
      label={`${n.real}: ${on ? "marked" : "not marked"}. Press Enter to ${on ? "unmark" : "mark"}`}
    >
      <Floor f={grow(NODES[id].f, 0.14)} fill={on ? TINT : "transparent"} stroke="var(--gov-base)" strokeWidth={on ? 3 : 2} dash={on ? undefined : "5 3"} />
      {on && (
        <g>
          <circle cx={x} cy={y} r={px(7)} fill="var(--gov-base)" />
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={px(9)} fontWeight={700} fill="#fff">
            ✓
          </text>
        </g>
      )}
    </Hoverable>
  );
}

function Scene() {
  const { predictLocked } = useLessonRuntime();
  const guess = useLineage((s) => s.guess);
  const set = useLineage((s) => s.set);
  const toggle = (id: string) => set({ guess: guess.includes(id) ? guess.filter((g) => g !== id) : [...guess, id] });
  const items: PlateItem[] = [{ id: "change", at: centerOf(SOURCE), dx: -190, dy: -6, factory: ["PLANNED CHANGE"], technical: [`${SOURCES.orders.label}.${SOURCES.orders.column}`] }];
  return (
    <>
      <World>
        {CANDIDATES.map((c) => (
          <Pick key={c.id} id={c.id} on={guess.includes(c.id)} locked={predictLocked} onToggle={() => toggle(c.id)} />
        ))}
        {predictLocked && <Impact source={SOURCE} t0={T.impact} step={T.step} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** The Predict card for this step: the same shape as the standard one (question, rows, Lock in, Reveal), but the rows are checkboxes that mirror the marks on the graph. */
function PredictPick() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const guess = useLineage((s) => s.guess);
  const set = useLineage((s) => s.set);
  const q = PANELS[4].blocks.find((b) => b[0] === "predict");
  const reveal = PANELS[4].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const question = q && q[0] === "predict" ? q[1] : "";
  const toggle = (id: string) => set({ guess: guess.includes(id) ? guess.filter((g) => g !== id) : [...guess, id] });
  const exact = sameSet(guess, CORRECT_PICKS);
  return (
    <Card as="section" aria-label="Predict" data-kind="predict" data-action-card="predict" tabIndex={-1}>
      <h3 className="type-overline text-tone">Predict</h3>
      <p className="mt-2 type-body font-semibold text-text-primary">
        <InlineMarkdown text={question} />
      </p>
      <fieldset className="mt-3" disabled={predictLocked}>
        <legend className="sr-only">{question}</legend>
        {CANDIDATES.map((c) => (
          <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-2 px-1 hover:bg-surface-hover">
            <input type="checkbox" checked={guess.includes(c.id)} onChange={() => toggle(c.id)} className="size-4 accent-[var(--ink)]" />
            <span className="flex-1 type-body text-text-primary">{c.label}</span>
            {predictLocked && CORRECT_PICKS.includes(c.id) && <SignalBadge signal="success" variant="fill" />}
            {predictLocked && guess.includes(c.id) && <span className="type-mono-xs text-text-secondary">Your pick</span>}
          </label>
        ))}
      </fieldset>
      {!predictLocked ? (
        <Button variant="primary" className="mt-3" disabled={guess.length === 0} onClick={lockPredict}>
          Lock in
        </Button>
      ) : (
        <div className="mt-4 border-t border-border-subtle pt-3">
          <h4 className="type-overline text-text-secondary">Reveal</h4>
          <p className="mt-1 type-body font-semibold text-text-primary">{exact ? "Your picks match the graph." : "The graph differs from your picks: look at which assets lit up."}</p>
          <div className="mt-1 type-body text-text-primary">
            <InlineMarkdown text={reveal} />
          </div>
        </div>
      )}
    </Card>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const guess = useLineage((s) => s.guess);
  const set = useLineage((s) => s.set);
  const schedule = useSchedule();
  const times = impactTimes(SOURCE, T.impact, T.step).slice(1);
  const text = useCountText(times, (n) => (predictLocked ? `${n} of ${IMPACT.orders.length}` : "after you lock in"));
  // Show me marks the right assets one by one; the learner still presses Lock in.
  const showMe = () => {
    if (predictLocked) {
      player.seek(P + 1);
      player.play();
      return;
    }
    CORRECT_PICKS.forEach((_, i) => schedule(() => set({ guess: CORRECT_PICKS.slice(0, i + 1) }), 400 * (i + 1)));
  };
  return (
    <>
      <MiniOverlay label="Assets on the impact path" value={text} />
      <ControlsOverlay>
        <ControlButton onClick={() => set({ guess: [] })} disabled={predictLocked || guess.length === 0} title={predictLocked ? "Your answer is locked in" : undefined}>
          Clear my marks
        </ControlButton>
        <ControlButton
          onClick={() => {
            player.seek(P + 1);
            player.play();
          }}
          disabled={!predictLocked}
          title={predictLocked ? undefined : "Lock in an answer first"}
        >
          Replay the impact
        </ControlButton>
        <ShowMeLink onClick={showMe}>{predictLocked ? "Show me again" : "Show me"}</ShowMeLink>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { predictLocked } = useLessonRuntime();
  const guess = useLineage((s) => s.guess);
  const times = impactTimes(SOURCE, T.impact, T.step).slice(1);
  const lit = usePassed(times);
  const l = PANELS[4].log;
  const facts: Fact[] = [
    { id: "col", label: "Planned change", value: `${SOURCES.orders.label}.${SOURCES.orders.column}`, sub: "illustrative estate" },
    { id: "marks", label: "Assets you marked", value: guess.length, sub: `of ${CANDIDATES.length} on the gold side` },
    { id: "path", label: "On the impact path", value: predictLocked ? lit : "—", sub: predictLocked ? "found by walking the lineage" : "shown after you lock in", live: predictLocked && lit < times.length },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: l[0] },
    { at: P + 1, line: l[1] },
    { at: END + 200, line: l[2] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<PredictPick />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Genealogy",
  predictGate: "predict",
  script: {
    duration: DURATION,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "walk", label: "Walk the lineage", at: P + 1 },
      { id: "impact", label: "Impact", at: T.impact },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "view-frame", "report-screen", "lineage-thread", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[4],
};
