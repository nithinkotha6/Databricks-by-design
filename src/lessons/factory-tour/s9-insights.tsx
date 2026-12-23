"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { project, W, type Footprint, type Point } from "@/sim/iso";
import { IdPuck } from "@/sim/primitives/objects";
import { CountPlate, RouteMarker } from "@/sim/primitives/plates";
import { InspectLens, TraceLine } from "@/sim/primitives/Lens";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Legend, ShowMeLink, ZoneSign } from "@/components/lesson/SceneOverlays";
import { RecapCheckCard, type RecapChip } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog } from "./kit";
import { RecapDropLayer, type DropTarget } from "../kit";
import { MARKERS, PLATES, ROUTE, ROUTE_TAGS, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { legendOf, TRACK_WORLD_ID } from "./story";

/* Screen 9 · Insights — from delivery to decision (screen spec S9). The Campus Route moment. */

const T = { zoom: 1400, trail: [2300, 3900], recap: 4200, lights: 4200, end: 6000 } as const;
const A = STATIONS.S9a;
const B = STATIONS.S9b;
const BARS = [
  { region: "West", n: 1640, w: 100 },
  { region: "South", n: 1205, w: 73 },
  { region: "North", n: 862, w: 53 },
  { region: "East", n: 475, w: 29 },
];
const ROUTE_PTS = ROUTE.map((id) => MARKERS.S9b.find((m) => m.id === id)!);
const FRACTIONS = (() => {
  const seg = ROUTE_PTS.slice(1).map((q, i) => Math.hypot(q.x - ROUTE_PTS[i].x, q.y - ROUTE_PTS[i].y));
  const total = seg.reduce((a, b) => a + b, 0);
  let acc = 0;
  return [0, ...seg.map((d) => (acc += d) / total)];
})();
const RECAPS = ["", "① Visitor Center: the workspace, where the tour began", "② Storage: files land in ADLS, in your own subscription", "③ Compute: machines start, scale, and stop; the data stays", "④ Delta Lake: a commit is all-or-nothing", "⑤ Lakeflow Job: bronze → silver → gold, every stage committed", "⑥ Unity Catalog: one place decides who reads what", "⑦ SQL warehouse: compute for SQL and BI, built on Photon", "⑧ Power BI: the answer, in just over a second"];

type TargetId = "yard" | "floor" | "ledger" | "office" | "counter" | "screen";
const CHIPS: Array<RecapChip & { target: TargetId; hint: string; plate?: string; real: string }> = [
  { id: "adls", label: "ADLS", objectId: "storage-yard", target: "yard", plate: "yard-point", real: "ADLS Gen2", hint: "ADLS is the ground the whole campus stands on: the storage yard." },
  { id: "compute", label: "Compute cluster", objectId: "cluster-hall", target: "floor", plate: "assembly-floor", real: "Compute cluster", hint: "The night crew worked on the Assembly Floor." },
  { id: "delta", label: "Delta Lake", objectId: "ledger", target: "ledger", plate: "ledger-room", real: "Delta Lake", hint: "Delta Lake is the ledger beside each table." },
  { id: "uc", label: "Unity Catalog", objectId: "security-office", target: "office", plate: "security-office", real: "Unity Catalog", hint: "Unity Catalog is the Security Office." },
  { id: "warehouse", label: "SQL warehouse", objectId: "service-counter", target: "counter", plate: "service-counter", real: "SQL warehouse", hint: "The SQL warehouse is the Service Counter." },
  { id: "powerbi", label: "Power BI", objectId: "report-screen", target: "screen", real: "Power BI", hint: "Power BI is the report screen in the Showroom." },
];

/** A building's silhouette at 9b as a padded frame rectangle (drop target + 6 px). */
function silhouette(f: Footprint, padPx = 6): [number, number, number, number] {
  const corners = [
    [f.c0, f.r0, 0], [f.c1, f.r0, 0], [f.c1, f.r1, 0], [f.c0, f.r1, 0],
    [f.c0, f.r0, f.h], [f.c1, f.r0, f.h], [f.c1, f.r1, f.h], [f.c0, f.r1, f.h],
  ].map(([c, r, h]) => project(B, c, r, h));
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  return [Math.min(...xs) - padPx, Math.min(...ys) - padPx, Math.max(...xs) + padPx, Math.max(...ys) + padPx];
}
const FENCE: Point[] = [project(B, 0, 0), project(B, 44, 0), project(B, 44, 40), project(B, 0, 40)];
const SLAB: Point[] = [project(B, 10.6, 11.6), project(B, 27.4, 11.6), project(B, 27.4, 20.4), project(B, 10.6, 20.4)];
const TARGETS: DropTarget[] = [
  { id: "yard", label: "Storage yard", shape: { kind: "poly", points: FENCE }, quiet: true },
  { id: "floor", label: "Assembly floor", shape: { kind: "poly", points: SLAB } },
  { id: "ledger", label: "The bronze ledger", shape: { kind: "circle", c: [333, 416] } },
  { id: "office", label: "Security office", shape: { kind: "rect", rect: silhouette(WORLD["security-office"]) } },
  { id: "counter", label: "Service counter", shape: { kind: "rect", rect: silhouette(WORLD["service-counter"]) } },
  { id: "screen", label: "Showroom screen", shape: { kind: "circle", c: [681, 478] } },
];

/** Correct or wrong: correct chips stay, light their building for 600 ms, and give its plate both names. */
function place(chipId: string, target: TargetId, release: () => void) {
  const s = useTour.getState();
  const chip = CHIPS.find((c) => c.id === chipId);
  if (!chip || s.placed.includes(chipId)) return;
  if (chip.target === target) {
    const placed = [...s.placed, chipId];
    const building = chip.plate && Object.values(TRACK_WORLD_ID).includes(chip.plate) ? chip.plate : null;
    s.set({ placed, picked: null, hint: null, flash: building });
    if (building) window.setTimeout(() => useTour.getState().flash === building && useTour.getState().set({ flash: null }), 600);
    useUiStore.getState().announce(`${chip.label} placed. ${placed.length} of 6.`);
    if (placed.length === CHIPS.length) release();
  } else {
    s.set({ picked: null, hint: chip.hint });
    useUiStore.getState().announce(chip.hint);
  }
}

/* ── 9a · the answer ──────────────────────────────────────────────────────────────────────── */

function AnswerDashboard({ k }: { k: MotionValue<number> }) {
  const tech = useSweptView(700) === "technical";
  const headline = useTransform(k, (v) => Math.round(4182 * Math.min(1, v / 400)).toLocaleString("en-US"));
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="w-[192px] border border-border-default bg-surface-panel p-1.5">
        <p className="type-sign-s text-text-primary">Delivery performance</p>
        <motion.p className="mt-1 type-mono-l text-text-primary">{headline}</motion.p>
        <p className={tech ? "type-mono-xs text-text-secondary" : "type-body-s text-text-secondary"}>{tech ? "late_shipments" : "late shipments yesterday"}</p>
        {tech && <p className="mt-1 type-mono-xs text-text-secondary">region · late_shipments</p>}
        <div className="mt-1 flex flex-col gap-0.5">
          {BARS.map((b, i) => (
            <Bar key={b.region} k={k} i={i} bar={b} />
          ))}
        </div>
        <p className="mt-1 type-mono-xs text-text-secondary">Updated 08:15 · 1.2 s</p>
      </div>
    </div>
  );
}

