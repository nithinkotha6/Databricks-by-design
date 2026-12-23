"use client";

import { Fragment } from "react";
import { useView, type HoverInfo } from "@/sim/context";
import { boxFaces, pts, W, WORLD_SPACE, type Footprint } from "@/sim/iso";
import { Beacon, Belt } from "@/sim/primitives/objects";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { BindingLink } from "../security-office/buildings";
import { GHOST, Hovered, info, INK, Lift, NSS, Plaque, ServiceBadge, UserPuck, hexPoints, useMark, type HoverProp } from "../security-office/parts";
import { ConveyorBelt, MessageRail, TriggerGate } from "../conveyor-hall/parts";
import { FLOOR_H, FLOOR_STEP, floorStrip } from "../security-office/world";
import {
  PATTERNS,
  PIPELINE_STAGES,
  TRIGGERS,
  type EnvId,
  type PatternId,
  type StageStatus,
  type TriggerId,
} from "./estate";
import { bayAt, bayOf, BAY_LINES, BAY_W, bayStations, catalogFront, HALL_F, hallBack, hallDoor, RAIL_ENDS, RAIL_R, RAIL_X, type StageId } from "./world";

/*
 * Parts of the Campus Blueprint (Visual Bible 15.9, 15.12): the architecture objects no earlier kit draws. Pure functions of their props, drawn in world space inside
 * <World>. Every part carries a hover card with the factory name, the real name (and objectId) and a one-line description; `hover={false}` drops it and
 * `hover={{ real: "..." }}` overrides fields. DO NOT wrap them in your own `Hoverable`.
 *
 * Positions: `c`, `r` are the CENTRE of a part and `h` the height of the surface it stands on; both default to 0 for parts that move, so draw them at c = 0, r = 0
 * inside a `Mover` (from "../spark-floor", re-exported by this kit). Footprint parts take `f`. Marks and text keep their size ON SCREEN at every zoom (they read the
 * step's resting station), so labels look right only at that station. Colours come only from CSS variables: both themes work. Hazard stripes (crimson) mean
 * failed or blocked, never amber.
 *
 * Shipping   <BlueprintTube c? r? h? state="packed|deployed" rev? label? scale? />   `blueprint-tube`: a Declarative Automation Bundle; packed = both caps on;
 *                                                                                     deployed = the east cap off and the sheets out; `rev` (default "a1b2c3d") prints the commit
 *            <RevisionStamp c? r? h? hash? scale? />                                  `revision-stamp`: a Git commit (a round ink stamp with its short hash)
 *            <ShippingRail c0? c1? r? state="moving|blocked" status? spurs? labels? /> `shipping-rail`: the CI/CD rail with four stage gates (RAIL_X); `status` = one
 *                                                                                     StageStatus per stage ("done" green, "running" blue, "waiting" unlit, "failed" hazard);
 *                                                                                     `blocked` stops the belt; spurs = the short rails up to the halls' doors
 * Environments <WorkspaceHall f? env lit? ghost? crew? who? title? real? />         `workspace-office`: a hall (the workspace office, larger; f defaults to HALL_F[env]); crew = a service badge or a person beside it;
 *                                                                                     title / real replace the Factory / Technical nameplate (for another campus's hall)
 *            <CatalogHouse f name floors? bound? ghost? lit? />                       `catalog-building`: a terrace of floors (bronze, silver, gold) with an indigo hex sign
 *            <EnvBindings bindings showUnbound? />                                    solid links from each environment's catalog house to the halls it is bound to (`bindings` = CATALOG_BINDINGS shape;
 *                                                                                     `showUnbound` adds the dashed unbound ones): the security office's `BindingLink`
 * Sharing    <PickupWindow c r h? face="e|s" state="open|closed" share? kiosk? />     `pickup-window`: a Delta Sharing share, a governed window on a wall (east or south face); kiosk = on a thin wall of its own
 *            <PartnerTruck c? r? h? state="waiting|loading" name? scale? />          `partner-truck`: the recipient's truck (loading = crates on the bed)
 *            <PickupTicket c? r? h? progress={0..1} />                               `pickup-ticket`: a pre-signed URL: a countdown ring (full = just issued; at or below 0.33
 *                                                                                     amber; 0 = expired and ghosted)
 *            <DomainFlag c? r? h? domain color? />                                   `domain-flag`: a data-mesh domain, a flag on a pole
 * Patterns   <BlueprintBay pattern belts? numbers? drift? trigger? lit? />           a framed pattern diagram (15 x 12 tiles, the bay of `bayOf(pattern)`) built from belts,
 *                                                                                     trays' lanes, ledger pages and a message rail: Lambda (batch + speed + merge), Kappa
 *                                                                                     (log + stream + replay), lakehouse (Delta tables + one line + trigger gate)
 *
 * Shared helpers: Hovered, info, Lift, useMark, Plaque, hexPoints come from the security-office kit (re-exported by ./kit).
 */

export type { HoverProp };

const noId = (factory: string, real: string, description?: string): HoverInfo => ({ factory, real, description });

