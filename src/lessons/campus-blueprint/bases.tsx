"use client";

import type { ReactNode } from "react";
import { W } from "@/sim/iso";
import { Stack } from "@/sim/primitives/objects";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { StorageYard } from "@/sim/primitives/yard";
import { CampusDirectory } from "../security-office/buildings";
import { Plaque, SecurityOfficeBuilding, useMark } from "../security-office/parts";
import { CampusMap, type CampusMapProps } from "./campus";
import {
  CATALOG_BINDINGS,
  DOMAINS,
  DOMAIN_IDS,
  ENV_IDS,
  ENVIRONMENTS,
  METASTORE_NAME,
  RECIPIENTS,
  SHARE,
  type DomainId,
  type EnvCatalog,
  type EnvId,
  type PatternId,
  type RecipientId,
  type StageStatus,
} from "./estate";
import {
  BlueprintTube,
  BlueprintBay,
  CatalogHouse,
  DomainFlag,
  EnvBindings,
  PartnerTruck,
  PickupWindow,
  RevisionStamp,
  ShippingRail,
  WorkspaceHall,
  type BlueprintBayProps,
  type PartnerTruckProps,
} from "./parts";
import {
  CATALOG_F,
  DOMAIN_F,
  HALL_F,
  METASTORE_F,
  METASTORE_PORT,
  MESH_HUB,
  PATTERN_ORDER,
  PROVIDER_CATALOG,
  PROVIDER_F,
  PROVIDER_OFFICE,
  PROVIDER_YARD,
  RAIL_R,
  RECIPIENT_CATALOG,
  RECIPIENT_F,
  RECIPIENT_HALL,
  REPO_AT,
  ROAD_R,
  TRUCK_HOME,
  WINDOW_AT,
  ZONES,
  domainFlagAt,
  domainWindowAt,
  type ZoneId,
} from "./world";

/*
 * The persistent bases of the Campus Blueprint lot: one per zone, state-driven only (put them in the lesson's `Base`; draw anything time-driven or moving in the step's Scene with
 * `Mover` + `lineLane` / `railLane` / `spurLane` / `truckLane` / `ticketLane`). Every base draws its zone's floor and fixed furniture and takes the state of the lesson's store as props.
 * Zone floors are dashed outlines in `--scene-lane`. Time-driven or moving things (a tube riding the rail, the truck on the road, a ticket) are NOT in a base.
 *
 *   <PatternsBase bays? lambda? kappa? lakehouse? />  zone `patterns`: the three BlueprintBays side by side. `bays` = which to draw (default all three); `lambda` / `kappa` / `lakehouse` =
 *        the BlueprintBayProps of that bay (belts, numbers, drift, trigger, lit) without `pattern`
 *   <HallsBase bound? showUnbound? lit? hallCrew? tubes? ghost? catalogs? />      zone `halls`: the metastore board (one regional metastore), a catalog house per environment bound to its own
 *        hall (`bound` defaults to CATALOG_BINDINGS; `showUnbound` also draws the dashed unbound links), the three workspace halls. `lit` = the hall with a lit beacon;
 *        `hallCrew` = { dev?, test?, prod? } of "service" | "person"; `tubes` = { dev?, test?, prod? } of "packed" | "deployed" (a blueprint tube on the hall's lawn);
 *        `ghost` = envs drawn greyed; `catalogs` = draw the catalog houses (default true)
 *   <RailBase state? status? repo? spurs? labels? />  zone `rail`: the shipping rail (state "moving" | "blocked", one StageStatus per gate), and at its west end the repo: a revision stamp and
 *        (`repo` = "packed" default, "none" to leave it out) the packed tube waiting. Pair it with HallsBase for the rail station (the halls stand north of it)
 *   <PartnersBase window? truck? recipient? recipientCatalog? domains? mesh? ticket? />  zone `partners`: the provider campus (storage yard, security office with its pickup window,
 *        catalog house), the road, the recipient campus (a hall and, once the share is mounted, a catalog created from the share) and the three data-mesh domain buildings with flags.
 *        `window` "open" | "closed" (default open) · `truck` false or PartnerTruckProps (default waiting at TRUCK_HOME; a Mover-driven truck: pass false) · `recipient` RecipientId (names the
 *        recipient campus) · `recipientCatalog` "hidden" | "dashed" | "built" (default hidden) · `domains` false or the DomainIds to draw (default all) with `windows` (default true) their data-product
 *        pickup windows and `mesh` the dashed share links between domains (default false)
 *   <EmptyBase plan? />                               zone `empty`: the lot of 13.04 with nothing built (dashed outlines of every site); <CampusBase {...CampusMapProps} />: the same lot via <CampusMap/>
 */

const zoneFloor = (z: ZoneId) => <Floor f={ZONES[z]} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

/* -- Patterns ----------------------------------------------------------------------------------- */

