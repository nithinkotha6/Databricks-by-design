"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { FILES, file } from "../ledger-room/story";
import { useSchedule } from "../ledger-room/hooks";
import { Actor, RestingCheckpoint, RestingPage, YardCrate, type Key } from "../delta-log/parts";
import { box, crateSlot, LOTS, standAt } from "../delta-log/world";
import { PANELS, REAL_NAMES } from "./panels";
import { JOB_INFO, NewCrate, NotaryStamp, ScenarioPage, VoidTag } from "./parts";
import { RETENTION } from "./rules";
import { DELETE_JOB, framePlates, INSERT_JOB, pinned, REST } from "./shared";
import { useConc } from "./store";
import { at, NEW_SLOT, NEXT, AFTER, slotAt, SPOT } from "./world";

/* Step 10 · Recap — optimistic: assume no conflict, verify at commit. Each term goes on the object it names. */

const ST = REST;
const T = { recap: 1200, end: 2000 } as const;
const LAST = AFTER;

const CHIPS: RecapChipRule[] = [
  { id: "snapshot", label: "Snapshot", objectId: "reader-bot", keepLabel: true, accepts: ["reader"], hint: "A snapshot is the version a reader pinned when it started: the reader bot's clipboard." },
  { id: "put", label: "Put-if-absent", objectId: "ledger-page", keepLabel: true, accepts: ["page13"], hint: "Put-if-absent is why page 13 exists once: the first job to create the file won." },
  { id: "check", label: "Conflict check", objectId: "worker-bot", keepLabel: true, accepts: ["loser"], hint: "The conflict check is what the loser runs against the winner's page." },
  { id: "refile", label: "Re-filed page", objectId: "ledger-page", keepLabel: true, accepts: ["page14"], hint: "A loser whose checks pass files the same work as the next page, version 14." },
  { id: "catalog", label: "Catalog commit", objectId: "notary-stamp", keepLabel: true, accepts: ["stamp"], hint: "A catalog commit is the notary stamp: Unity Catalog accepted that page." },
  { id: "row", label: "Row-level concurrency", objectId: "void-tag", keepLabel: true, accepts: ["tag"], hint: "Row-level concurrency rides on deletion vectors: the void tag marks rows without rewriting the file." },
];

const READER_AT = standAt("room", 3.9, 4.0);
const READER: Key[] = [[0, READER_AT[0], READER_AT[1]], [T.end, READER_AT[0], READER_AT[1]]];
const stand = (p: readonly [number, number]): Key[] => [[0, p[0], p[1]], [T.end, p[0], p[1]]];
const K_SLOT = file("K").slot;

const topFace = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const pageBox = (v: number): Footprint => {
  const s = slotAt(v);
  return { c0: s[0] - 0.05, c1: s[0] + 0.65, r0: s[1] - 0.05, r1: s[1] + 0.85, h: 0.05 };
};
const stampAt = (v: number): readonly [number, number, number] => [slotAt(v)[0] + 0.48, slotAt(v)[1] + 0.18, 0.16];
const tagAt = (): readonly [number, number, number] => {
  const s = crateSlot(K_SLOT);
  return [LOTS.yard.c0 + s.u + 0.45, LOTS.yard.r0 + s.v + 0.9, 0.34];
};
const circle = (p: readonly [number, number, number], r: number) => ({ kind: "circle" as const, c: project(ST, p[0], p[1], p[2]), r });
const TARGETS: DropTarget[] = [
  { id: "reader", label: "The reader", shape: circle([READER_AT[0], READER_AT[1], 0.45], 24) },
  { id: "page13", label: "Page 13", shape: { kind: "poly", points: topFace(pageBox(NEXT)) } },
  { id: "page14", label: "Page 14", shape: { kind: "poly", points: topFace(pageBox(LAST)) } },
  { id: "loser", label: "The job that lost", shape: circle([SPOT.next[0], SPOT.next[1], 0.45], 24) },
  { id: "stamp", label: "The notary stamp", shape: circle(stampAt(NEXT), 12) },
  { id: "tag", label: "The void tag", shape: circle(tagAt(), 12) },
];

