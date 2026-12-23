"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CATALOG_F, ENV_IDS, ENVIRONMENTS, REPO_AT, RAIL_R, RUN_AS_PRINCIPAL, type EnvId } from "../campus-blueprint";
import { TargetsPanel, YamlPanel } from "./drawer";
import { catMid, door, ENV_LABEL, KEY_LABEL, ST_RAIL_RAISED as ST, type KeyId } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useEnv } from "./store";

/* Step 6 · Inspect: databricks.yml in the Inspect drawer; the picked key lights its place on the campus. */

const T = { end: 1800, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const SEGMENT_KEYS: readonly KeyId[] = ["targets", "resources", "run_as"];

const MODE_TEXT: Record<EnvId, string> = { dev: "development", test: "not set", prod: "production" };

function plateFor(key: KeyId): PlateItem[] {
  const repo = (factory: string[], technical: string[]): PlateItem[] => [{ id: "repo", at: [REPO_AT[0], RAIL_R + 1.2, 0.5], dx: 34, dy: 60, ring: "var(--focus-ring)", factory, technical }];
  const perHall = (text: (e: EnvId) => { f: string[]; t: string[] }): PlateItem[] =>
    ENV_IDS.map((e) => ({ id: `h${e}`, at: [door(e)[0], door(e)[1], 0.3], dx: -52, dy: 78, ring: "var(--focus-ring)", factory: text(e).f, technical: text(e).t }));
  switch (key) {
    case "bundle":
      return repo(["THE BUNDLE", "NAMED contoso_lakehouse"], ["bundle.name", "contoso_lakehouse"]);
    case "resources":
      return repo(["WHAT TO DEPLOY", "ONE JOB: contoso_nightly"], ["resources.jobs.contoso_nightly", "one notebook task"]);
    case "variables":
      return ENV_IDS.map((e) => ({ id: `c${e}`, at: [catMid(e), CATALOG_F[e].r1, 0.4], dx: -60, dy: -34, ring: "var(--focus-ring)", factory: [`CATALOG = ${ENVIRONMENTS[e].catalog.toUpperCase()}`], technical: ["variables.catalog", ENVIRONMENTS[e].catalog] }));
    case "targets":
      return perHall((e) => ({ f: [`TARGET ${ENV_LABEL[e]}`, "ITS OWN ENTRY"], t: [`targets.${e}`, ENVIRONMENTS[e].workspace] }));
    case "mode":
      return perHall((e) => ({ f: [`MODE: ${MODE_TEXT[e].toUpperCase()}`], t: ["mode", MODE_TEXT[e]] }));
    case "workspace":
      return perHall((e) => ({ f: ["WHERE IT DEPLOYS", `HOST OF ${ENV_LABEL[e]}`], t: ["workspace.host", `adb-${ENVIRONMENTS[e].workspaceId}… (placeholder)`] }));
    case "run_as":
      return perHall((e) => (e === "dev" ? { f: ["NO run_as SET", "RUNS AS THE DEPLOYER"], t: ["no run_as in dev", "the deploying identity"] } : { f: ["RUNS AS A", "SERVICE PRINCIPAL"], t: ["run_as.service_principal_name", RUN_AS_PRINCIPAL.name] }));
  }
}

function Scene() {
  const key = useEnv((s) => s.key);
  return <AnchoredPlates station={ST} items={plateFor(key)} />;
}

function Overlays() {
  const key = useEnv((s) => s.key);
  const set = useEnv((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ key: "targets" });
    open();
    schedule(() => set({ key: "mode" }), 1800);
    schedule(() => set({ key: "run_as" }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Key in focus" value={KEY_LABEL[key]} />
      <ControlsOverlay>
        <ControlSegmented<KeyId>
          label="Key"
          value={key}
          onChange={(v) => set({ key: v })}
          options={SEGMENT_KEYS.map((k) => ({ value: k, label: KEY_LABEL[k] }))}
        />
        <ControlButton onClick={open}>Open the file</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="databricks.yml"
        tabs={[
          { id: "yaml", label: "databricks.yml", content: <YamlPanel sel={key} onSelect={(k) => set({ key: k })} /> },
          { id: "targets", label: "By target", content: <TargetsPanel /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const key = useEnv((s) => s.key);
  const facts: Fact[] = [
    { id: "key", label: "Key in focus", value: KEY_LABEL[key], sub: "pick another in the file" },
    { id: "targets", label: "Targets", value: 3, sub: "dev, test and prod" },
    { id: "runas", label: "Prod runs as", value: RUN_AS_PRINCIPAL.name, sub: "a service principal (illustrative)" },
    { id: "src", label: "Source of the sample", value: "Docs shape", sub: "not run through bundle validate" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● databricks.yml: the file that makes a bundle" },
    { at: 500, line: "● Three targets, one entry each" },
    { at: T.inspect, line: "✓ Same file, three environments" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} action={<InspectCard label="Open databricks.yml" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Bundle file",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "file", label: "The file", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-tube", "workspace-office", "catalog-building", "service-badge"]), context: [] },
  realNames: REAL_NAMES[6],
};
