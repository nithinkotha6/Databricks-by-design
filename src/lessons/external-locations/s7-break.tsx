"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { Mover, QueryToken, STATIONS, usePassedEach } from "../security-office";
import { ASKS, filesAfterDrop, MAX_DAYS, RECOVERY_LABEL, recoverable, WINDOW_DAYS, type Recovery, type Which } from "./model";
import { Ambient, LegacyCrates, ManagedCrates, OrphanRing, SignLink, SilverRing, TableSign } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { inLot, SIGN_AT, TO_LEGACY, TO_MANAGED, walkMs } from "./world";

/* Step 7 · Break it — an accidental DROP. Managed: the files are held for the recovery period, so UNDROP works until it ends. External: the files stay, orphaned. */

const ST = STATIONS.yard;
const T0 = 500;
const PATH: Record<Which, ReturnType<typeof TO_MANAGED>> = { managed: TO_MANAGED("yardGate"), external: TO_LEGACY("yardGate") };
const A: Record<Which, number> = { managed: T0 + walkMs(PATH.managed), external: T0 + walkMs(PATH.external) };
const DAYS_AT = (w: Which) => A[w] + 900;
const UN_AT = (w: Which) => DAYS_AT(w) + walkMs(PATH[w]);
const RUN_END = (w: Which, undrop: boolean) => (undrop ? UN_AT(w) : A[w]) + 2400;
const END = Math.max(RUN_END("managed", true), RUN_END("external", true));
const SILVER_AT = inLot("managed", 4.6, 1.65);
const NAMES: Record<Which, { sign: string; full: string }> = {
  managed: { sign: "SILVER · ORDERS", full: ASKS.managed.full },
  external: { sign: "BRONZE · SHIPMENTS", full: ASKS.external.full },
};