function Bar({ k, i, bar }: { k: MotionValue<number>; i: number; bar: (typeof BARS)[number] }) {
  const width = useTransform(k, (v) => `${Math.min(1, Math.max(0, (v - i * 80) / 400)) * bar.w}px`);
  return (
    <div className="grid h-5 grid-cols-[48px_1fr] items-center" title={`${bar.region.toUpperCase()} · ${bar.n.toLocaleString("en-US")} late shipments`}>
      <span className="type-body-s text-text-primary">{bar.region}</span>
      <span className="flex items-center gap-1">
        <motion.span className="block h-3 bg-navy-700 dark:bg-navy-300" style={{ width }} />
        <span className="type-mono-xs text-text-primary">{bar.n.toLocaleString("en-US")}</span>
      </span>
    </div>
  );
}

/** The CFO puck at her screen, with a ✓ stamped on it (beat ①). */
function CfoBadge() {
  const stamped = usePassed([500]) > 0;
  const [x, y] = W(40.5, 12.8);
  return (
    <Hoverable info={{ objectId: "id-card", factory: "CFO", real: "finance-analysts · Power BI user", description: "Got the answer in 1.2 s" }}>
      <IdPuck x={x} y={y - 8} initials="CF" size={16} badge={stamped} />
    </Hoverable>
  );
}

/* ── 9b · the whole factory ───────────────────────────────────────────────────────────────── */

