"use client";

import { useEffect, useId, type ReactNode } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useAmbient, useSim, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { IdPuck } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Box } from "@/sim/primitives/shapes";
import { BADGE_DESK, KEY_BOX_AT, OFFICE, RECORDS_BOARD } from "./world";

/*
 * Governance parts of the Security Office (Visual Bible 8.11 and 15.9). Pure functions of their props (and, for `LineageThread` and
 * `RecordsBoard`, of a progress value or a row list), drawn in world space inside <World>. Every part carries a hover card with the factory
 * name, the real name (and objectId) and a one-line description; `hover={false}` drops it and `hover={{ real: "…" }}` overrides fields.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; both default to 0 for parts that move,
 * so draw them at c = 0, r = 0 inside a `Mover` (from "../spark-floor", re-exported by this kit). Footprint parts take `f`.
 * Marks and text keep their size ON SCREEN at every zoom (they read the step's resting station), so labels stay readable.
 * Colours come only from CSS variables (`--gov-*`, `--mat-*`, `--success-fill`, `--danger-fill`, `--info-fill`): both themes work.
 *
 * Identity       <UserPuck c r h initials name? email? state="active|removed" badge? scale? />   `id-card` (initials puck, no face)
 *                <ServiceBadge c r h name? />                                                    `service-badge` (a gear on the card)
 *                <GroupStack c r h name members />                                               `group-stack` (stack of cards, member count)
 *                <QueryToken />   the `query-token` lava puck (draw it inside a `Mover`; same as the planning office's)
 * Access         <SecurityOfficeBuilding f? />          `security-office` (default OFFICE)
 *                <BadgeDesk f? state="idle|checking|granted|denied" />        `badge-desk`: hex scanner; denied = hazard stripes + crimson
 *                <TurnstileGate c r axis="c|r" lamp="off|open|denied" label? />  `turnstile-gate`: passage runs along `axis`; denied = hazard
 *                                                                                  stripes on the arm and floor + crimson lamp; open = green lamp, arm lifted
 *                <KeyBox c? r? h? keys? />   `key-box` (access connector) on the office's east wall (default KEY_BOX_AT)
 *                <KeyTag c r h label? />     `key-tag` (storage credential)
 *                <PadlockSign c r h state="open|locked" name? denied? />      `padlock-sign` (external location; `denied` adds hazard stripes)
 *                <EscortPass c r h progress={0..1} state? path? mode? />      `escort-pass`: countdown ring (full = just issued); issued above
 *                                                                              0.33, expiring at or below, expired at 0 (ghosted); `path` printed on it
 * Grants         <GrantBadge c r h privilege state="granted|inherited|revoked" from? />       `grant-badge`
 *                <OwnerDeed c r h owner kind="person|group" />                                `owner-deed`
 * Fine-grained   <FilterScreen c r0 r1 slots? open?: boolean[] />   `filter-screen`: a slotted screen across a bay's exit; closed slots are slats
 *                <RedactionBar f masked? cells? text? />            `redaction-bar`: masked = covers the cells; unmasked = lifted and ghosted
 *                <TagLabel c r h tag="pii" />                       `tag-label` (governed tag)
 *                <PolicyPlate c r text state="allows|blocks" />     `policy-plate` (ABAC policy; blocks = hazard stripes)
 * Lineage/audit  <LineageThread points state="drawn|highlighted" progress={0..1 | MotionValue} />   `lineage-thread`: dotted indigo; draws in
 *                <Cctv c r recording? />                   `cctv` (recording = the dot pulses)
 *                <RecordsBoard f? rows title? caption? max? width? dx? dy? />   `records-board`: `rows` newest first ({id, text, tone?}); a new id prints in on top
 *
 * Shared helpers other kit files use: NSS, INK, GHOST, info, Hovered, Lift, useMark (px(n) = n screen px in world units), hexPoints, Plaque, FloorText
 * (text painted on the floor along c). `SecurityOfficeBuilding` is drawn here, not with `SecurityOffice` from yard.tsx: that primitive paints its
 * trim slab OVER the walls of a 4 × 4 × 2 building (it only looks right for small footprints).
 */

export const NSS = { vectorEffect: "non-scaling-stroke" } as const;
export const INK = "#1B3139";

export const info = (objectId: string, factory: string, real: string, description?: string, metrics?: string[]): HoverInfo => ({ objectId, factory, real, description, metrics });

export type HoverProp = Partial<HoverInfo> | false;

/** A hover card around a part (`hover={false}` drops it). */
export function Hovered({ i, hover, children }: { i: HoverInfo; hover?: HoverProp; children: ReactNode }) {
  if (hover === false) return <>{children}</>;
  return <Hoverable info={{ ...i, ...hover }}>{children}</Hoverable>;
}

/** A part's surface height: translates its drawing up by h tiles. */
export function Lift({ h, children }: { h: number; children: ReactNode }) {
  return h ? <g transform={`translate(0 ${-h * 32})`}>{children}</g> : <>{children}</>;
}

/** Screen-constant sizing: `px(n)` is n screen pixels in world units at the step's resting station. */
export function useMark() {
  const { station } = useSim();
  return { s: station.s, px: (n: number) => n / station.s };
}

/** A pointy-top hexagon of radius r around (0, 0): the shape of every governance object. */
export const hexPoints = (r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");

/** A small screen-aligned label plate (mono text) centred, left or right anchored at (x, y); `size` is the font size in world units. */
export function Plaque({ x, y, text, size, tone = "paper", anchor = "middle" }: { x: number; y: number; text: string; size: number; tone?: "paper" | "gov"; anchor?: "start" | "middle" | "end" }) {
  const w = text.length * size * 0.6 + size;
  const h = size * 1.55;
  const x0 = anchor === "middle" ? -w / 2 : anchor === "start" ? 0 : -w;
  const fill = tone === "gov" ? "var(--gov-tint)" : "var(--mat-paper-top)";
  const stroke = tone === "gov" ? "var(--gov-base)" : "var(--mat-paper-edge)";
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={x0} y={-h / 2} width={w} height={h} rx={size * 0.25} fill={fill} stroke={stroke} strokeWidth={0.75} style={NSS} />
      <text x={x0 + w / 2} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={600} fill={tone === "gov" ? "var(--gov-tint-text)" : INK}>
        {text}
      </text>
    </g>
  );
}

