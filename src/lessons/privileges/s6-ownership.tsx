"use client";

import { useSim, useSweptView } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { OwnerDeed, useStateAt, type LampState } from "../security-office";
import { ACTION_SQL, allowed, BOARD_STATION, DOOR_SCHEMA, MAYA_AT, OWNER_NAME, roomBadgeAt, roomOf, routeFloor, TABLE, type Action, type Actor } from "./model";
import { Deeds, Door, Maya, Raj, Walker } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 6 · Mechanism: owners can grant, alter and drop. A deed sits on each object; ownership does not flow down. */

const ST = BOARD_STATION;
const T = { go: 300, up: 1700, g: 2400, out: 3500, table: 4400, end: 5000 } as const;
const CHECK = T.g + 400;
const room = roomOf(TABLE);
const PLAIN: Record<Action, string> = {
  GRANT: "Share the table with the HR group",
  ALTER: "Change the table: add a column",
  DROP: "Remove the table",
};

function useTry() {
  const actor = usePriv((s) => s.actor);
  const action = usePriv((s) => s.action);
  return { actor, action, ok: allowed(actor) };
}

function Statement({ action, actor }: { action: Action; actor: Actor }) {
  const tech = useSweptView(180) === "technical";
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{actor === "owner" ? "THE OWNER TRIES" : "MAYA TRIES"}</p>
      {tech ? <pre className="mt-1.5 whitespace-pre-wrap type-mono-xs text-text-primary">{ACTION_SQL[action]}</pre> : <p className="mt-1.5 type-label text-text-primary">{PLAIN[action]}</p>}
    </div>
  );
}

function Scene() {
  const { actor, action, ok } = useTry();
  const lamp = useStateAt<LampState>([[CHECK, ok ? "open" : "denied"]], "off");
  const done = useStateAt<"no" | "yes">([[ok ? T.table : CHECK + 600, "yes"]], "no") === "yes";
  const [dc, dr, dh] = roomBadgeAt(room);
  const items: PlateItem[] = [
    { id: "deed", at: [dc, dr, dh + 0.55], dx: -230, dy: -4, factory: ["OWNER DEED"], technical: ["Owner", OWNER_NAME.person] },
    ...(done ? [{ id: "result", at: [DOOR_SCHEMA[0] + 1.0, DOOR_SCHEMA[1], DOOR_SCHEMA[2] + 0.4] as const, dx: 20, dy: -6, ring: ok ? "var(--success-text)" : "var(--danger-text)", factory: [ok ? `${action}: ALLOWED` : `${action}: DENIED`], technical: [ok ? "Allowed: the owner" : "Denied: SELECT only", action] }] : []),
  ];
  return (
    <>
      <World>
        <Deeds owner={OWNER_NAME.person} kind="person" rooms={false} />
        <OwnerDeed c={dc} r={dr} h={dh + 0.05} owner={OWNER_NAME.person} kind="person" scale={0.9} />
        <Door at={DOOR_SCHEMA} lamp={lamp} label={action} />
        <Walker stops={routeFloor(MAYA_AT, ok, T)}>{actor === "owner" ? <Raj /> : <Maya />}</Walker>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 168, 320, 250]}>
          <Statement action={action} actor={actor} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { actor, action, ok } = useTry();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { actor?: Actor; action?: Action } = {}) => {
    const next = { actor, action, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ actor: "owner", action: "ALTER" });
    schedule(() => restart({ actor: "analyst", action: "ALTER" }), T.end + 1500);
  };
  return (
    <>
      <MiniOverlay label={`${action} on silver.orders`} value={ok ? "Allowed" : "Denied"} />
      <ControlsOverlay>
        <ControlSegmented<Actor>
          label="Who acts"
          value={actor}
          onChange={(v) => restart({ actor: v })}
          options={[
            { value: "owner", label: "The owner" },
            { value: "analyst", label: "Maya (SELECT)" },
          ]}
        />
        <ControlSegmented<Action>
          label="What they try"
          value={action}
          onChange={(v) => restart({ action: v })}
          options={[
            { value: "GRANT", label: "GRANT" },
            { value: "ALTER", label: "ALTER" },
            { value: "DROP", label: "DROP" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Try it</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { actor, action, ok } = useTry();
  const facts: Fact[] = [
    { id: "owner", label: "Owner of silver.orders", value: OWNER_NAME.person, sub: "one owner per object" },
    { id: "acts", label: "Who acts", value: actor === "owner" ? "The owner" : "Maya", sub: actor === "owner" ? "holds every capability" : "holds SELECT only" },
    { id: "result", label: `${action} allowed`, value: ok ? "Yes" : "No", sub: ok ? "owners can grant, alter and drop" : "SELECT alone opens none of these", better: ok ? undefined : "lower" },
    { id: "deeds", label: "Deeds on the board", value: 6, sub: "one per object: ownership does not flow down" },
  ];
  const log = useTimedLog("s6", [
    { at: T.go, line: `● ${actor === "owner" ? "The owner" : "Maya"} tries ${action} on ${TABLE}` },
    { at: T.up, line: "● Both usage doors are held: she reaches the table's floor" },
    { at: ok ? T.table : CHECK + 600, line: ok ? `✓ ${action} allowed: the deed opens the door` : `✕ ${action} denied: SELECT does not open this door` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Ownership",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "walk", label: "Walk", at: T.go },
      { id: "doors", label: "Door", at: T.g },
      { id: "action", label: "Action", at: CHECK },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["owner-deed", "turnstile-gate", "catalog-building", "id-card", "table-bay"]), context: [] },
  realNames: REAL_NAMES[6],
};
