"use client";

import { useMemo } from "react";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { GATES, GrantBadge, GRANTS, principalsOf, STOPS, usePassedEach } from "../security-office";
import { gateCover, planWalk, T3, userFor, WHO_OPTIONS, type Who } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { TokenWalker } from "./parts";
import { useAccess } from "./store";
import { GATE } from "./world";

/* Step 3 · Mechanism — the privilege walk: the token passes three turnstile gates; the first missing privilege closes the one it stands at. */

const [EC, ER] = STOPS.entrance;

function useWalk() {
  const who = useAccess((s) => s.who);
  const user = userFor(who);
  return useMemo(() => {
    const principals = principalsOf(user);
    return { who, user, principals, plan: planWalk(principals, GRANTS, T3.t0) };
  }, [who, user]);
}

function Scene() {
  const { user, principals, plan } = useWalk();
  const [l1, l2, l3, done] = usePassedEach([...plan.lamps.map((l) => l[0]?.[0] ?? Infinity), plan.verdictAt]);
  const lit = [l1, l2, l3];
  const items: PlateItem[] = [
    { id: "who", at: [EC, ER, 1.0], dx: -8, dy: -50, factory: [user.name.toUpperCase(), user.groups[0].toUpperCase()], technical: [user.email, user.groups.join(", ")] },
    ...(done && plan.ok ? [{ id: "ok", at: [STOPS.corner[0], STOPS.corner[1], 1.1] as const, dx: 12, dy: 52, ring: "var(--success-text)", factory: ["CLEARED: 3 OF 3"], technical: ["USE CATALOG · USE SCHEMA · SELECT", "all held"] } satisfies PlateItem] : []),
    ...(done && !plan.ok
      ? [
          {
            id: "stop",
            at: [GATES[plan.deniedAt][0], GATES[plan.deniedAt][1], 1.0] as const,
            dx: 20,
            dy: 70,
            ring: "var(--danger-text)",
            factory: [`STOPPED: NO ${plan.steps[plan.deniedAt].privilege}`],
            technical: [`no grant covers ${plan.steps[plan.deniedAt].privilege}`, `on ${plan.steps[plan.deniedAt].on}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <g key={user.id}>
          {GATES.map(([c, r], i) => {
            const cover = lit[i] ? gateCover(plan, principals, GRANTS, i) : null;
            return cover ? <GrantBadge key={i} c={c - 0.2} r={r + 1.35} privilege={plan.steps[i].privilege} state={cover.state} on={cover.grant.securable} /> : null;
          })}
          <TokenWalker keys={plan.keys} initials={user.initials} name={user.name} email={user.email} />
        </g>
      </World>
      <AnchoredPlates station={GATE} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { who, plan } = useWalk();
  const set = useAccess((s) => s.set);
  const passed = usePassedEach(plan.lamps.map((l) => l[0]?.[0] ?? Infinity)).filter((p, i) => p && plan.steps[i]?.ok).length;
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: Who) => {
    player.reset();
    set({ who: next });
    player.play();
  };
  const showMe = () => {
    restart("sales");
    schedule(() => restart("finance"), planWalk(principalsOf(userFor("sales")), GRANTS, T3.t0).end + 500);
  };
  return (
    <>
      <MiniOverlay label="Gates passed" value={`${passed} of 3`} />
      <ControlsOverlay>
        <ControlSegmented<Who> label="Who asks" value={who} onChange={restart} options={WHO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
        <ControlButton onClick={() => restart(who)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { user, principals, plan } = useWalk();
  const [l1, l2, l3, done] = usePassedEach([...plan.lamps.map((l) => l[0]?.[0] ?? Infinity), plan.verdictAt]);
  const passed = [l1, l2, l3].filter((p, i) => p && plan.steps[i]?.ok).length;
  const select = plan.steps[2]?.ok ? gateCover(plan, principals, GRANTS, 2) : null;
  const facts: Fact[] = [
    { id: "passed", label: "Gates passed", value: `${passed} of 3`, sub: "USE CATALOG, USE SCHEMA, SELECT", live: !done },
    { id: "who", label: "Asking", value: user.name, sub: `${user.role} · ${user.groups.join(", ")}` },
    { id: "select", label: "SELECT came from", value: select ? (select.state === "inherited" ? `inherited: ${select.grant.securable}` : `granted on ${select.grant.securable}`) : "—", sub: select ? "grants flow down to what a parent holds" : done ? "never reached" : "walking…" },
    { id: "verdict", label: "Verdict", value: done ? (plan.ok ? "Cleared" : `Denied at ${plan.steps[plan.deniedAt].privilege}`) : "—", sub: done ? (plan.ok ? "the walk finished" : "the first missing privilege stops the token") : "walking…", better: "none" },
  ];
  const log = useTimedLog("s3", [
    { at: 200, line: "● Token at the entrance" },
    { at: plan.deskAt, line: `● Desk reads the card: ${user.email.split("@")[0]} and ${user.groups[0]}` },
    ...plan.steps.map((s, i) => ({ at: plan.lamps[i][0]?.[0], line: s.ok ? `✓ ${s.privilege} held on ${s.on}` : `✕ ${s.privilege} missing on ${s.on}: the gate stays shut` })),
    { at: plan.ok ? plan.verdictAt : undefined, line: "✓ Request cleared: all three privileges held" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: GATE,
  zone: "The gates",
  script: {
    duration: 9800,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "enter", label: "Enter", at: 0 },
      { id: "desk", label: "Desk", at: T3.t0 + 1300 },
      { id: "walk", label: "Walk", at: T3.t0 + 3000 },
      { id: "verdict", label: "Verdict", at: T3.t0 + 7000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["query-token", "turnstile-gate", "grant-badge", "badge-desk"]), context: [] },
  realNames: REAL_NAMES[3],
};
