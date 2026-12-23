"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Bot } from "@/sim/primitives/objects";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtMB, plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { FILES, LAST_VERSION, file, liveAt, type FileId } from "../ledger-room/story";
import { Actor, DraftPage, FilingPage, RestingCheckpoint, route, usePassedEach, type Key } from "../delta-log/parts";
import { at, standAt, STATIONS } from "../delta-log/world";
import { W } from "@/sim/iso";
import { BEFORE_DELETE, REMOVED, REMOVED_FILES, restorePlan } from "./model";
import { CrateMark, crateTop, FileCrate, kindAt, pageHover, pagePos, READER_V, TtPage, type CrateKind } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useTt } from "./store";

/* Step 4 · Mechanism — RESTORE is a new page: a remove for every file added since, an add for every file removed since. */

const ST = STATIONS.rest;
const T = { go: 400, draft: 2200, mark: 3000, fail: 4200, seal: 4600, read: 5800, end: 7600 } as const;
const NEW = LAST_VERSION + 1;
const A = REMOVED;

const START = standAt("yard", 5.6, 6.3);
const WALK = route(T.go, 1.9, [START, [11.2, 16.95]]);
const WRITER: Key[] = [[0, START[0], START[1]], ...WALK.keys, [T.end, 11.2, 16.95]];
const READER = standAt("room", 3.2, READER_V);

/** The restore fails when the target needs a file that was hauled away. */
const needsGone = (target: number, gone: boolean) => gone && restorePlan(target).add.some((id) => REMOVED_FILES.includes(id));

function RestoreCrate({ id, target, gone, failed }: { id: FileId; target: number; gone: boolean; failed: boolean }) {
  const plan = restorePlan(target);
  const [marked, sealed] = usePassedEach([T.mark, T.seal]);
  const before = kindAt(id, LAST_VERSION, gone ? REMOVED_FILES : []);
  const after: CrateKind = before === "gone" ? "gone" : plan.after.includes(id) ? "live" : "removed";
  const done = sealed && !failed;
  const ring = marked && !done ? (plan.remove.includes(id) ? "var(--warning-text)" : plan.add.includes(id) ? "var(--success-text)" : undefined) : undefined;
  const note = done && after === "removed" && file(id).removedAt === null ? `Removed by the RESTORE page (v${NEW})` : undefined;
  return <FileCrate id={id} kind={done ? after : before} ring={ring} note={note} />;
}