export const GHOST = { opacity: "var(--ghost-opacity)" } as const;

/** Text painted on the floor along `c` (rows, column strips, cells): sheared to follow the iso c axis, at a screen-constant size. */
export function FloorText({ x, y, size, children, weight = 600, fill = INK, anchor = "middle" }: { x: number; y: number; size: number; children: ReactNode; weight?: number; fill?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text transform={`translate(${x} ${y}) matrix(1 0.5 0 1 0 0)`} x={0} y={0} textAnchor={anchor} dominantBaseline="central" className="font-mono" fontSize={size} fontWeight={weight} fill={fill}>
      {children}
    </text>
  );
}

/* ── Identity ─────────────────────────────────────────────────────────────────────────────── */

export interface UserPuckProps {
  c?: number;
  r?: number;
  h?: number;
  initials: string;
  name?: string;
  email?: string;
  state?: "active" | "removed";
  /** A green ✓ on the puck (granted). */
  badge?: boolean;
  scale?: number;
  hover?: HoverProp;
}

/** `id-card`: a person as an initials puck with an indigo band and no face; it walks the campus. `removed` ghosts it. */
export function UserPuck({ c = 0, r = 0, h = 0, initials, name, email, state = "active", badge, scale = 1, hover }: UserPuckProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const size = px(15) * scale;
  const removed = state === "removed";
  return (
    <Hovered
      i={info("id-card", `ID CARD · ${(name ?? initials).toUpperCase()}`, email ? `${email} (Microsoft Entra ID user)` : "Microsoft Entra ID user", removed ? "Removed from the directory: the card is ghosted" : "A person, drawn as initials with no face")}
      hover={hover}
    >
      <g style={removed ? GHOST : undefined}>
        <IdPuck x={x} y={y - size * 0.7} initials={initials} size={size} badge={badge} />
        {removed && <line x1={x - size * 0.5} y1={y - size * 1.2} x2={x + size * 0.5} y2={y - size * 0.2} stroke={INK} strokeWidth={1.25} style={NSS} />}
      </g>
    </Hovered>
  );
}

