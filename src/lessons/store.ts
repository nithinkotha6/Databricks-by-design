import { create } from "zustand";

/**
 * A lesson's interactive state, one slice per step. `defaults[n]` is what step `n` starts with
 * (and what Reset restores); fields are merged into one flat store so a scene, its overlays,
 * and its panel read the same state. Returns the hook and the per-step reset the module needs.
 */
export function createLessonStore<S extends object>(defaults: Record<number, Partial<S>>) {
  type Store = S & { set: (patch: Partial<S>) => void };
  const use = create<Store>()((set) => ({
    ...(Object.assign({}, ...Object.values(defaults)) as S),
    set: (patch) => set(patch as Partial<Store>),
  }));
  const reset = (n: number) => use.setState((defaults[n] ?? {}) as Partial<Store>);
  return { use, reset };
}