function Scene() {
  const which = useEx((s) => s.which);
  const recovery = useEx((s) => s.recovery);
  const days = useEx((s) => s.days);
  const undrop = useEx((s) => s.undrop);
  const [dropped, , atUndrop] = usePassedEach([A[which], DAYS_AT(which), UN_AT(which)]);
  const within = recoverable(recovery, days);
  const result = undrop && atUndrop ? (within ? "ok" : "late") : null;
  const down = dropped && result !== "ok";
  const files = filesAfterDrop(which, recovery, days);
  const window = WINDOW_DAYS[recovery];
  const managed = which === "managed";
  const plateAt = managed ? ([SIGN_AT.managed[0], SIGN_AT.managed[1], 1.2] as const) : ([SIGN_AT.legacy[0], SIGN_AT.legacy[1], 1.2] as const);
  const dx = managed ? -230 : -250;
  const dy = managed ? -34 : 30;
  const state: PlateItem = !dropped
    ? { id: "state", at: plateAt, dx, dy, factory: [managed ? "MANAGED TABLE" : "EXTERNAL TABLE", NAMES[which].sign], technical: [NAMES[which].full, managed ? "managed" : "external"] }
    : result === "ok"
      ? { id: "state", at: plateAt, dx, dy, ring: "var(--success-text)", factory: ["UNDROP: TABLE BACK", managed ? "SIGN AND FILES RESTORED" : "SIGN PUT BACK"], technical: ["UNDROP TABLE", managed ? "metadata and privileges restored" : "registration restored"] }
      : result === "late"
        ? { id: "state", at: plateAt, dx, dy, ring: "var(--danger-text)", factory: ["UNDROP FAILED", "RECOVERY PERIOD OVER"], technical: ["UNDROP TABLE", `${days} days after the drop`] }
        : managed
          ? files === "held"
            ? { id: "state", at: plateAt, dx, dy, ring: "var(--warning-text)", factory: [`DAY ${days} OF ${window}`, "FILES HELD: UNDROP WORKS"], technical: [`${days} days since the drop`, `inside the ${window}-day recovery period`] }
            : { id: "state", at: plateAt, dx, dy, ring: "var(--danger-text)", factory: [window === 0 ? "NO RECOVERY PERIOD" : "RECOVERY PERIOD OVER", "PURGE PENDING"], technical: [window === 0 ? "recovery period 0 hours" : `${days} days since the drop`, "files can no longer be recovered"] }
          : { id: "state", at: plateAt, dx, dy, ring: "var(--warning-text)", factory: ["FILES ORPHANED", "NO TABLE POINTS AT THEM"], technical: ["registration removed", "files stay until you delete them"] };
  const items: PlateItem[] = [state];
  return (
    <>
      <World>
        <Ambient skip={["managed", "legacy"]} />
        <ManagedCrates silver={managed && down ? "ghost" : "live"} />
        {managed && down && files === "purge" && <SilverRing stroke="var(--danger-text)" />}
        {managed && !down && <SignLink from={SIGN_AT.managed} to={SILVER_AT} />}
        <TableSign c={SIGN_AT.managed[0]} r={SIGN_AT.managed[1]} name={NAMES.managed.sign} full={NAMES.managed.full} state={managed && down ? "gone" : "live"} />
        <LegacyCrates />
        {!managed && down && <OrphanRing />}
        {!managed && !down && <SignLink from={SIGN_AT.legacy} to={inLot("legacy", 4.1, 2.0)} />}
        <TableSign c={SIGN_AT.legacy[0]} r={SIGN_AT.legacy[1]} name={NAMES.external.sign} full={NAMES.external.full} state={!managed && down ? "gone" : "live"} />
        <Mover key={`drop-${which}`} path={PATH[which]} t0={T0} t1={A[which]} showAfter={false}>
          <QueryToken />
        </Mover>
        {undrop && (
          <Mover key={`undrop-${which}`} path={PATH[which]} t0={DAYS_AT(which)} t1={UN_AT(which)}>
            <QueryToken />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

type Patch = Partial<{ which: Which; recovery: Recovery; days: number; undrop: boolean }>;

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const which = useEx((s) => s.which);
  const recovery = useEx((s) => s.recovery);
  const days = useEx((s) => s.days);
  const set = useEx((s) => s.set);
  const [dropped] = usePassedEach([A[which]]);
  const undrop = useEx((s) => s.undrop);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: Patch) => {
    const s = useEx.getState();
    player.reset();
    set({ which: s.which, recovery: s.recovery, days: s.days, undrop: false, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ which: "managed", recovery: "7d", days: 0, undrop: false });
    schedule(() => set({ days: 10 }), RUN_END("managed", false) + 200);
    schedule(() => restart({ undrop: true }), RUN_END("managed", false) + 1800);
    schedule(() => restart({ days: 3, undrop: true }), RUN_END("managed", false) + 1800 + RUN_END("managed", true) + 700);
  };
  return (
    <>
      <MiniOverlay label="Table" value={!dropped ? "live" : undrop ? "UNDROP tried" : "dropped"} />
      <ControlsOverlay>
        <ControlSegmented<Which> label="DROP which table" value={which} onChange={(v) => restart({ which: v, days: 0 })} options={[{ value: "managed", label: "Managed" }, { value: "external", label: "External" }]} />
        <ControlSegmented<Recovery> label="Recovery period" value={recovery} onChange={(v) => restart({ recovery: v })} options={[{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "0h", label: "0 hours" }]} />
        <Slider label="Days later" min={0} max={MAX_DAYS} value={days} onChange={(v) => set({ days: v, undrop: false })} format={(v) => `${v} d`} />
        <ControlButton onClick={() => restart({ undrop: true })}>UNDROP TABLE</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const which = useEx((s) => s.which);
  const recovery = useEx((s) => s.recovery);
  const days = useEx((s) => s.days);
  const undrop = useEx((s) => s.undrop);
  const [dropped, , atUndrop] = usePassedEach([A[which], DAYS_AT(which), UN_AT(which)]);
  const within = recoverable(recovery, days);
  const result = undrop && atUndrop ? (within ? "ok" : "late") : null;
  const files = filesAfterDrop(which, recovery, days);
  const managed = which === "managed";
  const window = WINDOW_DAYS[recovery];
  const fileValue = !dropped ? "In use" : result === "ok" ? "In use again" : files === "held" ? "Held" : files === "purge" ? "Purge pending" : "Orphaned";
  const fileSub = !dropped ? "the table is live" : result === "ok" ? "table restored" : files === "held" ? `UNDROP works until day ${window}` : files === "purge" ? "no longer recoverable" : "stay until you delete them";
  const facts: Fact[] = [
    { id: "dropped", label: "Dropped", value: managed ? "Managed table" : "External table", sub: NAMES[which].full },
    { id: "period", label: "Recovery period", value: RECOVERY_LABEL[recovery], sub: `day ${days} since the drop` },
    { id: "files", label: "The files", value: fileValue, sub: fileSub, live: !dropped },
    { id: "undrop", label: "UNDROP", value: result === "ok" ? "worked" : result === "late" ? "too late" : "—", sub: result === "ok" ? `on day ${days}, inside the period` : result === "late" ? "after the recovery period" : "not tried yet" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: `● ${NAMES[which].full} is live` },
    { at: T0, line: `● DROP TABLE ${NAMES[which].full}` },
    { at: managed ? A[which] : undefined, line: files === "held" || !dropped ? "▲ Sign down: the files are held for the recovery period" : "✕ Sign down: the recovery period is over, purge pending" },
    { at: managed ? undefined : A[which], line: "▲ Sign down: the files stay, orphaned" },
    { at: undrop ? DAYS_AT(which) : undefined, line: `● ${days} days later: UNDROP TABLE` },
    { at: undrop && within ? UN_AT(which) : undefined, line: "✓ Table restored" },
    { at: undrop && !within ? UN_AT(which) : undefined, line: "✕ UNDROP fails: the recovery period is over" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Recovery",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "live", label: "Live", at: 0 },
      { id: "drop", label: "DROP", at: T0 },
      { id: "after", label: "After", at: A.managed },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "crate", "table-bay", "query-token"]), context: [] },
  realNames: REAL_NAMES[7],
};