const tone = (state: StageStatus): string =>
  state === "done" ? "var(--success-fill)" : state === "running" ? "var(--info-fill)" : state === "failed" ? "var(--danger-fill)" : state === "blocked" ? "var(--danger-fill)" : "#90A5B1";

/* -- Blueprint tube and revision stamp ------------------------------------------------------- */

export interface BlueprintTubeProps {
  c?: number;
  r?: number;
  h?: number;
  state?: "packed" | "deployed";
  /** The commit hash printed on a stamp above the tube; null hides it. */
  rev?: string | null;
  label?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `blueprint-tube`: a bundle (YAML and code) rolled into a tube with machine caps. Packed = capped; deployed = opened at the east end, the sheets out. */
export function BlueprintTube({ c = 0, r = 0, h = 0, state = "packed", rev = "a1b2c3d", label, scale = 1, hover }: BlueprintTubeProps) {
  const { px } = useMark();
  const L = 0.9 * scale;
  const T = 0.2 * scale;
  const [x, y] = W(c, r, h + 0.6 * scale);
  const deployed = state === "deployed";
  const body: Footprint = { c0: c - L, c1: c + L, r0: r - T, r1: r + T, h: T * 2 };
  const cap = (c0: number, c1: number): Footprint => ({ c0, c1, r0: r - T - 0.03, r1: r + T + 0.03, h: T * 2 + 0.06 });
  return (
    <Hovered i={info("blueprint-tube", `BLUEPRINT TUBE${label ? ` · ${label.toUpperCase()}` : ""}`, "Declarative Automation Bundle", deployed ? "Deployed: the blueprints are unrolled in this hall" : "Packed: YAML and code, ready to ship through the rail")} hover={hover}>
      <g>
        <Lift h={h}>
          <Box f={body} mat="paper" />
          <Box f={cap(c - L - 0.1, c - L + 0.05)} mat="machine" shadow={false} />
          {deployed ? (
            <>
              {[0, 1, 2].map((i) => (
                <Box key={i} f={{ c0: c + L - 0.15, c1: c + L + 0.45 - i * 0.08, r0: r - T + 0.04 + i * 0.1, r1: r - T + 0.1 + i * 0.1, h: 0.05 }} mat="paper" shadow={false} />
              ))}
            </>
          ) : (
            <Box f={cap(c + L - 0.05, c + L + 0.1)} mat="machine" shadow={false} />
          )}
        </Lift>
        {rev && <Plaque x={x} y={y - px(10)} text={rev} size={px(6.5)} />}
        {deployed && (
          <g transform={`translate(${x + px(20)} ${y - px(10)})`}>
            <circle r={px(5)} fill="var(--success-fill)" stroke="var(--success-text)" strokeWidth={1} style={NSS} />
            <path d={`M${-px(2.2)} 0l${px(1.6)} ${px(1.6)} ${px(3)} ${-px(3.2)}`} fill="none" stroke="white" strokeWidth={1.3} strokeLinecap="round" style={NSS} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

/** `revision-stamp`: a Git commit: a round ink stamp with its short hash. */
export function RevisionStamp({ c = 0, r = 0, h = 0, hash = "a1b2c3d", scale = 1, hover }: { c?: number; r?: number; h?: number; hash?: string; scale?: number; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const rad = px(9) * scale;
  const fs = px(6.5) * scale;
  return (
    <Hovered i={info("revision-stamp", `REVISION STAMP · ${hash.toUpperCase()}`, `Git commit ${hash}`, "A stamp with the commit's short hash: the same stamp travels with the blueprint")} hover={hover}>
      <g transform={`translate(${x} ${y - rad * 1.4})`}>
        <rect x={-rad * 0.3} y={rad * 0.9} width={rad * 0.6} height={rad * 0.7} rx={rad * 0.15} fill="var(--mat-machine-top)" stroke="var(--mat-machine-edge)" strokeWidth={1} style={NSS} />
        <circle r={rad} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1.75} style={NSS} />
        <circle r={rad * 0.82} fill="none" stroke={INK} strokeWidth={0.75} strokeDasharray="2 2" style={NSS} />
        <text y={0} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={fs} fontWeight={700} fill={INK}>
          {hash.slice(0, 7)}
        </text>
      </g>
    </Hovered>
  );
}

/* -- Shipping rail ---------------------------------------------------------------------------- */

const STAGE_TECH: Record<StageId, string> = { validate: "bundle validate", "deploy-dev": "bundle deploy -t dev", test: "bundle run -t test", "deploy-prod": "bundle deploy -t prod" };

export interface ShippingRailProps {
  c0?: number;
  c1?: number;
  r?: number;
  state?: "moving" | "blocked";
  /** One status per stage gate, in PIPELINE_STAGES order (default: all waiting). */
  status?: readonly StageStatus[];
  /** Short rails up to the halls' doors (default true). */
  spurs?: boolean;
  /** Stage labels above the gates (default true). */
  labels?: boolean;
  hover?: HoverProp;
}

/** `shipping-rail`: the CI/CD pipeline: a belt-material rail with four stage gates (validate, deploy to dev, run tests, deploy to prod). A failed gate carries hazard stripes and everything after it is blocked. */
export function ShippingRail({ c0 = RAIL_ENDS[0], c1 = RAIL_ENDS[1], r = RAIL_R, state = "moving", status = [], spurs = true, labels = true, hover }: ShippingRailProps) {
  const { px } = useMark();
  const view = useView();
  const blocked = state === "blocked";
  return (
    <Hovered i={info("shipping-rail", "SHIPPING RAIL", "CI/CD pipeline", blocked ? "Blocked: a stage failed, nothing moves on to the next hall" : "Moving: the same blueprint goes through every stage in order")} hover={hover}>
      <g>
        {spurs &&
          (["dev", "test", "prod"] as const).map((env) => {
            const [hc, hr] = hallDoor(env);
            return <Box key={env} f={{ c0: hc - 0.25, c1: hc + 0.25, r0: hr + 0.3, r1: r, h: 0.05 }} mat="belt" shadow={false} />;
          })}
        <Belt c0={c0} c1={c1} r={r} running={!blocked} />
        {PIPELINE_STAGES.map((st, i) => {
          const x = RAIL_X[st.id];
          const s: StageStatus = status[i] ?? "waiting";
          const bad = s === "failed" || s === "blocked";
          const [lx, ly] = W(x, r, 1.55);
          const [bx, by] = W(x, r + 1.0, 0);
          const lintel: Footprint = { c0: x - 0.1, c1: x + 0.1, r0: r - 0.7, r1: r + 0.7, h: 0.16 };
          return (
            <Fragment key={st.id}>
              {bad && <polygon points={pts([W(x - 0.5, r - 0.5, 0.11), W(x + 0.5, r - 0.5, 0.11), W(x + 0.5, r + 0.5, 0.11), W(x - 0.5, r + 0.5, 0.11)])} fill="url(#lf-hazard)" opacity={0.9} />}
              <Box f={{ c0: x - 0.07, c1: x + 0.07, r0: r - 0.78, r1: r - 0.64, h: 1.5 }} mat="machine" shadow={false} />
              <Box f={{ c0: x - 0.07, c1: x + 0.07, r0: r + 0.64, r1: r + 0.78, h: 1.5 }} mat="machine" shadow={false} />
              <Lift h={1.4}>
                <Box f={lintel} mat="machine" shadow={false}>
                  {bad && <polygon points={pts(boxFaces(WORLD_SPACE, lintel).top)} fill="url(#lf-hazard)" />}
                </Box>
              </Lift>
              <circle cx={lx} cy={ly + 3} r={px(3.2)} fill={tone(s)} stroke={INK} strokeWidth={0.75} style={NSS} />
              {labels && <Plaque x={bx} y={by + px(9)} text={view === "technical" ? STAGE_TECH[st.id] : st.label.toUpperCase()} size={px(6.5)} />}
            </Fragment>
          );
        })}
      </g>
    </Hovered>
  );
}

/* -- Environments ----------------------------------------------------------------------------- */

const ENV_NAME: Record<EnvId, string> = { dev: "contoso-dev", test: "contoso-test", prod: "contoso-prod" };

export interface WorkspaceHallProps {
  f?: Footprint;
  env: EnvId;
  /** The beacon on the roof is lit (the hall the blueprint is in). */
  lit?: boolean;
  ghost?: boolean;
  /** Who runs the hall's jobs: a service badge or a person at the door (initials in `who`). */
  crew?: "service" | "person" | null;
  who?: string;
  /** Replace the nameplate text (Factory View; Technical View shows `real`). */
  title?: string;
  real?: string;
  hover?: HoverProp;
}

/** `workspace-office`: a workspace as a hall (the workspace office, wider): glass front, nameplate, a roof beacon; dev, test and prod are three halls. */
export function WorkspaceHall({ f, env, lit, ghost, crew = null, who = "RP", title, real, hover }: WorkspaceHallProps) {
  const { s, px } = useMark();
  const view = useView();
  const fp = f ?? HALL_F[env];
  const mid = (fp.c0 + fp.c1) / 2;
  const [nx, ny] = W(mid, fp.r1, 0);
  const pane = (a: number, b: number) => [W(a, fp.r1, fp.h * 0.8), W(b, fp.r1, fp.h * 0.8), W(b, fp.r1, fp.h * 0.4), W(a, fp.r1, fp.h * 0.4)];
  const w = fp.c1 - fp.c0;
  return (
    <Hovered i={info("workspace-office", `WORKSPACE HALL · ${(title ?? env).toUpperCase()}`, real ?? ENV_NAME[env], env === "prod" ? "The production workspace: run by a service crew" : "A workspace of its own: the same blueprint is deployed here")} hover={hover}>
      <g style={ghost ? GHOST : undefined}>
        <Box f={fp} mat="machine">
          {[0.12, 0.38, 0.64].map((k) => (
            <polygon key={k} points={pts(pane(fp.c0 + w * k, fp.c0 + w * (k + 0.24)))} fill="var(--mat-glass)" stroke="var(--mat-glass-edge)" strokeWidth={0.75} style={NSS} />
          ))}
        </Box>
        <Beacon c={fp.c0 + 0.2} r={fp.r0 + 0.2} h={fp.h} state={lit ? "blue" : "off"} scale={Math.max(0.9, 0.45 / s)} />
        <Plaque x={nx} y={ny + px(9)} text={view === "technical" ? (real ?? ENV_NAME[env]) : (title ?? `${env.toUpperCase()} HALL`)} size={px(7.5)} />
        {crew === "service" && <ServiceBadge c={fp.c1 + 0.9} r={fp.r1 + 0.3} name="sp-nightly-etl" hover={false} />}
        {crew === "person" && <UserPuck c={fp.c1 + 0.9} r={fp.r1 + 0.3} initials={who} hover={false} />}
      </g>
    </Hovered>
  );
}

export interface CatalogHouseProps {
  f: Footprint;
  /** The catalog name on the sign. */
  name: string;
  /** Floors (schemas): 3 = bronze, silver, gold. */
  floors?: number;
  /** False = not bound to the hall you look from: faded with a dashed outline. */
  bound?: boolean;
  ghost?: boolean;
  lit?: boolean;
  hover?: HoverProp;
}

const LAYER_TINT = ["var(--mat-bronze-base)", "var(--mat-silver-base)", "var(--mat-gold-base)"];

/** `catalog-building`: a terrace of schema floors (bronze, silver, gold) with an indigo hex sign: the same look as the security office's catalog buildings, for any catalog name. */
export function CatalogHouse({ f, name, floors = 3, bound = true, ghost, lit, hover }: CatalogHouseProps) {
  const { px } = useMark();
  const n = Math.max(1, floors);
  const topZ = n * FLOOR_H;
  const [sx, sy] = W(f.c0 + 1.0, f.r0 + 0.5, topZ + 0.95);
  const rad = px(11);
  return (
    <g style={ghost ? GHOST : bound ? undefined : { opacity: 0.55 }}>
      {!bound && <Floor f={{ ...f, c0: f.c0 - 0.15, c1: f.c1 + 0.15, r0: f.r0 - 0.15, r1: f.r1 + 0.15, h: 0 }} stroke="var(--gov-base)" dash="6 4" strokeWidth={1.5} />}
      {lit && <Floor f={{ ...f, c0: f.c0 - 0.15, c1: f.c1 + 0.15, r0: f.r0 - 0.15, r1: f.r1 + 0.15, h: 0 }} stroke="var(--gov-base)" strokeWidth={2.5} />}
      <Hovered i={info("catalog-building", `CATALOG BUILDING · ${name.toUpperCase()}`, name, `A catalog: ${n} floors (schemas)`)} hover={hover}>
        <g>
          {Array.from({ length: n }, (_, i) => (
            <Lift key={i} h={i * FLOOR_H}>
              <Box f={{ c0: f.c0, c1: f.c1, r0: f.r0, r1: f.r1 - i * FLOOR_STEP, h: FLOOR_H }} mat="machine" shadow={i === 0} />
            </Lift>
          ))}
          <g transform={`translate(${sx} ${sy - rad * 0.6})`}>
            <polygon points={hexPoints(rad)} fill="var(--gov-base)" stroke="var(--gov-base)" strokeWidth={1.25} style={NSS} />
            <path d={`M${-rad * 0.38} ${-rad * 0.3}V${rad * 0.3}M${rad * 0.38} ${-rad * 0.3}V${rad * 0.3}M${-rad * 0.38} 0H${rad * 0.38}`} stroke="white" strokeWidth={rad * 0.17} strokeLinecap="round" />
            <Plaque x={rad * 1.3} y={0} text={name} size={px(7.5)} tone="gov" anchor="start" />
          </g>
        </g>
      </Hovered>
      {Array.from({ length: n }, (_, i) => {
        const strip = floorStrip(f, i, n);
        return <Floor key={i} f={{ ...strip, h: 0 }} fill={`color-mix(in srgb, ${LAYER_TINT[i % 3]} 55%, transparent)`} />;
      }).map((el, i) => (
        <Lift key={i} h={(i + 1) * FLOOR_H}>
          {el}
        </Lift>
      ))}
    </g>
  );
}

/** The binding links between catalog houses and halls: solid where bound, dashed (faded) where not. Uses the security office's `BindingLink`. */
export function EnvBindings({ bindings, showUnbound = false, hover }: { bindings: Record<string, readonly EnvId[]>; showUnbound?: boolean; hover?: HoverProp }) {
  const homes: Array<[EnvId, string]> = [["dev", "contoso_dev"], ["test", "contoso_test"], ["prod", "contoso"]];
  const envs: EnvId[] = ["dev", "test", "prod"];
  return (
    <g>
      {homes.flatMap(([home, catalog], ci) =>
        envs.map((env, ei) => {
          const bound = (bindings[catalog] ?? []).includes(env);
          if (!bound && !showUnbound) return null;
          const [fc, fr] = catalogFront(home);
          const [tc, tr] = hallBack(env);
          const lane = fr + 0.9 + ((ci + 2 * ei) % 3) * 0.4;
          return <BindingLink key={`${home}-${env}`} from={[fc + (ei - 1) * 0.7, fr]} to={[tc + (ci - 1) * 0.7, tr]} bound={bound} lane={lane} hover={hover} />;
        }),
      )}
    </g>
  );
}

/* -- Sharing ---------------------------------------------------------------------------------- */

export interface PickupWindowProps {
  c: number;
  r: number;
  h?: number;
  /** The wall it is set in: "e" = the east face (plane c), "s" = the south face (plane r). (c, r) is the window's centre ON that wall. */
  face?: "e" | "s";
  state?: "open" | "closed";
  /** The share's name on the awning. */
  share?: string;
  /** Stand it on a thin wall slab of its own (a kiosk), for a building too low to hold it. */
  kiosk?: boolean;
  hover?: HoverProp;
}

/** `pickup-window`: a Delta Sharing share: a governed window set in a building's wall: open shows glass and a ticket slot, closed has the shutter down. */
export function PickupWindow({ c, r, h = 0, face = "e", state = "open", share, kiosk, hover }: PickupWindowProps) {
  const { px } = useMark();
  const open = state === "open";
  const along = (u: number, z: number): readonly [number, number] => (face === "e" ? W(c, r + u, h + z) : W(c + u, r, h + z));
  const quad = (u0: number, u1: number, z0: number, z1: number) => pts([along(u0, z0), along(u1, z0), along(u1, z1), along(u0, z1)]);
  const [ax, ay] = along(0, 1.45);
  return (
    <Hovered i={info("pickup-window", `PICKUP WINDOW${share ? ` · ${share.toUpperCase()}` : ""}`, share ? `Share ${share}` : "Delta Sharing share", open ? "Open: a granted recipient can collect through it" : "Closed: nobody collects until the share is granted again")} hover={hover}>
      <g>
        {kiosk && <Lift h={h}><Box f={face === "e" ? { c0: c - 0.3, c1: c, r0: r - 0.78, r1: r + 0.78, h: 1.55 } : { c0: c - 0.78, c1: c + 0.78, r0: r - 0.3, r1: r, h: 1.55 }} mat="machine" /></Lift>}
        <polygon points={quad(-0.62, 0.62, 0.22, 1.32)} fill="var(--gov-base)" />
        <polygon points={quad(-0.5, 0.5, 0.34, 1.2)} fill={open ? "var(--mat-glass)" : "var(--mat-belt-base)"} stroke="var(--gov-edge)" strokeWidth={0.75} style={NSS} />
        {!open && [0.5, 0.65, 0.8, 0.95, 1.1].map((z) => <polyline key={z} points={pts([along(-0.5, z), along(0.5, z)])} fill="none" stroke="var(--mat-machine-edge)" strokeWidth={0.75} style={NSS} />)}
        {open && <polygon points={quad(-0.28, 0.28, 0.5, 0.62)} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} style={NSS} />}
        <polygon points={quad(-0.7, 0.7, 1.32, 1.4)} fill="var(--gov-edge)" />
        {share && <Plaque x={ax} y={ay - px(8)} text={share} size={px(6.5)} tone="gov" />}
      </g>
    </Hovered>
  );
}

export interface PartnerTruckProps {
  c?: number;
  r?: number;
  h?: number;
  state?: "waiting" | "loading";
  /** The partner's name on the door. */
  name?: string;
  scale?: number;
  hover?: HoverProp;
}

/** `partner-truck`: the share recipient: a truck from another campus. Waiting = parked and empty; loading = crates on the bed. */
export function PartnerTruck({ c = 0, r = 0, h = 0, state = "waiting", name = "FABRIKAM", scale = 1, hover }: PartnerTruckProps) {
  const { px } = useMark();
  const k = scale;
  const body: Footprint = { c0: c - 0.75 * k, c1: c + 0.3 * k, r0: r - 0.4 * k, r1: r + 0.4 * k, h: 0.8 * k };
  const cab: Footprint = { c0: c + 0.3 * k, c1: c + 0.75 * k, r0: r - 0.4 * k, r1: r + 0.4 * k, h: 0.58 * k };
  const wheel = (cc: number, rr: number) => <Box key={`${cc}${rr}`} f={{ c0: cc - 0.13 * k, c1: cc + 0.13 * k, r0: rr - 0.05 * k, r1: rr + 0.05 * k, h: 0.2 * k }} mat="belt" shadow={false} />;
  const [x, y] = W(c, r, h + 1.0 * k);
  return (
    <Hovered i={info("partner-truck", `PARTNER TRUCK · ${name.toUpperCase()}`, "Delta Sharing recipient", state === "loading" ? "Loading: collecting the files straight from the provider's yard" : "Waiting: parked at the pickup window")} hover={hover}>
      <g>
        <Lift h={h}>
          {[wheel(c - 0.45 * k, r - 0.4 * k), wheel(c + 0.45 * k, r - 0.4 * k)]}
          <Box f={body} mat="paper" />
          <Box f={cab} mat="machine" />
          <polygon points={pts(boxFaces(WORLD_SPACE, cab).right)} fill="var(--mat-glass)" opacity={0.35} />
          {[wheel(c - 0.45 * k, r + 0.4 * k), wheel(c + 0.45 * k, r + 0.4 * k)]}
          {state === "loading" &&
            [0, 1, 2].map((i) => <Box key={i} f={{ c0: c - 0.6 * k + i * 0.3 * k, c1: c - 0.35 * k + i * 0.3 * k, r0: r - 0.2 * k, r1: r + 0.2 * k, h: 0.8 * k + 0.2 * k }} mat="crate" shadow={false} />)}
        </Lift>
        <Plaque x={x} y={y - px(6)} text={name} size={px(6.5)} />
      </g>
    </Hovered>
  );
}

export interface PickupTicketProps {
  c?: number;
  r?: number;
  h?: number;
  /** 1 = just issued, 0 = expired (ghosted). At or below 0.33 the ring turns amber. */
  progress: number;
  scale?: number;
  hover?: HoverProp;
}

/** `pickup-ticket`: a pre-signed URL: a short-lived ticket with a barcode and a countdown ring. The lifetime shown is illustrative. */
export function PickupTicket({ c = 0, r = 0, h = 0, progress, scale = 1, hover }: PickupTicketProps) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const p = Math.min(1, Math.max(0, progress));
  const expired = p <= 0;
  const w = px(40) * scale;
  const hh = px(20) * scale;
  const ring = hh * 0.32;
  const circ = 2 * Math.PI * ring;
  return (
    <Hovered i={info("pickup-ticket", expired ? "PICKUP TICKET · EXPIRED" : "PICKUP TICKET", "Pre-signed URL", expired ? "Expired: this URL no longer works, the recipient asks again" : "Valid for a short time: it opens one file, then it is useless (the lifetime shown is illustrative)")} hover={hover}>
      <g transform={`translate(${x} ${y - hh * 1.1})`} style={expired ? GHOST : undefined}>
        <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={hh * 0.14} fill="var(--mat-paper-top)" stroke="var(--gov-base)" strokeWidth={1.5} style={NSS} />
        <circle cx={-w / 2 + hh * 0.55} cy={0} r={ring} fill="none" stroke="var(--mat-paper-edge)" strokeWidth={hh * 0.12} />
        <circle
          cx={-w / 2 + hh * 0.55}
          cy={0}
          r={ring}
          fill="none"
          stroke={p <= 0.33 ? "var(--warning-fill)" : "var(--gov-base)"}
          strokeWidth={hh * 0.14}
          strokeDasharray={`${circ * p} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${-w / 2 + hh * 0.55} 0)`}
        />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={w * 0.05 + i * hh * 0.2} y={-hh * 0.32} width={hh * (i % 2 ? 0.06 : 0.11)} height={hh * 0.64} fill={INK} />
        ))}
      </g>
    </Hovered>
  );
}

