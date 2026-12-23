import { useUiStore } from "@/stores/ui";
import type { RecapChip } from "@/components/cards/ActionCards";

/** A Recap chip with the targets that accept it and the one-line hint a wrong drop returns with. */
export type RecapChipRule = RecapChip & { accepts: string[]; hint: string };

/**
 * The Recap task's placement rule, shared by lessons that drop chips onto scene objects. A correct
 * drop keeps the chip placed; a wrong drop sends it back with a hint (never hazard stripes: it is a
 * learning check, not a failure). `release` runs when every chip is placed.
 */
export function placeChip({
  chips,
  chipId,
  targetId,
  placed,
  patch,
  release,
}: {
  chips: RecapChipRule[];
  chipId: string;
  targetId: string;
  placed: string[];
  patch: (p: { placed?: string[]; picked?: string | null; hint?: string | null }) => void;
  release: () => void;
}) {
  const chip = chips.find((c) => c.id === chipId);
  if (!chip || placed.includes(chipId)) return;
  if (chip.accepts.includes(targetId)) {
    const next = [...placed, chipId];
    patch({ placed: next, picked: null, hint: null });
    useUiStore.getState().announce(`${chip.label} placed. ${next.length} of ${chips.length}.`);
    if (next.length === chips.length) release();
  } else {
    patch({ picked: null, hint: chip.hint });
    useUiStore.getState().announce(chip.hint);
  }
}
