"use client";

import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { EscortPass, frameAt, GATES, KEY_BOX_AT, KeyTag, OFFICE, STORAGE, ZONES } from "../security-office";
import { TABLE_PATH, TABLE_TAIL } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { StandingBot } from "./parts";
import { useAccess } from "./store";
import { EXECUTORS, WIDE } from "./world";

/* Step 9 · Recap — governance lives in the catalog, not the cluster: each term goes on the object it names. */

const ST = WIDE;
const T = { recap: 1200, end: 2000 } as const;
const [KC, KR] = [KEY_BOX_AT[0], KEY_BOX_AT[1]];
const TAG_AT = [KC + 1.9, KR + 1.6, 0.3] as const;
const PASS_AT = [37.4, 3.5, 0.95] as const;

const CHIPS: RecapChipRule[] = [
  { id: "uc", label: "Unity Catalog", objectId: "security-office", keepLabel: true, accepts: ["office"], hint: "Unity Catalog is the security office itself: it decides every request." },
  { id: "walk", label: "Privilege walk", objectId: "turnstile-gate", keepLabel: true, accepts: ["gates"], hint: "The privilege walk is the row of turnstile gates: USE CATALOG, USE SCHEMA, SELECT." },
  { id: "connector", label: "Access connector", objectId: "key-box", keepLabel: true, accepts: ["box"], hint: "The access connector is the key-box on the office wall: the managed identity behind the keys." },
  { id: "credential", label: "Storage credential", objectId: "key-tag", keepLabel: true, accepts: ["tag"], hint: "A storage credential is the key tag: it wraps the access connector's identity." },
  { id: "vended", label: "Vended credential", objectId: "escort-pass", keepLabel: true, accepts: ["pass"], hint: "The vended credential is the escort pass: short-lived, for one folder." },
];

const officeBox = silhouette(ST, OFFICE);
const gatesBox = silhouette(ST, { c0: GATES[0][0] - 0.4, c1: GATES[2][0] + 0.4, r0: GATES[0][1] - 0.9, r1: GATES[0][1] + 0.9, h: 1.7 });
const TARGETS: DropTarget[] = [
  { id: "office", label: "The security office", shape: { kind: "rect", rect: officeBox } },
  { id: "gates", label: "The turnstile gates", shape: { kind: "rect", rect: gatesBox } },
  { id: "box", label: "The key-box", shape: { kind: "circle", c: frameAt(ST, KC, KR, KEY_BOX_AT[2] + 0.3), r: 20 } },
  { id: "tag", label: "The key tag", shape: { kind: "circle", c: frameAt(ST, TAG_AT[0], TAG_AT[1], TAG_AT[2] + 0.5), r: 20 } },
  { id: "pass", label: "The escort pass", shape: { kind: "circle", c: frameAt(ST, PASS_AT[0], PASS_AT[1], PASS_AT[2] + 0.6), r: 26 } },
];

const NAMED: Record<string, PlateItem> = {
  uc: { id: "uc", at: [(OFFICE.c0 + OFFICE.c1) / 2, (OFFICE.r0 + OFFICE.r1) / 2, OFFICE.h], dx: -150, dy: -36, ring: "var(--success-text)", factory: ["UNITY CATALOG"], technical: ["decides every request"] },
  walk: { id: "walk", at: [GATES[1][0], GATES[1][1], 1.9], dx: -30, dy: 64, ring: "var(--success-text)", factory: ["PRIVILEGE WALK"], technical: ["USE CATALOG · USE SCHEMA · SELECT"] },
  connector: { id: "connector", at: [KC, KR, KEY_BOX_AT[2] + 0.7], dx: 44, dy: -52, ring: "var(--success-text)", factory: ["ACCESS CONNECTOR"], technical: [STORAGE.accessConnector.name, "managed identity"] },
  credential: { id: "credential", at: [TAG_AT[0], TAG_AT[1], TAG_AT[2] + 0.5], dx: 24, dy: 40, ring: "var(--success-text)", factory: ["STORAGE CREDENTIAL"], technical: [STORAGE.credential.name] },
  vended: { id: "vended", at: [PASS_AT[0], PASS_AT[1], PASS_AT[2] + 0.5], dx: -150, dy: -56, ring: "var(--success-text)", factory: ["VENDED CREDENTIAL"], technical: ["user delegation SAS", TABLE_TAIL] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useAccess.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop };
}

function Scene() {
  const placed = useAccess((s) => s.placed);
  const picked = useAccess((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <KeyTag c={TAG_AT[0]} r={TAG_AT[1]} h={TAG_AT[2]} />
        {EXECUTORS.map(([c, r], i) => (
          <StandingBot key={i} c={c} r={r} hover={{ objectId: "reader-bot", factory: `EXECUTOR ${i + 1}`, real: "Executor on the compute", description: "Holds only the short-lived pass" }} />
        ))}
        <EscortPass c={PASS_AT[0]} r={PASS_AT[1]} h={PASS_AT[2]} progress={0.7} path={TABLE_PATH} mode="READ" />
        <CheckRing f={ZONES.gate} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useAccess.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useAccess((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useAccess.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useAccess.getState().placed, patch: useAccess.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useAccess((s) => s.placed);
  const picked = useAccess((s) => s.picked);
  const hint = useAccess((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "decides", label: "Who decides", value: "The catalog", sub: "identity, three privileges, then a pass" },
    { id: "keys", label: "Storage keys on compute", value: 0, sub: "only a short-lived, path-scoped pass" },
    { id: "raw", label: "A raw storage path", value: "Denied", sub: "no pass, no way in" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useAccess.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "The office",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["security-office", "turnstile-gate", "key-box", "key-tag", "escort-pass"]), context: [] },
  realNames: REAL_NAMES[9],
};
