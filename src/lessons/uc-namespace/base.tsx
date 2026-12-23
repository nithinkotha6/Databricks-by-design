"use client";

import { Floor, WorldLine } from "@/sim/primitives/shapes";
import { CATALOGS, DirectoryBase, OFFICES, WorkspaceOffice, ZONES, type CatalogName, type WorkspaceId } from "../security-office";
import { ALL_CATALOGS, CABLE_R, OWN_CATALOGS, reaches, STUB } from "./world";
import { useUc } from "./store";

/*
 * The base world, drawn once under every step: the kit's directory zone (catalog buildings, the directory board's frame, the two workspace
 * offices), driven by the learner's state only. Step 1 shows the world before Unity Catalog (offices alone); the tree on the board, the
 * foreign building of step 5 and everything that moves belong to each step's scene.
 */

const OFFICE_IDS: readonly WorkspaceId[] = ["prod", "dev"];

/** The catalogs a given office cannot reach, given which catalogs are open to every workspace. */
function unboundFor(w: WorkspaceId, catalogs: readonly CatalogName[], open: (c: CatalogName) => boolean): CatalogName[] {
  return catalogs.filter((c) => !reaches(w, c, open(c)));
}

function Legacy() {
  return (
    <>
      <Floor f={ZONES.directory} fill="color-mix(in srgb, var(--mat-machine-base) 7%, transparent)" stroke="var(--scene-lane)" dash="6 4" />
      {OFFICE_IDS.map((id) => (
        <WorkspaceOffice key={id} f={OFFICES[id]} id={id} />
      ))}
    </>
  );
}

export function Base({ n }: { n: number }) {
  const devAttached = useUc((s) => s.devAttached);
  const walk = useUc((s) => s.walk);
  const from = useUc((s) => s.from);
  const prodOpen = useUc((s) => s.prodOpen);
  const devOpen = useUc((s) => s.devOpen);
  const viewer = useUc((s) => s.viewer);
  const sel = useUc((s) => s.sel);

  if (n === 1) return <Legacy />;

  if (n === 2) {
    const dev = OFFICES.dev;
    const c = (dev.c0 + dev.c1) / 2;
    return (
      <>
        <DirectoryBase catalogs={OWN_CATALOGS} foreign={false} links={false} tree={false} offices={devAttached ? OFFICE_IDS : ["prod"]} />
        {!devAttached && (
          <>
            <WorkspaceOffice f={dev} id="dev" />
            <WorldLine points={[[c, dev.r1], [c, CABLE_R], [c - STUB, CABLE_R]]} width={1.5} dash="5 4" opacity={0.8} />
          </>
        )}
      </>
    );
  }

  if (n === 3) return <DirectoryBase catalogs={OWN_CATALOGS} foreign={false} links={false} tree={false} path={walk} />;

  if (n === 4) {
    const open = (c: CatalogName) => (c === "contoso" ? prodOpen : devOpen);
    const links = OFFICE_IDS.flatMap((office) => OWN_CATALOGS.map((catalog) => ({ office, catalog, bound: reaches(office, catalog, open(catalog)) })));
    return <DirectoryBase catalogs={OWN_CATALOGS} foreign={false} tree={false} office={from} links={links} unbound={unboundFor(from, OWN_CATALOGS, open)} />;
  }

  if (n === 5) return <DirectoryBase catalogs={OWN_CATALOGS} foreign={false} links={false} tree={false} />;

  if (n === 6) {
    const bound = (c: CatalogName) => CATALOGS.find((x) => x.name === c)?.bound.includes(viewer) ?? false;
    return <DirectoryBase catalogs={ALL_CATALOGS} links={false} tree={false} office={viewer} unbound={ALL_CATALOGS.filter((c) => !bound(c))} path={sel ? sel.split(".") : []} />;
  }

  return <DirectoryBase catalogs={ALL_CATALOGS} tree={false} office="prod" unbound={["contoso_dev"]} links={recapLinks} />;
}

/** The recap's wiring: each office to each of our two catalogs (dashed where it is not bound), and the foreign catalog bound to prod. */
const recapLinks = [
  ...OFFICE_IDS.flatMap((office) => OWN_CATALOGS.map((catalog) => ({ office, catalog, bound: reaches(office, catalog, false) }))),
  { office: "prod" as const, catalog: "erp_sqlserver" as const, bound: true },
];
