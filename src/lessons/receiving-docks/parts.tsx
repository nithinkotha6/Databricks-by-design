"use client";

import { motion } from "framer-motion";
import { useAmbient } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Bot, Crate, type BeaconState } from "@/sim/primitives/objects";
import { Box, Floor } from "@/sim/primitives/shapes";
import { FloorText, GHOST, Hovered, info, INK, Lift, NSS, useMark, type HoverProp } from "../security-office/parts";
import { BRONZE_BAY, DEPOTS, DESK, DOORS, GATE_C, LANE_R, MAIN_R, SINK_C, SLOTS_PER_LANE, TEMPLATE_BOARD, WALL, WALL_SEGMENTS, YARD_EAST_C, ZONES, slotAt, type DepotId } from "./world";
import { LANDING, TARGET, fmtFileSize, type FeedFile, type SchemaColumn } from "./estate";

/*
 * Parts of the Receiving Docks (Visual Bible 8.13 and 15.10). Pure functions of their props, drawn in world space inside <World>. Every part
 * carries a hover card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and
 * `hover={{ real: "…" }}` overrides fields. A part that CONTAINS other hoverable parts never draws them (no double wrapping): the Doorbells, the
 * Receipt roll and the Ticket queue of the dock are siblings you place (the DockBase in bases.tsx does it).
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; all default to 0 for parts that move, so draw
 * them at c = 0, r = 0 inside a `Mover` (from "../spark-floor", re-exported by this kit). Marks and text keep their size ON SCREEN at every zoom
 * (they read the step's resting station); the board's field rows and the schema card text scale with the object instead.
 * Colours come only from CSS variables: both themes work. Amber is a signal (a mismatch, late); crimson hazard stripes mean failure only.
 *
 * Files        <FileEnvelope c r h? name? format="parquet|json|csv" state="waiting|checked|late|duplicate" label? scale? />
 *                 `raw-delivery`: a parquet file is a kraft crate, json / csv a kraft envelope. checked = a green ✓, late = an amber LATE tag,
 *                 duplicate = ghosted with an ALREADY RECEIVED stamp. `label` prints the file name above it.
 *              <DeliveryCart c r h? state="arriving|unloaded" load? scale? />      `delivery-cart`: arriving carries `load` kraft pieces (default 3)
 *              <SourceDepot f? id="A|B" name? caption? state="idle|dispatching" tray? />   `source-depot` (default footprint DEPOTS[id]); A is the
 *                 scenario depot ("illustrative scenario" caption)
 *              <SupplierTruck c r h? state="scheduled|unloading" label? scale? />  `supplier-truck` (Lakeflow Connect): scheduled shows a clock
 *              <SupplierBuilding f? name? />                                       the off-campus supplier (a database / SaaS app); no dictionary id
 * Yard         <LandingLot lanes?=4 sign? />            `landing-lot`: the yard floor, the lane roads, a slot tick per file slot, a path sign
 *              <ListingClerk c r h? state="walking|counting" calls? scale? />      `listing-clerk`: a clipboard bot; `calls` prints the list-call counter
 * Dock         <ReceivingDock labels? active? shut? />  `receiving-dock`: the wall with four door gaps and lintels, lamps (`active` door numbers
 *                 light green: checking in), shutters (`shut`), door labels (4 strings), and the clerk desk
 *              <Doorbell c r h? state="silent|ringing" scale? />                   `doorbell`: ringing = the bell swings and ripples spread
 *              <Ticket c r h? label? scale? />                                     a queue ticket (draw it in a Mover along `ticketPath(k)`)
 *              <TicketQueue c r h? tickets? />                                     `ticket-queue`: a dispenser; tickets waiting are fanned on top
 *              <ReceiptRoll c r h? lines? state="idle|printing|duplicate" scale? />   `receipt-roll`: a printer with a paper strip of `lines` (newest
 *                 last, the last 4 show); `duplicate` stamps the last attempt ALREADY RECEIVED and prints no new line
 *              <CheckoffList c r h? checked total? />                              `checkoff-list`: COPY INTO's clipboard of delivery slips
 * Template     <PackingTemplate fields version? state="matching|mismatch" flag? />  `packing-template`: the board (at TEMPLATE_BOARD) and the scan
 *                 gate across the belt (at GATE_C). mismatch = the header and the gate flash amber, a caution pad stops the belt; `flag` names the
 *                 field row that does not match
 *              <SchemaCard c r h? version state="current|superseded" />            `schema-card`: a numbered card (v0, v1); superseded = ghosted
 *              <RescuedBin c? r? h? state="empty|holding" count? />               `rescued-bin`: an open bin marked "?" (default BIN_AT)
 * Exit         <SinkGate c? state="open|rejecting|merging" />                      `sink-gate`: Delta's schema check across the belt; rejecting =
 *                 crimson hazard stripes (an incompatible write), merging = blue (mergeSchema)
 *              <BronzeBay f? rows? />                                              the bronze table where records leave (a Stack of crates)
 *
 * Shared helpers: Chip (a tone-coloured label plate), Stamp (a rubber stamp), re-exports of Hovered, info, Lift, useMark, Plaque.
 */

export { Hovered, info, Lift, Plaque, useMark, type HoverProp } from "../security-office/parts";

const NS = NSS;
const bot = (s: number, scale: number): number => Math.max(1, 0.5 / s) * scale;

/* ── Labels and stamps ────────────────────────────────────────────────────────────────────── */

