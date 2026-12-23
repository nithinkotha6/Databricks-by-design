"use client";

import { useSim } from "@/sim/context";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { ControlButton, ControlsOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { SizeSliders } from "./cards";
import { BIG_STOPS, bigLabel, fmtSize, ORDERS_FILES, SMALL_STOPS, THRESHOLD } from "./model";
import { useJoins } from "./store";
import { ORDERS_R, PRODUCTS_R } from "./world";

/* Shared by the three Mechanism steps: the size state, the controls, and the plates on the two lines. */

export function useRunSizes() {
  const smallIdx = useJoins((s) => s.smallIdx);
  const bigIdx = useJoins((s) => s.bigIdx);
  return { smallIdx, bigIdx, small: SMALL_STOPS[smallIdx], big: BIG_STOPS[bigIdx] };
}

/** The plates on the orders line and the products line. `warn`: the small side is over the broadcast threshold (step 2). */
export function linePlates(small: number, big: number, bigIdx: number, warn = false): PlateItem[] {
  const over = warn && small > THRESHOLD;
  return [
    {
      id: "orders",
      at: [5.2, ORDERS_R, 0.2],
      dx: -30,
      dy: -34,
      factory: ["ORDERS LINE", `${fmtSize(big)}${bigIdx ? " · ILLUSTRATIVE" : ""}`],
      technical: [bigLabel(bigIdx), bigIdx ? `${fmtSize(big)} · illustrative` : `${fmtSize(big)} · ${ORDERS_FILES} files`],
    },
    {
      id: "products",
      at: [7.2, PRODUCTS_R, 0.2],
      dx: 24,
      dy: -34,
      ring: over ? "var(--warning-text)" : undefined,
      factory: over ? ["PRODUCTS · OVER 10 MB", `${fmtSize(small)} · NEEDS A HINT`] : ["PRODUCTS LINE", `${fmtSize(small)} · ILLUSTRATIVE`],
      technical: over ? ["products · illustrative", `${fmtSize(small)} > autoBroadcastJoinThreshold`] : ["products", `${fmtSize(small)} · illustrative`],
    },
  ];
}

/** Size sliders, Run it again, and a Show me that carries the small side across the threshold (`from` → `to`: stops of SMALL_STOPS). */
export function MechControls({ from, to }: { from: number; to: number }) {
  const { player } = useSim();
  const schedule = useSchedule();
  const { smallIdx, bigIdx } = useRunSizes();
  const set = useJoins((s) => s.set);
  const showMe = () => {
    set({ smallIdx: from });
    schedule(() => set({ smallIdx: to }), 1800);
  };
  return (
    <ControlsOverlay>
      <SizeSliders smallIdx={smallIdx} bigIdx={bigIdx} onSmall={(i) => set({ smallIdx: i })} onBig={(i) => set({ bigIdx: i })} />
      <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
      <ShowMeLink onClick={showMe} />
    </ControlsOverlay>
  );
}
