"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, QueryToken, usePassedEach } from "../security-office";
import { CATALOG_BINDINGS, CATALOG_F, ENV_IDS, ENVIRONMENTS, HALL_F, type EnvCatalog, type EnvId } from "../campus-blueprint";
import { catalogOf, catMid, ENV_LABEL, ENV_NAME, hallMid, LANE_ASK, openPath, reaches, ST_HALLS as ST } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HazardMark } from "./parts";
import { useEnv } from "./store";

/* Step 3 · Mechanism: a catalog per environment; a binding shuts a catalog to every hall but its own. */

const T = { a0: 1000, a1: 2600, b0: 3000, b1: 4600, c0: 5000, c1: 6600, end: 7800 } as const;
const LEGS: ReadonlyArray<readonly [number, number]> = [[T.a0, T.a1], [T.b0, T.b1], [T.c0, T.c1]];
type Mode = "open" | "bound";

const CATALOGS: readonly EnvCatalog[] = ENV_IDS.map(catalogOf);

function Scene() {
  const from = useEnv((s) => s.from);
  const bound = useEnv((s) => s.bound);
  const arrived = usePassedEach(LEGS.map((l) => l[1]));
  const rows = CATALOGS.map((c, i) => {
    const ok = reaches(from, c, bound);
    return { c, i, ok, path: openPath(from, c, ok) };
  });
  const items: PlateItem[] = [
    { id: "from", at: [hallMid(from), HALL_F[from].r1, 0.3], dx: -50, dy: 78, factory: [`LOOKING FROM THE ${ENV_LABEL[from]} HALL`], technical: [ENVIRONMENTS[from].workspace, "the workspace you ask from"] },
    ...rows.map(({ c, i, ok }): PlateItem => {
      const home = ENV_IDS[i];
      return {
        id: `cat${i}`,
        at: [catMid(home), CATALOG_F[home].r1, 0.4],
        dx: -66,
        dy: -34,
        ring: ok ? "var(--success-text)" : "var(--danger-text)",
        factory: ok ? [`${c.toUpperCase()} · OPEN`] : [`${c.toUpperCase()} · SHUT`, "EVEN WITH SELECT"],
        technical: ok ? [c, bound ? `bound to ${CATALOG_BINDINGS[c].join(", ")}` : "open to every workspace"] : [c, "not bound here: denied even with SELECT"],
      };
    }),
  ];
  return (
    <>
      <World>
        {rows.map(({ c, i, path }) => (
          <Mover key={c} path={path} t0={LEGS[i][0]} t1={LEGS[i][1]}>
            <QueryToken />
          </Mover>
        ))}
        {rows.map(({ c, i, ok }) => (!ok && arrived[i] ? <HazardMark key={c} at={[catMid(ENV_IDS[i]), LANE_ASK - 0.7]} wide={26} h={0.3} /> : null))}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "from" ? true : arrived[Number(p.id.slice(3))])} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const from = useEnv((s) => s.from);
  const bound = useEnv((s) => s.bound);
  const set = useEnv((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  const reachable = CATALOGS.filter((c) => reaches(from, c, bound)).length;
  return (
    <>
      <MiniOverlay label="Catalogs that open" value={`${reachable} of ${CATALOGS.length}`} />
      <ControlsOverlay>
        <ControlSegmented<EnvId>
          label="Look from"
          value={from}
          onChange={(v) => restart({ from: v })}
          options={[
            { value: "dev", label: "Dev" },
            { value: "test", label: "Test" },
            { value: "prod", label: "Prod" },
          ]}
        />
        <ControlSegmented<Mode>
          label="Catalogs are"
          value={bound ? "bound" : "open"}
          onChange={(v) => restart({ bound: v === "bound" })}
          options={[
            { value: "open", label: "Open (default)" },
            { value: "bound", label: "Bound to hall" },
          ]}
        />
        <ShowMeLink onClick={() => restart({ from: "dev", bound: true })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const from = useEnv((s) => s.from);
  const bound = useEnv((s) => s.bound);
  const arrived = usePassedEach(LEGS.map((l) => l[1]));
  const state = (c: EnvCatalog, done: boolean) => (!done ? "Not asked yet" : reaches(from, c, bound) ? "Door opens" : "Turned away");
  const facts: Fact[] = [
    { id: "from", label: "Looking from", value: ENV_NAME[from], sub: ENVIRONMENTS[from].workspace },
    ...CATALOGS.map((c, i): Fact => ({ id: c, label: c, value: state(c, arrived[i]), sub: bound ? `bound to ${CATALOG_BINDINGS[c].join(", ")}` : "open to every workspace" })),
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● Looking from the ${from} hall` },
    ...CATALOGS.map((c, i) => ({ at: LEGS[i][1], line: reaches(from, c, bound) ? `✓ ${c}: the door opens` : `▲ ${c}: turned away, even with SELECT` })),
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Catalogs",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "first", label: "contoso_dev", at: T.a0 },
      { id: "second", label: "contoso_test", at: T.b0 },
      { id: "third", label: "contoso", at: T.c0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "catalog-building", "query-token"]), context: [] },
  realNames: REAL_NAMES[3],
};
