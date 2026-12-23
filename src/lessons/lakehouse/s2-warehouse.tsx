"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { useAfter, useT } from "@/sim/context";
import { W } from "@/sim/iso";
import { pointAt, span, toScreen } from "@/sim/path";
import { Beacon, Token } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { learnerEvent, LakePanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { useLake } from "./store";
import { Walker } from "./walker";
import { at, SHELL, STATIONS } from "./world";

/* Step 2 · Mechanism — the warehouse: reliable and fast, but closed, with storage and compute coupled. */

const ST = STATIONS.warehouse;
const T = { send: 300, enter: 1100, answer: 1900, back: 2800, end: 3200 } as const;
const DOOR = [(SHELL.u0 + SHELL.u1) / 2, SHELL.v1] as const;
const NODE_UNITS = 3;

/** The query token walks to the one locked door, goes in, and comes back with an answer. */
function QueryToken() {
  const t = useT();
  const route = [at("warehouse", 4.0, 7.6, 0.4), at("warehouse", DOOR[0], DOOR[1] + 0.5, 0.4)].map(toScreen);
  const k = (v: number) => (v < T.answer ? span(v, T.send, T.enter, true) : 1 - span(v, T.answer, T.back, true));
  const x = useTransform(t, (v) => pointAt(route, k(v))[0]);
  const y = useTransform(t, (v) => pointAt(route, k(v))[1]);
  const visible = useTransform(t, (v): number => (v >= T.enter && v < T.answer ? 0 : 1));
  return <Token x={x} y={y} radius={5} opacity={visible} />;
}

function Scene() {
  const added = useLake((s) => s.added);
  const strangers = useLake((s) => s.strangers);
  const answered = useAfter(T.answer);
  const door = W(...at("warehouse", DOOR[0], DOOR[1], 1.4));
  const items: PlateItem[] = [
    { id: "w", at: at("warehouse", 4, SHELL.v0, SHELL.h), dx: -60, dy: -40, factory: [added > 0 ? `SEALED WAREHOUSE ×${1 + added}` : "SEALED WAREHOUSE"], technical: ["Data warehouse", "storage + engine, one product"] },
    { id: "door", at: at("warehouse", DOOR[0], DOOR[1], 1.3), dx: 30, dy: 24, factory: ["ONE LOCKED DOOR"], technical: ["Proprietary format", "only the vendor's engine"] },
  ];
  return (
    <>
      <World>
        <QueryToken />
        {strangers > 0 && (
          <Walker
            key={strangers}
            lot="warehouse"
            route={[[7.4, 7.5], [DOOR[0] + 0.6, DOOR[1] + 0.9], [7.4, 7.5]]}
            ms={3200}
            label={{ factory: "ANOTHER ENGINE", real: "Spark, SQL, Python…" }}
          >
            {(k) => <DoorLamp k={k} x={door[0]} y={door[1]} />}
          </Walker>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => p.id !== "door" || answered || strangers > 0} />
    </>
  );
}

/** The door lamp turns amber while an outside engine is at the door: closed by design, not a failure. */
function DoorLamp({ k, x, y }: { k: MotionValue<number>; x: number; y: number }) {
  const on = useTransform(k, (v): number => (v > 0.38 && v < 0.62 ? 1 : 0));
  return (
    <motion.g style={{ opacity: on }} transform={`translate(${x} ${y})`}>
      <Beacon c={0} r={0} h={0} state="amber" scale={1.4} />
    </motion.g>
  );
}

function Overlays() {
  const added = useLake((s) => s.added);
  const set = useLake((s) => s.set);
  const showMe = () => {
    set({ added: Math.min(3, useLake.getState().added + 1) });
    window.setTimeout(() => set({ strangers: useLake.getState().strangers + 1 }), 1200);
  };
  return (
    <>
      <MiniOverlay label="Warehouse bill" value={`${NODE_UNITS * (1 + added)} units`} />
      <ControlsOverlay>
        <ControlButton onClick={() => set({ added: added + 1 })} disabled={added >= 3} title={added >= 3 ? "The building is as big as this lot allows" : undefined}>
          Add capacity
        </ControlButton>
        <ControlButton onClick={() => set({ strangers: useLake.getState().strangers + 1 })}>Send another engine</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const added = useLake((s) => s.added);
  const strangers = useLake((s) => s.strangers);
  const nodes = 1 + added;
  const facts: Fact[] = [
    { id: "storage", label: "Storage", value: nodes * 10, unit: "TB", sub: "sealed inside the building" },
    { id: "engine", label: "Engine", value: nodes, unit: nodes === 1 ? "engine" : "engines", sub: "grows with the storage" },
    { id: "open", label: "Other engines allowed", value: "None", sub: "one door, one vendor" },
    { id: "bill", label: "Bill", value: nodes * NODE_UNITS, unit: "units", sub: "one meter for both", better: "lower" },
  ];
  const extra = [
    ...(added > 0 ? [learnerEvent("cap", "warning", `Capacity added ×${added}: the whole building grew`)] : []),
    ...(strangers > 0 ? [learnerEvent("str", "warning", "Another engine was turned away at the door")] : []),
  ];
  return <LakePanel n={2} facts={facts} times={[T.send, T.answer]} extra={extra} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Warehouse",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: T.send },
      { id: "door", label: "Door", at: T.enter },
      { id: "answer", label: "Answer", at: T.answer },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "query-token", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[2],
};