/** `service-badge`: a service principal: an ID card with an indigo band and a gear. */
export function ServiceBadge({ c = 0, r = 0, h = 0, name, scale = 1, hover }: { c?: number; r?: number; h?: number; name?: string; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(26) * scale;
  const hh = px(17) * scale;
  const g = hh * 0.2;
  return (
    <Hovered i={info("service-badge", `SERVICE BADGE${name ? ` · ${name.toUpperCase()}` : ""}`, `${name ?? "Service principal"} (Microsoft Entra ID service principal)`, "An identity for a job or an app, with no person behind it")} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 0.8})`}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.18} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
        <rect x={-w / 2 + 1} y={-hh / 2 + 1} width={w - 2} height={hh * 0.22} fill="var(--gov-base)" />
        <g transform={`translate(0 ${hh * 0.12})`} stroke={INK} fill="none" strokeLinecap="round">
          <circle r={g} strokeWidth={hh * 0.09} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (Math.PI / 4) * i;
            return <line key={i} x1={Math.cos(a) * g * 1.25} y1={Math.sin(a) * g * 1.25} x2={Math.cos(a) * g * 1.7} y2={Math.sin(a) * g * 1.7} strokeWidth={hh * 0.11} />;
          })}
        </g>
      </g>
    </Hovered>
  );
}

/** `group-stack`: a stack of ID cards with the member count (illustrative counts come from the estate). */
export function GroupStack({ c = 0, r = 0, h = 0, name, members, scale = 1, hover }: { c?: number; r?: number; h?: number; name: string; members: number; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(26) * scale;
  const hh = px(16) * scale;
  const off = px(2.5) * scale;
  const fs = px(7.5) * scale;
  return (
    <Hovered i={info("group-stack", `GROUP · ${name.toUpperCase()}`, `${name} (Microsoft Entra ID group)`, `${members} members (illustrative): grant to the group, not to each person`)} hover={hover}>
      <g transform={`translate(${x} ${y - hh})`}>
        {[2, 1, 0].map((k) => (
          <rect key={k} x={-w / 2 + k * off} y={-hh / 2 - k * off} width={w} height={hh} rx={hh * 0.16} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.25} style={NSS} />
        ))}
        <rect x={-w / 2 + 1} y={-hh / 2 + 1} width={w - 2} height={hh * 0.22} fill="var(--gov-base)" />
        <text x={0} y={hh * 0.17} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {`×${members}`}
        </text>
      </g>
    </Hovered>
  );
}

export { QueryPuck as QueryToken } from "../query-engine/OfficeBase";

/* ── The security office, the desk, the gates ─────────────────────────────────────────────── */

/** `security-office`: the indigo-trimmed building at the yard gate with a hex emblem (Unity Catalog's enforcement point). Drawn here (the trim goes UNDER the walls). */
export function SecurityOfficeBuilding({ f = OFFICE, hover }: { f?: Footprint; hover?: HoverProp }) {
  const { px } = useMark();
  const mid = (f.c0 + f.c1) / 2;
  const [ex, ey] = W(mid, f.r1, f.h * 0.66);
  const door = [W(mid - 0.45, f.r1, 0), W(mid + 0.45, f.r1, 0), W(mid + 0.45, f.r1, 1.0), W(mid - 0.45, f.r1, 1.0)];
  const pane = (a: number, b: number) => [W(a, f.r1, 1.6), W(b, f.r1, 1.6), W(b, f.r1, 1.15), W(a, f.r1, 1.15)];
  const rim = 0.06;
  return (
    <Hovered i={info("security-office", "SECURITY OFFICE", "Unity Catalog", "Every request is checked here before it touches data")} hover={hover}>
      <g>
        <Box f={{ ...f, c0: f.c0 - rim, c1: f.c1 + rim, r0: f.r0 - rim, r1: f.r1 + rim, h: 0.16 }} mat="gov" shadow={false} />
        <Box f={f} mat="machine">
          <polygon points={pts(door)} fill="var(--mat-machine-edge)" opacity={0.85} />
          {[pane(f.c0 + 0.35, mid - 0.7), pane(mid + 0.7, f.c1 - 0.35)].map((p, i) => (
            <polygon key={i} points={pts(p)} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
          ))}
          <g transform={`translate(${ex} ${ey})`}>
            <polygon points={hexPoints(px(9))} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
          </g>
        </Box>
        <Lift h={f.h}>
          <Box f={{ c0: f.c0 - rim, c1: f.c1 + rim, r0: f.r1 - 0.12, r1: f.r1 + rim, h: 0.12 }} mat="gov" shadow={false} />
          <Box f={{ c0: f.c1 - 0.12, c1: f.c1 + rim, r0: f.r0 - rim, r1: f.r1 - 0.12, h: 0.12 }} mat="gov" shadow={false} />
        </Lift>
      </g>
    </Hovered>
  );
}

export type DeskState = "idle" | "checking" | "granted" | "denied";

const SCANNER: Record<DeskState, string> = { idle: "#90A5B1", checking: "var(--info-fill)", granted: "var(--success-fill)", denied: "var(--danger-fill)" };
const DESK_TEXT: Record<DeskState, string> = {
  idle: "Waiting for the next badge",
  checking: "Reading the badge and looking up its grants",
  granted: "The grants cover the request",
  denied: "A privilege is missing: the request stops here",
};

/** `badge-desk`: the privilege check: a desk with a hex scanner. Denied: hazard stripes on the desk front and a crimson scanner. */
export function BadgeDesk({ f = BADGE_DESK, state = "idle", hover }: { f?: Footprint; state?: DeskState; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const faces = boxFaces(WORLD_SPACE, f);
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const rad = px(7);
  return (
    <Hovered i={info("badge-desk", "BADGE DESK", "Privilege check", DESK_TEXT[state])} hover={hover}>
      <g>
        <Box f={f} mat="machine">
          {state === "denied" && <polygon points={pts(faces.left)} fill="url(#lf-hazard)" opacity={0.9} />}
          <Box f={{ ...f, c0: f.c0 + 0.1, c1: f.c1 - 0.1, r0: f.r0 + 0.1, r1: f.r1 - 0.1, h: f.h + 0.04 }} mat="paper" shadow={false} />
        </Box>
        <g transform={`translate(${x} ${y - rad * 1.2})`}>
          <polygon points={hexPoints(rad)} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
          <motion.polygon
            points={hexPoints(rad * 0.58)}
            fill={SCANNER[state]}
            animate={state === "checking" && ambient ? { opacity: [0.45, 1, 0.45] } : { opacity: 1 }}
            transition={state === "checking" && ambient ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : undefined}
          />
        </g>
      </g>
    </Hovered>
  );
}

export type LampState = "off" | "open" | "denied";

const LAMP: Record<LampState, string> = { off: "#90A5B1", open: "var(--success-fill)", denied: "var(--danger-fill)" };
const GATE_TEXT: Record<LampState, string> = {
  off: "Waiting: a privilege check happens here",
  open: "The grants cover the request: the arm lifts",
  denied: "A privilege is missing: the arm stays down",
};

export interface TurnstileGateProps {
  c: number;
  r: number;
  /** The direction the passage runs: "c" (east, the default; the gate row of the gate zone) or "r" (south). */
  axis?: "c" | "r";
  lamp?: LampState;
  /** The privilege checked here, printed above the lamp (e.g. "USE SCHEMA"). */
  label?: string;
  hover?: HoverProp;
}

/** `turnstile-gate`: a hex-arched turnstile with a lamp. Open: green lamp, arm lifted. Denied: crimson lamp and hazard stripes (never amber). */
export function TurnstileGate({ c, r, axis = "c", lamp = "off", label, hover }: TurnstileGateProps) {
  const ambient = useAmbient();
  const { px } = useMark();
  // a = along the passage, b = across it
  const F = (a0: number, a1: number, b0: number, b1: number, h: number): Footprint =>
    axis === "c" ? { c0: c + a0, c1: c + a1, r0: r + b0, r1: r + b1, h } : { c0: c + b0, c1: c + b1, r0: r + a0, r1: r + a1, h };
  const denied = lamp === "denied";
  const arm = F(-0.09, 0.09, -0.62, 0.62, 0.14);
  const armFaces = boxFaces(WORLD_SPACE, arm);
  const stripes = boxFaces(WORLD_SPACE, { ...F(-0.32, 0.32, -0.62, 0.62, 0), h: 0 }).ground;
  const [lx, ly] = W(c, r, 1.95);
  const rad = px(6.5);
  return (
    <Hovered i={info("turnstile-gate", label ? `TURNSTILE · ${label}` : "TURNSTILE", "Privilege check", GATE_TEXT[lamp])} hover={hover}>
      <g>
        {denied && <polygon points={pts(stripes)} fill="url(#lf-hazard)" opacity={0.9} />}
        <Box f={F(-0.12, 0.12, -0.9, -0.64, 1.35)} mat="machine" />
        <Box f={F(-0.12, 0.12, 0.64, 0.9, 1.35)} mat="machine" />
        <motion.g initial={false} animate={{ opacity: lamp === "open" ? 0.22 : 1 }} transition={{ duration: sec(DUR.base), ease: EASE.standard }}>
          <Lift h={0.62}>
            <Box f={arm} mat="gov" shadow={false}>
              {denied && (
                <>
                  <polygon points={pts(armFaces.top)} fill="url(#lf-hazard)" />
                  <polygon points={pts(armFaces.left)} fill="url(#lf-hazard)" />
                  <polygon points={pts(armFaces.right)} fill="url(#lf-hazard)" />
                </>
              )}
            </Box>
          </Lift>
        </motion.g>
        <Lift h={1.35}>
          <Box f={F(-0.14, 0.14, -0.92, 0.92, 0.25)} mat="gov" shadow={false} />
        </Lift>
        <g transform={`translate(${lx} ${ly})`}>
          <polygon points={hexPoints(rad)} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
          <motion.polygon
            points={hexPoints(rad * 0.62)}
            fill={LAMP[lamp]}
            animate={denied && ambient ? { opacity: [1, 0.35, 1] } : { opacity: 1 }}
            transition={denied && ambient ? { duration: 0.6, repeat: Infinity } : undefined}
          />
        </g>
        {label && <Plaque x={lx} y={ly - rad * 2} text={label} size={px(7.5)} tone="gov" />}
      </g>
    </Hovered>
  );
}

/** `key-tag`: a storage credential: a key on an indigo hex tag. */
export function KeyTag({ c = 0, r = 0, h = 0, label, scale = 1, hover }: { c?: number; r?: number; h?: number; label?: string; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(9) * scale;
  return (
    <Hovered i={info("key-tag", `KEY TAG${label ? ` · ${label.toUpperCase()}` : ""}`, `Storage credential${label ? `: ${label}` : ""}`, "Wraps the access connector's managed identity: the key the security office uses to reach storage")} hover={hover}>
      <g transform={`translate(${x} ${y - rad * 1.1})`}>
        <polygon points={hexPoints(rad)} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={1} style={NSS} />
        <g fill="none" stroke="white" strokeWidth={rad * 0.14} strokeLinecap="round" strokeLinejoin="round">
          <circle cx={-rad * 0.3} cy={0} r={rad * 0.22} />
          <path d={`M${-rad * 0.08} 0H${rad * 0.5}M${rad * 0.32} 0V${rad * 0.22}M${rad * 0.48} 0V${rad * 0.18}`} />
        </g>
        {label && <Plaque x={0} y={rad * 1.45} text={label} size={px(7) * scale} tone="gov" />}
      </g>
    </Hovered>
  );
}

/** `key-box`: the Azure Databricks access connector: a wall box on the security office's east wall holding key tags. */
export function KeyBox({ c = KEY_BOX_AT[0], r = KEY_BOX_AT[1], h = KEY_BOX_AT[2], keys = 1, label, hover }: { c?: number; r?: number; h?: number; keys?: number; label?: string; hover?: HoverProp }) {
  const { px } = useMark();
  const f: Footprint = { c0: c, c1: c + 0.16, r0: r - 0.32, r1: r + 0.32, h: 0.64 };
  return (
    <Hovered i={info("key-box", `KEY BOX${label ? ` · ${label.toUpperCase()}` : ""}`, `Access connector${label ? `: ${label}` : ""} (managed identity)`, "Holds the key tags the security office uses to reach storage")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={f} mat="machine" shadow={false}>
            {(() => {
              const [hx, hy] = W(c + 0.16, r, 0.46);
              return <polygon points={hexPoints(px(4.5))} transform={`translate(${hx} ${hy})`} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />;
            })()}
          </Box>
        </Lift>
        {Array.from({ length: Math.min(keys, 3) }, (_, i) => {
          const [kx, ky] = W(c + 0.2, r - 0.16 + i * 0.16, h + 0.16);
          return <polygon key={i} points={hexPoints(px(3.2))} transform={`translate(${kx} ${ky})`} fill="var(--gov-top)" stroke="var(--gov-edge)" strokeWidth={0.5} style={NSS} />;
        })}
      </g>
    </Hovered>
  );
}

/** `padlock-sign`: an external location: an indigo padlock sign on a yard-lot gate, naming the path. Locked: closed padlock; `denied` adds hazard stripes. */
export function PadlockSign({ c, r, h = 0, state = "open", name, denied, hover }: { c: number; r: number; h?: number; state?: "open" | "locked"; name?: string; denied?: boolean; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.78);
  const w = px(30);
  const hh = px(21);
  const locked = state === "locked";
  return (
    <Hovered
      i={info("padlock-sign", `PADLOCK SIGN${name ? ` · ${name.toUpperCase()}` : ""}`, `External location${name ? `: ${name}` : ""}`, locked ? "Locked: nobody enters without a grant on this location" : "Open to the principals that hold a grant on this location")}
      hover={hover}
    >
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.05, c1: c + 0.05, r0: r - 0.05, r1: r + 0.05, h: 0.8 }} mat="machine" shadow={false} />
        </Lift>
        <g transform={`translate(${x} ${y - hh * 0.5})`}>
          <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.2} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={1} style={NSS} />
          <g fill="none" stroke="white" strokeWidth={hh * 0.09} strokeLinecap="round" strokeLinejoin="round">
            <rect x={-hh * 0.2} y={-hh * 0.02} width={hh * 0.4} height={hh * 0.3} rx={hh * 0.05} fill="white" stroke="none" />
            <path d={locked ? `M${-hh * 0.12} ${-hh * 0.02}V${-hh * 0.14}a${hh * 0.12} ${hh * 0.12} 0 0 1 ${hh * 0.24} 0V${-hh * 0.02}` : `M${hh * 0.12} ${-hh * 0.02}V${-hh * 0.14}a${hh * 0.12} ${hh * 0.12} 0 0 0 ${-hh * 0.24} 0V${-hh * 0.06}`} />
          </g>
          {denied && <rect x={-w / 2} y={hh / 2 + 1} width={w} height={hh * 0.28} fill="url(#lf-hazard)" />}
        </g>
        {name && <Plaque x={x} y={y + hh * 0.35 + (denied ? hh * 0.3 : 0)} text={name} size={px(7)} tone="gov" />}
      </g>
    </Hovered>
  );
}

export type PassState = "issued" | "expiring" | "expired";

export interface EscortPassProps {
  c?: number;
  r?: number;
  h?: number;
  /** Countdown ring: 1 = just issued, 0 = expired. */
  progress: number;
  /** Override the state derived from progress (above 0.33 issued, at or below expiring, 0 expired). */
  state?: PassState;
  /** The allowed path printed on the pass (shortened from the left to fit). */
  path?: string;
  /** What the pass allows, printed above the path (default "READ"). */
  mode?: string;
  scale?: number;
  hover?: HoverProp;
}

const PASS_TEXT: Record<PassState, string> = {
  issued: "A short-lived credential for one path: nobody gets a master key",
  expiring: "The countdown ring is running out: the credential expires soon",
  expired: "Expired: it no longer opens anything",
};

/** `escort-pass`: a vended temporary credential: an indigo pass on a lanyard with a countdown ring and the allowed path printed on it. */
export function EscortPass({ c = 0, r = 0, h = 0, progress, state, path, mode = "READ", scale = 1, hover }: EscortPassProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const p = Math.min(1, Math.max(0, progress));
  const st: PassState = state ?? (p <= 0 ? "expired" : p <= 0.33 ? "expiring" : "issued");
  const w = px(66) * scale;
  const hh = px(36) * scale;
  const ring = hh * 0.27;
  const fs = px(6.5) * scale;
  const shown = path ? (path.length > 17 ? `…${path.slice(-16)}` : path) : "";
  return (
    <Hovered i={info("escort-pass", "ESCORT PASS", "Vended temporary credential (user-delegation SAS)", PASS_TEXT[st])} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 0.75})`} style={st === "expired" ? GHOST : undefined}>
        <path d={`M${-w * 0.22} ${-hh / 2}L${-w * 0.05} ${-hh * 0.95}M${w * 0.22} ${-hh / 2}L${w * 0.05} ${-hh * 0.95}`} stroke="var(--gov-base)" strokeWidth={1.25} fill="none" style={NSS} />
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.12} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
        <rect x={-w / 2 + 1} y={-hh / 2 + 1} width={w - 2} height={hh * 0.16} fill="var(--gov-base)" />
        <g transform={`translate(${-w / 2 + ring + w * 0.07} ${hh * 0.1})`}>
          <circle r={ring} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={ring * 0.34} opacity={0.35} />
          <circle
            r={ring}
            fill="none"
            stroke={st === "expiring" ? "var(--warning-fill)" : "var(--gov-base)"}
            strokeWidth={ring * 0.34}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${p} 1`}
            transform="rotate(-90)"
          />
        </g>
        <text x={-w / 2 + ring * 2 + w * 0.15} y={-hh * 0.02} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {mode}
        </text>
        {shown && (
          <text x={-w / 2 + ring * 2 + w * 0.15} y={hh * 0.24} dominantBaseline="central" className="font-mono" fontSize={fs * 0.85} fill={INK}>
            {shown}
          </text>
        )}
      </g>
    </Hovered>
  );
}

/* ── Grants and ownership ─────────────────────────────────────────────────────────────────── */

export type GrantState = "granted" | "inherited" | "revoked";

const GRANT_TEXT: Record<GrantState, string> = {
  granted: "Granted on this object",
  inherited: "Inherited from a parent: grants flow down to children, including future ones",
  revoked: "Revoked: the badge is ghosted",
};

export interface GrantBadgeProps {
  c?: number;
  r?: number;
  h?: number;
  /** The privilege named on the badge: "SELECT", "USE SCHEMA", … */
  privilege: string;
  state?: GrantState;
  /** The securable it is granted on or inherited from (hover card and the small caption of an inherited badge). */
  on?: string;
  /** Hide the privilege pill (the bare hex). */
  bare?: boolean;
  scale?: number;
  hover?: HoverProp;
}

/** `grant-badge`: an indigo hex badge naming the privilege, clipped to an identity. Granted: filled with a ✓. Inherited: outlined with an arrow. Revoked: ghosted. */
export function GrantBadge({ c = 0, r = 0, h = 0, privilege, state = "granted", on, bare, scale = 1, hover }: GrantBadgeProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(8.5) * scale;
  const fs = px(7.5) * scale;
  const filled = state === "granted";
  return (
    <Hovered i={info("grant-badge", `GRANT BADGE · ${privilege}`, on ? `${privilege} on ${on}` : privilege, GRANT_TEXT[state])} hover={hover}>
      <g transform={`translate(${x} ${y - rad * 1.2})`} style={state === "revoked" ? GHOST : undefined}>
        <polygon points={hexPoints(rad)} fill={filled ? "var(--gov-base)" : "var(--gov-tint)"} stroke="var(--gov-base)" strokeWidth={filled ? 1 : 2} strokeDasharray={state === "inherited" ? `${rad * 0.5} ${rad * 0.3}` : undefined} style={NSS} />
        {state === "inherited" ? (
          <path d={`M0 ${-rad * 0.4}V${rad * 0.32}M${-rad * 0.28} ${rad * 0.08}L0 ${rad * 0.38}L${rad * 0.28} ${rad * 0.08}`} fill="none" stroke="var(--gov-base)" strokeWidth={rad * 0.18} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d={`M${-rad * 0.38} 0L${-rad * 0.08} ${rad * 0.32}L${rad * 0.42} ${-rad * 0.3}`} fill="none" stroke={filled ? "white" : "var(--gov-base)"} strokeWidth={rad * 0.2} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {state === "revoked" && <line x1={-rad} y1={rad} x2={rad} y2={-rad} stroke={INK} strokeWidth={1.5} style={NSS} />}
        {!bare && <Plaque x={rad * 1.25} y={0} text={privilege} size={fs} tone="gov" anchor="start" />}
        {!bare && state === "inherited" && on && <Plaque x={rad * 1.25} y={fs * 1.7} text={`from ${on}`} size={fs * 0.85} anchor="start" />}
      </g>
    </Hovered>
  );
}

/** `owner-deed`: a deed card with an indigo seal on a room or building door. Person-owned: one dot in the seal. Group-owned: two. */
export function OwnerDeed({ c = 0, r = 0, h = 0, owner, kind = "person", scale = 1, hover }: { c?: number; r?: number; h?: number; owner: string; kind?: "person" | "group"; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(24) * scale;
  const hh = px(16) * scale;
  const fs = px(6.5) * scale;
  const short = owner.includes("@") ? owner.split("@")[0] : owner;
  return (
    <Hovered i={info("owner-deed", `OWNER DEED · ${short.toUpperCase()}`, `Owner: ${owner}`, kind === "group" ? "Owned by a group: it survives people leaving" : "Owned by one person: owners can grant, alter and drop")} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 0.8})`}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} style={NSS} />
        <path d={`M${-w * 0.4} ${-hh * 0.2}H${w * 0.05}M${-w * 0.4} ${hh * 0.05}H${-w * 0.05}`} stroke={INK} strokeWidth={0.9} opacity={0.55} style={NSS} />
        <g transform={`translate(${w * 0.26} ${hh * 0.12})`}>
          <polygon points={hexPoints(hh * 0.3)} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
          {kind === "group" ? (
            <>
              <circle cx={-hh * 0.1} cy={0} r={hh * 0.07} fill="white" />
              <circle cx={hh * 0.1} cy={0} r={hh * 0.07} fill="white" />
            </>
          ) : (
            <circle r={hh * 0.08} fill="white" />
          )}
        </g>
        <text x={0} y={hh / 2 + fs * 1.1} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={600} fill="var(--text-primary)">
          {short}
        </text>
      </g>
    </Hovered>
  );
}

