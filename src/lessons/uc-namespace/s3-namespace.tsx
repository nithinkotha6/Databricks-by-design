"use client";

import { useTechnical } from "@/sim/context";
import { project } from "@/sim/iso";
import { World, Screen } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, parseLog, silhouette, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BUILDINGS, catalogOf, DIRECTORY_BOARD, INK, usePassedEach } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { DirectoryTree, PickTargets, type PickTarget } from "./parts";
import { useUc } from "./store";
import { BOARD_C, OWN_CATALOGS, pointOfName, roomAt, roomPoly, ST2 as ST, stripPoly } from "./world";

/* Step 3 · Mechanism: the learner resolves `contoso.silver.orders` building by building, floor by floor, room by room. */

const T = { board: 600, end: 2400 } as const;
const TARGET = ["contoso", "silver", "orders"] as const;
const LEVEL = ["catalog", "schema", "object"] as const;
const ASK = ["Pick the building", "Pick the floor", "Pick the room"] as const;
const SCHEMAS = catalogOf("contoso")?.schemas ?? [];
const OBJECTS = SCHEMAS[1]?.objects ?? [];

/** The options at a level: the two catalogs, contoso's four schemas, silver's three tables. */
const optionsAt = (level: number): string[] => (level === 0 ? OWN_CATALOGS.map(String) : level === 1 ? SCHEMAS.map((s) => s.name) : OBJECTS.map((o) => o.name));

/** Where a pick sits on the map (for the plate that answers a wrong one). */
const pointOf = (level: number, value: string) => pointOfName([...TARGET.slice(0, level), value]) ?? [0, 0, 0];

function pick(level: number, value: string) {
  const s = useUc.getState();
  if (s.walk.length !== level) return;
  if (value === TARGET[level]) s.set({ walk: [...s.walk, value], wrong: null });
  else s.set({ wrong: value });
}

/** The other kinds of room as a card with leaders to one example room each (one card instead of four plates crossing the building). */
const KINDS: Array<{ factory: string; says: string; real: string; full: string; at: [number, number, number] }> = [
  { factory: "VIEW FRAME", says: "a saved query", real: "view", full: "contoso.gold.v_revenue_daily", at: roomAt("contoso", 2, 2) },
  { factory: "VOLUME LOCKER", says: "files that are not tables", real: "volume", full: "contoso.bronze.landing", at: roomAt("contoso", 0, 2) },
  { factory: "FUNCTION CABINET", says: "reusable logic", real: "function", full: "contoso.hr.region_filter", at: roomAt("contoso", 3, 1) },
  { factory: "MODEL CASE", says: "a registered AI model", real: "registered model", full: "contoso.gold.revenue_forecast", at: roomAt("contoso", 2, 3) },
];

function KindsCard() {
  const technical = useTechnical();
  const x0 = 612;
  const y0 = 172;
  const w = 290;
  const rowH = 32;
  return (
    <g pointerEvents="none" role="img" aria-label="The other kinds of room: view, volume, function and model">
      {KINDS.map((k, i) => {
        const [x, y] = project(ST, k.at[0], k.at[1], k.at[2] + 0.35);
        const cy = y0 + 28 + i * rowH + rowH / 2 - 4;
        return (
          <g key={k.full}>
            <polyline points={`${x},${y} ${x0 - 14},${cy} ${x0},${cy}`} fill="none" stroke="var(--gov-base)" strokeWidth={1} opacity={0.7} />
            <circle cx={x} cy={y} r={3} fill="var(--gov-base)" />
          </g>
        );
      })}
      <rect x={x0} y={y0} width={w} height={28 + KINDS.length * rowH + 4} rx={6} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} />
      <text x={x0 + 10} y={y0 + 17} className="font-mono" fontSize={10} fontWeight={700} fill="var(--gov-tint-text)">
        {technical ? "OTHER SECURABLE OBJECTS" : "OTHER KINDS OF ROOM"}
      </text>
      {KINDS.map((k, i) => (
        <g key={k.full} transform={`translate(${x0 + 10} ${y0 + 28 + i * rowH})`}>
          <text x={0} y={11} fontSize={11} fontWeight={700} className={technical ? "font-mono" : undefined} fill={INK}>
            {technical ? k.real : k.factory}
          </text>
          <text x={0} y={24} fontSize={10} className="font-mono" fill={INK} opacity={0.75}>
            {technical ? k.full : k.says}
          </text>
        </g>
      ))}
    </g>
  );
}

