"use client";

import { W, type Footprint } from "@/sim/iso";
import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { CampusDirectory, Plaque, useMark } from "../security-office";
import {
  BlueprintTube,
  CATALOG_BINDINGS,
  CATALOG_F,
  CatalogHouse,
  ENV_IDS,
  ENVIRONMENTS,
  EnvBindings,
  METASTORE_F,
  METASTORE_NAME,
  METASTORE_PORT,
  RAIL_R,
  REPO_AT,
  RevisionStamp,
  WorkspaceHall,
  ZONES,
  type EnvCatalog,
  type EnvId,
} from "../campus-blueprint";
import { ALL_OPEN, cablePoints, OTHER_META, reaches } from "./model";
import { useEnv } from "./store";

/*
 * The base world, drawn once under every step (state-driven only): the Campus Blueprint kit's halls zone and rail zone, composed locally so that a catalog the
 * hall you look from cannot open can fade (the kit's HallsBase draws every catalog as bound). Time-driven things (the bundle riding, the gates' status, the
 * hand edit) belong to each step's scene.
 */

const floor = (f: Footprint) => <Floor f={f} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />;

function BoardSign({ f, text }: { f: Footprint; text: string }) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, 0);
  return <Plaque x={x} y={y + px(8)} text={text} size={px(6.5)} tone="gov" />;
}

interface HallsViewProps {
  catalogs?: boolean;
  bindings?: Record<EnvCatalog, readonly EnvId[]>;
  showUnbound?: boolean;
  faded?: readonly EnvCatalog[];
  lit?: EnvId | null;
  crew?: Partial<Record<EnvId, "service" | "person">>;
  ghost?: readonly EnvId[];
  /** Step 2: a cable from each hall to its metastore (prod's goes to a second metastore when it is in another region). */
  cables?: { otherRegion: boolean };
}

export function HallsView({ catalogs = true, bindings = CATALOG_BINDINGS, showUnbound = false, faded = [], lit = null, crew = {}, ghost = [], cables }: HallsViewProps) {
  return (
    <g>
      {floor(ZONES.halls)}
      <CampusDirectory f={METASTORE_F} tree={false} />
      <BoardSign f={METASTORE_F} text={`METASTORE ${METASTORE_NAME}`} />
      {cables?.otherRegion && (
        <g>
          <CampusDirectory f={OTHER_META} tree={false} />
          <BoardSign f={OTHER_META} text="ANOTHER REGION" />
        </g>
      )}
      {cables &&
        ENV_IDS.map((env) => <WorldLine key={env} points={cablePoints(env, cables.otherRegion)} stroke="var(--gov-thread)" width={1.5} dash="5 3" opacity={0.85} />)}
      {catalogs &&
        ENV_IDS.map((env) => {
          const [pc, pr] = METASTORE_PORT(env);
          const m = (METASTORE_F.c0 + METASTORE_F.c1) / 2;
          return <WorldLine key={env} points={[[m, METASTORE_F.r1], [m, METASTORE_F.r1 + 1.0], [pc, METASTORE_F.r1 + 1.0], [pc, pr]]} stroke="var(--gov-thread)" width={1.5} dash="5 3" opacity={0.8} />;
        })}
      {catalogs && ENV_IDS.map((env) => <CatalogHouse key={env} f={CATALOG_F[env]} name={ENVIRONMENTS[env].catalog} bound={!faded.includes(ENVIRONMENTS[env].catalog)} />)}
      {catalogs && <EnvBindings bindings={bindings} showUnbound={showUnbound} />}
      {ENV_IDS.map((env) => (
        <WorkspaceHall key={env} env={env} lit={lit === env} ghost={ghost.includes(env)} crew={crew[env] ?? null} who={env === "dev" ? "RP" : "PN"} />
      ))}
    </g>
  );
}

/** The repo at the west end of the rail zone: a revision stamp and the packed bundle waiting (the source stays in Git; copies ride the rail). */
export function RepoView() {
  return (
    <g>
      {floor(ZONES.rail)}
      <RevisionStamp c={REPO_AT[0] - 0.9} r={RAIL_R + 3.4} />
      <BlueprintTube c={REPO_AT[0] - 0.1} r={RAIL_R + 1.8} state="packed" rev={null} />
    </g>
  );
}

export function Base({ n }: { n: number }) {
  const first = useEnv((s) => s.first);
  const otherRegion = useEnv((s) => s.otherRegion);
  const from = useEnv((s) => s.from);
  const bound = useEnv((s) => s.bound);
  const target = useEnv((s) => s.target);
  const key = useEnv((s) => s.key);

  if (n === 1) return <HallsView catalogs={false} ghost={first === "prod" ? ["dev", "test"] : []} crew={first === "prod" ? { prod: "person" } : { dev: "person" }} />;
  if (n === 2) return <HallsView catalogs={false} cables={{ otherRegion }} />;
  if (n === 3) {
    const faded = (Object.keys(ALL_OPEN) as EnvCatalog[]).filter((c) => !reaches(from, c, bound));
    return <HallsView bindings={bound ? CATALOG_BINDINGS : ALL_OPEN} showUnbound={bound} faded={faded} lit={from} />;
  }
  if (n === 4)
    return (
      <>
        <HallsView lit={target} />
        <RepoView />
      </>
    );
  if (n === 6) {
    const crew: Partial<Record<EnvId, "service" | "person">> = key === "run_as" ? { dev: "person", test: "service", prod: "service" } : {};
    return (
      <>
        <HallsView lit={key === "mode" ? "prod" : null} crew={crew} />
        <RepoView />
      </>
    );
  }
  if (n === 7)
    return (
      <>
        <HallsView lit="prod" />
        <RepoView />
      </>
    );
  return (
    <>
      <HallsView crew={n === 8 ? { prod: "service" } : {}} />
      <RepoView />
    </>
  );
}