/* ── Fine-grained access ──────────────────────────────────────────────────────────────────── */

export interface FilterScreenProps {
  /** The screen stands at this c, spanning r0 → r1. */
  c: number;
  r0: number;
  r1: number;
  slots?: number;
  /** Which slots pass a row (default: all). Closed slots are slats. */
  open?: readonly boolean[];
  hover?: HoverProp;
}

/** `filter-screen`: a slotted screen across a bay's exit that passes only permitted rows (a row filter). Closed slots are indigo slats. */
export function FilterScreen({ c, r0, r1, slots = 8, open, hover }: FilterScreenProps) {
  const d = (r1 - r0) / slots;
  const H = 1.0;
  return (
    <Hovered i={info("filter-screen", "FILTER SCREEN", "Row filter (a SQL function)", "Passes only the rows this badge may see; the rest never leave the bay")} hover={hover}>
      <g>
        <Box f={{ c0: c - 0.07, c1: c + 0.07, r0: r0 - 0.1, r1: r0 + 0.04, h: H + 0.1 }} mat="machine" />
        <Box f={{ c0: c - 0.07, c1: c + 0.07, r0: r1 - 0.04, r1: r1 + 0.1, h: H + 0.1 }} mat="machine" />
        {Array.from({ length: slots }, (_, k) => {
          const passes = open ? open[k] !== false : true;
          return passes ? null : <Box key={k} f={{ c0: c - 0.05, c1: c + 0.05, r0: r0 + k * d + 0.05, r1: r0 + (k + 1) * d - 0.05, h: H * 0.9 }} mat="gov" shadow={false} />;
        })}
        <Lift h={H}>
          <Box f={{ c0: c - 0.08, c1: c + 0.08, r0: r0 - 0.1, r1: r1 + 0.1, h: 0.1 }} mat="gov" shadow={false} />
        </Lift>
      </g>
    </Hovered>
  );
}

