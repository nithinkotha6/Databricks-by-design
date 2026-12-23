"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BADGE_DESK, GroupStack, GROUPS, SERVICE_PRINCIPAL, ServiceBadge, STOPS, UserPuck } from "../security-office";
import { CHRIS, T2, type Key } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Walker } from "./parts";
import { useAccess } from "./store";
import { GATE } from "./world";

/* Step 2 · Mechanism — the three kinds of identity, all from Microsoft Entra ID: a user (with its group) or the nightly job's service principal walks to the desk. */

const [EC, ER] = STOPS.entrance;
const [DC, DR] = STOPS.desk;
const KEYS: Key[] = [
  [0, EC, ER, 0.55],
  [T2.go, EC, ER, 0.55],
  [T2.desk, DC, DR, 0.55],
];
const GROUP = GROUPS.find((g) => g.name === CHRIS.groups[0])!;
const ENTRA = { factory: ["MICROSOFT ENTRA ID", "SOURCE OF EVERY BADGE"], technical: ["Microsoft Entra ID", "source of record"] };

function Scene() {
  const identity = useAccess((s) => s.identity);
  const atDesk = usePassed([T2.desk]) > 0;
  const read = usePassed([T2.read]) > 0;
  const user = identity === "user";
  const items: PlateItem[] = [
    { id: "entra", at: [EC, ER, 1.0], dx: -8, dy: -52, ...ENTRA },
    ...(read
      ? [
          user
            ? ({ id: "reads", at: [DC, DR, 1.3], dx: -190, dy: 74, ring: "var(--success-text)", factory: ["GRANTS CAN NAME", `${CHRIS.name.toUpperCase()}`, `AND ${GROUP.name.toUpperCase()}`], technical: ["principals", CHRIS.email, GROUP.name] } satisfies PlateItem)
            : ({ id: "reads", at: [DC, DR, 1.3], dx: -190, dy: 74, ring: "var(--success-text)", factory: ["GRANTS CAN NAME", SERVICE_PRINCIPAL.displayName.toUpperCase()], technical: ["principal", `${SERVICE_PRINCIPAL.name} (by application ID)`] } satisfies PlateItem),
        ]
      : []),
    { id: "desk", at: [(BADGE_DESK.c0 + BADGE_DESK.c1) / 2, (BADGE_DESK.r0 + BADGE_DESK.r1) / 2, BADGE_DESK.h + 0.5], dx: 52, dy: -46, ring: atDesk ? "var(--focus-ring)" : undefined, factory: ["BADGE DESK"], technical: ["identity lookup"] },
  ];
  return (
    <>
      <World>
        <g key={identity}>
          <Walker keys={KEYS}>
            {user ? (
              <>
                <UserPuck c={0} r={0.1} h={0.55} initials={CHRIS.initials} name={CHRIS.name} email={CHRIS.email} />
                <GroupStack c={-1.1} r={0.35} h={0.1} name={GROUP.name} members={GROUP.members} />
              </>
            ) : (
              <ServiceBadge c={0} r={0.1} h={0.55} name={SERVICE_PRINCIPAL.displayName} />
            )}
          </Walker>
        </g>
      </World>
      <AnchoredPlates station={GATE} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const identity = useAccess((s) => s.identity);
  const set = useAccess((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: "user" | "principal") => {
    player.reset();
    set({ identity: next });
    player.play();
  };
  const showMe = () => {
    restart("principal");
    schedule(() => restart("user"), T2.end + 600);
  };
  return (
    <>
      <MiniOverlay label="Grants can name" value={identity === "user" ? "user + group" : "the principal"} />
      <ControlsOverlay>
        <ControlSegmented<"user" | "principal"> label="Who asks" value={identity} onChange={restart} options={[{ value: "user", label: "User" }, { value: "principal", label: "Nightly job" }]} />
        <ControlButton onClick={() => restart(identity)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const identity = useAccess((s) => s.identity);
  const user = identity === "user";
  const read = usePassed([T2.read]) > 0;
  const facts: Fact[] = [
    { id: "kinds", label: "Kinds of identity", value: 3, sub: "user · group · service principal" },
    { id: "asking", label: "Asking now", value: user ? CHRIS.name : SERVICE_PRINCIPAL.displayName, sub: user ? "a user, in finance-analysts" : "a service principal: a job, no person" },
    { id: "names", label: "A grant can name", value: user ? "2 principals" : "1 principal", sub: user ? `${CHRIS.email.split("@")[0]} and ${GROUP.name}` : SERVICE_PRINCIPAL.name, live: !read },
    { id: "source", label: "Source of record", value: "Microsoft Entra ID", sub: `${GROUP.name} ×${GROUP.members} · illustrative` },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[200, T2.desk, T2.read]} />;
}

export const step2: StepDef = {
  station: GATE,
  zone: "The desk",
  script: {
    duration: T2.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "arrive", label: "Identity arrives", at: 0 },
      { id: "desk", label: "At the desk", at: T2.desk },
      { id: "read", label: "Desk reads it", at: T2.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["id-card", "group-stack", "service-badge", "badge-desk"]), context: [] },
  realNames: REAL_NAMES[2],
};
