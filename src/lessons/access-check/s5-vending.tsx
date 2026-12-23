"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { EscortPass, KEY_BOX_AT, KeyTag, QueryToken, RecordsBoard, STOPS, STORAGE, UserPuck } from "../security-office";
import { credentialTabs } from "./drawer";
import { AUDIT_LINE, CHRIS, OPERATION_OPTIONS, passAt5, T5, TABLE, TABLE_PATH, TABLE_TAIL, type Key, type Operation } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { StandingBot, useFollow, Walker } from "./parts";
import { useAccess } from "./store";
import { EXECUTORS, WIDE_RAISED } from "./world";

/* Step 5 · Mechanism — credential vending: the key tag and key-box mint an escort pass for one table folder; the audit tape records it; the Inspect drawer opens the artifacts. */

const ST = WIDE_RAISED;
const [KC, KR] = [KEY_BOX_AT[0], KEY_BOX_AT[1]];
const TAG_AT = [KC + 1.9, KR + 1.6, 0.3] as const;
const PASS_KEYS: Key[] = [
  [T5.mint, KC + 0.9, KR, 1.0],
  [T5.travel, KC + 0.9, KR, 1.0],
  [T5.arrive, 37.4, 3.5, 0.95],
];
const BOARD = { c0: 32.9, c1: 34.1, r0: 6.9, r1: 7.2, h: 0.4 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const op = useAccess((s) => s.op);
  const [tag, minted, audited, arrived] = [usePassed([T5.tag]) > 0, usePassed([T5.mint]) > 0, usePassed([T5.audit]) > 0, usePassed([T5.arrive]) > 0];
  const progress = useFollow(passAt5);
  const items: PlateItem[] = [
    { id: "box", at: [KC, KR, KEY_BOX_AT[2] + 0.6], dx: 34, dy: 2, factory: tag ? ["KEY-BOX: ACCESS CONNECTOR", "KEY TAG: STORAGE CREDENTIAL"] : ["KEY-BOX", "ACCESS CONNECTOR"], technical: tag ? [`${STORAGE.accessConnector.name} (managed identity)`, `${STORAGE.credential.name} (storage credential)`] : [STORAGE.accessConnector.name, "managed identity"] },
    ...(arrived
      ? [
          { id: "pass", at: [37.4, 3.5, 1.5] as const, dx: -80, dy: -48, ring: "var(--success-text)", factory: ["ESCORT PASS", "ONE TABLE FOLDER"], technical: ["user delegation SAS", `${op} · ${TABLE_TAIL}`] } satisfies PlateItem,
          { id: "count", at: [37.4, 3.5, 1.5] as const, dx: 40, dy: -6, factory: ["COUNTDOWN: MODELLED"], technical: ["expiration_time", "ring is modelled"] } satisfies PlateItem,
        ]
      : []),
    { id: "pad", at: [40.2, 6.2, 0.1], dx: 10, dy: 8, factory: ["COMPUTE"], technical: ["executors hold no keys"] },
  ];
  return (
    <>
      <World>
        <Walker keys={[[0, STOPS.corner[0], STOPS.corner[1], 0.55]]}>
          <QueryToken />
          <UserPuck c={-0.85} r={0} h={0.55} initials={CHRIS.initials} name={CHRIS.name} email={CHRIS.email} scale={0.8} />
        </Walker>
        {EXECUTORS.map(([c, r], i) => (
          <StandingBot key={i} c={c} r={r} hover={{ objectId: "reader-bot", factory: `EXECUTOR ${i + 1}`, real: "Executor on the compute", description: "Reads the files; holds no storage key" }} />
        ))}
        {tag && <KeyTag c={TAG_AT[0]} r={TAG_AT[1]} h={TAG_AT[2]} />}
        {minted && (
          <Walker keys={PASS_KEYS}>
            <EscortPass progress={progress} path={TABLE_PATH} mode={op} />
          </Walker>
        )}
        <RecordsBoard f={BOARD} rows={audited ? [{ id: "mint", text: AUDIT_LINE }] : []} max={1} caption="shape from the docs; placeholders" width={190} dy={75} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const op = useAccess((s) => s.op);
  const set = useAccess((s) => s.set);
  return (
    <>
      <MiniOverlay label="Operation" value={op} />
      <ControlsOverlay>
        <ControlSegmented<Operation> label="Request · operation" value={op} onChange={(v) => set({ op: v })} options={OPERATION_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
        <ControlButton onClick={open}>Open the credential</ControlButton>
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={open} />
      </ControlsOverlay>
      <InspectDrawer title="Credential artifacts" tabs={credentialTabs()} />
    </>
  );
}

function Panel() {
  const op = useAccess((s) => s.op);
  const facts: Fact[] = [
    { id: "op", label: "Operation asked", value: op, sub: op === "READ" ? "a read-only credential" : "the credential can write" },
    { id: "scope", label: "Path it opens", value: "1 table folder", sub: TABLE },
    { id: "expiry", label: "Expires", value: "at expiration_time", sub: "the ring is modelled: no length shown" },
    { id: "audit", label: "Audit event", value: "generateTemporaryTableCredential", sub: "in system.access.audit" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[200, T5.tag, T5.mint, T5.audit, T5.arrive]} action={<InspectCard label="Open the credential" onOpen={open} />} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Key-box",
  script: {
    duration: T5.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "cleared", label: "Cleared", at: 0 },
      { id: "tag", label: "Key tag", at: T5.tag },
      { id: "mint", label: "Pass minted", at: T5.mint },
      { id: "travel", label: "To the compute", at: T5.travel },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["key-box", "key-tag", "escort-pass", "records-board", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
