"use client";

import { useView } from "@/sim/context";
import { depth, pts, W, type Footprint } from "@/sim/iso";
import { Beacon, Belt, Crate, Stack } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { ServiceCounter, StorageYard } from "@/sim/primitives/yard";
import { CampusDirectory } from "../security-office/buildings";
import { GHOST, Hovered, info, KeyBox, NSS, Plaque, SecurityOfficeBuilding, useMark, type HoverProp } from "../security-office/parts";
import { MessageRail } from "../conveyor-hall/parts";
import { DispatchTower } from "../dispatch-tower/parts";
import { SourceDepot, SupplierBuilding, SupplierTruck } from "../receiving-docks/parts";
import { BUILD_ORDER, COMPONENTS, type ComponentId } from "./estate";
import { BlueprintTube } from "./parts";
import { CAMPUS_SITES, ZONES, type SiteId } from "./world";

/*
 * <CampusMap/>: the finished campus of 13.04, SIMPLIFIED facades of every earlier zone at the fixed sites of `CAMPUS_SITES` (world.ts), so the lesson can build it one
 * component at a time, light them one by one and grey one out for the what-if. Facades reuse the earlier kits' parts and primitives (storage yard, security office, key box,
 * campus directory, supplier building and truck, source depots, message rail, dispatch tower, service counter) and never redraw their looks; the self-building line, the
 * receiving dock, Power BI screen, records board and repair bay are drawn here in the same materials. Each component is ONE hover card (factory name, real name, role).
 *
 *   <CampusMap built? lit? ghost? broken? degraded? plan? labels? qlik? ground? hover? />
 *     built     "all" (default: every core component) or the ComponentIds drawn so far (pass "qlik-replicate" in the list, or `qlik`, to include the optional scenario depot)
 *     lit       ringed in blue (the component the step talks about)
 *     ghost     greyed out and marked REMOVED (the what-if's removed component)
 *     broken    hazard stripes (a component that stopped, from removeComponent(...).breaksFirst / breaksLater with state "broken")
 *     degraded  amber ring (state "partial" or "degraded")
 *     plan      dashed outlines and faint names for what is not built yet (default true: the empty lot shows where everything will stand)
 *     labels    name plates on the facades (default true; Factory View: the factory name, Technical View: the real service)
 *     sources   the off-campus sources (SQL Server, partner files, IoT plant) (default true)
 *     ground    the lot's floor (default true)
 *   Light and dark themes: colours come from CSS variables only.
 */

const SHORT_REAL: Record<ComponentId | "repair-bay", string> = {
  adls: "ADLS Gen2",
  "access-connector": "Access connector",
  metastore: "UC metastore",
  "lakeflow-connect": "Lakeflow Connect",
  "qlik-replicate": "Qlik Replicate",
  "auto-loader": "Auto Loader",
  "event-hubs": "Event Hubs",
  pipeline: "Declarative pipeline",
  warehouse: "SQL warehouse",
  powerbi: "Power BI",
  jobs: "Lakeflow Jobs",
  bundles: "Bundles + CI/CD",
  governance: "Unity Catalog",
  observability: "System tables",
  "repair-bay": "Troubleshooting",
};

/** Components whose facade prints its own name. */
const SELF_LABELLED: ReadonlySet<SiteId> = new Set<SiteId>(["qlik-replicate", "jobs", "sql-server", "files-depot", "iot-plant"]);

export interface CampusMapProps {
  built?: readonly ComponentId[] | "all";
  lit?: readonly ComponentId[];
  ghost?: readonly ComponentId[];
  broken?: readonly ComponentId[];
  degraded?: readonly ComponentId[];
  plan?: boolean;
  labels?: boolean;
  qlik?: boolean;
  sources?: boolean;
  ground?: boolean;
  hover?: HoverProp;
}

const grow = (f: Footprint, d: number): Footprint => ({ c0: f.c0 - d, c1: f.c1 + d, r0: f.r0 - d, r1: f.r1 + d, h: 0 });
const mid = (f: Footprint): [number, number] => [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2];

/** A quad on a building's south face, in face-local (u 0-1 along c, z in tiles). */
const southQuad = (f: Footprint, u0: number, u1: number, z0: number, z1: number) =>
  pts([W(f.c0 + (f.c1 - f.c0) * u0, f.r1, z0), W(f.c0 + (f.c1 - f.c0) * u1, f.r1, z0), W(f.c0 + (f.c1 - f.c0) * u1, f.r1, z1), W(f.c0 + (f.c1 - f.c0) * u0, f.r1, z1)]);