export type ChipTone = "paper" | "amber" | "info" | "success" | "danger";
const TONES: Record<ChipTone, { fill: string; stroke: string; text: string }> = {
  paper: { fill: "var(--mat-paper-top)", stroke: "var(--mat-paper-edge)", text: INK },
  amber: { fill: "var(--warning-tint)", stroke: "var(--warning-fill)", text: "var(--warning-text)" },
  info: { fill: "var(--info-tint)", stroke: "var(--info-fill)", text: "var(--info-text)" },
  success: { fill: "var(--success-tint)", stroke: "var(--success-fill)", text: "var(--success-text)" },
  danger: { fill: "var(--danger-tint)", stroke: "var(--danger-fill)", text: "var(--danger-text)" },
};

/** A small mono label plate in a tone, centred (or anchored) at the SCREEN point (x, y) of a world group; `size` is the font size in world units. */
export function Chip({ x, y, text, size, tone = "paper", anchor = "middle" }: { x: number; y: number; text: string; size: number; tone?: ChipTone; anchor?: "start" | "middle" | "end" }) {
  const t = TONES[tone];
  const w = text.length * size * 0.6 + size;
  const h = size * 1.55;
  const x0 = anchor === "middle" ? -w / 2 : anchor === "start" ? 0 : -w;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={x0} y={-h / 2} width={w} height={h} rx={size * 0.25} fill={t.fill} stroke={t.stroke} strokeWidth={0.75} style={NS} />
      <text x={x0 + w / 2} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={600} fill={t.text}>
        {text}
      </text>
    </g>
  );
}

/** A rubber stamp (blue ink, tilted): ALREADY RECEIVED on a duplicate. Not crimson: a duplicate is turned away, not a failure. */
export function Stamp({ x, y, text = "ALREADY RECEIVED", size, tilt = -8 }: { x: number; y: number; text?: string; size: number; tilt?: number }) {
  const w = text.length * size * 0.6 + size * 1.2;
  const h = size * 1.9;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={size * 0.2} fill="var(--info-tint)" fillOpacity={0.92} stroke="var(--info-text)" strokeWidth={1.5} style={NS} />
      <text x={0} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={800} fill="var(--info-text)" letterSpacing={0.4}>
        {text}
      </text>
    </g>
  );
}

/* ── Files and carts ──────────────────────────────────────────────────────────────────────── */

export type FileState = "waiting" | "checked" | "late" | "duplicate";

export interface FileEnvelopeProps {
  c?: number;
  r?: number;
  h?: number;
  name?: string;
  format?: FeedFile["format"];
  state?: FileState;
  /** Print the file name above the file. */
  label?: boolean;
  /** Size in bytes, shown in the hover card. */
  bytes?: number;
  scale?: number;
  hover?: HoverProp;
}

const FILE_TEXT: Record<FileState, string> = {
  waiting: "Delivered to the landing zone, not checked in yet",
  checked: "Checked in: it is on the receipt roll",
  late: "Arrived after files with a higher sequence number: arrival order is not file order",
  duplicate: "A re-delivery of a path already on the receipt roll: ghosted and turned away",
};

