"use client";

import type { ReactNode } from "react";
import { Callout, type Rect } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, type PlateItem } from "../kit";
import { BRIEF, COMPONENTS, BUILD_ORDER, requirementStatus, type ComponentId } from "../campus-blueprint";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { LessonLinks } from "./cards";
import { BuildFade, builtFor, canBuild, mineOf, startBuild, waitingFor } from "./lot";
import { CORE_COUNT, LINKS, PLAIN } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BUILT_KEY, useCampus, type BuildStepNo } from "./store";

/*
 * One Mechanism step of 13.04 (steps 2 to 7): the learner presses Build buttons, each component fades in on the lot, and the step's card, plates and facts follow.
 * The step files only say WHAT is built, what the plates and the card say, and which toggles exist.
 */

export type ToggleKey = "qlik" | "expect" | "cdc";

export interface Ctx {
  /** Everything standing on the lot at this step. */
  standing: ComponentId[];
  /** What the learner has built in this step. */
  mine: ComponentId[];
  focus: ComponentId | null;
  on: Record<ToggleKey, boolean>;
}

export interface BuildCfg {
  n: BuildStepNo;
  zone: string;
  station: Station;
  /** The components this step builds, in button order, and their button labels. */
  parts: ComponentId[];
  labels: Partial<Record<ComponentId, string>>;
  toggles?: Array<{ key: ToggleKey; off: string; on: string; needs?: ComponentId }>;
  plates: (c: Ctx) => PlateItem[];
  card: (c: Ctx) => ReactNode;
  cardRect: Rect;
  legend: string[];
}

function useCtx(n: BuildStepNo): Ctx {
  const s = useCampus();
  return {
    standing: builtFor(n, s),
    mine: mineOf(n, s).filter((id) => id !== s.building),
    focus: s.focus,
    on: { qlik: s.qlik, expect: s.expect, cdc: s.cdc },
  };
}

const metCount = (standing: readonly ComponentId[]): number => requirementStatus(BUILD_ORDER.filter((id) => !standing.includes(id))).filter((r) => r.state === "met").length;

export function makeBuildStep(cfg: BuildCfg): StepDef {
  const { n } = cfg;
  const toggled = (c: Ctx): string[] => (cfg.toggles ?? []).filter((t) => c.on[t.key]).map((t) => t.on);

  function Scene() {
    const c = useCtx(n);
    return (
      <>
        <World>
          <BuildFade n={n} />
        </World>
        <AnchoredPlates station={cfg.station} items={cfg.plates(c)} />
        <Screen>
          <Callout rect={cfg.cardRect}>{cfg.card(c)}</Callout>
        </Screen>
      </>
    );
  }

  function Overlays() {
    const c = useCtx(n);
    const building = useCampus((s) => s.building);
    const schedule = useSchedule();
    const showMe = () => {
      const s = useCampus.getState();
      cfg.parts.filter((id) => !s[BUILT_KEY[n]].includes(id)).forEach((id, i) => schedule(() => startBuild(n, id, schedule), i * 1300));
      const after = cfg.parts.length * 1300;
      (cfg.toggles ?? []).forEach((t, i) => schedule(() => useCampus.getState().set({ [t.key]: true }), after + i * 700));
    };
    return (
      <>
        <MiniOverlay label="Standing on the lot" value={`${c.standing.filter((id) => !COMPONENTS[id].optional).length} of ${CORE_COUNT}`} />
        <ControlsOverlay>
          {cfg.parts.map((id) => {
            const done = c.mine.includes(id);
            const wait = waitingFor(id, c.standing);
            return (
              <ControlButton key={id} disabled={done || !!building || !canBuild(id, c.standing)} title={wait.length ? `Needs ${wait.join(" and ")} first` : undefined} onClick={() => startBuild(n, id, schedule)}>
                {done ? `${PLAIN[id]}: built` : (cfg.labels[id] ?? `Build ${PLAIN[id]}`)}
              </ControlButton>
            );
          })}
          {(cfg.toggles ?? []).map((t) => (
            <ControlButton key={t.key} disabled={!!t.needs && !c.standing.includes(t.needs)} title={t.needs && !c.standing.includes(t.needs) ? `Build ${PLAIN[t.needs]} first` : undefined} onClick={() => useCampus.getState().set({ [t.key]: !c.on[t.key] })}>
              {c.on[t.key] ? t.on : t.off}
            </ControlButton>
          ))}
          <ShowMeLink onClick={showMe} />
        </ControlsOverlay>
      </>
    );
  }

  function Panel() {
    const c = useCtx(n);
    const built = c.mine.length;
    const last = c.focus ?? null;
    const facts: Fact[] = [
      { id: "standing", label: "Components standing", value: `${c.standing.filter((id) => !COMPONENTS[id].optional).length}/${CORE_COUNT}`, sub: "on the campus so far", live: built < cfg.parts.length },
      { id: "step", label: "Built in this step", value: `${built}/${cfg.parts.length}`, sub: cfg.parts.map((id) => PLAIN[id]).join(", ") },
      { id: "last", label: "Last built", value: last ? PLAIN[last] : "nothing yet", sub: last ? COMPONENTS[last].role : "press a build button" },
      { id: "brief", label: "Brief requirements met", value: `${metCount(c.standing)}/${BRIEF.length}`, sub: "with what stands now" },
    ];
    const lines = [`● Zone: ${cfg.zone}. ${c.standing.filter((id) => !COMPONENTS[id].optional).length} components standing`, ...c.mine.map((id) => `✓ ${PLAIN[id]} built: ${COMPONENTS[id].real}`), ...toggled(c).map((t) => `● ${t}`)];
    const log = lines.map((line, i) => ({ id: `s${n}-${i}`, ...parseLog(line) }));
    return <MigPanel specs={PANELS} n={n} facts={facts} log={log} action={<LessonLinks links={LINKS[n]} />} />;
  }

  return {
    station: cfg.station,
    zone: cfg.zone,
    script: {
      duration: 1500,
      speeds: [1, 2],
      beats: [
        { id: "zone", label: cfg.zone, at: 0 },
        { id: "build", label: "Build", at: 800 },
      ],
    },
    Scene,
    Overlays,
    Panel,
    legend: { focal: legendFromDictionary(cfg.legend), context: [] },
    realNames: REAL_NAMES[n],
  };
}
