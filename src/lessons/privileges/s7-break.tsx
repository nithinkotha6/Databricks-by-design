"use client";

import { motion } from "framer-motion";
import { useSim, useSweptView } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GrantBadge, ORPHANED_TABLE_COUNT, useStateAt, type LampState } from "../security-office";
import { BOARD_STATION, DOOR_CATALOG, fmtN, GROUP, MAYA_AT, OWNER_NAME, PUCK, RAJ_AT, roomBadgeAt, roomOf, type Stop } from "./model";
import { Deeds, Door, Maya, Raj, Walker } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 7 · Break it: one person owns everything, and leaves. 400 tables is an illustrative scale. */

const ST = BOARD_STATION;
const T = { leave: 500, go: 900, ask: 2300, decide: 3000, result: 3600, end: 4600 } as const;
const COUNT = ORPHANED_TABLE_COUNT;
const REVENUE = roomOf("contoso.gold.revenue");
const SQL = `GRANT SELECT ON TABLE contoso.gold.revenue TO \`${GROUP}\``;

function Ticket({ left, decided }: { left: boolean; decided: boolean }) {
  const tech = useSweptView(180) === "technical";
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">REQUEST</p>
      {tech ? <pre className="mt-1.5 whitespace-pre-wrap type-mono-xs text-text-primary">{SQL}</pre> : <p className="mt-1.5 type-label text-text-primary">Maya asks for access to one more table: gold.revenue.</p>}
      <p className={`mt-2 type-mono-s ${decided ? (left ? "text-danger-text" : "text-success-text") : "text-text-secondary"}`}>{decided ? (left ? "✕ Stuck: nobody on the team can grant" : `✓ Granted by ${OWNER_NAME.person}`) : "… waiting for the owner"}</p>
    </div>
  );
}

function Scene() {
  const left = usePriv((s) => s.left);
  const gone = useStateAt<"no" | "yes">([[T.leave, left ? "yes" : "no"]], "no") === "yes";
  const decided = useStateAt<"no" | "yes">([[T.decide, "yes"]], "no") === "yes";
  const lamp = useStateAt<LampState>([[T.decide, left ? "denied" : "open"]], "off");
  const [c, r] = DOOR_CATALOG;
  const stops: Stop[] = [
    { at: 0, p: [MAYA_AT[0], MAYA_AT[1], PUCK] },
    { at: T.go, p: [MAYA_AT[0], MAYA_AT[1], PUCK] },
    { at: T.ask, p: [c + 0.8, r, PUCK] },
    ...(left ? [] : [{ at: T.result, p: [c - 0.8, r, PUCK] as const }]),
  ];
  const [rc, rr, rh] = roomBadgeAt(REVENUE);
  const items: PlateItem[] = [
    { id: "raj", at: [RAJ_AT[0], RAJ_AT[1], 0.5], dx: -50, dy: -46, factory: gone ? ["RAJ HAS LEFT"] : ["ID CARD · RAJ"], technical: gone ? ["raj.patel", "removed from the directory"] : ["User", "raj.patel@contoso.com"] },
    { id: "owned", at: [4.4, 6.5, 0.3], dx: -110, dy: 26, factory: [`${fmtN(COUNT)} TABLES, ONE OWNER`], technical: [`${fmtN(COUNT)} tables owned by`, `${OWNER_NAME.person} (illustrative)`] },
  ];
  return (
    <>
      <World>
        <Deeds owner={OWNER_NAME.person} kind="person" ghost={gone} />
        <Raj c={RAJ_AT[0]} r={RAJ_AT[1]} gone={gone} />
        <Door at={DOOR_CATALOG} lamp={lamp} label="GRANT" />
        {decided && !left && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
            <GrantBadge c={rc} r={rr} h={rh} privilege="SELECT" on="contoso.gold.revenue" />
          </motion.g>
        )}
        <Walker stops={stops}>
          <Maya />
        </Walker>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 168, 320, 290]}>
          <Ticket left={left} decided={decided} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const left = usePriv((s) => s.left);
  const set = usePriv((s) => s.set);
  // Reset wipes the step's slice, so set the switch after it.
  const restart = (next: boolean) => {
    player.reset();
    set({ left: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Tables with no live owner" value={left ? `${fmtN(COUNT)} (illustrative)` : "0"} />
      <ControlsOverlay>
        <Switch label="Raj has left" checked={left} onChange={restart} />
        <ControlButton onClick={() => restart(left)}>Ask again</ControlButton>
        <ShowMeLink onClick={() => restart(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const left = usePriv((s) => s.left);
  const decided = useStateAt<"no" | "yes">([[T.decide, "yes"]], "no") === "yes";
  const facts: Fact[] = [
    { id: "owned", label: "Tables owned by one person", value: fmtN(COUNT), sub: `${OWNER_NAME.person} (illustrative scale)` },
    { id: "dead", label: "Tables with no live owner", value: left ? fmtN(COUNT) : 0, sub: left ? "the deeds name someone gone" : "Raj is still here", better: "lower" },
    { id: "who", label: "Who can answer a grant request", value: left ? "Nobody on the team" : OWNER_NAME.person, sub: "an owner, a MANAGE holder or a metastore admin" },
    { id: "request", label: "Maya's request", value: decided ? (left ? "Stuck" : "Granted") : "—", sub: "SELECT on contoso.gold.revenue", live: !decided },
  ];
  const log = useTimedLog("s7", [
    { at: T.go, line: "● Maya asks for SELECT on contoso.gold.revenue" },
    { at: left ? T.leave : undefined, line: "▲ raj.patel leaves the company: his account is removed" },
    { at: T.decide, line: left ? "✕ The request stops: nobody on the team can grant" : "✓ raj.patel answers: granted" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Departure",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "leave", label: "Leave", at: T.leave },
      { id: "ask", label: "Ask", at: T.ask },
      { id: "answer", label: "Answer", at: T.decide },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["owner-deed", "id-card", "turnstile-gate", "grant-badge", "table-bay"]), context: [] },
  realNames: REAL_NAMES[7],
};
