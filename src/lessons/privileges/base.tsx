"use client";

import { DirectoryBase } from "../security-office";
import { usePriv } from "./store";
import { NewTable } from "./stage";

/*
 * The base world, drawn once under every step: the catalog building `contoso` (four schema floors, a room for each object) on the
 * campus directory lot. Only the catalog is drawn: the other catalogs, the offices and the foreign building are out of this lesson.
 * Step 4 rings the table in question; step 2 adds a table after the grant (store state).
 */
export function Base({ n }: { n: number }) {
  const newTable = usePriv((s) => s.newTable);
  return (
    <>
      <DirectoryBase catalogs={["contoso"]} foreign={false} offices={[]} links={false} tree={false} path={n === 4 ? ["contoso", "silver", "orders"] : []} />
      {n === 2 && newTable && <NewTable />}
    </>
  );
}