/** The Campus Route: the lava trail draws from ① through the west gate to ⑧; each marker lights as it is reached. */
function CampusRoute({ k }: { k: MotionValue<number> }) {
  const router = useRouter();
  const count = (v: number) => FRACTIONS.filter((f) => v >= f - 1e-6 && v > 0).length;
  const [lit, setLit] = useState(() => count(k.get()));
  useMotionValueEvent(k, "change", (v) => setLit(count(v)));
  const tech = useSweptView(480) === "technical";
  return (
    <g>
      <TraceLine points={ROUTE_PTS.map((m) => [m.x, m.y] as const)} k={k} stroke="#FF3621" width={3} />
      {ROUTE_PTS.map((m, idx) => {
        if (!m.id.startsWith("m")) return null;
        const n = Number(m.id.slice(1, 2));
        const tag = ROUTE_TAGS[m.id];
        return (
          <g key={m.id}>
            <Hoverable
              info={{ objectId: "route-marker", factory: RECAPS[n], real: `Explore in Track ${["", "01", "07", "03", "02", "10", "05", "12", "12"][n]}` }}
              onActivate={() => router.push(routes.lesson("factory-tour", n))}
              label={`Stop ${n}: go to step ${n}`}
            >
              <RouteMarker x={m.x} y={m.y} n={n} state={lit > idx ? "lit" : "planned"} pulse={lit === idx + 1} />
            </Hoverable>
            {tech && tag && <RouteTag text={tag[1]} x={m.x} y={m.y} side={tag[0]} />}
          </g>
        );
      })}
    </g>
  );
}

function RouteTag({ text, x, y, side }: { text: string; x: number; y: number; side: "left" | "right" }) {
  const w = text.length * 6.6 + 12;
  const x0 = side === "right" ? x + 12 : x - 12 - w;
  return (
    <g>
      <rect x={x0} y={y - 24} width={w} height={16} rx={3} fill="var(--plate-bg)" stroke="var(--plate-border)" />
      <text x={x0 + 6} y={y - 16} dominantBaseline="central" className="font-mono" fontSize={11} fill="var(--plate-text)">
        {text}
      </text>
    </g>
  );
}

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: TargetId) => {
    const chip = useTour.getState().picked;
    if (chip) place(chip, target, release);
  };
  return { drop, release };
}

