"use client";

import { useSweptView, usePassed, useSim } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { GoldProducts, ReportBoard, Ride, type BarState, type Stop } from "./parts";
import { MedPanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { fmt, GOLD_ROWS, SILVER_ROWS, TABLES } from "./model";
import { useMedallion, type ProductId } from "./store";
import { BELT_R, CRATE, DAYS, REPORT, slotCenter, STATIONS } from "./world";

/* Step 4 · Gold: business-shaped aggregates and dimensional models. */

const ST = STATIONS.gold;
const T = { carry: 500, agg: 1500, aggEnd: 2300, star: 3800, views: 4800, report: 5200, end: 6200 } as const;
const BAR_AT = Array.from({ length: DAYS }, (_, k) => T.aggEnd + k * 120);
const BARS_DONE = BAR_AT[DAYS - 1];

const [FROM_C, FROM_R] = slotCenter("silver", DAYS - 1);
const CARRY: Stop[] = [
  { at: T.carry, c: FROM_C, r: FROM_R },
  { at: T.carry + 250, c: 19.8, r: FROM_R },
  { at: 1000, c: 19.8, r: BELT_R, h: 0.1 },
  { at: T.agg, c: 22.6, r: BELT_R, h: 0.1 },
  { at: T.aggEnd, c: 22.6, r: BELT_R, h: 0.1 },
];

type Layout = ProductId;

interface Product {
  title: string;
  say: string;
  lines: string[];
}
const PRODUCTS: Record<ProductId, Product> = {
  revenue: {
    title: "Product 1 · Revenue by day",
    say: "One row per day and region: the totals a dashboard needs.",
    lines: [`${TABLES.gold}`, "order_date · region · revenue_usd", `${GOLD_ROWS} rows: 10 days × 5 regions`],
  },
  star: {
    title: "Product 2 · Star schema",
    say: "A fact table of orders with small dimension tables around it: customers and dates.",
    lines: ["fact_orders · the events", "dim_customer · who", "dim_date · when"],
  },
};
const CODE: Record<ProductId, string[]> = {
  revenue: ["SELECT order_date, region,", "  sum(amount) AS revenue_usd", `FROM ${TABLES.silver}`, "GROUP BY order_date, region"],
  star: ["fact_orders(order_id, customer_key,", "  date_key, amount)", "dim_customer(customer_key, name, region)", "dim_date(date_key, day, week, month)"],
};

function ProductCard({ product }: { product: ProductId }) {
  const tech = useSweptView(180) === "technical";
  const p = PRODUCTS[product];
  return (
    <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
      <p className="type-overline text-text-secondary">{p.title}</p>
      {tech ? (
        <pre className="mt-1.5 type-mono-xs whitespace-pre-wrap text-text-primary">{CODE[product].join("\n")}</pre>
      ) : (
        <>
          <p className="mt-1.5 type-body text-text-primary">{p.say}</p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {p.lines.map((l) => (
              <li key={l} className="type-mono-xs text-text-primary">
                {l}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-2 type-mono-xs text-text-secondary">illustrative names and sizes</p>
    </div>
  );
}

function useBuilt() {
  const bars = usePassed(BAR_AT);
  const star = usePassed([T.star]) > 0;
  const views = usePassed([T.views]) > 0;
  const report = usePassed([T.report]) > 0;
  return { bars, star, views, report };
}

function Scene() {
  const product = useMedallion((s) => s.product);
  const { bars, star, views, report } = useBuilt();
  const states: BarState[] = Array.from({ length: DAYS }, (_, i) => ({ shown: i < bars, bad: false }));
  const items: PlateItem[] = [{ id: "agg", at: [22.6, 3, 1], dx: -50, dy: -34, factory: ["AGGREGATE"], technical: ["group by day and region", "sum(amount)"] }];
  if (bars > 0) items.push({ id: "rev", at: [23.5, 6.3, 0.5], dx: -90, dy: 46, factory: ["REVENUE BY DAY"], technical: [TABLES.gold, `${GOLD_ROWS} rows (illustrative)`] });
  if (star) items.push({ id: "star", at: [26.5, 6.1, 1.1], dx: 10, dy: 86, factory: ["STAR SCHEMA"], technical: ["fact + dimension tables", "illustrative names"] });
  if (views) items.push({ id: "views", at: [30.7, 4.4, 0.1], dx: -20, dy: -60, factory: ["VIEWS"], technical: ["views over gold", "saved queries, no data"] });
  if (report) items.push({ id: "bi", at: [REPORT.c, REPORT.r, 2], dx: -30, dy: -80, factory: ["POWER BI"], technical: ["Power BI report", "reads the views"] });
  return (
    <>
      <World>
        <GoldProducts bars={states} star={star} focus={bars >= DAYS ? product : null} />
        <Ride stops={CARRY} hideAfter>
          <Crate c={-CRATE / 2} r={-CRATE / 2} layer="silver" size={CRATE} />
        </Ride>
        <ReportBoard c={REPORT.c} r={REPORT.r} state={report ? "ok" : "idle"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 176, 330, 340]} show={bars >= DAYS}>
          <ProductCard product={product} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const product = useMedallion((s) => s.product);
  const set = useMedallion((s) => s.set);
  const { bars } = useBuilt();
  const schedule = useSchedule();
  const showMe = () => {
    set({ product: "star" });
    schedule(() => set({ product: "revenue" }), 1800);
  };
  return (
    <>
      <MiniOverlay label="Revenue rows" value={bars >= DAYS ? `${GOLD_ROWS} rows` : "building"} />
      <ControlsOverlay>
        <ControlSegmented<Layout>
          label="Gold product"
          value={product}
          onChange={(v) => set({ product: v })}
          options={[
            { value: "revenue", label: "Revenue" },
            { value: "star", label: "Star schema" },
          ]}
        />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { bars, star, report } = useBuilt();
  const facts: Fact[] = [
    { id: "in", label: "Silver rows summed", value: fmt(DAYS * SILVER_ROWS), sub: "10 days · illustrative" },
    { id: "rev", label: "Revenue rows", value: bars >= DAYS ? GOLD_ROWS : "—", sub: "10 days × 5 regions", live: bars < DAYS },
    { id: "star", label: "Star schema tables", value: star ? 3 : "—", sub: "one fact, two dimensions" },
    { id: "bi", label: "The dashboard reads", value: report ? "Views over gold" : "—", sub: "never silver or bronze" },
  ];
  return <MedPanel n={4} facts={facts} times={[T.carry, BARS_DONE, T.star + 400, T.report]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Gold",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "carry", label: "Carry", at: T.carry },
      { id: "build", label: "Aggregate", at: T.aggEnd },
      { id: "star", label: "Star", at: T.star },
      { id: "serve", label: "Serve", at: T.views },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "view-frame", "report-screen", "crate"]), context: [] },
  realNames: REAL_NAMES[4],
};
