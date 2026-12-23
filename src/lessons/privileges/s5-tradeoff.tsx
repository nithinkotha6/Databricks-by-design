"use client";

import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { GrantBadge, UserPuck, USERS } from "../security-office";
import {
  ANALYSTS,
  BOARD_STATION,
  designOf,
  DOORS,
  FIN_AT,
  floodSpecs,
  fmtN,
  grant,
  GROUP,
  LEVEL_ON,
  OTHER_TABLES,
  roomBadgeAt,
  roomOf,
  TABLE_STOPS,
  type Level,
  type To,
} from "./model";
import { Flood, FinanceGroup } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 5 · Trade-off: no DENY, so design grants from the top down. Grant rows are modelled; the table counts are illustrative. */

const ST = BOARD_STATION;
const T = { design: 400, end: 1200 } as const;
const SILVER_TABLES = ["contoso.silver.orders", "contoso.silver.customers", "contoso.silver.shipments"];
const MAX_ROWS = ANALYSTS * (TABLE_STOPS[TABLE_STOPS.length - 1] + 2);
const HR_EMPLOYEES = roomOf("contoso.hr.employees");
const PEOPLE = USERS.filter((u) => u.groups.includes(GROUP));

function useDesign() {
  const to = usePriv((s) => s.to);
  const at = usePriv((s) => s.at);
  const stop = usePriv((s) => s.stop);
  const needed = TABLE_STOPS[stop];
  return { to, at, stop, needed, design: designOf(to, at, needed) };
}

/** What the design writes on the drawn building: one badge per silver table, one on the schema, or one on the catalog. */
const grantsOf = (at: Level) => [...DOORS, ...(at === "table" ? SILVER_TABLES.map((t) => grant("SELECT", t)) : [grant("SELECT", LEVEL_ON[at])])];

function Meter({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 type-overline text-text-secondary">{label}</span>
      <span className="h-2.5 flex-1 rounded-full bg-surface-sunk">
        <span className={`block h-full rounded-full transition-[width] duration-300 ${tone}`} style={{ width: `${Math.max(1.5, Math.min(100, (value / max) * 100))}%` }} />
      </span>
      <span className="w-14 text-right type-mono-s text-text-primary">{fmtN(value)}</span>
    </div>
  );
}