/* -- Facades ------------------------------------------------------------------------------------ */

function Pipeline({ f }: { f: Footprint }) {
  const bays: Array<[number, "bronze" | "silver" | "gold"]> = [[0.4, "bronze"], [5.4, "silver"], [10.4, "gold"]];
  return (
    <g>
      {bays.map(([u, layer]) => (
        <g key={layer}>
          <Box f={{ c0: f.c0 + u, c1: f.c0 + u + 3.2, r0: f.r0 + 0.8, r1: f.r0 + 3.8, h: 0.5 }} mat={layer} sheen />
          <Crate c={f.c0 + u + 0.5} r={f.r0 + 1.4} layer={layer} slip={false} size={0.9} />
          <Crate c={f.c0 + u + 1.7} r={f.r0 + 1.4} layer={layer} slip={false} size={0.9} />
        </g>
      ))}
      <Belt c0={f.c0 + 3.6} c1={f.c0 + 5.4} r={f.r0 + 2.3} running={false} />
      <Belt c0={f.c0 + 8.6} c1={f.c0 + 10.4} r={f.r0 + 2.3} running={false} />
      <Box f={{ c0: f.c0 + 0.2, c1: f.c0 + 1.5, r0: f.r1 - 1.3, r1: f.r1 - 0.2, h: 0.9 }} mat="paper" />
    </g>
  );
}

function ReceivingDockFacade({ f }: { f: Footprint }) {
  const gaps: Array<[number, number]> = [[0.8, 2.2], [2.5, 3.9], [4.2, 5.6]];
  return (
    <g>
      <Box f={f} mat="machine">
        {gaps.map(([a, b]) => (
          <polygon key={a} points={pts([W(f.c1, f.r0 + a, 0), W(f.c1, f.r0 + b, 0), W(f.c1, f.r0 + b, 1.1), W(f.c1, f.r0 + a, 1.1)])} fill="var(--mat-belt-base)" />
        ))}
      </Box>
      <Beacon c={f.c1 - 0.2} r={f.r0 + 0.3} h={f.h} state="green" scale={1.2} />
    </g>
  );
}

function PowerBiScreen({ f }: { f: Footprint }) {
  const tile = (u0: number, u1: number, z0: number, z1: number, accent?: boolean) => <polygon key={`${u0}${z0}`} points={southQuad(f, u0, u1, z0, z1)} fill={accent ? "var(--info-fill)" : "var(--mat-paper-top)"} stroke="var(--mat-paper-edge)" strokeWidth={0.5} style={NSS} />;
  return (
    <g>
      {[0.12, 0.88].map((u) => (
        <Box key={u} f={{ c0: f.c0 + (f.c1 - f.c0) * u - 0.06, c1: f.c0 + (f.c1 - f.c0) * u + 0.06, r0: f.r0, r1: f.r1, h: 0.55 }} mat="machine" shadow={false} />
      ))}
      <g transform="translate(0 -17.6)">
        <Box f={{ ...f, h: 0.95 }} mat="machine">
          {tile(0.06, 0.48, 0.12, 0.45)}
          {tile(0.52, 0.94, 0.12, 0.45, true)}
          {tile(0.06, 0.94, 0.5, 0.83)}
        </Box>
      </g>
    </g>
  );
}

function RecordsBoardFacade({ f }: { f: Footprint }) {
  return (
    <g>
      {[0.15, 0.85].map((u) => (
        <Box key={u} f={{ c0: f.c0 + (f.c1 - f.c0) * u - 0.05, c1: f.c0 + (f.c1 - f.c0) * u + 0.05, r0: f.r0, r1: f.r1, h: 0.4 }} mat="machine" shadow={false} />
      ))}
      <g transform="translate(0 -12.8)">
        <Box f={{ ...f, h: 0.8 }} mat="paper">
          <polygon points={southQuad(f, 0, 1, 0.62, 0.8)} fill="var(--gov-base)" />
          {[0.4, 0.26, 0.12].map((z) => (
            <polygon key={z} points={southQuad(f, 0.08, 0.92, z, z + 0.07)} fill="var(--mat-paper-edge)" />
          ))}
        </Box>
      </g>
    </g>
  );
}