export interface RedactionBarProps {
  /** The cells it covers (one cell, or a whole column across the rows). */
  f: Footprint;
  masked?: boolean;
  /** Draw this many text marks along r (one per cell of the column). */
  cells?: number;
  text?: string;
  hover?: HoverProp;
}

/** `redaction-bar`: a column mask: a bar over the cells. Masked covers them. Unmasked (a permitted identity) lifts it aside and ghosts it. */
export function RedactionBar({ f, masked = true, cells = 1, text = "••••", hover }: RedactionBarProps) {
  const { px } = useMark();
  const g = { ...f, c0: f.c0 + 0.04, c1: f.c1 - 0.04, r0: f.r0 + 0.03, r1: f.r1 - 0.03 };
  const z = f.h + 0.045;
  const top = [W(g.c0, g.r0, z), W(g.c1, g.r0, z), W(g.c1, g.r1, z), W(g.c0, g.r1, z)];
  const left = [W(g.c0, g.r1, f.h), W(g.c1, g.r1, f.h), W(g.c1, g.r1, z), W(g.c0, g.r1, z)];
  const fs = px(6.5);
  const d = (g.r1 - g.r0) / cells;
  return (
    <Hovered i={info("redaction-bar", "REDACTION BAR", "Column mask (a SQL function)", masked ? "The real values are replaced before they leave the bay" : "This badge is permitted: the real values show")} hover={hover}>
      <motion.g initial={false} animate={{ y: masked ? 0 : -14, opacity: masked ? 1 : 0.35 }} transition={{ duration: sec(DUR.base), ease: EASE.standard }}>
        <polygon points={pts(left)} fill="var(--gov-redaction)" opacity={0.8} />
        <polygon points={pts(top)} fill="var(--gov-redaction)" stroke={masked ? undefined : "var(--gov-base)"} strokeWidth={masked ? 0 : 1} strokeDasharray={masked ? undefined : "3 2"} style={NSS} />
        {masked &&
          Array.from({ length: cells }, (_, i) => {
            const [tx, ty] = W((g.c0 + g.c1) / 2, g.r0 + (i + 0.5) * d, z);
            return (
              <FloorText key={i} x={tx} y={ty} size={fs} weight={700} fill="var(--bg-scene)">
                {text}
              </FloorText>
            );
          })}
      </motion.g>
    </Hovered>
  );
}