type BayOptions = Omit<BlueprintBayProps, "pattern">;

export interface PatternsBaseProps {
  bays?: readonly PatternId[];
  lambda?: BayOptions;
  kappa?: BayOptions;
  lakehouse?: BayOptions;
}

export function PatternsBase({ bays = PATTERN_ORDER, lambda, kappa, lakehouse }: PatternsBaseProps) {
  const options: Record<PatternId, BayOptions | undefined> = { lambda, kappa, lakehouse };
  return (
    <g>
      {zoneFloor("patterns")}
      {PATTERN_ORDER.filter((p) => bays.includes(p)).map((p) => (
        <BlueprintBay key={p} pattern={p} {...options[p]} />
      ))}
    </g>
  );
}

/* -- Halls -------------------------------------------------------------------------------------- */

export interface HallsBaseProps {
  bound?: Record<EnvCatalog, readonly EnvId[]>;
  showUnbound?: boolean;
  lit?: EnvId | null;
  hallCrew?: Partial<Record<EnvId, "service" | "person">>;
  tubes?: Partial<Record<EnvId, "packed" | "deployed">>;
  ghost?: readonly EnvId[];
  catalogs?: boolean;
}

export function HallsBase({ bound = CATALOG_BINDINGS, showUnbound = false, lit = null, hallCrew = {}, tubes = {}, ghost = [], catalogs = true }: HallsBaseProps) {
  return (
    <g>
      {zoneFloor("halls")}
      <CampusDirectory f={METASTORE_F} tree={false} />
      <BoardSign f={METASTORE_F} text={`METASTORE ${METASTORE_NAME}`} />
      {catalogs &&
        ENV_IDS.map((env) => {
          const [pc, pr] = METASTORE_PORT(env);
          return <WorldLine key={env} points={[[(METASTORE_F.c0 + METASTORE_F.c1) / 2, METASTORE_F.r1], [(METASTORE_F.c0 + METASTORE_F.c1) / 2, METASTORE_F.r1 + 1.0], [pc, METASTORE_F.r1 + 1.0], [pc, pr]]} stroke="var(--gov-thread)" width={1.5} dash="5 3" opacity={0.8} />;
        })}
      {catalogs && ENV_IDS.map((env) => <CatalogHouse key={env} f={CATALOG_F[env]} name={ENVIRONMENTS[env].catalog} />)}
      {catalogs && <EnvBindings bindings={bound} showUnbound={showUnbound} />}
      {ENV_IDS.map((env) => (
        <g key={env}>
          <WorkspaceHall env={env} lit={lit === env} ghost={ghost.includes(env)} crew={hallCrew[env] ?? null} who={env === "dev" ? "RP" : "PN"} />
          {tubes[env] && <BlueprintTube c={(HALL_F[env].c0 + HALL_F[env].c1) / 2 - 2.6} r={HALL_F[env].r1 + 1.4} state={tubes[env]} rev={null} />}
        </g>
      ))}
    </g>
  );
}

/* -- Rail --------------------------------------------------------------------------------------- */

export interface RailBaseProps {
  state?: "moving" | "blocked";
  status?: readonly StageStatus[];
  repo?: "packed" | "none";
  spurs?: boolean;
  labels?: boolean;
}

export function RailBase({ state = "moving", status = [], repo = "packed", spurs = true, labels = true }: RailBaseProps) {
  return (
    <g>
      {zoneFloor("rail")}
      <ShippingRail state={state} status={status} spurs={spurs} labels={labels} />
      <RevisionStamp c={REPO_AT[0] - 0.9} r={RAIL_R + 3.4} />
      {repo === "packed" && <BlueprintTube c={REPO_AT[0] - 0.1} r={RAIL_R + 1.8} state="packed" rev={null} />}
    </g>
  );
}

/* -- Partners ----------------------------------------------------------------------------------- */

export interface PartnersBaseProps {
  window?: "open" | "closed";
  truck?: false | PartnerTruckProps;
  recipient?: RecipientId;
  recipientCatalog?: "hidden" | "dashed" | "built";
  domains?: false | readonly DomainId[];
  windows?: boolean;
  mesh?: boolean;
}

function Pad({ f, children }: { f: typeof PROVIDER_F; children?: ReactNode }) {
  return (
    <g>
      <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 9%, transparent)" stroke="var(--mat-machine-edge)" strokeWidth={1.5} />
      {children}
    </g>
  );
}

