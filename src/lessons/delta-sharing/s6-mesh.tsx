"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { WorldLine } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useSchedule } from "../ledger-room/hooks";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DOMAIN_F, DOMAIN_IDS, DOMAINS, PickupTicket, PickupWindow, domainFlagAt, domainWindowAt, usePassedEach, type DomainId } from "../campus-blueprint";
import { GrantBadge } from "../security-office";
import { PANELS, REAL_NAMES } from "./panels";
import { RecipientTruck, type Key } from "./parts";
import { DOMAIN_OPTIONS, productOf, PUBLISH_AT, READER_OPTIONS, ST, T6, type Reader } from "./model";
import { useShare } from "./store";

/* Step 6 · Mechanism: each domain owns a catalog and publishes a data product. Readers in the same metastore use a grant; readers outside use the share. All names are illustrative. */

const STN = ST.mesh;
const centre = (d: DomainId): [number, number] => [(DOMAIN_F[d].c0 + DOMAIN_F[d].c1) / 2, (DOMAIN_F[d].r0 + DOMAIN_F[d].r1) / 2];

/** The dashed thread from a domain's window to a reader domain's door (the kit's mesh link). */
function Thread({ from, to }: { from: DomainId; to: DomainId }) {
  const a = domainWindowAt(from);
  const b = DOMAIN_F[to];
  return <WorldLine points={[[a[0] + 0.3, a[1]], [a[0] + 0.3, DOMAIN_F[from].r1 + 0.9], [(b.c0 + b.c1) / 2, DOMAIN_F[from].r1 + 0.9], [(b.c0 + b.c1) / 2, b.r1]]} stroke="var(--gov-thread)" width={1.5} dash="5 3" opacity={0.85} />;
}

function useRun() {
  const reader = useShare((s) => s.reader);
  const domain = useShare((s) => s.domain);
  return { reader, domain, dom: DOMAINS[domain], product: productOf(domain) };
}

function Scene() {
  const { reader, domain, dom, product } = useRun();
  const [sales, finance, supply, linked] = usePassedEach([T6.sales, T6.finance, T6.supply, T6.links]);
  const published: Record<DomainId, boolean> = { sales, finance, "supply-chain": supply };
  const [wc, wr] = domainWindowAt(domain);
  const truckKeys: Key[] = [[T6.links, wc + 5, wr + 2.6, 0.05], [T6.links + 800, wc + 2.4, wr, 0.05]];
  const flag = domainFlagAt(domain);
  const items: PlateItem[] = [
    ...(published[domain]
      ? [{ id: "product", at: [flag[0], flag[1], flag[2] + 1.8] as const, dx: 26, dy: -30, factory: [`${dom.name.toUpperCase()} · ${product.name.toUpperCase()}`, "A DATA PRODUCT"], technical: [`catalog ${dom.catalog}`, `share ${product.share}`] } satisfies PlateItem]
      : []),
    ...(linked && reader === "inside"
      ? product.consumers.map((to, i) => ({ id: `reader-${to}`, at: [centre(to)[0], DOMAIN_F[to].r1 + 0.6, 0.6] as const, dx: -30, dy: 52 + i * 4, ring: "var(--success-text)", factory: ["READS WITH A GRANT"], technical: [`SELECT on ${dom.catalog}`, "same metastore"] }) satisfies PlateItem)
      : []),
    ...(linked && reader === "outside"
      ? [{ id: "outside", at: [wc + 2.4, wr, 1.6] as const, dx: 24, dy: -40, ring: "var(--success-text)", factory: ["READS THROUGH THE SHARE"], technical: ["Delta Sharing", "another metastore or organisation"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        {DOMAIN_IDS.map((d) => {
          const [c, r] = domainWindowAt(d);
          return <PickupWindow key={d} c={c + 0.7} r={r} face="e" kiosk state={published[d] ? "open" : "closed"} share={DOMAINS[d].products[0].share} />;
        })}
        {linked && reader === "inside" && product.consumers.map((to) => <Thread key={to} from={domain} to={to} />)}
        {linked && reader === "inside" && product.consumers.map((to) => <GrantBadge key={to} c={centre(to)[0]} r={DOMAIN_F[to].r1 + 0.5} h={0.1} privilege="SELECT" on={dom.catalog} />)}
        {linked && reader === "outside" && (
          <>
            <RecipientTruck keys={truckKeys} name="PARTNER" />
            <PickupTicket c={wc + 1.2} r={wr} h={1.4} progress={0.8} />
          </>
        )}
      </World>
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { reader, domain, product } = useRun();
  const set = useShare((s) => s.set);
  const { player } = useSim();
  const schedule = useSchedule();
  const showMe = () => {
    set({ domain: "sales", reader: "inside" });
    schedule(() => set({ domain: "finance" }), 1200);
    schedule(() => set({ reader: "outside" }), 2400);
  };
  return (
    <>
      <MiniOverlay label="Data product" value={product.name} />
      <ControlsOverlay>
        <ControlSegmented<DomainId> label="Domain" value={domain} onChange={(v) => set({ domain: v })} options={DOMAIN_OPTIONS.map((o) => ({ ...o }))} />
        <ControlSegmented<Reader> label="What-if · Reader" value={reader} onChange={(v) => set({ reader: v })} options={READER_OPTIONS.map((o) => ({ ...o }))} />
        <ControlButton onClick={() => player.replay()}>Publish again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { reader, dom, product } = useRun();
  const log = useTimedLog("s6", [
    { at: T6.sales, line: "● Sales publishes its curated orders" },
    { at: T6.finance, line: "● Finance publishes its daily revenue" },
    { at: T6.supply, line: "● Supply chain publishes its shipments" },
    { at: T6.links, line: reader === "inside" ? "✓ The other domains read it with a grant" : "✓ An outside reader collects it through the share" },
  ]);
  const facts: Fact[] = [
    { id: "domain", label: "Domain and catalog", value: dom.name, sub: `catalog ${dom.catalog} (illustrative)` },
    { id: "product", label: "Data product", value: product.name, sub: `${product.tables.length} ${product.tables.length === 1 ? "table" : "tables"}: ${product.tables[0]}` },
    { id: "readers", label: "Read by", value: product.consumers.map((c) => DOMAINS[c].name).join(" and "), sub: "illustrative consumers" },
    { id: "via", label: "This reader uses", value: reader === "inside" ? "A grant" : "The share", sub: reader === "inside" ? "USE CATALOG and SELECT in one metastore" : `share ${product.share}` },
  ];
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: STN,
  zone: "Data mesh",
  script: {
    duration: T6.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "sales", label: "Sales", at: PUBLISH_AT.sales },
      { id: "finance", label: "Finance", at: PUBLISH_AT.finance },
      { id: "supply", label: "Supply chain", at: PUBLISH_AT["supply-chain"] },
      { id: "links", label: "Readers", at: T6.links },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["domain-flag", "catalog-building", "pickup-window", "grant-badge", "partner-truck"]), context: [] },
  realNames: REAL_NAMES[6],
};