function Scene() {
  const t = useT();
  const { camera, player, reduced } = useSim();
  const whole = useTour((s) => s.whole);
  const placed = useTour((s) => s.placed);
  const picked = useTour((s) => s.picked);
  const routeRun = useTour((s) => s.routeRun);
  const answerRun = useTour((s) => s.answerRun);
  const { drop } = useRecap();
  // On Reset, come back to the answer.
  useEffect(() => player.subscribe((e) => e === "reset" && void camera.flyTo(A, { reduced })), [player, camera, reduced]);
  // The answer: bars and headline from the timeline, or a local replay.
  const replayK = useMotionValue(0);
  useEffect(() => {
    if (!answerRun) return;
    replayK.set(0);
    const c = animate(replayK, 1400, { duration: reduced ? 0 : 1.4, ease: "linear" });
    return () => c.stop();
  }, [answerRun, replayK, reduced]);
  const answerK = useTransform([t, replayK], ([v, r]: number[]) => (answerRun ? r : v));
  // The route: drawn by the timeline, or redrawn on Replay the route.
  const routeLocal = useMotionValue(1);
  useEffect(() => {
    if (!routeRun) return;
    routeLocal.set(0);
    const c = animate(routeLocal, 1, { duration: reduced ? 0 : sec(DUR.trace), ease: EASE.standard });
    return () => c.stop();
  }, [routeRun, routeLocal, reduced]);
  const routeK = useTransform([t, routeLocal], ([v, r]: number[]) => (routeRun ? r : Math.min(1, Math.max(0, (v - T.trail[0]) / (T.trail[1] - T.trail[0])))));
  const count = PLATES.S9b.find((p) => p.id === "bay-gold-fact")!;
  return (
    <>
      {!whole && (
        <World>
          <CfoBadge />
        </World>
      )}
      <Screen>
        {!whole ? (
          <g>
            <ScenePlates scene="S9a" />
            <InspectLens cx={700} cy={400} r={140} open leaderTo={[446, 446]} label="Delivery Performance: the answer">
              <AnswerDashboard k={answerK} />
            </InspectLens>
          </g>
        ) : (
          <g>
            <ScenePlates
              scene="S9b"
              show={(p) => p.id !== "bay-gold-fact"}
              text={(p) => {
                const chip = CHIPS.find((c) => c.plate === p.id && placed.includes(c.id));
                return chip ? { factory: [p.factory[0], chip.real], technical: [p.factory[0], chip.real] } : undefined;
              }}
            />
            <CountPlate rect={count.rect} count={412} />
            <CampusRoute k={routeK} />
            <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useTour.getState().set({ picked: chip })} onDrop={(id) => drop(id as TargetId)} />
          </g>
        )}
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function Zone() {
  const whole = useTour((s) => s.whole);
  return <ZoneSign zone={whole ? "The campus" : "Showroom"} slug="factory-tour" className="absolute top-4 left-4 z-10 max-sm:hidden" />;
}

function LegendView() {
  const whole = useTour((s) => s.whole);
  const l = legendOf(whole ? "S9b" : "S9a");
  return <Legend key={whole ? "b" : "a"} focal={l.focal} context={l.context} className="absolute bottom-4 left-4 z-10 max-md:hidden" />;
}

function Overlays() {
  const { player, camera, reduced } = useSim();
  const whole = useTour((s) => s.whole);
  const { waiting } = useGate("zoom");
  const zoom = () => {
    const next = !whole;
    useTour.getState().set({ whole: next });
    void camera.flyTo(next ? B : A, { reduced });
    if (next && !player.isReleased("zoom")) {
      if (player.t.get() < T.zoom) player.seek(T.zoom);
      player.release("zoom");
    }
  };
  const showMe = () => {
    if (!whole) zoom();
    const remaining = CHIPS.filter((c) => !useTour.getState().placed.includes(c.id));
    remaining.forEach((c, i) =>
      window.setTimeout(() => {
        useTour.getState().set({ picked: c.id });
        place(c.id, c.target, () => player.release("recap"));
      }, (reduced ? 0 : 1200) + i * (reduced ? 0 : 500)),
    );
  };
  return (
    <>
      <ClockOverlay time="WED 08:15:01" />
      <MiniOverlay label="Answered in" value="1.2 s" />
      <ControlsOverlay>
        <motion.div className="rounded-2" animate={waiting && !whole && !reduced ? { boxShadow: ["0 0 0 0 rgba(34,114,180,0.55)", "0 0 0 6px rgba(34,114,180,0)"] } : { boxShadow: "0 0 0 0 rgba(34,114,180,0)" }} transition={waiting && !whole ? { duration: 1.2, repeat: Infinity } : { duration: 0 }}>
          <ControlButton onClick={zoom}>{whole ? "Back to the answer" : "See the whole factory"}</ControlButton>
        </motion.div>
        <ControlButton onClick={() => useTour.getState().set({ routeRun: useTour.getState().routeRun + 1 })} disabled={!whole} title={whole ? undefined : "See the whole factory first"}>
          Replay the route
        </ControlButton>
        <ControlButton onClick={() => useTour.getState().set({ answerRun: useTour.getState().answerRun + 1 })} disabled={whole} title={whole ? "Back to the answer first" : undefined}>
          Replay the answer
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const whole = useTour((s) => s.whole);
  const placed = useTour((s) => s.placed);
  const picked = useTour((s) => s.picked);
  const hint = useTour((s) => s.hint);
  const facts: Fact[] = [
    { id: "answer", label: "Answer", value: 4182, unit: "late shipments", sub: "West: 1,640" },
    { id: "time", label: "Time to answer", value: 1.2, unit: "s", better: "lower" },
    { id: "journey", label: "The journey", value: "312 files → 6 tables → 4 rows" },
    { id: "recap", label: "Your recap", value: `${placed.length}/6 placed`, sub: "from 0/6" },
  ];
  const log = useLog(9, [1, T.end]);
  return (
    <PanelBody
      n={9}
      facts={facts}
      log={log}
      action={
        <RecapCheckCard
          instruction="Drop each part onto its building."
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useTour.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
          disabledReason={whole ? undefined : "See the whole factory first"}
          synapseMatching
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: A,
  zone: "Showroom",
  Zone,
  LegendView,
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "answer", label: "Answer", at: 0 },
      { id: "zoom", label: "Zoom out", at: T.zoom, gate: "zoom" },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
      { id: "lights", label: "Lights on", at: T.lights + 1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S9a"),
  realNames: ["lakehouse", "ADLS Gen2", "job compute", "Delta Lake", "Unity Catalog", "SQL warehouse", "Power BI"],
  leave: async ({ player, camera, reduced, wait }) => {
    // Next lesson before finishing plays ② (if needed), the remaining drops, then ④, before leaving (S9.7).
    if (!useTour.getState().whole) {
      useTour.getState().set({ whole: true });
      void camera.flyTo(B, { reduced });
      if (player.t.get() < T.zoom) player.seek(T.zoom);
      player.release("zoom");
      await wait(T.recap - T.zoom + 300);
    }
    for (const chip of CHIPS.filter((c) => !useTour.getState().placed.includes(c.id))) {
      place(chip.id, chip.target, () => player.release("recap"));
      await wait(500);
    }
    if (!player.isReleased("recap")) player.release("recap");
    if (player.t.get() < T.end) await wait(T.end - Math.max(player.t.get(), T.lights) + 200);
  },
};
