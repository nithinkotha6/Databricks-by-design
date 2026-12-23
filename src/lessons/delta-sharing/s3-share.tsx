"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { Envelope } from "@/sim/primitives/objects";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CatalogHouse, PickupWindow, RECIPIENT_CATALOG, RECIPIENT_HALL, RECIPIENTS, SHARE, SHARE_ITEMS, TRUCK_HOME, WINDOW_AT, truckLane } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { along, Card, RecipientTruck, useRestart, Walker, type Key } from "./parts";
import { canRead, KIND_LABEL, READ_NOTE, RECIPIENT_OPTIONS, ST, T3, type Access, type RecipientId } from "./model";
import { useShare } from "./store";

/* Step 3 · Mechanism: the provider creates a share and a recipient and grants one to the other. The window opens; a Databricks recipient mounts the share as a catalog, an open one gets a credential file. */

const STN = ST.both;
const HALL_C = (RECIPIENT_HALL.c0 + RECIPIENT_HALL.c1) / 2;
const HALL_R = (RECIPIENT_HALL.r0 + RECIPIENT_HALL.r1) / 2;
const TRUCK_KEYS = [[0, TRUCK_HOME[0], TRUCK_HOME[1], 0.05] as Key, ...along(truckLane("approach"), T3.truck, T3.truck + 1600)];
const FILE_KEYS: Key[] = [
  [T3.travel, WINDOW_AT[0] + 0.5, WINDOW_AT[1] + 0.3, 1.0],
  [T3.deliver, HALL_C - 0.4, RECIPIENT_HALL.r1 + 0.8, 0.5],
];

