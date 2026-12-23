"use client";

import { motion, useTransform } from "framer-motion";
import { usePassed, useSim, useT } from "@/sim/context";
import { WorldLine, Floor } from "@/sim/primitives/shapes";
import { LedgerBinder } from "@/sim/primitives/yard";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../delta-log/parts";
import { box } from "../delta-log/world";
import { PANELS, REAL_NAMES } from "./panels";
import { fly, NotaryStamp, PagePath, RaceWorld, raceTimes } from "./parts";
import { DELETE_JOB, framePlates, INSERT_JOB, jobPlate, page13Plate, PIN, pinned, RAISED } from "./shared";
import { useConc, type Scope } from "./store";
import { AUDIT, auditSlotAt, at, DESKS, deskPage, NEXT, slotAt } from "./world";

/* Step 9 · Mechanism — catalog commits: Unity Catalog, not storage, decides which job gets page 13, and can stamp pages of several tables as one transaction. */

const ST = RAISED;
const RT = raceTimes(1200);
const END = RT.seal2 + 1600;
const STACK = ((): readonly [number, number, number] => {
  const d = deskPage(1);
  return [d[0], d[1], d[2] + 0.14];
})();
const AUDIT_AT = auditSlotAt();
const ORDERS_AT = slotAt(NEXT);

/** The second table's page lands with the first when the catalog stamps both, and on its own (later) when storage decides. */
const auditSealAt = (catalog: boolean) => (catalog ? RT.win : RT.win + 2200);

/** The second table's ledger, its page, and (with catalog commits) the bracket that ties its stamp to the first table's. */
function AuditLedger({ catalog }: { catalog: boolean }) {
  const t = useT();
  const seal = auditSealAt(catalog);
  const [bracket] = usePassedEach([RT.win + 400]);
  const opacity = useTransform(t, [RT.win + 400, RT.win + 800], [0, 1], { clamp: true });
  const from = [ORDERS_AT[0] + 0.48, ORDERS_AT[1] + 0.18, 0.2] as const;
  const to = [AUDIT_AT[0] + 0.48, AUDIT_AT[1] + 0.18, 0.2] as const;
  return (
    <>
      <Floor f={box("room", AUDIT.slot.u - 0.03, AUDIT.slot.u + 0.63, AUDIT.slot.v - 0.03, AUDIT.slot.v + 0.83, 0)} stroke="var(--scene-lane)" strokeWidth={0.75} dash="3 3" opacity={0.7} />
      <Hoverable info={{ objectId: "ledger", factory: "SECOND LEDGER", real: "contoso.silver.order_audit (scenario)", description: "Another table's log: its own pages" }}>
        <LedgerBinder f={box("room", AUDIT.binder.u0, AUDIT.binder.u1, AUDIT.binder.v0, AUDIT.binder.v1, AUDIT.binder.h)} />
      </Hoverable>
      <PagePath
        keys={[[0, ...STACK], [RT.go, ...STACK], ...fly(STACK, AUDIT_AT, seal - 1100, seal - 100)]}
        appearAt={-1}
        marks={[{ t: 0, n: AUDIT.version, state: "draft" }, { t: seal, state: "sealed" }]}
        info={(n, state) => ({ objectId: "ledger-page", factory: state === "sealed" ? `AUDIT PAGE v${n}` : `AUDIT DRAFT v${n}`, real: "order_audit (scenario)", description: "The second table's page in the same transaction" })}
      />
      {catalog && <NotaryStamp at={seal + 200} page={AUDIT_AT} />}
      {catalog && bracket && (
        <motion.g style={{ opacity }}>
          <WorldLine points={[from, to]} stroke="var(--gov-base)" width={2} dash="4 3" />
        </motion.g>
      )}
    </>
  );
}

