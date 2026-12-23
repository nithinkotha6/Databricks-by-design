"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { GrantBadge, GROUPS, GroupStack, KeyTag, LOT_GATES, Mover, PadlockSign, STATIONS, STOPS, usePassedEach } from "../security-office";
import { CREDENTIAL, grantKey, isGranted, LANDING, mayUse, PRIVILEGE, type Action, type Who } from "./model";
import { Ambient } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { AT_SIGN, inLot, KEY_TAG_AT, TO_SIGN, walkMs } from "./world";

/* Step 3 · Mechanism — an external location is a credential plus a path, with its own grants: a group is turned away until the learner grants it a privilege on the location. */

const ST = STATIONS.gateYard;
const T0 = 400;
const SPEED = 6.5;
const TO = TO_SIGN("desk", "landing");
const INSIDE = [...TO, STOPS.landing];
const T_SIGN = T0 + walkMs(TO, SPEED);
const T_END = T0 + walkMs(INSIDE, SPEED);
const END = T_END + 2000;
const SIGN: [number, number] = [LOT_GATES.landing[0], LOT_GATES.landing[1] - 0.9];

const ACTION_TEXT: Record<Action, string> = { read: "read files", table: "create an external table" };
const WHO_LABEL: Record<Who, string> = { "data-engineering": "Engineering", "finance-analysts": "Finance" };

