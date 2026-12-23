"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GrantBadge, useStateAt, type LampState } from "../security-office";
import {
  afterRevoke,
  BOARD_STATION,
  canRead,
  CATALOG,
  CATALOG_BADGE,
  coveredCount,
  DOOR_SCHEMA,
  floodSpecs,
  GROUP,
  MAYA_AT,
  predictGrants,
  READABLE,
  roomBadgeAt,
  roomOf,
  routeFloor,
  TABLE,
  type RevokeOn,
} from "./model";
import { Door, FinanceGroup, Flood, Maya, Walker } from "./stage";
import { PANELS, REAL_NAMES, STEP4_AFTER } from "./panels";
import { usePriv } from "./store";

/* Step 4 · Predict: revoke SELECT on one table from a group that holds SELECT on the catalog. Can they still read it? */

const ST = BOARD_STATION;
/** The story starts after the Predict gate, so the learner answers before anything moves. Times after it run from the lock-in. */
const P = 900;
const T = { stamp: P + 400, go: P + 900, up: P + 2400, g: P + 3100, out: P + 4100, table: P + 5000, end: P + 5600 } as const;
const CORRECT = "2";
const room = roomOf(TABLE);
/** The SELECT check happens a moment after she reaches the floor's edge. */
const CHECK = T.g + 400;

function useRun() {
  const revokeOn = usePriv((s) => s.revokeOn);
  const direct = usePriv((s) => s.direct);
  const before = predictGrants(direct);
  const after = afterRevoke(direct, revokeOn);
  const stamped = usePassed([T.stamp]) > 0;
  const reads = canRead(after);
  return { revokeOn, direct, before, after, stamped, reads, grants: stamped ? after : before };
}

function Scene() {
  const { revokeOn, direct, stamped, reads, grants } = useRun();
  const lamp = useStateAt<LampState>([[CHECK, reads ? "open" : "denied"]], "off");
  const arrived = useStateAt<"no" | "yes">([[reads ? T.table : CHECK + 600, "yes"]], "no") === "yes";
  const specs = floodSpecs(grants);
  const [tc, tr, th] = roomBadgeAt(room);
  const badges = [
    { privilege: "USE CATALOG", on: CATALOG },
    { privilege: "USE SCHEMA", on: "contoso.silver" },
    { privilege: "SELECT", on: CATALOG, state: stamped && revokeOn === "catalog" ? ("revoked" as const) : ("granted" as const) },
    ...(direct ? [{ privilege: "SELECT", on: TABLE, state: stamped && revokeOn === "table" ? ("revoked" as const) : ("granted" as const) }] : []),
  ];
  const items: PlateItem[] = [
    { id: "table", at: [room.c, room.r, room.z + 0.2], dx: -230, dy: 20, factory: ["SILVER · ORDERS"], technical: ["Table", TABLE] },
    ...(stamped ? [{ id: "revoke", at: [tc, tr, th + 0.3] as const, dx: -250, dy: -40, factory: ["REVOKE · SELECT"], technical: [revokeOn === "table" ? "REVOKE SELECT on the table" : "REVOKE SELECT on the catalog"] }] : []),
    ...(arrived ? [{ id: "result", at: [DOOR_SCHEMA[0] + 1.0, DOOR_SCHEMA[1], DOOR_SCHEMA[2] + 0.4] as const, dx: 20, dy: -6, ring: reads ? "var(--success-text)" : "var(--danger-text)", factory: [reads ? "MAYA READS THE TABLE" : "MAYA IS STOPPED"], technical: [reads ? "SELECT held" : "SELECT missing", TABLE] }] : []),
  ];
  return (
    <>
      <World>
        <FinanceGroup badges={badges} />
        <Flood specs={specs} />
        {stamped && revokeOn === "catalog" && <GrantBadge c={CATALOG_BADGE[0]} r={CATALOG_BADGE[1]} h={CATALOG_BADGE[2]} privilege="SELECT" on={CATALOG} state="revoked" />}
        {stamped && revokeOn === "table" && direct && <GrantBadge c={tc} r={tr} h={th + 0.4} privilege="SELECT" on={TABLE} state="revoked" bare scale={0.8} />}
        <Door at={DOOR_SCHEMA} lamp={lamp} label="SELECT" />
        <Walker stops={routeFloor(MAYA_AT, reads, T)}>
          <Maya badge={arrived && reads} />
        </Walker>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { revokeOn, direct, after } = useRun();
  const set = usePriv((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it; a locked-in answer stays locked.
  const restart = (patch: { revokeOn?: RevokeOn; direct?: boolean } = {}) => {
    const next = { revokeOn, direct, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Still covered by SELECT" value={`${coveredCount(after)} of ${READABLE.length} tables and views`} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<RevokeOn>
            label="What-if · Revoke on"
            value={revokeOn}
            onChange={(v) => restart({ revokeOn: v })}
            options={[
              { value: "table", label: "The table" },
              { value: "catalog", label: "The catalog" },
            ]}
          />
        )}
        {predictLocked && <Switch label="Also granted on the table" checked={direct} onChange={(v) => restart({ direct: v })} />}
        <ControlButton onClick={() => restart()} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { revokeOn, direct, before, after, reads } = useRun();
  const p = predictOf(PANELS[4]);
  const reveal = PANELS[4].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const finished = usePassed([reads ? T.table : CHECK + 600]) > 0;
  const rows = (g: typeof before, on: string) => g.filter((x) => x.privilege === "SELECT" && x.securable === on).length;
  const facts: Fact[] = [
    { id: "cat", label: "SELECT grants on the catalog", value: rows(after, CATALOG), sub: `from ${rows(before, CATALOG)} before the revoke` },
    { id: "tbl", label: "SELECT grants on the table", value: rows(after, TABLE), sub: `from ${rows(before, TABLE)} before the revoke` },
    { id: "covered", label: "Tables and views still covered", value: `${coveredCount(after)} of ${READABLE.length}`, sub: `by ${GROUP}` },
    { id: "reads", label: "Maya reads silver.orders", value: finished ? (reads ? "Yes" : "No") : "—", sub: finished ? (reads ? "a SELECT grant still covers it" : "no SELECT grant covers it") : "after you answer", live: predictLocked && !finished },
  ];
  const log = useTimedLog("s4", [
    { at: P + 1, line: "● The group holds USE CATALOG, USE SCHEMA and SELECT on contoso" },
    { at: T.stamp, line: revokeOn === "table" ? (direct ? "● REVOKE SELECT on the table: its own grant is removed" : "● REVOKE SELECT on the table: it held no grant of its own, nothing to remove") : "● REVOKE SELECT on the catalog: the catalog grant is removed" },
    { at: T.go, line: "● Maya walks to read contoso.silver.orders" },
    { at: reads ? T.table : CHECK + 600, line: reads ? "✓ Maya reads the table: a SELECT grant still covers it" : "✕ Maya is stopped at SELECT: nothing covers the table" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP4_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "Revoke",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "revoke", label: "Revoke", at: T.stamp },
      { id: "walk", label: "Walk", at: T.go },
      { id: "select", label: "SELECT", at: T.g },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["grant-badge", "turnstile-gate", "table-bay", "group-stack", "id-card"]), context: [] },
  realNames: REAL_NAMES[4],
};
