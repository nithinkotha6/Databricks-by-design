"use client";

import { useSweptView, usePassed } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { LakePanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { useLake } from "./store";
import { at, SHELL, STATIONS, YARD, type LotId } from "./world";

/* Step 1 · Setup — three ways to run a storage yard. */

const ST = STATIONS.overview;
const T = { warehouse: 500, lake: 1100, lakehouse: 1700, end: 2300 } as const;

const PROFILE: Record<LotId, { title: string; rows: Array<[string, string, string, boolean]> }> = {
  warehouse: {
    title: "SEALED WAREHOUSE",
    rows: [
      ["Storage", "Sealed inside", "Proprietary format", false],
      ["Engines", "The building's own", "One vendor engine", false],
      ["Reliable", "Yes, one owner", "ACID, vendor-run", true],
      ["Governed", "By the vendor", "Vendor controls", true],
    ],
  },
  lake: {
    title: "OPEN YARD",
    rows: [
      ["Storage", "Open files", "Parquet on ADLS", true],
      ["Engines", "Any engine", "Spark, SQL, Python", true],
      ["Reliable", "No guarantees", "No transactions", false],
      ["Governed", "By hand", "Folder permissions", false],
    ],
  },
  lakehouse: {
    title: "LAKEHOUSE",
    rows: [
      ["Storage", "Open files", "Parquet on ADLS", true],
      ["Engines", "Any engine", "Spark, SQL, Python", true],
      ["Reliable", "A ledger", "Delta transaction log", true],
      ["Governed", "A security office", "Unity Catalog", true],
    ],
  },
};

function ProfileCard({ lot }: { lot: LotId }) {
  const tech = useSweptView(180) === "technical";
  const p = PROFILE[lot];
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{p.title}</p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {p.rows.map(([label, factory, real, good]) => (
          <li key={label} className="flex items-baseline gap-2">
            <span className={good ? "text-success-text" : "text-warning-text"} aria-hidden>
              {good ? "✓" : "▲"}
            </span>
            <span className="w-16 type-overline text-text-secondary">{label}</span>
            <span className={tech ? "type-mono-s text-text-primary" : "type-label text-text-primary"}>{tech ? real : factory}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Scene() {
  const inspect = useLake((s) => s.inspect);
  const seen = usePassed([T.warehouse, T.lake, T.lakehouse]);
  const w = at("warehouse", 4, SHELL.v0, SHELL.h);
  const l = at("lake", (YARD.u0 + YARD.u1) / 2, YARD.v0);
  const h = at("lakehouse", (YARD.u0 + YARD.u1) / 2, YARD.v0);
  const items: PlateItem[] = [
    { id: "w", at: w, dx: -40, dy: -36, factory: ["SEALED WAREHOUSE"], technical: ["Data warehouse", "storage + engine, one product"] },
    { id: "l", at: l, dx: -50, dy: -30, factory: ["OPEN YARD"], technical: ["Data lake", "ADLS Gen2 · open files"] },
    { id: "h", at: h, dx: -60, dy: -30, factory: ["THE LAKEHOUSE YARD"], technical: ["Lakehouse", "files + Delta + Unity Catalog"] },
  ];
  const order = ["w", "l", "h"];
  return (
    <>
      <AnchoredPlates station={ST} items={items} show={(p) => order.indexOf(p.id) < seen} />
      <Screen>
        <Callout rect={[48, 176, 308, 330]} show={inspect !== null}>
          {inspect && <ProfileCard lot={inspect} />}
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const inspect = useLake((s) => s.inspect);
  const set = useLake((s) => s.set);
  const pick = (lot: LotId) => set({ inspect: lot });
  const showMe = () => {
    (["warehouse", "lake", "lakehouse"] as LotId[]).forEach((lot, i) => window.setTimeout(() => pick(lot), i * 1500));
  };
  return (
    <>
      <MiniOverlay label="Blueprints" value="3" />
      <ControlsOverlay>
        <ControlSegmented<LotId>
          label="Inspect"
          value={inspect as LotId}
          onChange={pick}
          options={[
            { value: "warehouse", label: "Warehouse" },
            { value: "lake", label: "Lake" },
            { value: "lakehouse", label: "Lakehouse" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const inspect = useLake((s) => s.inspect);
  const facts: Fact[] = [
    { id: "bp", label: "Blueprints", value: 3, sub: "warehouse · lake · lakehouse" },
    { id: "inspect", label: "Inspecting", value: inspect ? PROFILE[inspect].title : "None yet", sub: "pick one in the control panel" },
    { id: "files", label: "Open file formats", value: "2 of 3", sub: "the warehouse seals its data" },
    { id: "guard", label: "Reliable and governed", value: "2 of 3", sub: "the lake has neither" },
  ];
  return <LakePanel n={1} facts={facts} times={[T.warehouse, T.lake, T.lakehouse]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Blueprints",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "warehouse", label: "Warehouse", at: T.warehouse },
      { id: "lake", label: "Lake", at: T.lake },
      { id: "lakehouse", label: "Lakehouse", at: T.lakehouse },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "storage-yard", "crate", "ledger", "security-office", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[1],
};
