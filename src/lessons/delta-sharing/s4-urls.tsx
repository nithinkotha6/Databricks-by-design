"use client";

import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { Beacon } from "@/sim/primitives/objects";
import { Callout, CodeCard } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { ACCESS_SEQUENCE, PickupTicket, RECIPIENTS, ROAD_R, WINDOW_AT, truckLane, usePassedEach, useStateAt } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { along, RecipientTruck, Refused, useFollow, useRestart, Walker, YardFiles, type Key } from "./parts";
import { fileAt, fmtFiles, neededFiles, PICKUP_OPTIONS, QUERY_OPTIONS, RECIPIENT_OPTIONS, ringAt, ST, T4, TABLE_FILES, type Pickup, type Query, type RecipientId } from "./model";
import { useShare } from "./store";

/* Step 4 · Mechanism: ask, check the grant, hand out pre-signed URLs, read in place. The countdown ring is ILLUSTRATIVE (the docs: a URL is valid for up to one hour). */

const STN = ST.window;
const WX = WINDOW_AT[0] + 2.4;
const BEACON_AT = [WINDOW_AT[0] + 0.1, 2.3, 2.5] as const;
const YARD_LANE = truckLane("yard");

/** The truck's keys: out to the window, wait there, then to the yard fence at the prompt time or the late time. */
const truckKeys = (pickup: Pickup): Key[] => {
  const [a, b] = pickup === "prompt" ? [T4.read, T4.readEnd] : [T4.lateRead, T4.lateEnd];
  return [...along(truckLane("approach"), T4.leave, T4.ask), ...along(YARD_LANE, a, b)];
};

/** The tickets ride above the truck: out of the window, onto the truck, then with it to the yard. */
const ticketKeys = (pickup: Pickup): Key[] => {
  const [a, b] = pickup === "prompt" ? [T4.read, T4.readEnd] : [T4.lateRead, T4.lateEnd];
  return [
    [T4.urls, WINDOW_AT[0] + 0.3, WINDOW_AT[1], 1.0],
    [T4.urls + 700, WX, ROAD_R, 1.5],
    ...along(YARD_LANE.map((p) => [p[0], p[1], 1.5] as const), a, b),
  ];
};

function useRun() {
  const recipient = useShare((s) => s.recipient);
  const query = useShare((s) => s.query);
  const pickup = useShare((s) => s.pickup);
  const n = neededFiles(query);
  return { recipient, query, pickup, n, rec: RECIPIENTS[recipient] };
}

