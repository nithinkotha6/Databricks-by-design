"use client";

import { motion, useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { FILES, LAST_VERSION, file, type FileId } from "../ledger-room/story";
import { Actor, RestingCheckpoint, usePassedEach, type Key } from "../delta-log/parts";
import { FileCrate, Handle, Rail, readerStand, TtPage } from "./parts";

/*
 * The replay used by steps 1 and 2: the reader flips the ledger from page 0 up to a version, and the crates light as
 * pages name them (solid: in the version, ghost: removed by then, dim: added after it). A part is a pure function of the
 * step's playhead, so replay and scrubbing come for free. `version: null` is a timestamp before the first commit: nothing to replay.
 */

export const GO = 600;
/** One page every 150 ms. */
export const FLIP = 150;
export const flipAt = (v: number) => GO + v * FLIP;
export const REPLAY_END = flipAt(LAST_VERSION) + 1600;

function ReplayCrate({ id, version }: { id: FileId; version: number | null }) {
  const f = file(id);
  const sealAt = version !== null && f.addedAt <= version ? flipAt(f.addedAt) : Infinity;
  const removeAt = version !== null && f.removedAt !== null && f.removedAt <= version ? flipAt(f.removedAt) : Infinity;
  const [sealed, removed] = usePassedEach([sealAt, removeAt]);
  return <FileCrate id={id} kind={removed ? "removed" : sealed ? "live" : "later"} />;
}

/** A resting page that lifts for a moment as the reader flips it; pages after the version recede. */
function ReplayPage({ v, version }: { v: number; version: number | null }) {
  const t = useT();
  const at0 = flipAt(v);
  const lift = useTransform(t, [at0, at0 + 70, at0 + 140], [0, -9, 0], { clamp: true });
  const read = version !== null && v <= version;
  return (
    <motion.g style={{ y: read ? lift : 0 }}>
      <TtPage v={v} dim={!read} />
    </motion.g>
  );
}

/** The reader walks the rail one page at a time, then waits at the page it stopped on. */
export function readerKeys(version: number | null): Key[] {
  const start = readerStand(0);
  const keys: Key[] = [[0, start[0], start[1]]];
  if (version === null) return [...keys, [REPLAY_END, start[0], start[1]]];
  for (let v = 0; v <= version; v++) {
    const p = readerStand(v);
    keys.push([flipAt(v), p[0], p[1]]);
  }
  const end = readerStand(version);
  return [...keys, [REPLAY_END, end[0], end[1]]];
}

export function ReplayWorld({ version }: { version: number | null }) {
  const lights = version === null ? ([[GO, "crimson"]] as const) : [];
  return (
    <>
      <g key={version ?? -1}>
        {FILES.map((f) => (
          <ReplayCrate key={f.id} id={f.id} version={version} />
        ))}
        {Array.from({ length: LAST_VERSION + 1 }, (_, v) => (
          <ReplayPage key={v} v={v} version={version} />
        ))}
        <RestingCheckpoint />
        <Rail last={LAST_VERSION} />
        <Actor keys={readerKeys(version)} kind="reader" lights={lights} hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Replays the ledger from page 0 up to the version it was asked for" }} />
      </g>
      {version !== null && <Handle version={version} />}
    </>
  );
}