/** `domain-flag`: a data-mesh domain: a paper flag on a pole standing on a catalog building. `color` is a CSS color (default a neutral paper). */
export function DomainFlag({ c = 0, r = 0, h = 0, domain, hover }: { c?: number; r?: number; h?: number; domain: string; hover?: HoverProp }) {
  const { px } = useMark();
  const [x, y] = W(c, r, h);
  const w = px(domain.length * 4.4 + 12);
  const hh = px(12);
  const pole = px(26);
  return (
    <Hovered i={info("domain-flag", `DOMAIN FLAG · ${domain.toUpperCase()}`, `Data-mesh domain: ${domain}`, "The team that owns the catalog below and publishes its data products")} hover={hover}>
      <g transform={`translate(${x} ${y})`}>
        <line x1={0} y1={0} x2={0} y2={-pole} stroke="var(--mat-machine-edge)" strokeWidth={1.75} style={NSS} />
        <polygon points={`0,${-pole} ${w},${-pole + hh * 0.15} ${w * 0.9},${-pole + hh * 0.55} ${w},${-pole + hh} 0,${-pole + hh * 0.85}`} fill="var(--mat-paper-top)" stroke={INK} strokeWidth={1} style={NSS} />
        <text x={w * 0.46} y={-pole + hh * 0.52} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={px(6.5)} fontWeight={700} fill={INK}>
          {domain.toUpperCase()}
        </text>
      </g>
    </Hovered>
  );
}

