"use client";

import { useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { BUILDINGS, GrantBadge, GROUPS, GroupStack, ORPHANED_TABLE_COUNT, SERVICE_PRINCIPAL, ServiceBadge, useStateAt, UserPuck, USERS, type LampState } from "../security-office";
import { ANALYSTS, BOARD_STATION, DOOR_CATALOG, FIN_AT, fmtN, GROUP, MAYA_AT, OWNER_NAME, PUCK, type Access, type Owner, type Stop } from "./model";
import { Deeds, Door, FinanceGroup, Maya, Raj, Walker } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 8 · Fix it: groups or service principals own the objects, and groups hold the grants. 400 tables is an illustrative scale. */

const ST = BOARD_STATION;
const T = { go: 400, ask: 1800, decide: 2500, result: 3100, end: 3800 } as const;
const COUNT = ORPHANED_TABLE_COUNT;
const OWNER_AT = [9.3, 0.3] as const;
const PEOPLE = USERS.filter((u) => u.groups.includes(GROUP));
/** SELECT on the three silver tables plus the two usage privileges, per person (the step 5 model). */
const ROWS_PER_PERSON = 5;
const DE_MEMBERS = GROUPS.find((g) => g.name === "data-engineering")?.members ?? 9;

function useFix() {
  const owner = usePriv((s) => s.owner);
  const access = usePriv((s) => s.access);
  const tested = usePriv((s) => s.tested);
  return { owner, access, tested, answered: owner !== "person", fixed: owner !== "person" && access === "group" };
}

function Scene() {
  const { owner, access, tested, answered, fixed } = useFix();
  const lamp = useStateAt<LampState>([[T.decide, tested ? (answered ? "open" : "denied") : "off"]], "off");
  const [c, r] = DOOR_CATALOG;
  const stops: Stop[] = tested
    ? [{ at: 0, p: [MAYA_AT[0], MAYA_AT[1], PUCK] }, { at: T.go, p: [MAYA_AT[0], MAYA_AT[1], PUCK] }, { at: T.ask, p: [c + 0.8, r, PUCK] }, ...(answered ? [{ at: T.result, p: [c - 0.8, r, PUCK] as const }] : [])]
    : [{ at: 0, p: [MAYA_AT[0], MAYA_AT[1], PUCK] }, { at: 1, p: [MAYA_AT[0], MAYA_AT[1], PUCK] }];
  const items: PlateItem[] = [
    ...(owner === "person"
      ? [{ id: "raj", at: [OWNER_AT[0], OWNER_AT[1], 0.5] as const, dx: -50, dy: -40, factory: ["RAJ HAS LEFT"], technical: ["raj.patel", "removed from the directory"] }]
      : [{ id: "owner", at: [OWNER_AT[0], OWNER_AT[1], owner === "group" ? 0.9 : 0.5] as const, dx: -30, dy: -46, factory: owner === "group" ? ["NEW OWNER", "A GROUP"] : ["NEW OWNER", "A SERVICE BADGE"], technical: owner === "group" ? ["Owner: group", "data-engineering"] : ["Owner: service principal", SERVICE_PRINCIPAL.name] }]),
    { id: "who", at: [FIN_AT[0], FIN_AT[1], access === "group" ? 0.9 : 0.6], dx: -50, dy: -46, factory: access === "group" ? ["ONE GROUP"] : [`${ANALYSTS} PEOPLE`], technical: access === "group" ? [`Group ${GROUP}`] : [`${ANALYSTS} users, each granted`, "(illustrative)"] },
  ];
  return (
    <>
      <World>
        <Deeds owner={OWNER_NAME[owner]} kind={owner === "person" ? "person" : "group"} ghost={owner === "person"} />
        {owner === "person" && <Raj c={OWNER_AT[0]} r={OWNER_AT[1]} gone />}
        {owner === "group" && <GroupStack c={OWNER_AT[0]} r={OWNER_AT[1]} name="data-engineering" members={DE_MEMBERS} />}
        {owner === "sp" && <ServiceBadge c={OWNER_AT[0]} r={OWNER_AT[1]} name={SERVICE_PRINCIPAL.name} />}
        {access === "group" ? (
          <FinanceGroup badges={[{ privilege: "SELECT", on: "contoso.silver" }]} />
        ) : (
          <>
            {[0, 1, 2].map((i) => (
              <UserPuck key={i} c={FIN_AT[0]} r={FIN_AT[1] + (i - 1) * 1.8} initials={PEOPLE[i]?.initials ?? "+12"} name={PEOPLE[i]?.name} email={PEOPLE[i]?.email} hover={PEOPLE[i] ? undefined : { factory: `${ANALYSTS - 2} MORE PEOPLE`, real: "More members of finance-analysts (illustrative)" }} />
            ))}
            <GrantBadge c={FIN_AT[0] + 1.0} r={FIN_AT[1]} h={0.1} privilege="SELECT" on="contoso.silver" />
          </>
        )}
        <Door at={DOOR_CATALOG} lamp={lamp} label="GRANT" />
        <Walker stops={stops}>
          <Maya />
        </Walker>
        <CheckRing f={BUILDINGS.contoso} show={fixed && tested} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { owner, access, tested } = useFix();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  // Reset wipes the step's slice, so set the choices after it.
  const test = (patch: { owner?: Owner; access?: Access } = {}) => {
    const next = { owner, access, ...patch, tested: true };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    set({ owner: "group" });
    schedule(() => set({ access: "group" }), 1200);
    schedule(() => test({ owner: "group", access: "group" }), 2400);
  };
  return (
    <>
      <MiniOverlay label="Tables with a live owner" value={owner === "person" ? "0" : `${fmtN(COUNT)} (illustrative)`} />
      <ControlsOverlay>
        <ControlSegmented<Owner>
          label="New owner"
          value={owner}
          onChange={(v) => set({ owner: v, tested: false })}
          options={[
            { value: "person", label: "Raj (gone)" },
            { value: "group", label: "Group" },
            { value: "sp", label: "Svc principal" },
          ]}
        />
        <ControlSegmented<Access>
          label="Analysts get access"
          value={access}
          onChange={(v) => set({ access: v, tested: false })}
          options={[
            { value: "people", label: "Per person" },
            { value: "group", label: "Via a group" },
          ]}
        />
        <ControlButton onClick={() => test()}>{tested ? "Test again" : "Test: someone leaves"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { owner, access, tested, answered, fixed } = useFix();
  const facts: Fact[] = [
    { id: "live", label: "Tables with a live owner", value: owner === "person" ? `0 of ${fmtN(COUNT)}` : `${fmtN(COUNT)} of ${fmtN(COUNT)}`, sub: `owner: ${OWNER_NAME[owner]}${owner === "person" ? " (gone)" : ""}`, better: "higher" },
    { id: "rows", label: "Grant rows that name Maya", value: access === "people" ? ROWS_PER_PERSON : 0, sub: access === "people" ? "illustrative: 3 SELECT + 2 USE rows" : "she leaves the group, no grant changes", better: "lower" },
    { id: "answer", label: "A grant request is answered", value: tested ? (answered ? "Yes" : "No") : "—", sub: tested ? (answered ? "the new owner can grant" : "the deeds name someone gone") : "press Test", live: !tested },
    { id: "state", label: "Estate after the test", value: tested ? (fixed ? "Fixed" : "Still fragile") : "—", sub: "group owner + group grants" },
  ];
  const timed = useTimedLog("s8", [
    { at: tested ? T.go : undefined, line: "● Someone leaves; Maya asks for SELECT on contoso.gold.revenue" },
    { at: tested ? T.decide : undefined, line: answered ? `✓ ${OWNER_NAME[owner]} answers: granted` : "✕ The request stops: the owner is gone" },
  ]);
  const extra = [
    ...(owner !== "person" ? [learnerEvent("owner", "success", `Ownership moved to ${OWNER_NAME[owner]}: one ALTER … OWNER TO per table (illustrative: ${fmtN(COUNT)})`)] : []),
    ...(access === "group" ? [learnerEvent("access", "success", `Analysts get access through ${GROUP}: no grant names a person`)] : []),
  ];
  return <MigPanel specs={PANELS} n={8} facts={facts} log={[...timed, ...extra]} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Handover",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "ask", label: "Ask", at: T.ask },
      { id: "answer", label: "Answer", at: T.decide },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["owner-deed", "group-stack", "service-badge", "grant-badge", "turnstile-gate"]), context: [] },
  realNames: REAL_NAMES[8],
};