/** Where each named object's plate hangs: in the empty ground around the room, so the dropped terms never cover each other or the pages. */
const NAMED: Record<string, PlateItem> = {
  snapshot: pinned(ST, { id: "snapshot", at: at("room", 3.9, 4.0, 1.1), ring: "var(--success-text)", factory: ["SNAPSHOT"], technical: ["version pinned at start", "readVersion"] }, [640, 604]),
  put: pinned(ST, { id: "put", at: at("room", 5.2, 2.4, 0.2), ring: "var(--success-text)", factory: ["PUT-IF-ABSENT"], technical: ["put-if-absent", "one writer wins"] }, [782, 400]),
  check: pinned(ST, { id: "check", at: [SPOT.next[0], SPOT.next[1], 1.1], ring: "var(--success-text)", factory: ["CONFLICT CHECK"], technical: ["validate and commit", "did the winner touch what I read?"] }, [340, 574]),
  refile: pinned(ST, { id: "refile", at: at("room", 0.9, 3.5, 0.2), ring: "var(--success-text)", factory: ["RE-FILED AS v14"], technical: ["retried commit", "next version"] }, [280, 506]),
  catalog: pinned(ST, { id: "catalog", at: stampAt(NEXT), ring: "var(--success-text)", factory: ["CATALOG COMMIT"], technical: ["catalogManaged", "catalog ratifies"] }, [782, 356]),
  row: pinned(ST, { id: "row", at: tagAt(), ring: "var(--success-text)", factory: ["ROW-LEVEL CONCURRENCY"], technical: ["deletion vectors", "same row only"] }, [48, 262]),
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useConc.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop, release };
}

function Scene() {
  const placed = useConc((s) => s.placed);
  const picked = useConc((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = [...framePlates(ST), ...placed.map((id) => NAMED[id])];
  return (
    <>
      <World>
        {FILES.map((f) => (
          <YardCrate key={f.id} slot={f.slot} file={f.id} life={f.removedAt !== null || RETENTION.includes(f.id) ? { removeAt: -1 } : {}} />
        ))}
        <NewCrate slot={NEW_SLOT.m} title="NEW FILE M" landAt={-1} sealAt={-1} />
        <VoidTag slot={K_SLOT} at={-1} />
        {Array.from({ length: NEXT }, (_, v) => (
          <RestingPage key={v} v={v} />
        ))}
        <ScenarioPage v={NEXT} />
        <ScenarioPage v={LAST} />
        <RestingCheckpoint />
        <NotaryStamp at={-1} page={slotAt(NEXT)} />
        <Actor keys={stand(SPOT.first)} hover={JOB_INFO(INSERT_JOB)} />
        <Actor keys={stand(SPOT.next)} hover={JOB_INFO(DELETE_JOB)} />
        <Actor keys={READER} kind="reader" hover={{ objectId: "reader-bot", factory: "READER", real: "A query engine", description: "Reads the version it pinned when it started" }} />
        <CheckRing f={box("room", 0, 6, 0, 6, 0)} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useConc.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useConc((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useConc.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useConc.getState().placed, patch: useConc.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useConc((s) => s.placed);
  const picked = useConc((s) => s.picked);
  const hint = useConc((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: `v${LAST}`, sub: "after both jobs commit (scenario)" },
    { id: "level", label: "Isolation level", value: "WriteSerializable", sub: "the default" },
    { id: "locks", label: "Locks taken", value: 0, sub: "optimistic: verify at commit" },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={10}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[10])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useConc.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step10: StepDef = {
  station: ST,
  zone: "Ledger room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reader-bot", "ledger-page", "worker-bot", "notary-stamp", "void-tag"]), context: [] },
  realNames: REAL_NAMES[10],
};