function Scene() {
  const recipient = useShare((s) => s.recipient);
  const access = useShare((s) => s.access);
  const rec = RECIPIENTS[recipient];
  const [shared, named, granted, delivered] = [usePassed([T3.share]) > 0, usePassed([T3.recipient]) > 0, usePassed([T3.grant]) > 0, usePassed([T3.deliver]) > 0];
  const open = access === "granted";
  const items: PlateItem[] = [
    ...(shared ? [{ id: "share", at: [WINDOW_AT[0], WINDOW_AT[1], 1.6] as const, dx: -230, dy: -52, factory: [`SHARE: ${SHARE.name.toUpperCase()}`], technical: [`CREATE SHARE ${SHARE.name}`] } satisfies PlateItem] : []),
    ...(named ? [{ id: "recipient", at: [HALL_C, HALL_R, 2.8] as const, dx: -60, dy: -60, factory: [`RECIPIENT: ${rec.name.toUpperCase()}`], technical: [rec.type === "databricks" ? "CREATE RECIPIENT ... USING ID" : "CREATE RECIPIENT (credential file)"] } satisfies PlateItem] : []),
    ...(granted
      ? [open
          ? ({ id: "grant", at: [WINDOW_AT[0], WINDOW_AT[1], 0.7] as const, dx: -30, dy: 86, ring: "var(--success-text)", factory: ["GRANTED: WINDOW OPEN"], technical: ["GRANT SELECT ON SHARE", "TO RECIPIENT"] } satisfies PlateItem)
          : ({ id: "grant", at: [WINDOW_AT[0], WINDOW_AT[1], 0.7] as const, dx: -30, dy: 86, ring: "var(--danger-text)", factory: ["REVOKED: WINDOW CLOSED"], technical: ["REVOKE SELECT ON SHARE", "no new URLs"] } satisfies PlateItem)]
      : []),
    ...(delivered && open && rec.type === "databricks"
      ? [{ id: "catalog", at: [RECIPIENT_CATALOG.c0 + 2.2, RECIPIENT_CATALOG.r0 + 2, 3.6] as const, dx: -40, dy: -40, factory: ["CATALOG FROM THE SHARE"], technical: ["CREATE CATALOG ... USING SHARE"] } satisfies PlateItem]
      : []),
    ...(delivered && open && rec.type === "open"
      ? [{ id: "file", at: [HALL_C - 0.4, RECIPIENT_HALL.r1 + 0.8, 0.9] as const, dx: -40, dy: 56, factory: ["CREDENTIAL FILE"], technical: ["config.share (bearer token)"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        {!granted && access === "granted" && <PickupWindow c={WINDOW_AT[0]} r={WINDOW_AT[1]} h={WINDOW_AT[2]} face="e" state="closed" share={SHARE.name} />}
        {granted && open && rec.type === "databricks" && <CatalogHouse f={RECIPIENT_CATALOG} name="partner_orders_share" bound={delivered} />}
        {granted && open && rec.type === "open" && (
          <Walker keys={FILE_KEYS}>
            <Envelope c={0} r={0} />
          </Walker>
        )}
        <RecipientTruck keys={TRUCK_KEYS} name={rec.name.split(" ")[0]} />
      </World>
      <AnchoredPlates station={STN} items={items} />
      <Screen>
        {shared && (
          <Callout rect={[32, 150, 372, 332]}>
            <Card title={`SHARE ${SHARE.name} · ${rec.name.split(" ")[0].toUpperCase()} CAN READ`}>
              {SHARE_ITEMS.map((it) => {
                const ok = open && canRead(recipient, it);
                return (
                  <div key={it.full}>
                    <p className="type-mono-xs text-text-primary">
                      {it.kind.toUpperCase()} · {it.full}
                    </p>
                    <p className="type-mono-xs" style={{ color: ok ? "var(--success-text)" : "var(--danger-text)" }}>
                      {ok ? `✓ ${READ_NOTE[it.kind][recipient]}` : open ? `✕ ${READ_NOTE[it.kind][recipient]}` : "✕ no access"}
                    </p>
                  </div>
                );
              })}
            </Card>
          </Callout>
        )}
      </Screen>
    </>
  );
}

function Overlays() {
  const recipient = useShare((s) => s.recipient);
  const access = useShare((s) => s.access);
  const restart = useRestart();
  const { player } = useSim();
  return (
    <>
      <MiniOverlay label="Recipient" value={KIND_LABEL[recipient]} />
      <ControlsOverlay>
        <ControlSegmented<RecipientId> label="What-if · Recipient type" value={recipient} onChange={(v) => restart({ recipient: v })} options={RECIPIENT_OPTIONS.map((o) => ({ ...o }))} />
        <ControlSegmented<Access>
          label="What-if · Access"
          value={access}
          onChange={(v) => restart({ access: v })}
          options={[
            { value: "granted", label: "Granted" },
            { value: "revoked", label: "Revoked" },
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ recipient: recipient === "fabrikam" ? "wingtip" : "fabrikam" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const recipient = useShare((s) => s.recipient);
  const access = useShare((s) => s.access);
  const rec = RECIPIENTS[recipient];
  const open = access === "granted";
  const readable = SHARE_ITEMS.filter((it) => open && canRead(recipient, it)).length;
  const log = useTimedLog("s3", [
    { at: T3.share, line: "● The provider creates the share and adds a table, a view and a volume" },
    { at: T3.recipient, line: `● The provider creates the recipient: ${rec.name}` },
    { at: T3.grant, line: open ? "● The share is granted to the recipient: the window opens" : "✕ Access is revoked: the window is closed" },
    { at: open ? T3.deliver : undefined, line: rec.type === "databricks" ? "✓ The recipient mounts the share as a catalog" : "✓ The recipient holds the credential file" },
  ]);
  const facts: Fact[] = [
    { id: "type", label: "Recipient type", value: KIND_LABEL[recipient], sub: rec.type === "databricks" ? "has its own Unity Catalog metastore" : "any platform, no Databricks needed" },
    { id: "auth", label: "How it proves who it is", value: rec.type === "databricks" ? "Sharing identifier" : "Credential file", sub: rec.type === "databricks" ? "no token to hand over" : "a bearer token, or OIDC federation" },
    { id: "reads", label: "It reads with", value: rec.type === "databricks" ? "Its own catalog" : "Any connector", sub: rec.type === "databricks" ? "the share mounted as a catalog" : "Spark, pandas, Power BI and more" },
    { id: "items", label: "Share items it can read", value: `${readable} of ${SHARE_ITEMS.length}`, sub: open ? (rec.type === "open" ? "volumes need a Databricks recipient" : "all three") : "access revoked" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: STN,
  zone: "Share and recipient",
  script: {
    duration: T3.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "share", label: "Share", at: T3.share },
      { id: "recipient", label: "Recipient", at: T3.recipient },
      { id: "grant", label: "Grant", at: T3.grant },
      { id: "deliver", label: "Access", at: T3.deliver },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pickup-window", "partner-truck", "catalog-building", "workspace-office", "envelope"]), context: [] },
  realNames: REAL_NAMES[3],
};
