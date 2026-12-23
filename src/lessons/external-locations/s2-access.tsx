"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { KEY_BOX_AT, KeyTag, STATIONS, ZONES } from "../security-office";
import { CONNECTOR, CREDENTIAL } from "./model";
import { Ambient } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { KEY_TAG_AT } from "./world";

/* Step 2 · Mechanism — the access connector (a managed identity) needs an Azure role on the storage account and a storage credential that wraps it. */

const ST = STATIONS.gateYard;
type On = "off" | "on";

function Scene() {
  const role = useEx((s) => s.role);
  const cred = useEx((s) => s.cred);
  const works = role && cred;
  const items: PlateItem[] = [
    { id: "connector", at: KEY_BOX_AT, dx: 56, dy: -54, ring: "var(--focus-ring)", factory: ["ACCESS CONNECTOR", "A MANAGED IDENTITY"], technical: [CONNECTOR.name, "system-assigned managed identity"] },
    role
      ? { id: "role", at: [ZONES.yard.c0 + 0.3, ZONES.yard.r0 + 0.2, 0], dx: -270, dy: -10, ring: "var(--success-text)", factory: ["ROLE ON THE ACCOUNT", "BLOB DATA CONTRIBUTOR"], technical: [CONNECTOR.role, "on the storage account"] }
      : { id: "role", at: [ZONES.yard.c0 + 0.3, ZONES.yard.r0 + 0.2, 0], dx: -270, dy: -10, ring: "var(--warning-text)", factory: ["NO ROLE YET", "THE KEY OPENS NOTHING"], technical: ["no Azure role assigned", "to the managed identity"] },
    cred
      ? { id: "cred", at: KEY_TAG_AT, dx: 30, dy: 74, ring: "var(--focus-ring)", factory: ["STORAGE CREDENTIAL", "WRAPS THE CONNECTOR"], technical: [CREDENTIAL.name, `wraps ${CREDENTIAL.wraps}`] }
      : { id: "cred", at: KEY_TAG_AT, dx: 30, dy: 74, ring: "var(--warning-text)", factory: ["NO CREDENTIAL YET", "NO KEY TO USE"], technical: ["no storage credential", "in Unity Catalog"] },
  ];
  return (
    <>
      <World>
        <Ambient />
        {role && <Floor f={{ ...ZONES.yard, c0: ZONES.yard.c0 - 0.2, c1: ZONES.yard.c1 + 0.2, r0: ZONES.yard.r0 - 0.2, r1: ZONES.yard.r1 + 0.2 }} stroke="var(--success-text)" strokeWidth={2.5} />}
        {cred && (
          <>
            <WorldLine points={[[KEY_BOX_AT[0] + 0.2, KEY_BOX_AT[1], KEY_BOX_AT[2]], KEY_TAG_AT]} stroke="var(--scene-lane)" width={1.25} dash="3 3" />
            <KeyTag c={KEY_TAG_AT[0]} r={KEY_TAG_AT[1]} h={KEY_TAG_AT[2]} label={CREDENTIAL.name} />
          </>
        )}
        {works && <Floor f={{ c0: KEY_TAG_AT[0] - 0.7, c1: KEY_TAG_AT[0] + 0.7, r0: KEY_TAG_AT[1] - 0.7, r1: KEY_TAG_AT[1] + 0.7, h: 0 }} stroke="var(--success-text)" strokeWidth={2} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const role = useEx((s) => s.role);
  const cred = useEx((s) => s.cred);
  const set = useEx((s) => s.set);
  const showMe = () => {
    set({ role: false, cred: false });
    schedule(() => set({ role: true }), 700);
    schedule(() => set({ cred: true }), 1700);
  };
  return (
    <>
      <MiniOverlay label="Key works" value={role && cred ? "yes" : "no"} />
      <ControlsOverlay>
        <ControlSegmented<On> label="Azure role" value={role ? "on" : "off"} onChange={(v) => set({ role: v === "on" })} options={[{ value: "off", label: "Missing" }, { value: "on", label: "Granted" }]} />
        <ControlSegmented<On> label="Storage credential" value={cred ? "on" : "off"} onChange={(v) => set({ cred: v === "on" })} options={[{ value: "off", label: "Missing" }, { value: "on", label: "Created" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const role = useEx((s) => s.role);
  const cred = useEx((s) => s.cred);
  const works = role && cred;
  const facts: Fact[] = [
    { id: "connector", label: "Access connector", value: CONNECTOR.name, sub: "managed identity · illustrative name" },
    { id: "role", label: "Azure role", value: role ? "Granted" : "Missing", sub: role ? CONNECTOR.role : "on the storage account" },
    { id: "cred", label: "Storage credential", value: cred ? CREDENTIAL.name : "Missing", sub: cred ? `wraps ${CREDENTIAL.wraps}` : "made in Unity Catalog" },
    { id: "works", label: "Key works", value: works ? "yes" : "no", sub: works ? "Unity Catalog can open the account" : role || cred ? "one piece is still missing" : "both pieces are missing", live: false },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: `● Access connector ${CONNECTOR.name} exists (illustrative name)` },
    { at: role ? 1 : undefined, line: `✓ Role ${CONNECTOR.role} on the storage account` },
    { at: cred ? 1 : undefined, line: `✓ Storage credential ${CREDENTIAL.name} wraps the connector` },
    { at: works ? 1 : undefined, line: "✓ Unity Catalog holds a key that opens the account" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Key box",
  script: {
    duration: 1500,
    speeds: [1, 2],
    beats: [
      { id: "box", label: "Key box", at: 0 },
      { id: "key", label: "The key", at: 700 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["key-box", "key-tag", "storage-yard", "security-office"]), context: [] },
  realNames: REAL_NAMES[2],
};
