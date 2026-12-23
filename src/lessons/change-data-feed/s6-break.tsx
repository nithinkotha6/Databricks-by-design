"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { HallBase, stripAt, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Crew } from "../time-travel-vacuum/parts";
import { ReadResultCard, wrap } from "./cards";
import { Strips } from "./feed";
import { FIRST, LAST, OLDEST_AFTER_VACUUM, SAMPLE, TABLE, expiredAfterVacuum, readAfterVacuum, rowsBetween, slotsOfVersion } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { REAL_CDF } from "./real";
import { useCdf } from "./store";
import { BOARD } from "./world";

/* Step 6 · Break it: a VACUUM removes the change files of the older versions (modelled timeline); reading from an expired version fails. The error is the one a real Delta run raised. */

const ST = BOARD;
const T = { crew: 700, sweep: 3200, read: 3900, end: 5800 } as const;
const CREW_KEYS = [[0, 30.6, 22.6], [T.crew, 30.6, 22.6], [T.sweep, 39.2, 22.6], [T.end, 39.2, 22.6]] as const;

/** The captured error, trimmed to its first two sentences with the laptop path removed. */
function realError(): string[] | null {
  const e = REAL_CDF?.afterVacuumError;
  if (!e) return null;
  const cut = e.replace("file://dlt/silver_orders_cdf/", "").replace(/cdc-00000-([0-9a-f]{8})[0-9a-f-]*\.c000\.snappy\.parquet/, "cdc-00000-$1….parquet").split(" It is possible")[0];
  return wrap(cut, 66);
}
const modelledError = (message: string) => wrap(message, 66);

function useRead() {
  const vacuumed = useCdf((s) => s.vacuumed);
  const from = useCdf((s) => s.readFrom);
  const out = readAfterVacuum(from, vacuumed);
  return { vacuumed, from, out };
}

function Scene() {
  const { vacuumed, from, out } = useRead();
  const [crewOn, swept, read] = usePassedEach([T.crew, T.sweep, T.read]);
  const gone = vacuumed && swept;
  const strips = SAMPLE.map((s) => ({ ...s, expired: gone && expiredAfterVacuum(s.version) }));
  const slot = slotsOfVersion(from)[0];
  const fail = !out.ok;
  const items: PlateItem[] = [
    { id: "board", at: [35, 19.4, 3.4], dx: -300, dy: -44, factory: [gone ? "OLD CHANGES ARE GONE" : "CHANGES OF v12 TO v15", gone ? `v${FIRST} TO v${OLDEST_AFTER_VACUUM - 1} EXPIRED` : "STILL ON THE BOARD"], technical: [gone ? "_change_data removed" : "change files kept", gone ? `v${FIRST} to v${OLDEST_AFTER_VACUUM - 1} (modelled)` : "within retention"] },
    ...(vacuumed && crewOn && !swept
      ? [{ id: "crew", at: [33, 22.6, 1.2] as const, dx: -120, dy: 54, factory: ["SCRAP CREW", "VACUUM"], technical: ["VACUUM", "deletes old files"] } satisfies PlateItem]
      : []),
    ...(read
      ? [{ id: "reader", at: stripAt(slot), dx: slot % 2 ? 40 : -300, dy: slot % 2 ? 10 : 70, ring: fail ? "var(--danger-text)" : "var(--success-text)", factory: [`READ FROM v${from}`, fail ? "THE CHANGES ARE GONE" : "THE CHANGES ARE THERE"], technical: [`table_changes(…, ${from})`, fail ? "error" : "rows returned"] } satisfies PlateItem]
      : []),
  ];
  const real = realError();
  return (
    <>
      <World>
        <g key={`${vacuumed}`}>
          <HallBase zones={["bulletin"]} belt="stopped" bulletin={{ gold: { crates: 2 } }} />
          <Strips strips={strips} />
          {vacuumed && <Crew keys={CREW_KEYS} lights={[[T.sweep, "green"]]} />}
        </g>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {read &&
          (out.ok ? (
            <ReadResultCard y={650} title="READ THE FEED · ILLUSTRATIVE ROWS" ok call={`SELECT * FROM table_changes('${TABLE}', ${from})`} line="" lines={[`${rowsBetween(from).length} rows, v${from} to v${LAST}`]} />
          ) : (
            <ReadResultCard
              y={588}
              title={real ? "CAPTURED ERROR · REAL DELTA RUN AFTER VACUUM RETAIN 0 HOURS" : "GENERIC ERROR TEXT · NOT A DATABRICKS MESSAGE"}
              ok={false}
              call={`SELECT * FROM table_changes('${TABLE}', ${from})`}
              line=""
              lines={[...(real ?? modelledError(out.message)), "", "Which versions are gone here is modelled."]}
            />
          ))}
      </Screen>
    </>
  );
}

type Run = "no" | "yes";

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { vacuumed, from } = useRead();
  const set = useCdf((s) => s.set);
  const restart = (patch: Partial<{ vacuumed: boolean; readFrom: number }>) => {
    const next = { vacuumed, readFrom: from, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ vacuumed: true, readFrom: FIRST });
    schedule(() => restart({ vacuumed: true, readFrom: OLDEST_AFTER_VACUUM }), T.end + 600);
  };
  return (
    <>
      <MiniOverlay label="Read from" value={`v${from} · ${readAfterVacuum(from, vacuumed).ok ? "works" : "fails"}`} />
      <ControlsOverlay>
        <ControlSegmented<Run>
          label="VACUUM"
          value={vacuumed ? "yes" : "no"}
          onChange={(v) => restart({ vacuumed: v === "yes" })}
          options={[
            { value: "no", label: "Not run" },
            { value: "yes", label: "Run it" },
          ]}
        />
        <Slider label="Read from" min={FIRST} max={LAST} value={from} onChange={(v) => restart({ readFrom: v })} format={(v) => `v${v}`} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { vacuumed, from, out } = useRead();
  const folder = REAL_CDF
    ? `${REAL_CDF.folderBefore.filter((f) => f.startsWith("_change_data/")).length} files before, ${REAL_CDF.folderAfter.filter((f) => f.startsWith("_change_data/")).length} after`
    : "not captured";
  const facts: Fact[] = [
    { id: "vacuum", label: "VACUUM", value: vacuumed ? "Ran" : "Not run", sub: "modelled: it removed v12 and v13" },
    { id: "oldest", label: "Oldest readable", value: `v${vacuumed ? OLDEST_AFTER_VACUUM : FIRST}`, sub: "modelled" },
    { id: "read", label: `Read from v${from}`, value: out.ok ? "Works" : "Fails", sub: out.ok ? "rows returned" : "the change data is gone", better: out.ok ? "higher" : "lower" },
    { id: "real", label: "Real _change_data/", value: folder, sub: "captured run, VACUUM RETAIN 0 HOURS" },
  ];
  const log = useTimedLog("s6", [
    { at: vacuumed ? T.crew : undefined, line: "● VACUUM runs on contoso.silver.orders" },
    { at: vacuumed ? T.sweep : undefined, line: `✕ The change data of v${FIRST} to v${OLDEST_AFTER_VACUUM - 1} is deleted (modelled)` },
    { at: T.read, line: out.ok ? `✓ table_changes from v${from} returns rows` : `✕ table_changes from v${from} fails` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "VACUUM",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "Board posted", at: 0 },
      { id: "vacuum", label: "VACUUM", at: T.crew },
      { id: "read", label: "Read", at: T.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["bulletin-board", "change-strip", "scrap-crew", "ghost"]), context: [] },
  realNames: REAL_NAMES[6],
};