function Scene() {
  const { query, pickup, n, rec } = useRun();
  const late = pickup === "late";
  const [asked, checked, issued, read, expired] = usePassedEach([T4.ask, T4.check, T4.urls, late ? T4.lateEnd : T4.readEnd, T4.expire]);
  const beacon = useStateAt<"off" | "blue" | "green">([[T4.check, "blue"], [T4.urls, "green"]], "off");
  const progress = useFollow(ringAt);
  const shown = Math.min(n, 4);
  const refused = late && read;
  const name = rec.name.split(" ")[0];
  const items: PlateItem[] = [
    ...(asked ? [{ id: "ask", at: [WX, ROAD_R, 1.2] as const, dx: 30, dy: -70, factory: [`1 · ${name.toUpperCase()} ASKS`], technical: [ACCESS_SEQUENCE[0].real, rec.type === "databricks" ? "via its own Unity Catalog" : "with its credential file"] } satisfies PlateItem] : []),
    ...(checked ? [{ id: "check", at: [BEACON_AT[0], BEACON_AT[1], BEACON_AT[2] + 0.5] as const, dx: -240, dy: -34, ring: issued ? "var(--success-text)" : undefined, factory: ["2 · GRANT CHECK"], technical: [ACCESS_SEQUENCE[1].real] } satisfies PlateItem] : []),
    ...(issued && !(expired && late) ? [{ id: "urls", at: [WX, ROAD_R, 2.6] as const, dx: 20, dy: -150, factory: ["3 · SHORT-LIVED URLS", `${fmtFiles(n)}: ONE EACH`], technical: ["pre-signed URLs", "expirationTimestamp per file"] } satisfies PlateItem] : []),
    ...(issued && expired && late ? [{ id: "urls", at: [WX, ROAD_R, 2.6] as const, dx: 20, dy: -150, ring: "var(--danger-text)", factory: ["URLS EXPIRED", "THE RECIPIENT MUST ASK AGAIN"], technical: ["the ring is illustrative", "up to 1 hour in the docs"] } satisfies PlateItem] : []),
    ...(read && !late ? [{ id: "read", at: [fileAt(1)[0], fileAt(1)[1], 1.2] as const, dx: -40, dy: 74, ring: "var(--success-text)", factory: ["4 · READ IN PLACE", "NOTHING COPIED FIRST"], technical: [ACCESS_SEQUENCE[3].real] } satisfies PlateItem] : []),
    ...(refused ? [{ id: "read", at: [fileAt(1)[0], fileAt(1)[1], 1.2] as const, dx: -40, dy: 74, ring: "var(--danger-text)", factory: ["READ REFUSED"], technical: ["expired URL"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <YardFiles pruned={TABLE_FILES - n} />
        <Beacon c={BEACON_AT[0]} r={BEACON_AT[1]} h={BEACON_AT[2]} state={beacon === "off" ? "off" : beacon === "blue" ? "blue" : "green"} />
        {refused && Array.from({ length: n }, (_, i) => <Refused key={i} c={fileAt(i)[0]} r={fileAt(i)[1]} size={0.9} at={T4.lateEnd - 200} />)}
        <RecipientTruck keys={truckKeys(pickup)} name={name} loadAt={late ? undefined : T4.readEnd} />
        {issued && (
          <Walker keys={ticketKeys(pickup)}>
            {Array.from({ length: shown }, (_, i) => (
              <PickupTicket key={i} c={i * 0.9 - 0.9} r={-i * 0.9 + 0.9} progress={progress} hover={i === 0 ? undefined : false} />
            ))}
          </Walker>
        )}
      </World>
      <AnchoredPlates station={STN} items={items} />
      <Screen>
        <Callout rect={[32, 170, 372, 300]} views="technical" show={issued}>
          <CodeCard
            title="RESPONSE SHAPE · FROM THE DOCS, PLACEHOLDERS"
            lines={[`file { url: "<pre-signed URL>",`, `       expirationTimestamp: <epoch ms> }`, query === "filtered" ? `// fewer files: a filter hint` : `// every file of the table`]}
          />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { recipient, query, pickup } = useRun();
  const restart = useRestart();
  const { player } = useSim();
  return (
    <>
      <MiniOverlay label="Pre-signed URL" value="valid up to 1 h" />
      <ControlsOverlay>
        <ControlSegmented<RecipientId> label="What-if · Recipient type" value={recipient} onChange={(v) => restart({ recipient: v })} options={RECIPIENT_OPTIONS.map((o) => ({ ...o }))} />
        <ControlSegmented<Query> label="What-if · Query" value={query} onChange={(v) => restart({ query: v })} options={QUERY_OPTIONS.map((o) => ({ ...o }))} />
        <ControlSegmented<Pickup> label="What-if · Pickup" value={pickup} onChange={(v) => restart({ pickup: v })} options={PICKUP_OPTIONS.map((o) => ({ ...o }))} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { pickup, n, rec } = useRun();
  const late = pickup === "late";
  const log = useTimedLog("s4", [
    { at: T4.ask, line: `● ${rec.name.split(" ")[0]} asks for a table in the share` },
    { at: T4.check, line: "● The server checks that the share is granted to it" },
    { at: T4.urls, line: `✓ It issues ${n === 1 ? "a pre-signed URL" : `${n} pre-signed URLs`}: one per file` },
    { at: late ? T4.expire : T4.read, line: late ? "▲ The truck waits: the URLs expire" : "● The truck reads the files straight from the provider's yard" },
    { at: late ? T4.lateEnd : T4.readEnd, line: late ? "✕ The read is refused: the recipient must ask again" : "✓ Read in place: nothing was copied first" },
  ]);
  const facts: Fact[] = [
    { id: "files", label: "Files it gets URLs for", value: `${n} of ${TABLE_FILES}`, sub: n < TABLE_FILES ? "a filter can cut the list (illustrative)" : "the whole table (illustrative)" },
    { id: "copy", label: "Copies made for the recipient", value: 0, sub: "it reads the provider's own files", better: "lower" },
    { id: "life", label: "A URL is valid for", value: "Up to 1 hour", sub: "docs: the real expiry is in each response; the ring is illustrative" },
    { id: "read", label: "This pickup", value: late ? "Refused" : "Read in time", sub: late ? "expired URLs open nothing" : "while the URLs were valid" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: STN,
  zone: "Pickup window",
  script: {
    duration: T4.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: T4.ask },
      { id: "check", label: "Grant check", at: T4.check },
      { id: "urls", label: "URLs", at: T4.urls },
      { id: "read", label: "Read", at: T4.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pickup-window", "pickup-ticket", "partner-truck", "crate", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[4],
};