/** `tag-label`: a governed tag: an indigo luggage tag on a column or table (`pii`). (c, r, h) is where its string is tied. */
export function TagLabel({ c = 0, r = 0, h = 0, tag = "pii", scale = 1, hover }: { c?: number; r?: number; h?: number; tag?: string; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const fs = px(7) * scale;
  const w = tag.length * fs * 0.6 + fs * 1.7;
  const hh = fs * 1.7;
  return (
    <Hovered i={info("tag-label", `TAG LABEL · ${tag.toUpperCase()}`, `Governed tag: ${tag}`, "A label on a column or table that a policy can act on: tag once, protect everywhere")} hover={hover}>
      <g transform={`translate(${x} ${y})`}>
        <path d={`M0 0Q${-fs} ${-fs * 1.2} ${-fs * 0.6} ${-fs * 2.2}`} fill="none" stroke="var(--gov-edge)" strokeWidth={1} style={NSS} />
        <g transform={`translate(${-fs * 0.6} ${-fs * 2.2}) rotate(-10)`}>
          <rect x={-w * 0.15} y={-hh / 2} width={w} height={hh} rx={hh * 0.28} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
          <circle cx={w * 0.02} cy={0} r={fs * 0.22} fill="var(--bg-scene)" />
          <text x={w * 0.2} y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="white">
            {tag}
          </text>
        </g>
      </g>
    </Hovered>
  );
}

/** `policy-plate`: an ABAC policy: an indigo hex plate posted at a room entrance, stating the rule. Blocks: hazard stripes under the plate. */
export function PolicyPlate({ c, r, h = 0, text, state = "allows", hover }: { c: number; r: number; h?: number; text: string; state?: "allows" | "blocks"; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h + 0.95);
  const rad = px(11);
  return (
    <Hovered i={info("policy-plate", "POLICY PLATE", "ABAC policy", state === "blocks" ? "The rule blocks this request" : "The rule applies to everything that carries the tag")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.04, c1: c + 0.04, r0: r - 0.04, r1: r + 0.04, h: 0.95 }} mat="machine" shadow={false} />
        </Lift>
        <g transform={`translate(${x} ${y - rad})`}>
          <polygon points={hexPoints(rad)} fill="var(--gov-base)" stroke="var(--gov-edge)" strokeWidth={1.25} style={NSS} />
          <path d={`M${-rad * 0.42} ${-rad * 0.12}H${rad * 0.42}M${-rad * 0.42} ${rad * 0.2}H${rad * 0.22}`} stroke="white" strokeWidth={rad * 0.14} strokeLinecap="round" />
          {state === "blocks" && <rect x={-rad * 0.9} y={rad * 1.05} width={rad * 1.8} height={rad * 0.36} fill="url(#lf-hazard)" />}
          <Plaque x={0} y={rad * 1.1 + (state === "blocks" ? rad * 0.7 : 0.3 * rad)} text={text} size={px(7.5)} tone="gov" />
        </g>
      </g>
    </Hovered>
  );
}

