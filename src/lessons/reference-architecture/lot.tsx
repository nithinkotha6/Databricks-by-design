"use client";

import { animate, motion, motionValue } from "framer-motion";
import { CampusMap, COMPONENTS, type ComponentId } from "../campus-blueprint";
import { before, needsOf, spreadAt } from "./model";
import { BUILT_KEY, useCampus, type BuildStepNo, type CampusFields } from "./store";

/*
 * The lot of lesson 13.04. `Base` draws the campus under every step from the store alone: the components of the steps before this one, plus what the learner
 * has built in this step (the one that is fading in is held back). A Mechanism step's Scene draws `BuildFade` over it: the same campus with the new component
 * at the opacity of `FADE`, so a component is built by the learner's click and appears; nothing is placed by hand. Step 8 colours the campus from `removeComponent`.
 */

/** 0 to 1: how far the component being built has faded in. */
export const FADE = motionValue(0);
export const BUILD_MS = 900;

export const mineOf = (n: number, s: CampusFields): ComponentId[] => (n >= 2 && n <= 7 ? s[BUILT_KEY[n as BuildStepNo]] : []);

/** The components standing at step n, without the one still fading in. */
export function builtFor(n: number, s: CampusFields): ComponentId[] {
  const done = [...before(n), ...mineOf(n, s).filter((id) => id !== s.building)];
  return n === 3 && s.qlik ? [...done, "qlik-replicate"] : done;
}

export function Base({ n }: { n: number }) {
  const s = useCampus();
  const built = builtFor(n, s);
  const spread = n === 8 && s.removed && s.stage >= 1 ? spreadAt(s.removed, s.stage) : null;
  const lit = n >= 2 && n <= 7 ? (s.focus && !s.building ? [s.focus] : []) : n === 8 && !s.removed && s.stage === 0 ? (["access-connector"] as ComponentId[]) : n === 9 ? (s.placed as ComponentId[]) : [];
  return <CampusMap built={built} qlik={n === 3 && s.qlik} lit={lit} ghost={spread ? [spread.removed] : []} broken={spread?.broken} degraded={spread?.degraded} />;
}

/** The component being built, fading in over its dashed outline. */
export function BuildFade({ n }: { n: number }) {
  const s = useCampus();
  if (!s.building) return null;
  return (
    <motion.g style={{ opacity: FADE }} pointerEvents="none">
      <CampusMap built={[...builtFor(n, s), s.building]} qlik={n === 3 && s.qlik} lit={[s.building]} plan={false} sources={false} ground={false} hover={false} />
    </motion.g>
  );
}

/** Everything a component waits for is standing. */
export const canBuild = (id: ComponentId, standing: readonly ComponentId[]): boolean => needsOf(id).every((d) => standing.includes(d));

export const waitingFor = (id: ComponentId, standing: readonly ComponentId[]): string[] => needsOf(id).filter((d) => !standing.includes(d)).map((d) => COMPONENTS[d].name);

/** The learner presses a Build button: the component fades in over `BUILD_MS`, then stands. `schedule` is the step's `useSchedule`. */
export function startBuild(n: BuildStepNo, id: ComponentId, schedule: (fn: () => void, ms: number) => void): void {
  const s = useCampus.getState();
  if (s.building || s[BUILT_KEY[n]].includes(id)) return;
  if (!canBuild(id, [...builtFor(n, s)])) return;
  s.set({ building: id });
  FADE.set(0);
  animate(FADE, 1, { duration: BUILD_MS / 1000, ease: "easeInOut" });
  schedule(() => {
    const t = useCampus.getState();
    t.set({ [BUILT_KEY[n]]: [...t[BUILT_KEY[n]], id], building: null, focus: id });
    FADE.set(0);
  }, BUILD_MS + 100);
}