function Scene() {
  const { to, at, design } = useDesign();
  const specs = floodSpecs(grantsOf(at));
  const [hc, hr, hh] = roomBadgeAt(HR_EMPLOYEES);
  const items: PlateItem[] = [
    to === "group"
      ? { id: "who", at: [FIN_AT[0], FIN_AT[1], 0.9], dx: -50, dy: -46, factory: ["ONE GROUP", "3 rows"], technical: [`Group ${GROUP}`, "3 grant rows"] }
      : { id: "who", at: [FIN_AT[0], FIN_AT[1], 0.6], dx: -50, dy: -46, factory: [`${ANALYSTS} PEOPLE`], technical: [`${ANALYSTS} users, each granted`, "(illustrative)"] },
    ...(at === "catalog" ? [{ id: "hr", at: [hc, hr, hh + 0.3] as const, dx: -120, dy: -52, ring: "var(--warning-text)", factory: ["ALSO REACHES HR"], technical: ["Also reaches", "contoso.hr.employees"] }] : []),
  ];
  return (
    <>
      <World>
        {to === "group" ? (
          <FinanceGroup badges={[{ privilege: "SELECT", on: LEVEL_ON[at] }]} />
        ) : (
          <>
            {[0, 1, 2].map((i) => (
              <UserPuck key={i} c={FIN_AT[0]} r={FIN_AT[1] + (i - 1) * 1.8} initials={PEOPLE[i]?.initials ?? "+12"} name={PEOPLE[i]?.name} email={PEOPLE[i]?.email} hover={PEOPLE[i] ? undefined : { factory: `${ANALYSTS - 2} MORE PEOPLE`, real: "More members of finance-analysts (illustrative)" }} />
            ))}
            <GrantBadge c={FIN_AT[0] + 1.0} r={FIN_AT[1]} h={0.1} privilege="SELECT" on={LEVEL_ON[at]} />
          </>
        )}
        <Flood specs={specs} run={at === "table" ? 0 : at === "schema" ? 1 : 2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[48, 168, 310, 292]}>
          <div className="h-full rounded-3 border border-plate-border bg-surface-raised p-3 shadow-e2">
            <p className="type-overline text-text-secondary">GRANT ROWS · MODELLED</p>
            <div className="mt-2 flex flex-col gap-1.5">
              <Meter label="Rows" value={design.rows} max={MAX_ROWS} tone="bg-navy-700" />
              <Meter label="Reach" value={design.reach} max={TABLE_STOPS[TABLE_STOPS.length - 1] + OTHER_TABLES} tone={design.extra > 0 ? "bg-warning-fill" : "bg-lava-500"} />
            </div>
            <p className="mt-2 type-mono-xs text-text-secondary">Illustrative scale: the building draws 9 tables.</p>
          </div>
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { to, at, stop, design } = useDesign();
  const set = usePriv((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ to: "people", at: "table", stop: 6 });
    schedule(() => set({ to: "group" }), 1600);
    schedule(() => set({ at: "catalog" }), 3200);
    schedule(() => set({ at: "schema" }), 4800);
  };
  return (
    <>
      <MiniOverlay label="Grant rows (modelled)" value={fmtN(design.rows)} />
      <ControlsOverlay>
        <ControlSegmented<To>
          label="Granted to"
          value={to}
          onChange={(v) => set({ to: v })}
          options={[
            { value: "people", label: "Each person" },
            { value: "group", label: "A group" },
          ]}
        />
        <ControlSegmented<Level>
          label="Granted on"
          value={at}
          onChange={(v) => set({ at: v })}
          options={[
            { value: "table", label: "Tables" },
            { value: "schema", label: "Schema" },
            { value: "catalog", label: "Catalog" },
          ]}
        />
        <Slider label="Tables needed" value={stop} min={0} max={TABLE_STOPS.length - 1} onChange={(v) => set({ stop: v })} format={(v) => `${TABLE_STOPS[v]} tables`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { to, at, needed, design } = useDesign();
  const perPrincipal = at === "table" ? needed + 2 : 3;
  const facts: Fact[] = [
    { id: "rows", label: "Grant rows (modelled)", value: fmtN(design.rows), sub: `${design.principals} ${design.principals === 1 ? "principal" : "principals"} × ${perPrincipal} rows`, better: "lower" },
    { id: "reach", label: "Tables readable", value: fmtN(design.reach), sub: `${fmtN(needed)} needed (illustrative)` },
    { id: "extra", label: "Tables reached by accident", value: design.extra, sub: design.extra > 0 ? "includes contoso.hr.employees" : "none: the grant stops at the need", better: "lower" },
    { id: "joins", label: "Rows to add when someone joins", value: to === "people" ? perPrincipal : 0, sub: to === "people" ? "their own set of grants" : "they join the group instead", better: "lower" },
  ];
  const extra = [
    learnerEvent("rows", "info", `${to === "people" ? "Each person" : "One group"}, granted on ${at === "table" ? "each table" : at === "schema" ? "the schema" : "the catalog"}: ${fmtN(design.rows)} grant rows (modelled)`),
    ...(design.extra > 0 ? [learnerEvent("reach", "warning", `The catalog grant also reaches ${design.extra} other tables, including contoso.hr.employees`)] : []),
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[T.design]} extra={extra} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Design",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "design", label: "Design", at: T.design },
      { id: "compare", label: "Compare", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["grant-badge", "group-stack", "id-card", "schema-floor", "catalog-building"]), context: [] },
  realNames: REAL_NAMES[5],
};
