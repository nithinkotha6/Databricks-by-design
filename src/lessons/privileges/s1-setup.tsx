"use client";

import { motion } from "framer-motion";
import { usePassed, useSweptView } from "@/sim/context";
import { WorldLine } from "@/sim/primitives/shapes";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { BUILDINGS, GrantBadge, GroupStack, ServiceBadge, SERVICE_PRINCIPAL } from "../security-office";
import { FIN_AT, floodSpecs, floorBadgeAt, FLOORS, grant, GROUP, ANALYSTS, ROOF, ROOMS, SCHEMA, BOARD_STATION, TABLE, roomOf } from "./model";
import { Flood, Maya, MAYA } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv, type InspectKind } from "./store";

/* Step 1 · Setup: securables, principals, privileges, and the one grant that joins them. */

const ST = BOARD_STATION;
const T = { securables: 500, principals: 1200, privilege: 1900, end: 2600 } as const;
const KINDS: InspectKind[] = ["securable", "principal", "privilege"];

const PERSON_AT = [FIN_AT[0], FIN_AT[1] - 1.9] as const;
const SP_AT = [FIN_AT[0], FIN_AT[1] + 1.9] as const;
const SILVER = FLOORS[1];

const PROFILE: Record<InspectKind, { title: string; rows: Array<[string, string, string]> }> = {
  securable: {
    title: "SECURABLES: WHAT IS PROTECTED",
    rows: [
      ["Catalog", "A building", "contoso"],
      ["Schema", "A floor in it", "contoso.silver"],
      ["Table", "A room on a floor", TABLE],
    ],
  },
  principal: {
    title: "PRINCIPALS: WHO ASKS",
    rows: [
      ["User", "An ID card", MAYA.email],
      ["Group", "A stack of ID cards", GROUP],
      ["Service", "A badge with a gear", SERVICE_PRINCIPAL.name],
    ],
  },
  privilege: {
    title: "PRIVILEGES: WHAT IS ALLOWED",
    rows: [
      ["SELECT", "Read what is in a room", "Read a table or view"],
      ["USE CATALOG", "A door into the building", "Reach objects in a catalog"],
      ["USE SCHEMA", "A door onto the floor", "Reach objects in a schema"],
    ],
  },
};

function ProfileCard({ kind }: { kind: InspectKind }) {
  const tech = useSweptView(180) === "technical";
  const p = PROFILE[kind];
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{p.title}</p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {p.rows.map(([label, factory, real]) => (
          <li key={label} className="flex items-baseline gap-2">
            <span className="w-24 shrink-0 type-overline text-text-secondary">{label}</span>
            <span className={tech ? "type-mono-s text-text-primary" : "type-label text-text-primary"}>{tech ? real : factory}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The kind the card shows: the learner's pick, or the latest one the script has reached. */
function useKind(): InspectKind | null {
  const picked = usePriv((s) => s.inspect);
  const seen = usePassed([T.securables, T.principals, T.privilege]);
  return picked ?? (seen > 0 ? KINDS[seen - 1] : null);
}

function Scene() {
  const seen = usePassed([T.securables, T.principals, T.privilege]);
  const kind = useKind();
  const shown = (k: InspectKind) => seen >= KINDS.indexOf(k) + 1;
  const grantSpecs = floodSpecs([grant("SELECT", SCHEMA)]).filter((s) => s.key.startsWith("floor"));
  const roof = [BUILDINGS.contoso.c0 + 1.0, BUILDINGS.contoso.r0 + 0.5, ROOF + 0.95] as const;
  const bay = roomOf(TABLE);
  const items: PlateItem[] = [
    { id: "cat", at: roof, dx: 24, dy: -30, factory: ["CATALOG BUILDING"], technical: ["Catalog", "contoso"] },
    { id: "room", at: [bay.c, bay.r, bay.z + 0.2], dx: -200, dy: 16, factory: ["TABLE BAY"], technical: ["Table", TABLE] },
    { id: "user", at: [PERSON_AT[0], PERSON_AT[1], 0.5], dx: -50, dy: -66, factory: ["ID CARD"], technical: ["User", MAYA.email] },
    { id: "group", at: [FIN_AT[0], FIN_AT[1], 0.9], dx: -50, dy: -44, factory: ["GROUP STACK"], technical: ["Group", GROUP] },
    { id: "sp", at: [SP_AT[0], SP_AT[1], 0.5], dx: -50, dy: -44, factory: ["SERVICE BADGE"], technical: ["Service principal", SERVICE_PRINCIPAL.name] },
  ];
  const visible = (p: PlateItem) => (p.id === "cat" || p.id === "room" ? shown("securable") : shown("principal"));
  return (
    <>
      <World>
        <motion.g initial={false} animate={{ opacity: shown("principal") ? 1 : 0 }} transition={{ duration: 0.4 }}>
          <Maya c={PERSON_AT[0]} r={PERSON_AT[1]} />
          <GroupStack c={FIN_AT[0]} r={FIN_AT[1]} name={GROUP} members={ANALYSTS} />
          <ServiceBadge c={SP_AT[0]} r={SP_AT[1]} name={SERVICE_PRINCIPAL.name} />
        </motion.g>
        <motion.g initial={false} animate={{ opacity: shown("privilege") ? 1 : 0 }} transition={{ duration: 0.4 }}>
          <WorldLine points={[[FIN_AT[0] + 1.0, FIN_AT[1], 0.55], [floorBadgeAt(SILVER)[0], floorBadgeAt(SILVER)[1], floorBadgeAt(SILVER)[2] + 0.2]]} stroke="var(--gov-thread)" width={1.75} dash="5 3" />
          <GrantBadge c={FIN_AT[0] + 1.0} r={FIN_AT[1]} h={0.1} privilege="SELECT" on={SCHEMA} />
          {shown("privilege") && <Flood specs={grantSpecs} />}
        </motion.g>
      </World>
      <AnchoredPlates station={ST} items={items} show={visible} />
      <Screen>
        <Callout rect={[48, 168, 308, 316]} show={kind !== null}>
          {kind && <ProfileCard kind={kind} />}
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const inspect = useKind();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => KINDS.forEach((k, i) => schedule(() => set({ inspect: k }), i * 1500));
  return (
    <>
      <MiniOverlay label="Grants on the board" value="1" />
      <ControlsOverlay>
        <ControlSegmented<InspectKind>
          label="Inspect"
          value={inspect as InspectKind}
          onChange={(v) => set({ inspect: v })}
          options={[
            { value: "securable", label: "Securables" },
            { value: "principal", label: "Principals" },
            { value: "privilege", label: "Privileges" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "objects", label: "Objects in contoso", value: ROOMS.length, sub: `in ${FLOORS.length} schemas (illustrative estate)` },
    { id: "principals", label: "Kinds of principal", value: 3, sub: "user · group · service principal" },
    { id: "privileges", label: "Privileges named", value: 3, sub: "SELECT · USE CATALOG · USE SCHEMA" },
    { id: "grants", label: "Grants on the board", value: 1, sub: `${GROUP} · SELECT · ${SCHEMA}` },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.securables, T.principals, T.privilege, T.end]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Grant board",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "securables", label: "Securables", at: T.securables },
      { id: "principals", label: "Principals", at: T.principals },
      { id: "privilege", label: "Privilege", at: T.privilege },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["catalog-building", "schema-floor", "table-bay", "group-stack", "grant-badge"]), context: [] },
  realNames: REAL_NAMES[1],
};
