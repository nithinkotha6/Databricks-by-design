"use client";

import { Send } from "lucide-react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, LargeControl, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BADGE_DESK, OFFICE, PUCK_H, STOPS } from "../security-office";
import { CHRIS, T1, TABLE, type Key } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { TokenWalker } from "./parts";
import { GATE } from "./world";

/* Step 1 · Setup — a query token waits at the door with an identity and one request; the learner sends it to the badge desk. */

const [EC, ER] = STOPS.entrance;
const [DC, DR] = STOPS.desk;
const KEYS: Key[] = [
  [0, EC, ER, PUCK_H],
  [T1.send, EC, ER, PUCK_H],
  [T1.desk, DC, DR, PUCK_H],
];

function Scene() {
  const sent = usePassed([T1.send]) > 0;
  const atDesk = usePassed([T1.desk]) > 0;
  const items: PlateItem[] = [
    { id: "office", at: [(OFFICE.c0 + OFFICE.c1) / 2, (OFFICE.r0 + OFFICE.r1) / 2, OFFICE.h], dx: -30, dy: -34, factory: ["SECURITY OFFICE"], technical: ["Unity Catalog"] },
    { id: "desk", at: [(BADGE_DESK.c0 + BADGE_DESK.c1) / 2, (BADGE_DESK.r0 + BADGE_DESK.r1) / 2, BADGE_DESK.h + 0.5], dx: 52, dy: -46, ring: atDesk ? "var(--focus-ring)" : undefined, factory: ["BADGE DESK"], technical: ["privilege check"] },
    ...(!sent
      ? [{ id: "ask", at: [EC, ER, 1.1] as const, dx: -8, dy: -52, factory: ["WHO: CHRIS FOSTER", "WHAT: READ ONE TABLE"], technical: [CHRIS.email, `SELECT on ${TABLE}`] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <TokenWalker keys={KEYS} initials={CHRIS.initials} name={CHRIS.name} email={CHRIS.email} />
      </World>
      <AnchoredPlates station={GATE} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting, released } = useGate("send");
  return (
    <>
      <MiniOverlay label="Request" value="read · 1 table" />
      <ControlsOverlay>
        <LargeControl icon={<Send size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} label="Send the query" state={released ? "sent" : waiting ? "ready" : "wait"} disabled={!waiting} onClick={() => player.release("send")} title={waiting ? undefined : "The token arrives first; then you send it in"} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => player.release("send")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const sent = usePassed([T1.send]) > 0;
  const facts: Fact[] = [
    { id: "who", label: "Who is asking", value: CHRIS.name, sub: "finance-analysts · illustrative" },
    { id: "what", label: "What they ask", value: "Read one table", sub: TABLE },
    { id: "checks", label: "Privileges checked", value: "0 of 3", sub: "the walk comes next" },
    { id: "keys", label: "Storage keys on compute", value: 0, sub: sent ? "the office keeps the keys" : "none, ever" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[200, T1.send, T1.desk]} />;
}

export const step1: StepDef = {
  station: GATE,
  zone: "The desk",
  script: {
    duration: T1.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Token arrives", at: 0 },
      { id: "send", label: "Send", at: T1.ask, gate: "send", soft: true },
      { id: "desk", label: "At the desk", at: T1.desk },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["query-token", "id-card", "security-office", "badge-desk"]), context: [] },
  realNames: REAL_NAMES[1],
};
