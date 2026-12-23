"use client";

import { GateBase, YardBase } from "../security-office";
import { useEx } from "./store";

/*
 * The base world: the security office with its key box, and the storage yard with its fenced lots and padlock signs (the kit's
 * `GateBase` and `YardBase`). The files in the lots are drawn by each step's scene (they change over time). The padlock signs start
 * locked in steps 2 and 3 (the locations are new and nobody holds a grant) and are open after that.
 */
export function Base({ n }: { n: number }) {
  const cred = useEx((s) => s.cred);
  const locked = n === 2 || n === 3;
  return (
    <g>
      <GateBase keys={n === 2 && !cred ? 0 : 1} />
      <YardBase contents={false} lockers={false} locks={{ landing: locked ? "locked" : "open", legacy: locked ? "locked" : "open" }} />
    </g>
  );
}
