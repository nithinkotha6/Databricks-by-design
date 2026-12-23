"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { plural } from "../ledger-room/artifacts";
import { useSchedule } from "../ledger-room/hooks";
import { commit, FILES, LAST_VERSION, liveAt } from "../ledger-room/story";
import { usePassedEach } from "../delta-log/parts";
import { at, STATIONS } from "../delta-log/world";
import { COMMIT_MS, fmtClock, fmtUtc, MAX_SEC, msAt, REMOVED, SCHEMA_CHANGE, versionAtTime } from "./model";
import { pagePos, READER_V, railU, roomPlate, yardPlate } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { flipAt, FLIP, GO, REPLAY_END, ReplayWorld } from "./replay";
import { useTt, type By } from "./store";

/* Step 2 · Mechanism — querying an old version is replaying the log up to version N (VERSION AS OF, TIMESTAMP AS OF). */

const ST = STATIONS.rest;

/** The version a query reads: the number itself, or the latest commit at or before the timestamp (null: before the first commit). */
const resolve = (by: By, version: number, sec: number) => (by === "version" ? version : versionAtTime(msAt(sec)));

function Scene() {
  const by = useTt((s) => s.by);
  const version = useTt((s) => s.version);
  const sec = useTt((s) => s.sec);
  const n = resolve(by, version, sec);
  const [done] = usePassedEach([n === null ? GO : flipAt(n) + FLIP]);
  const live = n === null ? 0 : liveAt(n).length;
  const ts = fmtUtc(msAt(sec));
  const [pc, pr] = n === null ? [0, 0] : pagePos(n);
  const items: PlateItem[] = [
    yardPlate(["contoso.silver.orders", `${FILES.length} Parquet files`]),
    roomPlate,
    ...(done && n === null
      ? [{ id: "reader", at: at("room", railU(0), READER_V, 1.1), dx: -180, dy: 72, ring: "var(--danger-text)", factory: ["NO VERSION YET"], technical: ["TIMESTAMP AS OF", "before the first commit: error"] } satisfies PlateItem]
      : []),
    ...(done && n !== null
      ? [
          {
            id: "reader",
            at: at("room", railU(n), READER_V, 1.1),
            dx: -180,
            dy: 72,
            ring: "var(--success-text)",
            factory: by === "version" ? ["READER", `v${n} · ${live} ${live === 1 ? "FILE" : "FILES"}`] : ["READER", `TIME → v${n} · ${live} ${live === 1 ? "FILE" : "FILES"}`],
            technical: by === "version" ? [`VERSION AS OF ${n}`, `${live} ${plural(live, "file")}`] : ["TIMESTAMP AS OF", `'${ts}' → v${n}`],
          } satisfies PlateItem,
        ]
      : []),
    ...(done && n !== null && by === "time"
      ? [
          {
            id: "page",
            at: [pc + 0.3, pr + 0.4, 0.2] as const,
            dx: n % 7 >= 3 ? -150 : 10,
            dy: -44,
            factory: [`PAGE v${n}`, fmtClock(COMMIT_MS[n])],
            technical: [commit(n).name, `committed ${fmtUtc(COMMIT_MS[n], true)}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <ReplayWorld version={n} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const by = useTt((s) => s.by);
  const version = useTt((s) => s.version);
  const sec = useTt((s) => s.sec);
  const set = useTt((s) => s.set);
  const n = resolve(by, version, sec);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Partial<{ by: By; version: number; sec: number }>) => {
    player.reset();
    set({ by, version, sec, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ by: "version", version: 3 });
    schedule(() => restart({ by: "version", version: LAST_VERSION }), flipAt(3) + FLIP + 1800);
  };
  return (
    <>
      <MiniOverlay label="Table as of" value={n === null ? "no version" : `v${n} · ${liveAt(n).length} ${plural(liveAt(n).length, "file")}`} />
      <ControlsOverlay>
        <ControlSegmented<By>
          label="Ask by"
          value={by}
          onChange={(v) => restart({ by: v })}
          options={[
            { value: "version", label: "Version" },
            { value: "time", label: "Timestamp" },
          ]}
        />
        {by === "version" ? (
          <Slider label="VERSION AS OF" min={0} max={LAST_VERSION} value={version} onChange={(v) => restart({ version: v })} format={(v) => `v${v}`} />
        ) : (
          <Slider label="TIMESTAMP AS OF" min={0} max={MAX_SEC} value={sec} onChange={(v) => restart({ sec: v })} format={(v) => fmtClock(msAt(v))} />
        )}
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const by = useTt((s) => s.by);
  const version = useTt((s) => s.version);
  const sec = useTt((s) => s.sec);
  const n = resolve(by, version, sec);
  const [done] = usePassedEach([n === null ? GO : flipAt(n) + FLIP]);
  const live = n === null ? 0 : liveAt(n).length;
  const query = by === "version" ? `VERSION AS OF ${version}` : `TIMESTAMP AS OF '${fmtUtc(msAt(sec))}'`;
  const facts: Fact[] = [
    { id: "query", label: "The query", value: query, sub: by === "version" ? "ask by number" : "ask by time (UTC)" },
    { id: "version", label: "Version it reads", value: n === null ? "none" : `v${n}`, sub: n === null ? "before the first commit" : by === "time" ? "latest at or before the time" : "the number asked", live: !done },
    { id: "pages", label: "Pages replayed", value: n === null ? 0 : n + 1, unit: plural(n === null ? 0 : n + 1, "page"), sub: n === null ? "nothing to replay" : `v0 to v${n}` },
    { id: "files", label: "Files in that version", value: done ? live : "?", unit: done ? plural(live, "file") : undefined, sub: done ? "the snapshot" : "replaying…", live: !done },
  ];
  const log = useTimedLog("s2", [
    { at: 0, line: `● ${query}` },
    { at: n === null ? GO : n >= SCHEMA_CHANGE.version ? flipAt(SCHEMA_CHANGE.version) : undefined, line: n === null ? "✕ No commit at or before that time" : `● v${SCHEMA_CHANGE.version}: the schema gains a column (${SCHEMA_CHANGE.columns} columns)` },
    { at: n !== null && n >= REMOVED.removedAt! ? flipAt(REMOVED.removedAt!) : undefined, line: `● v${REMOVED.removedAt}: file ${REMOVED.id} removed` },
    { at: n === null ? undefined : flipAt(n) + FLIP, line: `✓ v${n}: ${live} ${plural(live, "file")} in the snapshot` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: REPLAY_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Start", at: 0 },
      { id: "replay", label: "Replay", at: GO },
      { id: "snapshot", label: "Snapshot", at: flipAt(LAST_VERSION) + FLIP },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["version-scrubber", "reader-bot", "ledger-page", "crate", "ledger"]), context: [] },
  realNames: REAL_NAMES[2],
};