/** `raw-delivery`: a file. A parquet file is a kraft crate; json and csv are kraft envelopes. */
export function FileEnvelope({ c = 0, r = 0, h = 0, name, format = "parquet", state = "waiting", label, bytes, scale = 1, hover }: FileEnvelopeProps) {
  const { px } = useMark();
  const crate = format === "parquet";
  const size = 0.62 * scale;
  const top = crate ? 0.75 * size : 0.09;
  const [x, y] = W(c, r, h + top);
  const ghost = state === "duplicate";
  const fs = px(6.5);
  const fw = 0.7 * scale;
  const fd = 0.5 * scale;
  const flap = [W(c - fw / 2, r + fd / 2, 0.09), W(c, r, 0.09), W(c + fw / 2, r + fd / 2, 0.09)];
  return (
    <Hovered
      i={info(crate ? "crate" : "envelope", `DELIVERY${name ? ` · ${name.toUpperCase()}` : ""}`, name ? `${name} (${format}${bytes ? `, ${fmtFileSize(bytes)}` : ""})` : `A ${format} file`, FILE_TEXT[state])}
      hover={hover}
    >
      <g style={ghost ? GHOST : undefined}>
        <Lift h={h}>
          {crate ? <Crate c={c - size / 2} r={r - size / 2} layer="raw" size={size} slip /> : <Box f={{ c0: c - fw / 2, c1: c + fw / 2, r0: r - fd / 2, r1: r + fd / 2, h: 0.09 }} mat="raw" shadow={false} />}
          {!crate && <polyline points={pts(flap)} fill="none" stroke="var(--mat-raw-edge)" strokeWidth={0.75} opacity={0.7} style={NS} />}
        </Lift>
        {state === "checked" && (
          <g transform={`translate(${x} ${y - px(7)})`}>
            <circle r={px(4.5)} fill="var(--success-fill)" />
            <path d={`M${-px(2.2)} 0L${-px(0.6)} ${px(1.8)}L${px(2.4)} ${-px(1.8)}`} fill="none" stroke="white" strokeWidth={px(1.3)} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {state === "late" && <Chip x={x} y={y - px(8)} text="LATE" size={px(6)} tone="amber" />}
        {label && name && <Chip x={x} y={y - px(state === "waiting" ? 8 : 18)} text={name} size={fs} />}
      </g>
      {ghost && <Stamp x={x} y={y - px(10)} size={px(5.5)} />}
    </Hovered>
  );
}

export type CartState = "arriving" | "unloaded";

/** `delivery-cart`: a machine cart (0.8 t). Arriving: it carries kraft pieces; unloaded: an empty bed. Drawn like the cart of the factory tour. */
export function DeliveryCart({ c = 0, r = 0, h = 0, state = "arriving", load = 3, hover }: { c?: number; r?: number; h?: number; state?: CartState; load?: number; scale?: number; hover?: HoverProp }) {
  const n = Math.max(0, Math.min(4, load));
  return (
    <Hovered i={info("delivery-cart", "DELIVERY CART", "A file landing", state === "arriving" ? "Bringing deliveries from a source depot" : "Unloaded: the deliveries are in the landing lot")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.4, c1: c + 0.4, r0: r - 0.4, r1: r + 0.4, h: 0.3 }} mat="machine" />
          {state === "unloaded" && <Box f={{ c0: c - 0.32, c1: c + 0.32, r0: r - 0.32, r1: r + 0.32, h: 0.33 }} mat="belt" shadow={false} />}
          {state === "arriving" &&
            Array.from({ length: n }, (_, i) => (
              <Box key={i} f={{ c0: c - 0.3 + (i % 2) * 0.05, c1: c + 0.3 + (i % 2) * 0.05, r0: r - 0.28, r1: r + 0.28, h: 0.3 + (i + 1) * 0.09 }} mat="raw" shadow={false} />
            ))}
        </Lift>
      </g>
    </Hovered>
  );
}

/** `source-depot`: a 2 × 2 × 1 t machine building with a dispatch bay on its east face, a tray of outgoing deliveries, a nameplate and a beacon. */
export function SourceDepot({ f, id = "A", name, caption, state = "idle", tray = 3, hover }: { f?: Footprint; id?: DepotId; name?: string; caption?: string; state?: "idle" | "dispatching"; tray?: number; hover?: HoverProp }) {
  const { s, px } = useMark();
  const fp = f ?? DEPOTS[id];
  const title = name ?? (id === "A" ? "QLIK REPLICATE" : "PARTNER FILES");
  const sub = caption ?? (id === "A" ? LANDING.scenarioLabel : undefined);
  const bay = [W(fp.c1, fp.r0 + 0.5, 0), W(fp.c1, fp.r1 - 0.5, 0), W(fp.c1, fp.r1 - 0.5, 0.65), W(fp.c1, fp.r0 + 0.5, 0.65)];
  const [px0, py0] = W((fp.c0 + fp.c1) / 2, (fp.r0 + fp.r1) / 2, fp.h);
  const beacon: BeaconState = state === "dispatching" ? "blue" : "green";
  return (
    <Hovered i={info("source-depot", `SOURCE DEPOT · ${title}`, id === "A" ? "External source system (writes change files)" : "External source system (an app that writes files)", state === "dispatching" ? "A cart leaves with a delivery" : "Idle: waiting to write the next file")} hover={hover}>
      <g>
        <Box f={fp} mat="machine" />
        <polygon points={pts(bay)} fill="var(--mat-belt-base)" />
        <Box f={{ c0: fp.c1 + 0.1, c1: fp.c1 + 0.7, r0: fp.r0 + 0.1, r1: fp.r0 + 0.6, h: 0.08 }} mat="belt" shadow={false} />
        {Array.from({ length: Math.min(3, tray) }, (_, i) => (
          <Box key={i} f={{ c0: fp.c1 + 0.15, c1: fp.c1 + 0.6, r0: fp.r0 + 0.15, r1: fp.r0 + 0.5, h: 0.12 + i * 0.05 }} mat="raw" shadow={false} />
        ))}
        <Beacon c={fp.c1 - 0.3} r={fp.r0 + 0.3} h={fp.h} state={beacon} scale={Math.max(1, 0.5 / s)} />
        <Chip x={px0} y={py0 - px(12)} text={title} size={px(7.5)} />
        {sub && <Chip x={px0} y={py0 - px(24)} text={sub} size={px(6.5)} tone="amber" />}
      </g>
    </Hovered>
  );
}

/** The off-campus supplier building (a database or a SaaS app) a managed connector reads from. No dictionary id: hover `real` names what it stands for. */
export function SupplierBuilding({ f, name = "SQL SERVER", hover }: { f?: Footprint; name?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const fp = f ?? { c0: 1.4, c1: 4.2, r0: 18.4, r1: 21.2, h: 1.1 };
  const [x, y] = W((fp.c0 + fp.c1) / 2, (fp.r0 + fp.r1) / 2, fp.h);
  return (
    <Hovered i={info("source-depot", `SUPPLIER · ${name}`, "Source database or SaaS app (Lakeflow Connect reads it directly)", "Off campus: a supported database or SaaS app")} hover={hover}>
      <g>
        <Box f={fp} mat="machine" dashed />
        <Chip x={x} y={y - px(12)} text={name} size={px(7.5)} />
      </g>
    </Hovered>
  );
}

export type TruckState = "scheduled" | "unloading";

/** `supplier-truck` (Lakeflow Connect): a truck from an off-campus supplier (1.5 × 0.8 × 0.8 t), heading east. Scheduled: a clock; unloading: the load spills onto the bay. */
export function SupplierTruck({ c = 0, r = 0, h = 0, state = "scheduled", label, hover }: { c?: number; r?: number; h?: number; state?: TruckState; label?: string; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 1.0);
  const body: Footprint = { c0: c - 0.75, c1: c + 0.3, r0: r - 0.4, r1: r + 0.4, h: 0.8 };
  const cab: Footprint = { c0: c + 0.3, c1: c + 0.75, r0: r - 0.4, r1: r + 0.4, h: 0.58 };
  const wheel = (cc: number, rr: number) => <Box key={`${cc}${rr}`} f={{ c0: cc - 0.13, c1: cc + 0.13, r0: rr - 0.05, r1: rr + 0.05, h: 0.2 }} mat="belt" shadow={false} />;
  const ck = px(7);
  return (
    <Hovered i={info("supplier-truck", `SUPPLIER TRUCK${label ? ` · ${label.toUpperCase()}` : ""}`, "Lakeflow Connect managed connector", state === "scheduled" ? "Runs on a schedule: pulls the changes from the source, no files in your storage" : "Unloading changes straight into the table")} hover={hover}>
      <g>
        <Lift h={h}>
          {[wheel(c - 0.45, r - 0.4), wheel(c + 0.45, r - 0.4)]}
          <Box f={body} mat="crate" />
          <Box f={cab} mat="machine" />
          <polygon points={pts(boxFaces(WORLD_SPACE, cab).right)} fill="var(--mat-glass)" opacity={0.35} />
          {[wheel(c - 0.45, r + 0.4), wheel(c + 0.45, r + 0.4)]}
          {state === "unloading" && Array.from({ length: 3 }, (_, i) => <Box key={i} f={{ c0: c + 0.9 + i * 0.28, c1: c + 1.15 + i * 0.28, r0: r - 0.15, r1: r + 0.15, h: 0.15 }} mat="raw" shadow={false} />)}
        </Lift>
        <g transform={`translate(${x} ${y - px(6)})`}>
          {state === "scheduled" ? (
            <g>
              <circle r={ck} fill="var(--mat-paper-top)" stroke="var(--info-fill)" strokeWidth={1.5} style={NS} />
              <path d={`M0 ${-ck * 0.6}V0L${ck * 0.45} ${ck * 0.3}`} fill="none" stroke={INK} strokeWidth={1.25} strokeLinecap="round" style={NS} />
            </g>
          ) : (
            <Chip x={0} y={0} text="UNLOADING" size={px(6)} tone="info" />
          )}
        </g>
      </g>
    </Hovered>
  );
}

/* ── The yard ─────────────────────────────────────────────────────────────────────────────── */

/** `landing-lot`: the yard floor (a kraft tint), the lane roads and a tick for every file slot; the sign names the path (an illustrative scenario). */
export function LandingLot({ lanes = 4, sign = true, hover }: { lanes?: number; sign?: boolean; hover?: HoverProp }) {
  const { px } = useMark();
  const yard = ZONES.yard;
  const [sx, sy] = W(yard.c0 + 0.5, yard.r0 + 0.3, 0.9);
  return (
    <Hovered i={info("landing-lot", "LANDING LOT", LANDING.url, `Where deliveries land: ${LANDING.scenarioLabel} (Qlik Replicate writes the files)`)} hover={hover}>
      <g>
        <Floor f={yard} tint="raw" stroke="var(--scene-lane)" dash="6 4" />
        {LANE_R.slice(0, lanes).map((r, k) => {
          const slots = Array.from({ length: SLOTS_PER_LANE }, (_, i) => slotAt(k, i));
          const d = slots.map(([c, rr]) => `M${W(c - 0.2, rr)[0]} ${W(c - 0.2, rr)[1]}L${W(c, rr - 0.15)[0]} ${W(c, rr - 0.15)[1]}L${W(c + 0.2, rr)[0]} ${W(c + 0.2, rr)[1]}L${W(c, rr + 0.15)[0]} ${W(c, rr + 0.15)[1]}Z`).join("");
          return (
            <g key={r}>
              <Floor f={{ c0: yard.c0 + 0.2, c1: YARD_EAST_C, r0: r - 0.6, r1: r + 0.6, h: 0 }} fill="color-mix(in srgb, var(--mat-belt-base) 14%, transparent)" />
              <path d={d} fill="none" stroke="var(--scene-lane)" strokeWidth={0.75} opacity={0.8} style={NS} />
            </g>
          );
        })}
        {sign && <Chip x={sx} y={sy - px(8)} text="landing · qlik_replicate/orders/" size={px(7)} anchor="start" />}
      </g>
    </Hovered>
  );
}

/** `listing-clerk`: a clipboard bot that walks the lanes. `calls` prints the list-call counter above it; counting rings the counter. */
export function ListingClerk({ c = 0, r = 0, h = 0, state = "walking", calls, scale = 1, hover }: { c?: number; r?: number; h?: number; state?: "walking" | "counting"; calls?: number; scale?: number; hover?: HoverProp }) {
  const { s, px } = useMark();
  const k = bot(s, scale);
  const [x, y] = W(c, r, h);
  return (
    <Hovered
      i={info("listing-clerk", "LISTING CLERK", "Directory listing mode", `${state === "counting" ? "Counting the list calls: " : "Walking every lane with a clipboard: "}the cost grows with the number of files in the directory`)}
      hover={hover}
    >
      <g>
        <Bot c={c} r={r} h={h} kind="reader" light={state === "counting" ? "amber" : "green"} scale={k} />
        {calls !== undefined && <Chip x={x} y={y - 22 * k - px(10)} text={`LIST CALLS ${calls.toLocaleString("en-US")}`} size={px(6.5)} tone={state === "counting" ? "amber" : "paper"} />}
      </g>
    </Hovered>
  );
}

/* ── The dock ─────────────────────────────────────────────────────────────────────────────── */

/**
 * `receiving-dock`: dock doors on the campus's west wall (here a wall with four gaps, one per lane), lintels with a lamp each, and the clerk desk.
 * `labels` prints a plate above each door (4 strings, "" skips), `active` lists the doors checking in (green lamp), `shut` the doors with a shutter down.
 */
export function ReceivingDock({ labels = [], active = [], shut = [], hover }: { labels?: readonly string[]; active?: readonly number[]; shut?: readonly number[]; hover?: HoverProp }) {
  const { s, px } = useMark();
  return (
    <Hovered i={info("receiving-dock", "RECEIVING DOCK", "Auto Loader", active.length ? "Checking in the deliveries that reach its doors" : "Listening: every door waits for a delivery")} hover={hover}>
      <g>
        {WALL_SEGMENTS.map((seg, i) => (
          <g key={i}>
            <Box f={seg} mat="machine" />
            {i < DOORS.length && (
              <g>
                <Floor f={{ c0: WALL.c0 - 0.1, c1: WALL.c1 + 0.1, r0: DOORS[i].gap[0], r1: DOORS[i].gap[1], h: 0 }} fill="color-mix(in srgb, var(--mat-belt-base) 45%, transparent)" />
                {shut.includes(i) && <Box f={{ c0: WALL.c0 + 0.35, c1: WALL.c0 + 0.85, r0: DOORS[i].gap[0], r1: DOORS[i].gap[1], h: 1.7 }} mat="belt" shadow={false} />}
                <Lift h={1.7}>
                  <Box f={{ c0: WALL.c0, c1: WALL.c1, r0: DOORS[i].gap[0], r1: DOORS[i].gap[1], h: WALL.h - 1.7 }} mat="machine" shadow={false} />
                </Lift>
                <Beacon c={WALL.c1 - 0.2} r={DOORS[i].gap[1] - 0.3} h={WALL.h} state={active.includes(i) ? "green" : "off"} scale={Math.max(1, 0.5 / s)} />
                {labels[i] && (() => {
                  const [x, y] = W(WALL.c0 + 0.6, DOORS[i].r, WALL.h);
                  return <Chip x={x} y={y - px(30)} text={labels[i]} size={px(7)} />;
                })()}
              </g>
            )}
          </g>
        ))}
        <Box f={DESK} mat="machine">
          <Box f={{ ...DESK, c0: DESK.c0 + 0.1, c1: DESK.c1 - 0.1, r0: DESK.r0 + 0.1, r1: DESK.r1 - 0.1, h: DESK.h + 0.04 }} mat="paper" shadow={false} />
        </Box>
      </g>
    </Hovered>
  );
}

/** `doorbell`: a bell on a door lintel. Ringing: it swings and ripples spread (a file event). Silent: still. Default position: the lintel top of door 0. */
export function Doorbell({ c = 0, r = 0, h = 0, state = "silent", scale = 1, hover }: { c?: number; r?: number; h?: number; state?: "silent" | "ringing"; scale?: number; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(5) * scale;
  const ringing = state === "ringing";
  return (
    <Hovered i={info("doorbell", "DOORBELL", "File notification (file event)", ringing ? "Rings for every new file: a ticket drops in the queue" : "Silent: no new file at this door")} hover={hover}>
      <g transform={`translate(${x} ${y})`}>
        {ringing &&
          [0, 1, 2].map((i) =>
            ambient ? (
              <motion.circle
                key={i}
                cy={-rad}
                r={rad}
                fill="none"
                stroke="var(--info-fill)"
                strokeWidth={1.5}
                style={NS}
                animate={{ r: [rad, rad * 3.6], opacity: [0.8, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.45, ease: "easeOut" }}
              />
            ) : (
              <circle key={i} cy={-rad} r={rad * (1.6 + i * 0.9)} fill="none" stroke="var(--info-fill)" strokeWidth={1.5} opacity={0.65 - i * 0.2} style={NS} />
            ),
          )}
        <motion.g animate={ringing && ambient ? { rotate: [-14, 14, -14] } : { rotate: 0 }} transition={ringing && ambient ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" } : undefined} style={{ originY: "0px" }}>
          <path d={`M${-rad} 0A${rad} ${rad} 0 0 1 ${rad} 0Z`} transform={`translate(0 ${-rad * 0.3})`} fill={ringing ? "var(--info-fill)" : "var(--mat-machine-top)"} stroke="var(--mat-machine-edge)" strokeWidth={1} style={NS} />
          <circle cy={rad * 0.15} r={rad * 0.28} fill="var(--mat-machine-edge)" />
        </motion.g>
      </g>
    </Hovered>
  );
}

/** A queue ticket (small paper slip). Draw it at c = 0, r = 0 inside a Mover along `ticketPath(k)` (no hover card unless asked). */
export function Ticket({ c = 0, r = 0, h = 0, label, hover = false }: { c?: number; r?: number; h?: number; label?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(15);
  const hh = px(9);
  return (
    <Hovered i={info("ticket-queue", `TICKET${label ? ` · ${label.toUpperCase()}` : ""}`, "File notification message", "One ticket per new file")} hover={hover}>
      <g transform={`translate(${x} ${y - hh})`}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.2} fill="var(--mat-paper-top)" stroke="var(--info-fill)" strokeWidth={1.25} style={NS} />
        <line x1={-w * 0.3} y1={0} x2={w * 0.3} y2={0} stroke={INK} strokeWidth={1} opacity={0.5} style={NS} />
      </g>
    </Hovered>
  );
}

/** `ticket-queue`: a ticket dispenser (0.4 × 0.4 × 0.8 t). `tickets` waiting are fanned on top (up to 4 drawn, the count printed). */
export function TicketQueue({ c = 0, r = 0, h = 0, tickets = 0, hover }: { c?: number; r?: number; h?: number; tickets?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.8);
  const w = px(15);
  const hh = px(9);
  return (
    <Hovered i={info("ticket-queue", "TICKET QUEUE", "Notification queue", tickets > 0 ? `${tickets} ticket${tickets === 1 ? "" : "s"} waiting: one per new file` : "Empty: no new file events")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.2, c1: c + 0.2, r0: r - 0.2, r1: r + 0.2, h: 0.8 }} mat="machine" />
        </Lift>
        {Array.from({ length: Math.min(4, tickets) }, (_, i) => (
          <rect key={i} x={-w / 2 + x + i * px(2.5)} y={y - hh * 1.3 - i * px(2.5)} width={w} height={hh} rx={hh * 0.2} fill="var(--mat-paper-top)" stroke="var(--info-fill)" strokeWidth={1.25} style={NS} />
        ))}
        {tickets > 0 && <Chip x={x} y={y - hh * 1.3 - px(14)} text={`×${tickets}`} size={px(6.5)} tone="info" />}
      </g>
    </Hovered>
  );
}

export type RollState = "idle" | "printing" | "duplicate";

/**
 * `receipt-roll`: a receipt printer with a paper strip, one line per checked-in file (Auto Loader's file log in the checkpoint). `lines` newest last
 * (the last 4 show); `duplicate` stamps the strip ALREADY RECEIVED: the attempt prints no line.
 */
export function ReceiptRoll({ c = 0, r = 0, h = 0, lines = [], state = "idle", scale = 1, hover }: { c?: number; r?: number; h?: number; lines?: readonly string[]; state?: RollState; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.3);
  const fs = px(6) * scale;
  const shown = lines.slice(-4);
  const width = Math.max(shown.reduce((m, l) => Math.max(m, l.length), 8) * fs * 0.6 + fs * 1.6, px(46));
  const top = y + px(6);
  return (
    <Hovered
      i={info("receipt-roll", "RECEIPT ROLL", "Auto Loader file log (checkpoint, RocksDB)", state === "duplicate" ? "ALREADY RECEIVED: a re-delivered path is rejected, nothing is printed" : "One line per checked-in file: nothing is checked in twice")}
      hover={hover}
    >
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.35, c1: c + 0.35, r0: r - 0.25, r1: r + 0.25, h: 0.3 }} mat="machine" />
        </Lift>
        <g transform={`translate(${x} ${y})`}>
          <ellipse rx={px(8) * scale} ry={px(4) * scale} cy={-px(4) * scale} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NS} />
          <ellipse rx={px(2.6) * scale} ry={px(1.3) * scale} cy={-px(4) * scale} fill="var(--mat-paper-edge)" />
        </g>
        {shown.length > 0 && (
          <g>
            <rect x={x - width / 2} y={top} width={width} height={shown.length * fs * 1.5 + fs} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NS} />
            {shown.map((l, i) => (
              <text key={i} x={x - width / 2 + fs * 0.6} y={top + fs * 1.3 + i * fs * 1.5} className="font-mono" fontSize={fs} fill={INK} dominantBaseline="central">
                {l}
              </text>
            ))}
          </g>
        )}
        {state === "duplicate" && <Stamp x={x} y={top + (shown.length * fs * 1.5 + fs) / 2} size={px(5.5) * scale} />}
        {state === "printing" && <rect x={x - width / 2} y={top - 1} width={width} height={2} fill="var(--info-fill)" />}
      </g>
    </Hovered>
  );
}