function Scene() {
  const target = useTt((s) => s.target);
  const gone = useTt((s) => s.gone);
  const plan = restorePlan(target);
  const failed = needsGone(target, gone);
  const [sealed, read, failMark] = usePassedEach([T.seal, T.read, T.fail]);
  const done = sealed && !failed;
  const seen = failed ? LAST_VERSION : NEW;
  const nFiles = (failed ? liveAt(LAST_VERSION) : plan.after).length;
  const [nc, nr] = pagePos(NEW);
  const items: PlateItem[] = [
    { id: "yard", at: at("yard", 0.3, 0.3, 0), dx: -64, dy: -26, factory: ["TABLE FOLDER"], technical: ["contoso.silver.orders"] },
    ...(done
      ? [
          {
            id: "page",
            at: [nc + 0.3, nr + 0.4, 0.2] as const,
            dx: -330,
            dy: 96,
            ring: "var(--success-text)",
            factory: [`PAGE v${NEW}`, "RESTORE · CONSTRUCTED"],
            technical: [`RESTORE TO VERSION AS OF ${target}`, `${plan.remove.length} remove · ${plan.add.length} add (constructed)`],
          } satisfies PlateItem,
        ]
      : []),
    ...(failMark && failed
      ? [{ id: "missing", at: crateTop(A.id), dx: -176, dy: 22, ring: "var(--danger-text)", factory: [`FILE ${A.id} IS MISSING`, "RESTORE FAILS"], technical: ["file not found", `v${NEW} is never written`] } satisfies PlateItem]
      : []),
    ...(read
      ? [
          {
            id: "reader",
            at: at("room", 3.2, READER_V, 1.1),
            dx: -200,
            dy: 60,
            ring: "var(--success-text)",
            factory: ["READER", `v${seen} · ${nFiles} ${nFiles === 1 ? "FILE" : "FILES"}`],
            technical: ["snapshot", `version ${seen} · ${nFiles} ${plural(nFiles, "file")}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  const [rx, ry] = W(READER[0], READER[1]);
  return (
    <>
      <World>
        <g key={`${target}-${gone}`}>
          {FILES.map((f) => (
            <RestoreCrate key={f.id} id={f.id} target={target} gone={gone} failed={failed} />
          ))}
          {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
            <TtPage key={v} v={v} />
          ))}
          <RestingCheckpoint />
          {failed ? (
            <>
              <DraftPage v={NEW} draftAt={T.draft} failAt={T.fail} />
              {failMark && <CrateMark id={A.id} kind="fail" />}
            </>
          ) : (
            <FilingPage v={NEW} draftAt={T.draft} sealAt={T.seal} info={pageHover(NEW)} />
          )}
          <Actor
            keys={WRITER}
            lights={failed ? [[T.fail, "crimson"]] : []}
            hover={{ objectId: "worker-bot", factory: "JOB", real: "A write job", description: "Runs RESTORE: drafts one page that removes and re-adds files" }}
          />
          <g transform={`translate(${rx} ${ry})`}>
            <Bot c={0} r={0} kind="reader" />
          </g>
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

type Yard = "here" | "gone";

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const target = useTt((s) => s.target);
  const gone = useTt((s) => s.gone);
  const set = useTt((s) => s.set);
  const plan = restorePlan(target);
  const failed = needsGone(target, gone);
  const [sealed] = usePassedEach([T.seal]);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ target: number; gone: boolean }>) => {
    player.reset();
    set({ target, gone, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ target: BEFORE_DELETE, gone: false });
    schedule(() => restart({ target: BEFORE_DELETE, gone: true }), T.end + 600);
  };
  return (
    <>
      <MiniOverlay label="New version" value={failed ? "not written" : sealed ? `v${NEW} · ${plan.after.length} ${plural(plan.after.length, "file")}` : `v${NEW} (draft)`} />
      <ControlsOverlay>
        <Slider label="Restore to" min={0} max={LAST_VERSION - 1} value={target} onChange={(v) => restart({ target: v })} format={(v) => `v${v}`} />
        <ControlSegmented<Yard>
          label={`File ${A.id} in the yard`}
          value={gone ? "gone" : "here"}
          onChange={(v) => restart({ gone: v === "gone" })}
          options={[
            { value: "here", label: "Still here" },
            { value: "gone", label: "Hauled away" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const target = useTt((s) => s.target);
  const gone = useTt((s) => s.gone);
  const plan = restorePlan(target);
  const failed = needsGone(target, gone);
  const [sealed, failMark] = usePassedEach([T.seal, T.fail]);
  const done = sealed && !failed;
  const facts: Fact[] = [
    { id: "result", label: "RESTORE", value: failed ? (failMark ? "failed" : "running…") : done ? `v${NEW} written` : "running…", sub: failed ? `file ${A.id} is missing` : "a new commit, constructed", live: !done && !failMark },
    { id: "removed", label: "Files removed", value: plan.remove.length, unit: plural(plan.remove.length, "file"), sub: `num_removed_files · ${fmtMB(plan.removedBytes)}` },
    { id: "restored", label: "Files restored", value: plan.add.length, unit: plural(plan.add.length, "file"), sub: `num_restored_files · ${fmtMB(plan.restoredBytes)}` },
    { id: "after", label: "Table after", value: failed ? `still v${LAST_VERSION}` : `${plan.after.length} ${plural(plan.after.length, "file")}`, sub: failed ? "nothing changed" : `${fmtMB(plan.sizeAfter)} · same files as v${target}` },
  ];
  const log = useTimedLog("s4", [
    { at: T.go, line: `● RESTORE TABLE … TO VERSION AS OF ${target}` },
    { at: T.draft, line: `● Page v${NEW} drafted (constructed): ${plan.remove.length} remove · ${plan.add.length} add` },
    { at: failed ? T.fail : undefined, line: `✕ File ${A.id} not found: RESTORE fails, the table stays at v${LAST_VERSION}` },
    { at: failed ? undefined : T.seal, line: `✓ Page v${NEW} sealed · num_removed_files ${plan.remove.length} · num_restored_files ${plan.add.length}` },
    { at: failed ? undefined : T.read, line: `● Reader sees v${NEW}: ${plan.after.length} ${plural(plan.after.length, "file")}` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "draft", label: "Draft", at: T.draft },
      { id: "seal", label: "Seal", at: T.seal },
      { id: "read", label: "Reader checks", at: T.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["ledger-page", "crate", "worker-bot", "reader-bot", "ghost"]), context: [] },
  realNames: REAL_NAMES[4],
};