/* -- Blueprint bay: the pattern diagrams ------------------------------------------------------ */

type BeltView = "running" | "stopped" | "drained";

export interface BlueprintBayProps {
  pattern: PatternId;
  /** The state of each belt by line id (Lambda: batch, speed, serve; Kappa: stream, replay; lakehouse: line). Default: running (Kappa's replay: stopped). */
  belts?: Partial<Record<string, BeltView>>;
  /** Lambda: the number each layer shows ("$1.24M"); `serving` = what the merge hands to the report. Other patterns use `serving` only. */
  numbers?: { batch?: string; speed?: string; serving?: string };
  /** Lambda: the merge station warns (amber) because the layers disagree. */
  drift?: boolean;
  /** Lakehouse: which trigger the gate shows (continuous = open; availableNow = a gate that opens each run). Default continuous. */
  trigger?: TriggerId;
  /** Station ids to ring (see bayStations). */
  lit?: readonly string[];
  /** The pattern's name on the bay's front edge (default true). */
  title?: boolean;
  hover?: HoverProp;
}

function Slab({ f, text, size, chipTone }: { f: Footprint; text?: string; size: number; chipTone?: "paper" | "gov" }) {
  const [x, y] = W((f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, f.h);
  return (
    <g>
      <Box f={f} mat="machine" />
      {text && <Plaque x={x} y={y - size * 1.2} text={text} size={size} tone={chipTone} />}
    </g>
  );
}

const around = (c: number, r: number, w: number, d: number, h: number): Footprint => ({ c0: c - w / 2, c1: c + w / 2, r0: r - d / 2, r1: r + d / 2, h });

/** A paper stack with a code label: a codebase. */
function CodeSheet({ c, r, label, px }: { c: number; r: number; label: string; px: (n: number) => number }) {
  const [x, y] = W(c, r, 0.35);
  return (
    <g>
      <Box f={around(c, r, 0.9, 0.7, 0.18)} mat="paper" />
      <Box f={around(c, r, 0.8, 0.6, 0.3)} mat="paper" shadow={false} />
      <Plaque x={x} y={y - px(8)} text={label} size={px(6.5)} />
    </g>
  );
}

/** Numbered ledger page with a number printed on it: a store's current answer. */
function NumberCard({ c, r, text, label, px, warn }: { c: number; r: number; text?: string; label: string; px: (n: number) => number; warn?: boolean }) {
  const [x, y] = W(c, r, 0.6);
  return (
    <g>
      <Box f={around(c, r, 1.3, 1.0, 0.45)} mat="paper" />
      <Plaque x={x} y={y - px(2)} text={text ?? "?"} size={px(7.5)} />
      <Plaque x={x} y={y + px(11)} text={label} size={px(6)} />
      {warn && <circle cx={x + px(30)} cy={y - px(2)} r={px(4)} fill="var(--warning-fill)" stroke={INK} strokeWidth={0.75} style={NSS} />}
    </g>
  );
}

function RingAt({ pattern, id, lit }: { pattern: PatternId; id: string; lit: readonly string[] }) {
  const st = bayStations(pattern)[id];
  if (!st || !lit.includes(id)) return null;
  const [c, r] = bayAt(pattern, st.u, st.v);
  return <Floor f={around(c, r, 2.2, 2.2, 0)} stroke="var(--info-fill)" strokeWidth={2.5} />;
}

/**
 * A framed pattern diagram: the blueprint of Lambda, Kappa or the lakehouse as a bay of belts, a message rail, ledger number cards and code sheets.
 * It is the same order-event stream in all three. Time-driven things (trays riding a belt, tokens) are the lesson's: use `lineLane(pattern, lineId)` with a `Mover`.
 */
export function BlueprintBay({ pattern, belts = {}, numbers, drift = false, trigger = "continuous", lit = [], title = true, hover }: BlueprintBayProps) {
  const { px, s } = useMark();
  const bay = bayOf(pattern);
  const p = PATTERNS[pattern];
  const st = bayStations(pattern);
  const A = (id: string, dh = 0): [number, number, number] => bayAt(pattern, st[id].u, st[id].v, dh);
  const line = (id: string) => BAY_LINES[pattern].find((l) => l.id === id) ?? BAY_LINES[pattern][0];
  const belt = (id: string, fallback: BeltView = "running") => {
    const l = line(id);
    const [c0, r] = bayAt(pattern, l.u0, l.v);
    const [c1] = bayAt(pattern, l.u1, l.v);
    return <ConveyorBelt c0={c0} c1={c1} r={r} state={belts[id] ?? fallback} beacon={false} hover={false} />;
  };
  const chipAt = (u: number, v: number, text: string, h = 0.1, tn?: "paper" | "gov") => {
    const [x, y] = W(...(bayAt(pattern, u, v, h) as [number, number, number]));
    return <Plaque x={x} y={y - px(2)} text={text} size={px(6.5)} tone={tn} />;
  };
  const src = A("source");
  const [titleX, titleY] = W(bay.c0 + BAY_W / 2, bay.r1, 0);
  return (
    <Hovered i={noId(`BLUEPRINT BAY · ${p.name.toUpperCase()}`, p.name, p.factory)} hover={hover}>
      <g>
        <Floor f={bay} fill="color-mix(in srgb, var(--mat-paper-top) 50%, transparent)" stroke="var(--mat-paper-edge)" strokeWidth={1.5} />
        <WorldLine points={[[bay.c0, bay.r0], [bay.c1, bay.r0], [bay.c1, bay.r1], [bay.c0, bay.r1], [bay.c0, bay.r0]]} stroke="var(--mat-machine-edge)" width={2.5} />
        {title && <Plaque x={titleX} y={titleY + px(10)} text={p.name.toUpperCase()} size={px(8)} />}
        <Slab f={around(src[0], src[1], 1.3, 1.3, 0.9)} text="ORDERS" size={px(6.5)} />

        {pattern === "lambda" && (
          <g>
            {belt("batch")}
            {belt("speed")}
            {belt("serve")}
            {chipAt(2.6, 3.1, "NIGHTLY BATCH")}
            {chipAt(2.6, 9.7, "STREAM")}
            <CodeSheet c={bayAt("lambda", 5.8, 2.9)[0]} r={bayAt("lambda", 5.8, 2.9)[1]} label="CODE A" px={px} />
            <CodeSheet c={bayAt("lambda", 5.8, 10.0)[0]} r={bayAt("lambda", 5.8, 10.0)[1]} label="CODE B" px={px} />
            <NumberCard c={A("batchStore")[0] + 3.0} r={A("batchStore")[1] - 0.2} text={numbers?.batch} label="BATCH STORE" px={px} />
            <NumberCard c={A("speedStore")[0] + 3.0} r={A("speedStore")[1] + 0.2} text={numbers?.speed} label="SPEED STORE" px={px} />
            <Slab f={around(A("merge")[0], A("merge")[1], 1.2, 5.6, 0.7)} text="MERGE" size={px(6.5)} />
            <Beacon c={A("merge")[0]} r={A("merge")[1] - 2.6} h={0.7} state={drift ? "amber" : "off"} scale={Math.max(1, 0.5 / s)} />
            <Slab f={around(A("serving")[0], A("serving")[1], 0.4, 1.8, 1.4)} text={numbers?.serving ?? "REPORT"} size={px(6.5)} />
            <RingAt pattern="lambda" id="merge" lit={lit} />
          </g>
        )}

        {pattern === "kappa" && (
          <g>
            <MessageRail c0={bay.c0 + 2.4} c1={bay.c0 + 13} r={bay.r0 + 1.9} wagons={[1250, 1251, 1252, 1253, 1254]} flowing={false} hover={false} />
            {belt("stream")}
            {belt("replay", "stopped")}
            {chipAt(6, 0.5, "REPLAYABLE LOG", 0.1)}
            <WorldLine points={[[bay.c0 + 3.4, bay.r0 + 2.4], [bay.c0 + 3.4, bay.r0 + 4.9]]} stroke="var(--mat-machine-edge)" width={1.5} dash="4 3" />
            <WorldLine points={[[bay.c0 + 2.2, bay.r0 + 2.4], [bay.c0 + 1.6, bay.r0 + 8.7], [bay.c0 + 2.4, bay.r0 + 9.2]]} stroke="var(--info-fill)" width={1.5} dash="4 3" />
            {chipAt(1.4, 7.2, "REWIND", 0.1)}
            <CodeSheet c={bayAt("kappa", 7.5, 3.9)[0]} r={bayAt("kappa", 7.5, 3.9)[1]} label="CODE" px={px} />
            <Slab f={around(A("rebuilt")[0], A("rebuilt")[1], 1.4, 1.2, 0.5)} text="REBUILT" size={px(6.5)} />
            <Slab f={around(A("serving")[0], A("serving")[1], 0.4, 1.8, 1.4)} text={numbers?.serving ?? "REPORT"} size={px(6.5)} />
          </g>
        )}

        {pattern === "lakehouse" && (
          <g>
            {belt("line")}
            {(["bronze", "silver", "gold"] as const).map((layer) => {
              const [c, r] = A(layer);
              const [x, y] = W(c, r, 0.7);
              return (
                <g key={layer}>
                  <Box f={around(c, r, 2.4, 1.4, 0.45)} mat={layer} sheen />
                  <Plaque x={x} y={y - px(2)} text={layer.toUpperCase()} size={px(6.5)} />
                  <WorldLine points={[[c - 0.4, r + 0.8], [c - 0.4, bay.r0 + BAY_LINES.lakehouse[0].v - 0.6]]} stroke="var(--mat-machine-edge)" width={1.25} dash="3 3" />
                  <WorldLine points={[[c + 0.4, bay.r0 + BAY_LINES.lakehouse[0].v - 0.6], [c + 0.4, r + 0.8]]} stroke="var(--mat-machine-edge)" width={1.25} dash="3 3" />
                </g>
              );
            })}
            <TriggerGate c={bay.c0 + 3.6} r={bay.r0 + BAY_LINES.lakehouse[0].v} state={trigger === "continuous" ? "open" : "closed"} rps={null} label={trigger === "continuous" ? "continuous" : "availableNow"} hover={false} />
            <CodeSheet c={bayAt("lakehouse", 9.5, 9.8)[0]} r={bayAt("lakehouse", 9.5, 9.8)[1]} label="ONE CODEBASE" px={px} />
            {chipAt(5.2, 8.0, trigger === "continuous" ? "RUNS NONSTOP" : `RUNS ${TRIGGERS[trigger].label.toUpperCase()}`)}
            <Slab f={around(A("serving")[0], A("serving")[1], 0.4, 1.8, 1.4)} text={numbers?.serving ?? "REPORT"} size={px(6.5)} />
            <RingAt pattern="lakehouse" id="gold" lit={lit} />
          </g>
        )}
      </g>
    </Hovered>
  );
}

