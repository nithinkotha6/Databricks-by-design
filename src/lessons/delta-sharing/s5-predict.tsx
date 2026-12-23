"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { useSchedule } from "../ledger-room/hooks";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { RECIPIENT_HALL, RECIPIENTS, ROAD_R, usePassedEach } from "../campus-blueprint";
import { PANELS, REAL_NAMES, STEP5_AFTER } from "./panels";
import { Card, RecipientTruck, type Key } from "./parts";
import { ASSET_OPTIONS, costsOf, KIND_LABEL, PAYER_LABEL, PREDICT_CORRECT, RECIPIENT_OPTIONS, REGION_OPTIONS, ST, type Asset, type Payer, type RecipientId, type Region } from "./model";
import { useShare } from "./store";

/* Step 5 · Predict: who pays for compute, storage and egress? After the answer, change the recipient type, the asset and the region (from the docs' cost FAQ). */

const STN = ST.both;
const GATE_AT = 500;
const T = { compute: 1000, storage: 1800, egress: 2600, end: 3500 } as const;
const HALL = [(RECIPIENT_HALL.c0 + RECIPIENT_HALL.c1) / 2, (RECIPIENT_HALL.r0 + RECIPIENT_HALL.r1) / 2] as const;
const WX = 71.4;
const KEYS: Key[] = [[0, WX, ROAD_R, 0.05], [1, WX, ROAD_R, 0.05]];
const RING: Record<Payer, string> = { recipient: "var(--info-text)", provider: "var(--warning-text)", none: "var(--success-text)" };
const TONE: Record<Payer, string> = { recipient: "var(--info-text)", provider: "var(--warning-text)", none: "var(--success-text)" };

function useRun() {
  const recipient = useShare((s) => s.recipient);
  const asset = useShare((s) => s.asset);
  const region = useShare((s) => s.region);
  return { recipient, asset, region, rec: RECIPIENTS[recipient], costs: costsOf(recipient, asset, region) };
}

function Scene() {
  const { predictLocked } = useLessonRuntime();
  const { rec, costs } = useRun();
  const [c, s, e] = usePassedEach([T.compute, T.storage, T.egress]);
  const shown = predictLocked ? [c, s, e] : [false, false, false];
  const spots: Array<{ at: readonly [number, number, number]; dx: number; dy: number }> = [
    { at: [HALL[0], HALL[1], 2.8], dx: -90, dy: -62 },
    { at: [65.5, 10.2, 1.2], dx: -250, dy: 80 },
    { at: [82, ROAD_R, 0.4], dx: -70, dy: -56 },
  ];
  const items: PlateItem[] = costs.flatMap((line, i) =>
    shown[i] ? [{ id: line.kind, at: spots[i].at, dx: spots[i].dx, dy: spots[i].dy, ring: RING[line.payer], factory: [line.label.toUpperCase(), `${PAYER_LABEL[line.payer].toUpperCase()} PAYS`.replace("NOBODY PAYS", "NO CHARGE")], technical: [line.kind, line.payer === "none" ? "no charge in one region" : `${line.payer} pays`] } satisfies PlateItem] : [],
  );
  return (
    <>
      <World>
        <RecipientTruck keys={KEYS} name={rec.name.split(" ")[0]} />
      </World>
      <AnchoredPlates station={STN} items={items} />
      <Screen>
        {predictLocked && c && (
          <Callout rect={[32, 150, 392, 372]}>
            <Card title="WHO PAYS · FROM THE DOCS' COST FAQ">
              {costs.map((line, i) =>
                shown[i] ? (
                  <div key={line.kind}>
                    <p className="type-mono-xs text-text-primary">
                      {line.label}: <span style={{ color: TONE[line.payer] }}>{PAYER_LABEL[line.payer]}</span>
                    </p>
                    <p className="type-mono-xs text-text-secondary">{line.text}</p>
                  </div>
                ) : null,
              )}
            </Card>
          </Callout>
        )}
      </Screen>
    </>
  );
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const { recipient, asset, region } = useRun();
  const set = useShare((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ recipient: "fabrikam", asset: "table", region: "same" });
    schedule(() => set({ asset: "view", recipient: "wingtip" }), 1400);
    schedule(() => set({ region: "other" }), 2800);
  };
  return (
    <>
      <MiniOverlay label="Recipient" value={KIND_LABEL[recipient]} />
      <ControlsOverlay>
        {predictLocked && <ControlSegmented<RecipientId> label="What-if · Recipient type" value={recipient} onChange={(v) => set({ recipient: v })} options={RECIPIENT_OPTIONS.map((o) => ({ ...o }))} />}
        {predictLocked && <ControlSegmented<Asset> label="What-if · Shared asset" value={asset} onChange={(v) => set({ asset: v })} options={ASSET_OPTIONS.map((o) => ({ ...o }))} />}
        {predictLocked && <ControlSegmented<Region> label="What-if · Recipient region" value={region} onChange={(v) => set({ region: v })} options={REGION_OPTIONS.map((o) => ({ ...o }))} />}
        {!predictLocked && (
          <ControlButton onClick={() => undefined} disabled title="Lock in an answer first">
            What-ifs open after your answer
          </ControlButton>
        )}
        {predictLocked && <ShowMeLink onClick={showMe} />}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { costs, asset, region } = useRun();
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const log = useTimedLog("s5", [
    { at: predictLocked ? T.compute - 400 : undefined, line: "● Fabrikam queries the shared table" },
    { at: predictLocked ? T.compute : undefined, line: `● Compute: ${PAYER_LABEL[costs[0].payer].toLowerCase()} pays` },
    { at: predictLocked ? T.storage : undefined, line: `● Storage: ${PAYER_LABEL[costs[1].payer].toLowerCase()} pays, one copy` },
    { at: predictLocked ? T.egress : undefined, line: costs[2].payer === "none" ? "✓ Egress: no charge inside one region" : "▲ Egress: the cloud vendor may charge across regions" },
  ]);
  const facts: Fact[] = costs.map((line) => ({
    id: line.kind,
    label: line.label,
    value: predictLocked ? PAYER_LABEL[line.payer] : "—",
    sub: predictLocked ? `${asset === "view" ? "a view" : "a table"} · ${region === "same" ? "same region" : "other region"}` : "after you answer",
  }));
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={PREDICT_CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP5_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step5: StepDef = {
  station: STN,
  zone: "Who pays?",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: GATE_AT, gate: "predict" },
      { id: "compute", label: "Compute", at: T.compute },
      { id: "storage", label: "Storage", at: T.storage },
      { id: "egress", label: "Egress", at: T.egress },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partner-truck", "storage-yard", "workspace-office", "pickup-window"]), context: [] },
  realNames: REAL_NAMES[5],
};