export function PartnersBase({ window = "open", truck, recipient = "fabrikam", recipientCatalog = "hidden", domains = DOMAIN_IDS, windows = true, mesh = false }: PartnersBaseProps) {
  const rec = RECIPIENTS[recipient];
  const rows = domains === false ? [] : DOMAIN_IDS.filter((d) => domains.includes(d));
  const link = (from: DomainId, to: DomainId) => {
    const a = domainWindowAt(from);
    const b = DOMAIN_F[to];
    return <WorldLine key={`${from}-${to}`} points={[[a[0] + 0.3, a[1]], [a[0] + 0.3, DOMAIN_F[from].r1 + 0.9], [(b.c0 + b.c1) / 2, DOMAIN_F[from].r1 + 0.9], [(b.c0 + b.c1) / 2, b.r1]]} stroke="var(--gov-thread)" width={1.5} dash="5 3" opacity={0.85} />;
  };
  return (
    <g>
      {zoneFloor("partners")}
      <Pad f={PROVIDER_F} />
      <Pad f={RECIPIENT_F} />
      <WorldLine points={[[PROVIDER_F.c1, ROAD_R], [RECIPIENT_F.c0, ROAD_R]]} stroke="var(--scene-lane)" width={10} opacity={0.35} />
      <WorldLine points={[[PROVIDER_F.c1, ROAD_R], [RECIPIENT_F.c0, ROAD_R]]} stroke="var(--scene-lane)" width={1.25} dash="6 5" />
      <CatalogHouse f={PROVIDER_CATALOG} name="contoso" />
      <StorageYard f={PROVIDER_YARD} gate={[0.74, 0.88]} />
      {(["bronze", "silver", "gold"] as const).map((layer, i) => (
        <Stack key={layer} f={{ c0: PROVIDER_YARD.c0 + 1 + i * 3.2, c1: PROVIDER_YARD.c0 + 3.4 + i * 3.2, r0: PROVIDER_YARD.r0 + 1.2, r1: PROVIDER_YARD.r0 + 2.6, h: 1.5 }} layer={layer} />
      ))}
      <SecurityOfficeBuilding f={PROVIDER_OFFICE} />
      <PickupWindow c={WINDOW_AT[0]} r={WINDOW_AT[1]} h={WINDOW_AT[2]} face="e" state={window} share={SHARE.name} />
      <CampusSign f={PROVIDER_F} text="CONTOSO · PROVIDER" along={0.62} />
      <CampusSign f={RECIPIENT_F} text={`${rec.name.toUpperCase()} · RECIPIENT`} along={0.78} />
      <WorkspaceHall f={RECIPIENT_HALL} env="prod" title={`${rec.name} (${rec.type === "databricks" ? "UC" : "OPEN"})`} real={rec.name} />
      {recipientCatalog !== "hidden" && <CatalogHouse f={RECIPIENT_CATALOG} name="partner_orders_share" bound={recipientCatalog === "built"} />}
      {truck === undefined ? <PartnerTruck c={TRUCK_HOME[0]} r={TRUCK_HOME[1]} name={rec.name.split(" ")[0]} /> : truck ? <PartnerTruck {...truck} /> : null}
      {rows.length > 0 && (
        <g>
          <CampusDirectory f={MESH_HUB} tree={false} />
          <BoardSign f={MESH_HUB} text="ONE METASTORE" />
        </g>
      )}
      {rows.map((d) => {
        const f = DOMAIN_F[d];
        const [fc, fr, fh] = domainFlagAt(d);
        const [wc, wr] = domainWindowAt(d);
        return (
          <g key={d}>
            <CatalogHouse f={f} name={DOMAINS[d].catalog} />
            <DomainFlag c={fc} r={fr} h={fh} domain={DOMAINS[d].name} />
            {windows && <PickupWindow c={wc + 0.7} r={wr} face="e" kiosk share={DOMAINS[d].products[0].share} />}
          </g>
        );
      })}
      {mesh && rows.length > 1 && rows.flatMap((d) => DOMAINS[d].products[0].consumers.filter((to) => rows.includes(to)).map((to) => link(d, to)))}
    </g>
  );
}

/** A campus nameplate on the front edge of a pad (`along` = how far along the edge, 0 to 1). */
function CampusSign({ f, text, along = 0.5 }: { f: typeof PROVIDER_F; text: string; along?: number }) {
  const { px } = useMark();
  const [x, y] = W(f.c0 + (f.c1 - f.c0) * along, f.r1, 0);
  return <Plaque x={x} y={y + px(10)} text={text} size={px(7.5)} />;
}

/** The label under a metastore board. */
function BoardSign({ f, text }: { f: typeof PROVIDER_F; text: string }) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, 0);
  return <Plaque x={x} y={y + px(8)} text={text} size={px(6.5)} tone="gov" />;
}


/* -- Empty lot and campus ----------------------------------------------------------------------- */

/** The empty lot of 13.04: dashed outlines of every site, nothing built. */
export function EmptyBase({ plan = true, labels = true }: { plan?: boolean; labels?: boolean }) {
  return <CampusMap built={[]} plan={plan} labels={labels} />;
}

/** The finished campus (or the part built so far): <CampusMap/> on its lot. */
export function CampusBase(props: CampusMapProps) {
  return <CampusMap {...props} />;
}