function Scene() {
  const walk = useUc((s) => s.walk);
  const wrong = useUc((s) => s.wrong);
  const [board] = usePassedEach([T.board]);
  const level = walk.length;
  const done = level === 3;
  const targets: PickTarget[] =
    level === 0
      ? OWN_CATALOGS.map((c) => ({ id: c, pick: c, label: `the building ${c}`, shape: { kind: "rect", rect: silhouette(ST, BUILDINGS[c]) } }))
      : level === 1
        ? SCHEMAS.map((s, i) => ({ id: s.name, pick: s.name, label: `the floor ${s.name}`, shape: { kind: "poly", points: stripPoly(ST, "contoso", i) } }))
        : level === 2
          ? OBJECTS.map((o, k) => ({ id: o.name, pick: o.name, label: `the room ${o.name}`, shape: { kind: "poly", points: roomPoly(ST, "contoso", 1, k) } }))
          : [];
  const items: PlateItem[] = [
    { id: "board", at: [BOARD_C, DIRECTORY_BOARD.r1 + 0.5, 0], dx: -60, dy: 62, factory: ["THE DIRECTORY", "BUILDING → FLOOR → ROOM"], technical: ["Metastore", "catalog → schema → object"] },
    ...(wrong && !done
      ? [
          {
            id: "wrong",
            at: pointOf(level, wrong),
            dx: 24,
            dy: -30,
            ring: "var(--danger-text)",
            factory: [`NOT ${wrong.toUpperCase()}`, `THE NAME SAYS ${TARGET[level].toUpperCase()}`],
            technical: [wrong, `the ${LEVEL[level]} in the name is ${TARGET[level]}`],
          },
        ]
      : []),
  ];
  return (
    <>
      <World>
        <DirectoryTree catalogs={OWN_CATALOGS} path={walk} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "board" ? board && !done : true)} />
      <Screen>
        <PickTargets targets={targets} onPick={(v) => pick(level, v)} />
        {done && <KindsCard />}
      </Screen>
    </>
  );
}

function Overlays() {
  const walk = useUc((s) => s.walk);
  const set = useUc((s) => s.set);
  const schedule = useSchedule();
  const level = Math.min(walk.length, 2);
  const showMe = () => {
    set({ walk: [], wrong: null });
    TARGET.forEach((v, i) => schedule(() => pick(i, v), 500 + i * 1100));
  };
  const name = TARGET.map((t, i) => (i < walk.length ? t : "?")).join(".");
  return (
    <>
      <MiniOverlay label="Resolving" value={name} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label={walk.length === 3 ? "Resolved" : ASK[level]}
          value={walk[level] ?? ""}
          onChange={(v) => pick(level, v)}
          options={optionsAt(level).map((o) => ({ value: o, label: o }))}
        />
        <ControlButton onClick={() => set({ walk: [], wrong: null })}>Start over</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const walk = useUc((s) => s.walk);
  const wrong = useUc((s) => s.wrong);
  const level = walk.length;
  const facts: Fact[] = [
    { id: "name", label: "Name so far", value: TARGET.map((t, i) => (i < level ? t : "?")).join("."), sub: "catalog.schema.object" },
    { id: "next", label: "Next pick", value: level === 3 ? "Done" : ["Building", "Floor", "Room"][level], sub: level === 3 ? "the room is on the map" : ["a catalog", "a schema", "an object"][level] },
    { id: "kinds", label: "Kinds of room", value: 5, sub: "table, view, volume, function, model" },
    { id: "path", label: "Three levels", value: `${level} of 3`, sub: "resolved on the map" },
  ];
  const log = [
    { id: "s3-0", ...parseLog("● Building, floor, room: catalog, schema, object") },
    ...walk.map((part, i) => ({ id: `s3-p${i}`, ...parseLog(`✓ The ${LEVEL[i]} is ${part}`) })),
    ...(wrong && level < 3 ? [{ id: "s3-w", ...parseLog(`▲ ${wrong} is not the ${LEVEL[level]} in the name`) }] : []),
    ...(level === 3 ? [{ id: "s3-d", ...parseLog("✓ contoso.silver.orders resolved") }] : []),
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Namespace",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "directory", label: "The directory", at: 0 },
      { id: "walk", label: "Walk the name", at: T.board },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["catalog-building", "schema-floor", "table-bay", "view-frame", "volume-locker", "function-cabinet", "model-case"]), context: [] },
  realNames: REAL_NAMES[3],
};