function Scene() {
  const who = useEx((s) => s.who);
  const action = useEx((s) => s.action);
  const grants = useEx((s) => s.grants);
  const allowed = mayUse(who, action, grants);
  const path = allowed ? INSIDE : TO;
  const t1 = T0 + walkMs(path, SPEED);
  const [checked, inside] = usePassedEach([T_SIGN, T_END]);
  const members = GROUPS.find((g) => g.name === who)?.members ?? 0;
  const has = isGranted(grants, who, action);
  const items: PlateItem[] = [
    { id: "loc", at: [SIGN[0], SIGN[1], 1.1], dx: 36, dy: -34, factory: ["EXTERNAL LOCATION", "CREDENTIAL + PATH"], technical: [LANDING.name, `${CREDENTIAL.name} + ${LANDING.container}`] },
    { id: "key", at: KEY_TAG_AT, dx: 70, dy: 74, factory: ["ONE CREDENTIAL", "BOTH LOCATIONS USE IT"], technical: [CREDENTIAL.name, `${LANDING.name} · legacy_lake`] },
    ...(checked && !allowed
      ? [{ id: "result", at: [AT_SIGN.landing[0], AT_SIGN.landing[1], 0.9] as const, dx: -230, dy: 36, ring: "var(--danger-text)", factory: ["DENIED", `NO ${PRIVILEGE[action]} FOR THIS GROUP`], technical: [who, `no ${PRIVILEGE[action]} on ${LANDING.name}`] } satisfies PlateItem]
      : []),
    ...(checked && allowed && !inside
      ? [{ id: "result", at: [AT_SIGN.landing[0], AT_SIGN.landing[1], 0.9] as const, dx: -230, dy: 36, ring: "var(--success-text)", factory: ["GRANT FOUND", "THE PADLOCK OPENS"], technical: [`${PRIVILEGE[action]} on ${LANDING.name}`, `granted to ${who}`] } satisfies PlateItem]
      : []),
    ...(inside && allowed
      ? [
          {
            id: "done",
            at: [...inLot("landing", 3.2, 0.5), 1.7] as const,
            dx: 20,
            dy: -30,
            ring: "var(--success-text)",
            factory: action === "read" ? ["FILES READ", "STRAIGHT FROM THE PATH"] : ["EXTERNAL TABLE", "CAN BE CREATED HERE"],
            technical: action === "read" ? [`READ FILES · ${LANDING.name}`, "reads at the path"] : [`CREATE EXTERNAL TABLE · ${LANDING.name}`, "with the usual schema rights"],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <Ambient />
        <KeyTag c={KEY_TAG_AT[0]} r={KEY_TAG_AT[1]} h={KEY_TAG_AT[2]} />
        {checked && <PadlockSign c={SIGN[0]} r={SIGN[1]} name={LANDING.name} state={allowed ? "open" : "locked"} denied={!allowed} hover={false} />}
        {has && <GrantBadge c={SIGN[0] - 0.1} r={SIGN[1]} h={1.9} privilege={PRIVILEGE[action]} on={LANDING.name} />}
        <Mover key={`${who}-${action}-${allowed}`} path={path} t0={T0} t1={t1} ease={false}>
          <GroupStack name={who} members={members} />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const who = useEx((s) => s.who);
  const action = useEx((s) => s.action);
  const grants = useEx((s) => s.grants);
  const set = useEx((s) => s.set);
  const has = isGranted(grants, who, action);
  const [checked] = usePassedEach([T_SIGN]);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ who: Who; action: Action; grants: string[] }>) => {
    const s = useEx.getState();
    const keep = { who: s.who, action: s.action, grants: s.grants };
    player.reset();
    set({ ...keep, ...patch });
    player.play();
  };
  const toggle = () => restart({ grants: has ? grants.filter((g) => g !== grantKey(who, action)) : [...grants, grantKey(who, action)] });
  const showMe = () => {
    restart({ who: "data-engineering", action: "read", grants: [] });
    schedule(() => restart({ grants: [grantKey("data-engineering", "read")] }), END + 400);
  };
  return (
    <>
      <MiniOverlay label="Location" value={!checked ? "checking…" : mayUse(who, action, grants) ? "open" : "locked"} />
      <ControlsOverlay>
        <ControlSegmented<Who> label="Group" value={who} onChange={(v) => restart({ who: v })} options={[{ value: "data-engineering", label: WHO_LABEL["data-engineering"] }, { value: "finance-analysts", label: WHO_LABEL["finance-analysts"] }]} />
        <ControlSegmented<Action> label="Try to" value={action} onChange={(v) => restart({ action: v })} options={[{ value: "read", label: "Read files" }, { value: "table", label: "Create table" }]} />
        <ControlButton onClick={toggle}>{has ? `Revoke ${PRIVILEGE[action]}` : `Grant ${PRIVILEGE[action]}`}</ControlButton>
        <ControlButton onClick={() => restart({})}>Try again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const who = useEx((s) => s.who);
  const action = useEx((s) => s.action);
  const grants = useEx((s) => s.grants);
  const allowed = mayUse(who, action, grants);
  const [checked] = usePassedEach([T_SIGN]);
  const members = GROUPS.find((g) => g.name === who)?.members ?? 0;
  const listed = grants.map((k) => {
    const [g, a] = k.split("|");
    return `${WHO_LABEL[g as Who]}: ${PRIVILEGE[a as Action]}`;
  });
  const facts: Fact[] = [
    { id: "group", label: "Group", value: who, sub: `${members} members (illustrative)` },
    { id: "try", label: "Tries to", value: ACTION_TEXT[action], sub: `needs ${PRIVILEGE[action]}` },
    { id: "grants", label: `Grants on ${LANDING.name}`, value: grants.length, unit: grants.length === 1 ? "grant" : "grants", sub: listed.length ? listed.join(" · ") : "none: a new location is locked" },
    { id: "result", label: "Result", value: !checked ? "—" : allowed ? "allowed" : "denied", sub: !checked ? "walking to the padlock" : allowed ? `${PRIVILEGE[action]} found` : `no ${PRIVILEGE[action]}`, live: !checked },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● ${LANDING.name}: ${CREDENTIAL.name} + ${LANDING.container} container` },
    { at: T0, line: `● ${who} walks to the padlock to ${ACTION_TEXT[action]}` },
    { at: allowed ? undefined : T_SIGN, line: `✕ Denied: no ${PRIVILEGE[action]} on ${LANDING.name}` },
    { at: allowed ? T_SIGN : undefined, line: `✓ ${PRIVILEGE[action]} found: the padlock opens` },
    { at: allowed ? T_END : undefined, line: action === "read" ? "✓ Files read at the path" : "✓ An external table can be created here" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Padlocks",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "walk", label: "Walk", at: T0 },
      { id: "check", label: "Padlock", at: T_SIGN },
      { id: "enter", label: "Inside", at: T_END },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["padlock-sign", "key-tag", "group-stack", "grant-badge"]), context: [] },
  realNames: REAL_NAMES[3],
};