/* ── Lineage and audit ────────────────────────────────────────────────────────────────────── */

type ThreadPoint = readonly [number, number] | readonly [number, number, number];

export interface LineageThreadProps {
  /** World points (c, r[, h]) from the source to the target. */
  points: readonly ThreadPoint[];
  state?: "drawn" | "highlighted";
  /** 0 → 1: how much of the thread is drawn (a number, or a MotionValue to draw it in with the playhead). */
  progress?: number | MotionValue<number>;
  hover?: HoverProp;
}

/** `lineage-thread`: a dotted indigo thread between bays or column cells. Highlighted (the impact path): heavier, with a pale halo. It draws in with `progress`. */
export function LineageThread({ points, state = "drawn", progress = 1, hover }: LineageThreadProps) {
  const id = useId().replace(/:/g, "");
  const { px } = useMark();
  const own = useMotionValue(typeof progress === "number" ? progress : 0);
  const pv = typeof progress === "number" ? own : progress;
  useEffect(() => {
    if (typeof progress === "number") own.set(progress);
  }, [progress, own]);
  const arrow = useTransform(pv, (v): number => (v >= 0.98 ? 1 : 0));
  const world = points.map((p) => W(p[0], p[1], p[2] ?? 0));
  const line = pts(world);
  const hl = state === "highlighted";
  const a = world[Math.max(0, world.length - 2)];
  const b = world[world.length - 1];
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const head = px(5);
  return (
    <Hovered i={info("lineage-thread", "LINEAGE THREAD", "Lineage", hl ? "On the impact path: everything downstream of the change" : "Captured automatically from the queries and jobs that ran")} hover={hover}>
      <g>
        <mask id={`lt${id}`} maskUnits="userSpaceOnUse" x={-4000} y={-4000} width={8000} height={8000}>
          <motion.polyline points={line} fill="none" stroke="white" strokeWidth={px(14)} strokeLinecap="round" strokeLinejoin="round" pathLength={pv} />
        </mask>
        <g mask={`url(#lt${id})`}>
          {hl && <polyline points={line} fill="none" stroke="var(--gov-tint)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} style={NSS} />}
          <polyline points={line} fill="none" stroke={hl ? "var(--gov-base)" : "var(--gov-thread)"} strokeWidth={hl ? 3.6 : 2.4} strokeDasharray="0.1 5.5" strokeLinecap="round" strokeLinejoin="round" style={NSS} />
        </g>
        <motion.polygon
          points={`0,0 ${-head * 1.6},${-head * 0.8} ${-head * 1.6},${head * 0.8}`}
          transform={`translate(${b[0]} ${b[1]}) rotate(${ang})`}
          fill={hl ? "var(--gov-base)" : "var(--gov-thread)"}
          style={{ opacity: arrow }}
        />
        <polyline points={line} fill="none" stroke="transparent" strokeWidth={12} style={{ ...NSS, pointerEvents: "stroke" }} />
      </g>
    </Hovered>
  );
}

/** `cctv`: a small camera on a pole. Recording: its dot pulses. (c, r) is the pole's foot. */
export function Cctv({ c, r, h = 0, recording = true, hover }: { c: number; r: number; h?: number; recording?: boolean; hover?: HoverProp }) {
  const ambient = useAmbient();
  const { px } = useMark();
  const [x, y] = W(c, r + 0.1, h + 1.18);
  const dot = px(2.4);
  return (
    <Hovered i={info("cctv", "CCTV", "Audit logging", recording ? "Recording: every action leaves an audit row" : "Off")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={{ c0: c - 0.04, c1: c + 0.04, r0: r - 0.04, r1: r + 0.04, h: 1.1 }} mat="machine" shadow={false} />
        </Lift>
        <Lift h={h + 1.1}>
          <Box f={{ c0: c - 0.2, c1: c + 0.2, r0: r - 0.1, r1: r + 0.16, h: 0.18 }} mat="machine" shadow={false} />
        </Lift>
        <circle cx={x} cy={y} r={px(2)} fill="var(--mat-machine-edge)" />
        <motion.circle
          cx={x + px(5)}
          cy={y - px(4)}
          r={dot}
          fill={recording ? "var(--info-fill)" : "#90A5B1"}
          animate={recording && ambient ? { opacity: [0.35, 1, 0.35] } : { opacity: 1 }}
          transition={recording && ambient ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" } : undefined}
        />
      </g>
    </Hovered>
  );
}

export interface BoardRow {
  /** A stable id: a new id prints in at the top, the others slide down. */
  id: string;
  text: string;
  tone?: "ok" | "denied";
}

export interface RecordsBoardProps {
  /** The board's footprint (default: the genealogy zone's RECORDS_BOARD). */
  f?: Footprint;
  /** Newest first. */
  rows: readonly BoardRow[];
  /** The system table the board shows (the header). */
  title?: string;
  /** A second small line under the header (e.g. "shape from the docs; placeholder values"). */
  caption?: string;
  /** How many rows fit (default 5). */
  max?: number;
  /** Panel width on screen in px (default 250). */
  width?: number;
  /** Move the panel on screen (px) away from the board; a thin leader joins them. */
  dx?: number;
  dy?: number;
  hover?: HoverProp;
}

/** `records-board`: a board where system-table rows print in, newest on top (the audit tape is `system.access.audit`). */
export function RecordsBoard({ f = RECORDS_BOARD, rows, title = "system.access.audit", caption, max = 5, width = 250, dx = 0, dy = 0, hover }: RecordsBoardProps) {
  const { px } = useMark();
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  const w = px(width);
  const rowH = px(12);
  const head = px(caption ? 30 : 18);
  const fs = px(7.5);
  const shown = rows.slice(0, max);
  const hh = head + max * rowH + px(6);
  return (
    <Hovered i={info("records-board", "RECORDS BOARD", title, "System-table rows print in here, newest on top")} hover={hover}>
      <g>
        <Box f={f} mat="paper" />
        {(dx !== 0 || dy !== 0) && <line x1={x} y1={y - px(2)} x2={x + px(dx)} y2={y - px(6) + px(dy)} stroke="var(--gov-base)" strokeWidth={1} style={NSS} />}
        <g transform={`translate(${x + px(dx)} ${y - px(6) - hh + px(dy)})`}>
          <rect x={-w / 2} y={0} width={w} height={hh} rx={px(3)} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
          <rect x={-w / 2} y={0} width={w} height={head} rx={px(3)} fill="var(--gov-tint)" stroke="var(--gov-base)" strokeWidth={1} style={NSS} />
          <text x={-w / 2 + px(6)} y={px(9)} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill="var(--gov-tint-text)">
            {title}
          </text>
          {caption && (
            <text x={-w / 2 + px(6)} y={px(21)} dominantBaseline="central" className="font-mono" fontSize={fs * 0.85} fill="var(--gov-tint-text)">
              {caption}
            </text>
          )}
          {shown.map((row, i) => (
            <motion.g key={row.id} initial={{ y: head - rowH, opacity: 0 }} animate={{ y: head + i * rowH + px(2), opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.standard }}>
              <text x={-w / 2 + px(6)} y={rowH / 2} dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={i === 0 ? 700 : 500} fill={row.tone === "denied" ? "var(--danger-text)" : INK}>
                {row.text.length > Math.floor((width - 12) / 4.7) ? `${row.text.slice(0, Math.floor((width - 12) / 4.7) - 1)}…` : row.text}
              </text>
            </motion.g>
          ))}
        </g>
      </g>
    </Hovered>
  );
}