function Scene() {
  const catalog = useConc((s) => s.catalog);
  const scope = useConc((s) => s.scope);
  const [filed, refused, audited] = usePassedEach([RT.win, RT.refuse, auditSealAt(catalog)]);
  const two = scope === "two";
  const items: PlateItem[] = [
    ...framePlates(ST),
    jobPlate(1, ["JOB 1 · INSERT", two ? "+ AUDIT ROW" : ""].filter(Boolean), ["INSERT", two ? "orders + order_audit" : "adds file M"]),
    pinned(ST, { id: "job2", at: at("room", DESKS[2].u0 + 0.32, DESKS[2].v0 + 0.55, DESKS[2].h), factory: ["JOB 2 · DELETE"], technical: ["DELETE", "removes B and C"] }, [440, 432]),
    ...(filed ? [page13Plate(ST, "filed", [catalog ? "UNITY CATALOG STAMPED v13" : "STORAGE CREATED 13"], [catalog ? "catalog ratifies v13" : "put-if-absent: created", "Job 1"], "var(--success-text)")] : []),
    ...(refused ? [pinned(ST, { id: "refused", at: at("room", 5.45, 3.5, 1.1), ring: "var(--warning-text)", factory: [catalog ? "JOB 2: CATALOG SAYS 13 IS TAKEN" : "JOB 2: STORAGE SAYS 13 EXISTS"], technical: [catalog ? "catalog refuses v13" : "create refused: file exists", "same conflict check next"] }, PIN.refused)] : []),
    ...(two ? [pinned(ST, { id: "audit", at: at("room", AUDIT.slot.u + 0.3, AUDIT.slot.v + 0.4, 0.3), ring: audited ? "var(--success-text)" : undefined, factory: ["ORDER_AUDIT · SCENARIO", catalog ? "ONE TRANSACTION: BOTH OR NEITHER" : "A SEPARATE COMMIT"], technical: ["contoso.silver.order_audit", catalog ? "BEGIN ATOMIC … END" : "its own commit"] }, PIN.audit)] : []),
  ];
  return (
    <>
      <World>
        <RaceWorld go={RT.go} winner={1} fate="refile" jobs={{ 1: INSERT_JOB, 2: DELETE_JOB }} stamps={catalog}>
          {two && <AuditLedger catalog={catalog} />}
        </RaceWorld>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const catalog = useConc((s) => s.catalog);
  const scope = useConc((s) => s.scope);
  const set = useConc((s) => s.set);
  const stamped = usePassed([RT.win + 200]) > 0;
  // Reset wipes the step's slice, so set the choices after it.
  const rerun = (patch: { catalog?: boolean; scope?: Scope }) => {
    player.reset();
    set({ catalog, scope, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Who decides" value={stamped ? (catalog ? "Unity Catalog" : "Storage") : "…"} />
      <ControlsOverlay>
        <ControlSegmented<"off" | "on">
          label="What-if · Catalog commits"
          value={catalog ? "on" : "off"}
          onChange={(v) => rerun({ catalog: v === "on" })}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <ControlSegmented<Scope>
          label="What-if · Job 1 writes"
          value={scope}
          onChange={(v) => rerun({ scope: v })}
          options={[
            { value: "one", label: "One table" },
            { value: "two", label: "Two tables" },
          ]}
        />
        <ControlButton onClick={() => rerun({})}>Run it again</ControlButton>
        <ShowMeLink onClick={() => rerun({ catalog: true, scope: "two" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const catalog = useConc((s) => s.catalog);
  const scope = useConc((s) => s.scope);
  const [filed, audited] = usePassedEach([RT.win + 200, auditSealAt(catalog) + 200]);
  const two = scope === "two";
  const stamps = catalog ? (filed ? 1 : 0) + (two && audited ? 1 : 0) : 0;
  const facts: Fact[] = [
    { id: "who", label: "Who decides the race", value: catalog ? "Unity Catalog" : "Storage", sub: catalog ? "ratifies each version once, in order" : "put-if-absent on the page file", live: !filed },
    { id: "stamps", label: "Pages stamped by the catalog", value: stamps, unit: stamps === 1 ? "page" : "pages", sub: catalog ? "a notary stamp per page" : "none: no catalog commits" },
    { id: "tables", label: "Tables in the transaction", value: two ? (catalog ? "2 · atomic" : "2 · separate commits") : "1", sub: two ? (catalog ? "both pages or neither" : "one can succeed alone") : "each statement is its own transaction" },
    { id: "needs", label: "Catalog commits", value: catalog ? "Enabled on the table" : "Not enabled", sub: catalog ? "Runtime 16.4+ to use; 18.0+ to turn on" : "opt-in: delta.feature.catalogManaged" },
  ];
  const log = useTimedLog("s9", [
    { at: RT.go, line: "● Both jobs file page 13" },
    { at: RT.go + 300, line: catalog ? "● Unity Catalog decides: it ratifies each version once" : PANELS[9].log[1] },
    { at: RT.win, line: catalog ? "✓ Job 1's page is stamped: v13" : "✓ Storage creates 13.json for Job 1" },
    { at: RT.refuse, line: catalog ? "▲ Job 2 is told 13 is taken and runs the same check" : "▲ Job 2 is refused: 13 exists" },
    { at: two ? auditSealAt(catalog) + 200 : undefined, line: catalog ? "✓ The audit table's page is stamped in the same step" : "● The audit table's page is filed on its own" },
    { at: RT.seal2, line: "✓ Job 2 files page 14" },
  ]);
  return <MigPanel specs={PANELS} n={9} facts={facts} log={log} />;
}

export const step9: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "file", label: "Both file", at: RT.go },
      { id: "decide", label: "Decision", at: RT.win },
      { id: "refuse", label: "Refused", at: RT.refuse },
      { id: "refile", label: "Re-file", at: RT.refile },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["notary-stamp", "ledger-page", "ledger", "worker-bot", "crate"]), context: [] },
  realNames: REAL_NAMES[9],
};