/** `checkoff-list`: COPY INTO's clipboard of delivery slips: `checked` of `total` rows ticked. Stands on a post (default surface h 0.9). */
export function CheckoffList({ c = 0, r = 0, h = 0.9, checked = 0, total = 6, hover }: { c?: number; r?: number; h?: number; checked?: number; total?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(34);
  const rows = Math.min(6, total);
  const rh = px(7);
  const hh = rows * rh + px(10);
  return (
    <Hovered i={info("checkoff-list", "CHECKOFF LIST", "COPY INTO loaded-file state", `${checked} of ${total} delivery slips checked off: files already loaded are skipped`)} hover={hover}>
      <g>
        <Box f={{ c0: c - 0.05, c1: c + 0.05, r0: r - 0.05, r1: r + 0.05, h }} mat="machine" shadow={false} />
        <g transform={`translate(${x} ${y - hh})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(2)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NS} />
          <rect x={-w * 0.2} y={-px(2)} width={w * 0.4} height={px(4)} rx={px(1.5)} fill="var(--mat-machine-base)" />
          {Array.from({ length: rows }, (_, i) => (
            <g key={i} transform={`translate(0 ${px(8) + i * rh})`}>
              <rect x={-w / 2 + px(4)} y={-px(2)} width={px(4)} height={px(4)} fill="none" stroke={INK} strokeWidth={0.75} style={NS} />
              {i < checked && <path d={`M${-w / 2 + px(4.5)} 0L${-w / 2 + px(5.8)} ${px(1.5)}L${-w / 2 + px(8.4)} ${-px(2.4)}`} fill="none" stroke="var(--success-fill)" strokeWidth={px(1.3)} strokeLinecap="round" strokeLinejoin="round" />}
              <line x1={-w / 2 + px(11)} y1={0} x2={w / 2 - px(4)} y2={0} stroke={INK} strokeWidth={1} opacity={i < checked ? 0.35 : 0.7} style={NS} />
            </g>
          ))}
        </g>
      </g>
    </Hovered>
  );
}

/* ── The template ─────────────────────────────────────────────────────────────────────────── */

export type TemplateState = "matching" | "mismatch";

/**
 * `packing-template`: the master packing template on its stand (north of the main belt, at TEMPLATE_BOARD) listing the expected fields, and the scan
 * gate across the belt (at GATE_C). Mismatch: the header and the gate flash amber and a caution pad stops the belt; `flag` marks the field row that
 * does not match (an amber row). `version` is printed in the header.
 */
export function PackingTemplate({ fields, version = 0, state = "matching", flag, f = TEMPLATE_BOARD, hover }: { fields: readonly SchemaColumn[]; version?: number; state?: TemplateState; flag?: string; f?: Footprint; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const mismatch = state === "mismatch";
  const lift = 0.5;
  const top = f.h;
  const headerH = 0.38;
  const rows = Math.max(1, Math.min(6, fields.length));
  const rowH = (top - lift - headerH - 0.12) / rows;
  const pad = 0.2;
  const fs = Math.min(9, Math.max(6, px(6.5)));
  const g = (c: number, hh: number) => W(c, f.r1, hh);
  const band = (hi: number, lo: number) => [g(f.c0 + pad, hi), g(f.c1 - pad, hi), g(f.c1 - pad, lo), g(f.c0 + pad, lo)];
  const gate = { c: GATE_C, half: 1.15 };
  const beam: Footprint = { c0: gate.c - 0.12, c1: gate.c + 0.12, r0: MAIN_R - gate.half, r1: MAIN_R + gate.half, h: 0.22 };
  const beamFaces = boxFaces(WORLD_SPACE, { ...beam, h: 0.22 });
  return (
    <Hovered
      i={info("packing-template", "PACKING TEMPLATE", `Data schema (v${version})`, mismatch ? "A parcel does not match the template: the belt stops until the template is updated" : "Every parcel is matched field by field against the template")}
      hover={hover}
    >
      <g>
        <Box f={{ c0: gate.c - 0.12, c1: gate.c + 0.12, r0: MAIN_R - gate.half - 0.25, r1: MAIN_R - gate.half, h: 1.3 }} mat="machine" />
        <Box f={{ c0: gate.c - 0.12, c1: gate.c + 0.12, r0: MAIN_R + gate.half, r1: MAIN_R + gate.half + 0.25, h: 1.3 }} mat="machine" />
        {mismatch && <Floor f={{ c0: gate.c - 1.1, c1: gate.c - 0.5, r0: MAIN_R - 0.5, r1: MAIN_R + 0.5, h: 0 }} fill="url(#lf-caution)" stroke="var(--warning-text)" strokeWidth={0.75} />}
        <Lift h={1.3}>
          <Box f={beam} mat="machine" shadow={false}>
            <polygon points={pts(beamFaces.top)} fill={mismatch ? "var(--warning-fill)" : "var(--success-fill)"} opacity={0.9} />
          </Box>
        </Lift>
        {[f.c0 + 0.3, f.c1 - 0.3].map((cc) => (
          <Box key={cc} f={{ c0: cc - 0.07, c1: cc + 0.07, r0: (f.r0 + f.r1) / 2 - 0.07, r1: (f.r0 + f.r1) / 2 + 0.07, h: lift }} mat="machine" shadow={false} />
        ))}
        <Lift h={lift}>
          <Box f={{ ...f, h: top - lift }} mat="paper" />
        </Lift>
        <motion.polygon
          points={pts(band(top - 0.02, top - headerH))}
          fill={mismatch ? "var(--warning-fill)" : "var(--mat-machine-base)"}
          animate={mismatch && ambient ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
          transition={mismatch && ambient ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : undefined}
        />
        <FloorText x={g(f.c0 + pad + 0.1, top - headerH / 2 - 0.02)[0]} y={g(f.c0 + pad + 0.1, top - headerH / 2 - 0.02)[1]} size={fs} fill={mismatch ? INK : "white"} anchor="start" weight={700}>
          {`TEMPLATE v${version}`}
        </FloorText>
        {fields.slice(0, rows).map((col, i) => {
          const mid = top - headerH - rowH * (i + 0.5) - 0.06;
          const flagged = flag === col.name;
          return (
            <g key={col.name}>
              {flagged && <polygon points={pts(band(mid + rowH / 2, mid - rowH / 2))} fill="var(--warning-tint)" stroke="var(--warning-fill)" strokeWidth={1} style={NS} />}
              <FloorText x={g(f.c0 + pad + 0.1, mid)[0]} y={g(f.c0 + pad + 0.1, mid)[1]} size={fs} anchor="start">
                {col.name}
              </FloorText>
              <FloorText x={g(f.c1 - pad - 0.1, mid)[0]} y={g(f.c1 - pad - 0.1, mid)[1]} size={fs} anchor="end" weight={500} fill={flagged ? "var(--warning-text)" : INK}>
                {flagged ? `${col.type} ≠` : col.type}
              </FloorText>
            </g>
          );
        })}
      </g>
    </Hovered>
  );
}

export type CardState = "current" | "superseded";

/** `schema-card`: a numbered template card filed behind the board (`_schemas/N`). Current: a blue top edge; superseded: ghosted. */
export function SchemaCard({ c = 0, r = 0, h = 0, version, state = "current", hover }: { c?: number; r?: number; h?: number; version: number; state?: CardState; hover?: HoverProp }) {
  const { px } = useMark();
  const cur = state === "current";
  const f: Footprint = { c0: c - 0.32, c1: c + 0.32, r0: r - 0.09, r1: r + 0.09, h: 0.8 };
  const [tx, ty] = W(c, f.r1, h + 0.4);
  return (
    <Hovered i={info("schema-card", `SCHEMA CARD · v${version}`, `Schema version (_schemas/${version})`, cur ? "The current version of the template" : "Superseded: a newer card replaced it, the old one stays on file")} hover={hover}>
      <g style={cur ? undefined : GHOST}>
        <Lift h={h}>
          <Box f={f} mat="paper" shadow={false}>
            {cur && <polygon points={pts(boxFaces(WORLD_SPACE, f).top)} fill="var(--info-fill)" />}
          </Box>
        </Lift>
        <FloorText x={tx} y={ty} size={px(8)} weight={800}>{`v${version}`}</FloorText>
      </g>
    </Hovered>
  );
}

/** `rescued-bin`: the open bin marked "?" beside the dock (neutral crate, 0.6 t). Holding: paper fragments in it, `count` printed. */
export function RescuedBin({ c = 0, r = 0, h = 0, state = "empty", count, hover }: { c?: number; r?: number; h?: number; state?: "empty" | "holding"; count?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const f: Footprint = { c0: c - 0.55, c1: c + 0.55, r0: r - 0.55, r1: r + 0.55, h: 0.7 };
  const inner = boxFaces(WORLD_SPACE, { ...f, c0: f.c0 + 0.12, c1: f.c1 - 0.12, r0: f.r0 + 0.12, r1: f.r1 - 0.12 }).top;
  const [qx, qy] = W(c, f.r1, h + 0.35);
  const [tx, ty] = W(c, r, h + f.h);
  const n = state === "holding" ? Math.max(1, Math.min(5, count ?? 1)) : 0;
  return (
    <Hovered i={info("rescued-bin", "RESCUED BIN", "Rescued data column (_rescued_data)", n ? "Holding fragments: values that did not fit the template are kept, not dropped" : "Empty: nothing has needed rescuing")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={f} mat="crate">
            <polygon points={pts(inner)} fill="var(--mat-belt-base)" opacity={0.85} />
          </Box>
          {Array.from({ length: n }, (_, i) => (
            <Box key={i} f={{ c0: c - 0.35 + (i % 3) * 0.25, c1: c - 0.15 + (i % 3) * 0.25, r0: r - 0.25 + Math.floor(i / 3) * 0.3, r1: r - 0.08 + Math.floor(i / 3) * 0.3, h: f.h + 0.05 }} mat="paper" shadow={false} />
          ))}
        </Lift>
        <FloorText x={qx} y={qy} size={px(16)} weight={800} fill="var(--mat-machine-edge)">
          ?
        </FloorText>
        {count !== undefined && n > 0 && <Chip x={tx} y={ty - px(14)} text={`×${count}`} size={px(6.5)} tone="amber" />}
      </g>
    </Hovered>
  );
}

/* ── The exit ─────────────────────────────────────────────────────────────────────────────── */

export type SinkState = "open" | "rejecting" | "merging";

const SINK_TEXT: Record<SinkState, string> = {
  open: "The write matches the table's schema: records pass",
  rejecting: "The write does not match the table's schema and schema merging is off: Delta rejects it",
  merging: "mergeSchema is on: the new column is added to the table",
};

/** `sink-gate` (not a dictionary id: its hover card has no glyph): Delta's schema check across the belt at the table. Rejecting = crimson hazard stripes on the beam, merging = a blue lamp. */
export function SinkGate({ c = SINK_C, state = "open", hover }: { c?: number; state?: SinkState; hover?: HoverProp }) {
  const { s, px } = useMark();
  const half = 1.15;
  const beam: Footprint = { c0: c - 0.12, c1: c + 0.12, r0: MAIN_R - half, r1: MAIN_R + half, h: 0.25 };
  const faces = boxFaces(WORLD_SPACE, beam);
  const lamp: BeaconState = state === "open" ? "green" : state === "merging" ? "blue" : "crimson";
  const [x, y] = W(c, MAIN_R, 1.55);
  return (
    <Hovered i={info("", "SINK GATE", "Delta schema enforcement (mergeSchema)", SINK_TEXT[state])} hover={hover}>
      <g>
        {state === "rejecting" && <Floor f={{ c0: c - 0.4, c1: c + 0.4, r0: MAIN_R - half, r1: MAIN_R + half, h: 0 }} fill="url(#lf-hazard)" opacity={0.85} />}
        <Box f={{ c0: c - 0.12, c1: c + 0.12, r0: MAIN_R - half - 0.25, r1: MAIN_R - half, h: 1.35 }} mat="machine" />
        <Box f={{ c0: c - 0.12, c1: c + 0.12, r0: MAIN_R + half, r1: MAIN_R + half + 0.25, h: 1.35 }} mat="machine" />
        <Lift h={1.35}>
          <Box f={beam} mat="machine" shadow={false}>
            {state === "rejecting" && (
              <>
                <polygon points={pts(faces.top)} fill="url(#lf-hazard)" />
                <polygon points={pts(faces.left)} fill="url(#lf-hazard)" />
              </>
            )}
          </Box>
        </Lift>
        <Beacon c={c} r={MAIN_R - half - 0.12} h={1.6} state={lamp} scale={Math.max(1, 0.5 / s)} />
        <Chip x={x} y={y - px(10)} text="DELTA" size={px(6.5)} />
      </g>
    </Hovered>
  );
}

/** The bronze table where records leave the docks (a Stack of crates at BRONZE_BAY); `rows` is printed on a plate when given. */
export function BronzeBay({ f = BRONZE_BAY, rows, hover }: { f?: Footprint; rows?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  return (
    <Hovered i={info("crate", `BRONZE · ${TARGET.table}`, `${TARGET.table} (Delta table)`, "Where the ingested records land")} hover={hover}>
      <g>
        <Box f={f} mat="bronze" sheen />
        <Chip x={x} y={y - px(10)} text={TARGET.table} size={px(6.5)} />
        {rows && <Chip x={x} y={y - px(22)} text={rows} size={px(6.5)} tone="success" />}
      </g>
    </Hovered>
  );
}