function RepairBay({ f }: { f: Footprint }) {
  return (
    <Box f={f} mat="machine">
      {[0.1, 0.55].map((u) => (
        <polygon key={u} points={southQuad(f, u, u + 0.33, 0.7, 1.45)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
      ))}
      <polygon points={southQuad(f, 0.4, 0.6, 0, 0.9)} fill="var(--mat-belt-base)" opacity={0.85} />
    </Box>
  );
}

function Facade({ id, f }: { id: SiteId; f: Footprint }) {
  const [c, r] = mid(f);
  switch (id) {
    case "adls":
      return (
        <g>
          <StorageYard f={f} />
          <Floor f={CAMPUS_SITES["landing-zone"]} stroke="var(--gov-base)" dash="6 4" strokeWidth={1.5} />
          <Crate c={CAMPUS_SITES["landing-zone"].c0 + 0.9} r={CAMPUS_SITES["landing-zone"].r0 + 1.2} layer="raw" slip={false} />
          <Crate c={CAMPUS_SITES["landing-zone"].c0 + 2.4} r={CAMPUS_SITES["landing-zone"].r0 + 1.2} layer="raw" slip={false} />
          {([["bronze", 6.4], ["silver", 10.4], ["gold", 14.4]] as const).map(([layer, u]) => (
            <Stack key={layer} f={{ c0: f.c0 + u, c1: f.c0 + u + 3, r0: f.r1 - 5.4, r1: f.r1 - 3.8, h: 1.5 }} layer={layer} />
          ))}
        </g>
      );
    case "pipeline":
      return <Pipeline f={f} />;
    case "governance":
      return <SecurityOfficeBuilding f={f} hover={false} />;
    case "access-connector":
      return <KeyBox c={CAMPUS_SITES.governance.c1} r={mid(CAMPUS_SITES.governance)[1] + 0.6} h={1.25} hover={false} />;
    case "metastore":
      return <CampusDirectory f={f} tree={false} hover={false} />;
    case "observability":
      return <RecordsBoardFacade f={f} />;
    case "lakeflow-connect":
      return <SupplierTruck c={c} r={r} state="scheduled" hover={false} />;
    case "auto-loader":
      return <ReceivingDockFacade f={f} />;
    case "event-hubs":
      return (
        <g>
          <MessageRail c0={f.c0} c1={f.c1 - 2} r={r} wagons={[1, 2, 3, 4]} flowing={false} hover={false} />
          <Box f={{ c0: f.c1 - 2, c1: f.c1, r0: r - 1, r1: r + 1, h: 1 }} mat="machine" />
        </g>
      );
    case "qlik-replicate":
      return <SourceDepot f={f} name="QLIK REPLICATE" caption="illustrative scenario" hover={false} />;
    case "sql-server":
      return <SupplierBuilding f={f} name="SQL SERVER" hover={false} />;
    case "files-depot":
      return <SourceDepot f={f} name="PARTNER FILES" caption="" hover={false} />;
    case "iot-plant":
      return <SourceDepot f={f} name="IOT PLANT" caption="illustrative" hover={false} />;
    case "jobs":
      return <DispatchTower f={f} hover={false} />;
    case "bundles":
      return (
        <g>
          <Box f={f} mat="machine" />
          <BlueprintTube c={c} r={r} h={f.h} state="packed" rev={null} hover={false} />
        </g>
      );
    case "warehouse":
      return <ServiceCounter f={f} />;
    case "powerbi":
      return <PowerBiScreen f={f} />;
    case "repair-bay":
      return <RepairBay f={f} />;
    default:
      return null;
  }
}

/* -- One site ----------------------------------------------------------------------------------- */

type SiteState = "plan" | "built";

const INFO: Record<SiteId, { objectId: string; factory: string; real: string; description: string }> = {
  ...(Object.fromEntries(BUILD_ORDER.map((id) => [id, { objectId: COMPONENTS[id].objectId, factory: COMPONENTS[id].name.toUpperCase(), real: COMPONENTS[id].real, description: COMPONENTS[id].role }])) as Record<ComponentId, { objectId: string; factory: string; real: string; description: string }>),
  "repair-bay": { objectId: "control-screen", factory: "REPAIR BAY", real: "Spark UI, query profile, troubleshooting", description: "Where slow and failing runs are read and fixed (a facade; not part of the architecture list)" },
  "sql-server": { objectId: "foreign-building", factory: "SQL SERVER", real: "SQL Server source (off campus)", description: "Contoso's source databases: changes flow out of here" },
  "iot-plant": { objectId: "source-depot", factory: "IOT PLANT", real: "IoT devices (illustrative source)", description: "Plant sensors that publish events (illustrative)" },
  "files-depot": { objectId: "source-depot", factory: "PARTNER FILES", real: "External source system that writes files", description: "An app that drops files in the landing zone" },
  "landing-zone": { objectId: "landing-lot", factory: "LANDING ZONE", real: "Landing location in ADLS", description: "Where files land before Auto Loader checks them in" },
};

interface SiteProps {
  id: SiteId;
  state: SiteState;
  lit?: boolean;
  ghost?: boolean;
  broken?: boolean;
  degraded?: boolean;
  labels: boolean;
  hover?: HoverProp;
}

function Site({ id, state, lit, ghost, broken, degraded, labels, hover }: SiteProps) {
  const { px } = useMark();
  const view = useView();
  const f = CAMPUS_SITES[id];
  const pad = Math.max(0, (1.1 - Math.min(f.c1 - f.c0, f.r1 - f.r0)) / 2) + 0.3;
  const ring = grow(f, pad);
  const [lx, ly] = W(mid(f)[0], mid(f)[1], f.h);
  const i = INFO[id];
  const name = view === "technical" ? SHORT_REAL[id as ComponentId | "repair-bay"] ?? i.real : i.factory;
  if (state === "plan") {
    return (
      <g opacity={0.9}>
        <Floor f={ring} fill="color-mix(in srgb, var(--mat-machine-base) 6%, transparent)" stroke="var(--scene-lane)" dash="5 4" strokeWidth={1.25} />
        {labels && <Plaque x={lx} y={ly + px(2)} text={name.toUpperCase()} size={px(6)} />}
      </g>
    );
  }
  return (
    <g>
      {broken && <Floor f={ring} fill="url(#lf-hazard)" opacity={0.35} />}
      {broken && <Floor f={ring} stroke="url(#lf-hazard)" strokeWidth={5} />}
      {degraded && !broken && <Floor f={ring} stroke="var(--warning-fill)" strokeWidth={3} />}
      {lit && <Floor f={ring} stroke="var(--info-fill)" strokeWidth={3} />}
      <Hovered i={info(i.objectId, i.factory, i.real, i.description)} hover={hover}>
        <g style={ghost ? GHOST : undefined} filter={ghost ? "url(#lf-dim)" : undefined}>
          <Facade id={id} f={f} />
        </g>
      </Hovered>
      {labels && (!SELF_LABELLED.has(id) || ghost) && (
        <g>
          <Plaque x={lx} y={ly - px(9)} text={name.toUpperCase()} size={px(6.5)} />
          {ghost && <Plaque x={lx} y={ly + px(3)} text="REMOVED" size={px(6)} />}
        </g>
      )}
    </g>
  );
}

const asList = (v: readonly ComponentId[] | undefined): readonly ComponentId[] => v ?? [];

/** The finished campus (or the part of it built so far) on the 13.04 lot. See the header for the props. */
export function CampusMap({ built = "all", lit, ghost, broken, degraded, plan = true, labels = true, qlik = false, sources = true, ground = true, hover }: CampusMapProps) {
  const core = BUILD_ORDER.filter((id) => qlik || !COMPONENTS[id].optional);
  const have: readonly ComponentId[] = built === "all" ? core : built;
  const sites: SiteId[] = [...BUILD_ORDER.filter((id) => id !== "qlik-replicate" || qlik || have.includes(id)), "repair-bay", ...(sources ? (["sql-server", "files-depot", "iot-plant"] as const) : [])];
  const unique = [...sites].sort((a, b) => depth(CAMPUS_SITES[a]) - depth(CAMPUS_SITES[b]));
  return (
    <g>
      {ground && <Floor f={ZONES.empty} fill="color-mix(in srgb, var(--mat-machine-base) 6%, transparent)" stroke="var(--scene-lane)" dash="6 4" />}
      {unique.map((id) => {
        const isComponent = (BUILD_ORDER as readonly string[]).includes(id);
        const state: SiteState = !isComponent || have.includes(id as ComponentId) ? "built" : "plan";
        if (state === "plan" && !plan) return null;
        const cid = id as ComponentId;
        return (
          <Site
            key={id}
            id={id}
            state={state}
            lit={asList(lit).includes(cid)}
            ghost={asList(ghost).includes(cid)}
            broken={asList(broken).includes(cid)}
            degraded={asList(degraded).includes(cid)}
            labels={labels}
            hover={hover}
          />
        );
      })}
    </g>
  );
}
