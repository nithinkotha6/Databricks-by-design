"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { UserPuck, usePassedEach } from "../security-office";
import { BlueprintTube, HALL_F, HAND_EDIT, RAIL_R, REPO_AT, RevisionStamp, ShippingRail, type StageStatus } from "../campus-blueprint";
import { door, GIT_EDIT, hallMid, lawn, railRide, ST_RAIL as ST, T7, valuesAt, verdict, type Phase, type Where } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Fade, Ride, Sheet, type SheetRow } from "./parts";
import { useEnv } from "./store";

/* Step 7 · Break it: a hand edit in prod drifts from Git; the next deployment puts the bundle's value back. Values are illustrative. */

const T = T7;

function usePhase(where: Where, deploy: boolean) {
  const [edited, started, arrived, over] = usePassedEach([T.drift, T.start, T.arrive, T.over]);
  const phase: Phase = over && deploy ? "deployed" : edited ? "edited" : "start";
  return { phase, edited, started, arrived, over, values: valuesAt(where, deploy, phase) };
}

function Scene() {
  const where = useEnv((s) => s.where);
  const deploy = useEnv((s) => s.deploy);
  const { phase, started, arrived, over, values } = usePhase(where, deploy);
  const [dc, dr] = door("prod");
  const stops = railRide(T.start, [{ stage: "deploy-prod", arrive: T.arrive, leave: T.arrive + 200 }]);
  const gate: StageStatus = over ? "done" : arrived ? "running" : "waiting";
  const earlier: StageStatus = started ? "done" : "waiting";
  const status: StageStatus[] = deploy ? [earlier, earlier, earlier, gate] : [];
  const [lc, lr] = lawn("prod");
  const kind = verdict(where, deploy);
  const rows: SheetRow[] = [
    { text: "Git (the bundle)", value: values.git },
    { text: "Prod job", value: values.prod, tone: values.drifted ? "warn" : undefined },
    values.drifted ? { text: "DRIFT: prod differs from Git", tone: "warn" } : values.behind ? { text: "Git is ahead of prod", tone: "mute" } : { text: "Prod matches Git", tone: "ok" },
  ];
  const ring = where === "ui" ? (deploy ? "var(--danger-text)" : "var(--warning-text)") : "var(--success-text)";
  const items: PlateItem[] = [
    ...(where === "git" ? [{ id: "commit", at: [REPO_AT[0] + 0.6, RAIL_R + 2.6, 0.5], dx: 30, dy: 70, factory: ["A REVIEWED CHANGE", "IN GIT"], technical: [`commit ${GIT_EDIT.hash}`, `timeout_seconds: ${GIT_EDIT.value}`] } as PlateItem] : []),
    { id: "drift", at: [dc, dr, 0.3], dx: -60, dy: 80, ring: "var(--warning-text)", factory: ["PROD AND GIT DISAGREE", "EDITED BY HAND"], technical: ["drift: timeout_seconds", `prod ${values.prod} · Git ${values.git}`] },
    { id: "after", at: [dc, dr, 0.3], dx: -60, dy: 80, ring, factory: where === "ui" && deploy ? ["OVERWRITTEN", "THE HAND EDIT IS GONE"] : [kind.title.toUpperCase()], technical: where === "ui" && deploy ? ["bundle deploy -t prod", "the bundle's value is back"] : [kind.title, kind.sub] },
  ];
  const show = (p: PlateItem) => (p.id === "drift" ? values.drifted && !over : p.id === "after" ? over && where !== "none" : true);
  return (
    <>
      <World>
        <ShippingRail status={status} state="moving" labels />
        {where === "git" && (
          <Fade at={T.edit}>
            <RevisionStamp c={REPO_AT[0] + 0.6} r={RAIL_R + 3.4} hash={GIT_EDIT.hash} />
          </Fade>
        )}
        {where === "ui" && (
          <Fade at={T.edit}>
            <UserPuck c={dc + 2.4} r={dr + 0.6} initials="RP" name="raj.patel" hover={false} />
          </Fade>
        )}
        {phase === "deployed" && <BlueprintTube c={lc} r={lr} state="deployed" rev={null} hover={false} />}
        <Sheet at={[hallMid("prod"), HALL_F.prod.r0 + 0.6, 2.2]} width={190} title="JOB contoso_nightly · PROD" sub="timeout_seconds (illustrative)" rows={rows} />
        {deploy && (
          <Ride stops={stops}>
            <BlueprintTube state="packed" rev={null} />
          </Ride>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} show={show} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const where = useEnv((s) => s.where);
  const deploy = useEnv((s) => s.deploy);
  const set = useEnv((s) => s.set);
  const { values } = usePhase(where, deploy);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Prod vs Git" value={values.drifted ? "Different" : values.behind ? "Git ahead" : "Same"} />
      <ControlsOverlay>
        <ControlSegmented<Where>
          label="The change is made in"
          value={where}
          onChange={(v) => restart({ where: v })}
          options={[
            { value: "ui", label: "Prod UI" },
            { value: "git", label: "Git" },
            { value: "none", label: "Nowhere" },
          ]}
        />
        <Switch label="A deployment runs" checked={deploy} onChange={(v) => restart({ deploy: v })} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ where: "ui", deploy: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const where = useEnv((s) => s.where);
  const deploy = useEnv((s) => s.deploy);
  const { over, values } = usePhase(where, deploy);
  const kind = verdict(where, deploy);
  const facts: Fact[] = [
    { id: "prod", label: "Prod job: timeout_seconds", value: values.prod, sub: "what the workspace holds" },
    { id: "git", label: "Git (the bundle)", value: values.git, sub: "the source of truth" },
    { id: "drift", label: "Drift", value: values.drifted ? "Yes" : "No", sub: values.drifted ? "prod differs from Git" : "prod matches Git or is behind it", better: "lower" },
    { id: "result", label: "After the deployment", value: over ? kind.title : "Not yet", sub: over ? kind.sub : deploy ? "a deployment is on its way" : "no deployment runs" },
  ];
  const log = useTimedLog("s7", [
    { at: where === "none" ? undefined : T.edit, line: where === "ui" ? `▲ ${HAND_EDIT.by} edits the prod job in the UI` : "● A change is committed in Git" },
    { at: where === "ui" ? T.drift : undefined, line: `▲ Prod ${HAND_EDIT.editedTo}, Git ${HAND_EDIT.inGit}: drift` },
    { at: deploy ? T.start : undefined, line: "● The CI/CD pipeline runs databricks bundle deploy -t prod" },
    { at: T.over, line: where === "ui" ? (deploy ? "✕ The bundle's value is back: the hand edit is lost" : "▲ No deployment: prod and Git stay different") : `✓ ${kind.title}` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Drift",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "edit", label: "The change", at: T.edit },
      { id: "drift", label: "Drift", at: T.drift },
      { id: "deploy", label: "Deployment", at: T.start },
      { id: "after", label: "After", at: T.over },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "revision-stamp", "blueprint-tube", "shipping-rail", "id-card"]), context: [] },
  realNames: REAL_NAMES[7],
};
