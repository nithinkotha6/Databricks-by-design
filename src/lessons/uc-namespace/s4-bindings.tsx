"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, OFFICES, QueryToken, usePassedEach, WORKSPACES, type CatalogName, type WorkspaceId } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { HazardMark } from "./parts";
import { useUc } from "./store";
import { doorStop, frontOf, officeMid, OWN_CATALOGS, reaches, ST4 as ST, toCatalog } from "./world";

/* Step 4 · Mechanism: the office you look from asks each catalog; a binding that leaves the office out turns it away. */

const T = { a0: 1000, a1: 2600, b0: 3200, b1: 4800, end: 6200 } as const;
type Mode = "open" | "bound";

function Scene() {
  const from = useUc((s) => s.from);
  const prodOpen = useUc((s) => s.prodOpen);
  const devOpen = useUc((s) => s.devOpen);
  const [a, b] = usePassedEach([T.a1, T.b1]);
  const open = (c: CatalogName) => (c === "contoso" ? prodOpen : devOpen);
  const ws = WORKSPACES[from];
  const times: Array<[number, number]> = [[T.a0, T.a1], [T.b0, T.b1]];
  const arrived = [a, b];
  const catalog = (c: CatalogName, i: number) => {
    const ok = reaches(from, c, open(c));
    return { c, i, ok, path: toCatalog(from, c, ok ? 1 : 0.5) };
  };
  const rows = OWN_CATALOGS.map(catalog);
  const items: PlateItem[] = [
    { id: "office", at: [officeMid(from), OFFICES[from].r1, 0.3], dx: -50, dy: 74, factory: [`LOOKING FROM THE ${from.toUpperCase()} OFFICE`], technical: [ws.name, "the workspace you ask from"] },
    ...rows.map(({ c, i, ok }): PlateItem => {
      const [bc, br] = frontOf(c);
      const mode = open(c) ? "open to every workspace" : `bound to ${ws.name}`;
      return {
        id: `cat${i}`,
        at: [bc, br, 0.4],
        dx: i === 0 ? -150 : 16,
        dy: i === 0 ? 8 : 46,
        ring: ok ? "var(--success-text)" : "var(--danger-text)",
        factory: ok ? [`${c.toUpperCase()} · OPEN`] : [`${c.toUpperCase()} · SHUT`, "EVEN WITH SELECT"],
        technical: ok ? [c, mode] : [c, "not bound: denied even with SELECT"],
      };
    }),
  ];
  return (
    <>
      <World>
        {rows.map(({ c, i, path }) => (
          <Mover key={c} path={path} t0={times[i][0]} t1={times[i][1]}>
            <QueryToken />
          </Mover>
        ))}
        {rows.map(({ c, i, ok }) => {
          const [dc, dr] = doorStop(from, c);
          return !ok && arrived[i] ? <HazardMark key={c} at={[dc, dr]} /> : null;
        })}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "office" ? true : arrived[Number(p.id.slice(3))])} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const from = useUc((s) => s.from);
  const prodOpen = useUc((s) => s.prodOpen);
  const devOpen = useUc((s) => s.devOpen);
  const set = useUc((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    player.reset();
    set(patch);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Looking from" value={WORKSPACES[from].name} />
      <ControlsOverlay>
        <ControlSegmented<WorkspaceId>
          label="Look from"
          value={from}
          onChange={(v) => restart({ from: v })}
          options={[
            { value: "prod", label: "Prod office" },
            { value: "dev", label: "Dev office" },
          ]}
        />
        <ControlSegmented<Mode>
          label="contoso is"
          value={prodOpen ? "open" : "bound"}
          onChange={(v) => restart({ prodOpen: v === "open" })}
          options={[
            { value: "open", label: "Open" },
            { value: "bound", label: "Bound: prod" },
          ]}
        />
        <ControlSegmented<Mode>
          label="contoso_dev is"
          value={devOpen ? "open" : "bound"}
          onChange={(v) => restart({ devOpen: v === "open" })}
          options={[
            { value: "open", label: "Open" },
            { value: "bound", label: "Bound: dev" },
          ]}
        />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const from = useUc((s) => s.from);
  const prodOpen = useUc((s) => s.prodOpen);
  const devOpen = useUc((s) => s.devOpen);
  const [a, b] = usePassedEach([T.a1, T.b1]);
  const open = (c: CatalogName) => (c === "contoso" ? prodOpen : devOpen);
  const state = (c: CatalogName, done: boolean) => (!done ? "Not asked yet" : reaches(from, c, open(c)) ? "Door opens" : "Turned away");
  const facts: Fact[] = [
    { id: "from", label: "Looking from", value: WORKSPACES[from].name, sub: `the ${from} office` },
    { id: "contoso", label: "contoso", value: state("contoso", a), sub: prodOpen ? "open to every workspace" : "bound to prod" },
    { id: "dev", label: "contoso_dev", value: state("contoso_dev", b), sub: devOpen ? "open to every workspace" : "bound to dev" },
    { id: "default", label: "Default", value: "Open to all", sub: "until a binding says otherwise" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: `● Looking from the ${from} office` },
    { at: T.a1, line: reaches(from, "contoso", prodOpen) ? "✓ contoso: the door opens" : "▲ contoso: turned away, even with SELECT" },
    { at: T.b1, line: reaches(from, "contoso_dev", devOpen) ? "✓ contoso_dev: the door opens" : "▲ contoso_dev: turned away, even with SELECT" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Bindings",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "office", label: "This office", at: 0 },
      { id: "first", label: "contoso", at: T.a0 },
      { id: "second", label: "contoso_dev", at: T.b0 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workspace-office", "catalog-building", "query-token"]), context: [] },
  realNames: REAL_NAMES[4],
};
