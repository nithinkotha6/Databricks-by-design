"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { usePassed, useSim, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { boxFaces, project, pts, W, WORLD_SPACE, type Point } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box, Floor, WorldLine } from "@/sim/primitives/shapes";
import { InspectLens } from "@/sim/primitives/Lens";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { EnvelopeStacks } from "./campus";
import { AnchoredCount, ClockOverlay, ControlButton, ControlsOverlay, MiniOverlay, PanelBody, ScenePlates, useLog } from "./kit";
import { LINES, STATIONS, WORLD } from "./spec";
import { useTour, type Lane } from "./store";
import { at, clock, legendOf } from "./story";

/* Screen 2 · Storage — everything lands in the yard (screen spec S2). One sim-hour ≈ 0.5 s. */

const HOUR = 500;
const DAY = 24 * HOUR;
const END = DAY + 1200;
const TRIP = 350;
const ORDER_MB = 10.1;
const SHIP_MB = 17.2;
const ORDER_ARRIVALS = Array.from({ length: 24 }, (_, i) => i * HOUR + TRIP);
const SHIP_ARRIVALS = Array.from({ length: 24 }, (_, i) => i * HOUR + HOUR / 2 + TRIP);
const ORDER_PATH: Point[] = [W(-6, 17), W(-1, 21), W(0, 21), W(5, 21)];
const SHIP_PATH: Point[] = [W(-6, 24), W(-1, 23), W(0, 22), W(3.5, 23)];
const ST = STATIONS.S2;
const LOT = WORLD["landing-lot"];
const LOT_FRAME = [project(ST, LOT.c0, LOT.r0), project(ST, LOT.c1, LOT.r0), project(ST, LOT.c1, LOT.r1), project(ST, LOT.c0, LOT.r1)];

const simAt = (t: number) => Math.min(at("TUE", 23, 59), (t / DAY) * 86400);

function inPolygon([x, y]: readonly [number, number], poly: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** One delivery trip (S2.5): the cart rolls through the west gate, unloads, and returns at 50%. */
function Cart({ depart, path, load }: { depart: number; path: Point[]; load: number }) {
  const t = useT();
  const k = useTransform(t, (v) => {
    const d = v - depart;
    if (d < 0 || d > TRIP * 2 + 120) return -1;
    if (d <= TRIP) return d / TRIP;
    if (d <= TRIP + 120) return 1;
    return 1 - (d - TRIP - 120) / TRIP;
  });
  const x = useTransform(k, (v) => pointAt(path, Math.max(0, v))[0]);
  const y = useTransform(k, (v) => pointAt(path, Math.max(0, v))[1]);
  const opacity = useTransform(t, (v): number => {
    const d = v - depart;
    return d < 0 || d > TRIP * 2 + 120 ? 0 : d > TRIP + 120 ? 0.5 : 1;
  });
  const loaded = useTransform(t, (v): number => (v - depart <= TRIP ? 1 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Box f={{ c0: -0.4, c1: 0.4, r0: -0.4, r1: 0.4, h: 0.3 }} mat="machine" />
      <motion.g style={{ opacity: loaded }}>
        <Box f={{ c0: -0.32, c1: 0.32, r0: -0.3, r1: 0.3, h: 0.3 + Math.min(0.3, load * 0.025) }} mat="raw" shadow={false} />
      </motion.g>
    </motion.g>
  );
}

/** The lane stacks, grown by arrivals (plus the learner's own deliveries). */
function Deliveries() {
  const orders = usePassed(ORDER_ARRIVALS) * 12;
  const shipments = usePassed(SHIP_ARRIVALS);
  const delivered = useTour((s) => s.delivered);
  const setLens = (lens: Lane) => useTour.getState().set({ lens });
  const extraO = delivered.filter((d) => d.lane === "orders").length;
  const extraS = delivered.filter((d) => d.lane === "shipments").length;
  return (
    <g>
      <Hoverable
        info={{ objectId: "envelope", factory: "ORDERS · TUE", real: "orders/2026/12/01/ · JSON", description: "Order files: one every 5 minutes, about 10 MB each", metrics: [`${orders + extraO} files`] }}
        onActivate={() => setLens("orders")}
        focusable
        label="Orders lane: open the Inspect lens"
      >
        <EnvelopeStacks part="orders" orders={orders + extraO} shipments={0} />
      </Hoverable>
      <Hoverable
        info={{ objectId: "envelope", factory: "SHIPMENTS · TUE", real: "shipments/2026/12/01/ · CSV", description: "Shipment files: one every hour, about 17 MB each", metrics: [`${shipments + extraS} files`] }}
        onActivate={() => setLens("shipments")}
        focusable
        label="Shipments lane: open the Inspect lens"
      >
        <EnvelopeStacks part="shipments" orders={0} shipments={Math.min(24, shipments + extraS)} />
      </Hoverable>
    </g>
  );
}

/** End of day (beat ④): both lanes get a soft outline pulse, twice over 1.2 s. */
function LanePulse() {
  const t = useT();
  const opacity = useTransform(t, [DAY, DAY + 300, DAY + 600, DAY + 900, END], [0, 1, 0, 1, 0], { clamp: true });
  return (
    <motion.g style={{ opacity }}>
      <Floor f={{ c0: 1.5, c1: 8.75, r0: 20.5, r1: 21.5, h: 0 }} stroke="var(--border-strong)" strokeWidth={2} />
      <Floor f={{ c0: 1.5, c1: 8.75, r0: 22.5, r1: 23.5, h: 0 }} stroke="var(--border-strong)" strokeWidth={2} />
    </motion.g>
  );
}

/** "Deliver a file yourself" (exploration): drag a spare envelope from a depot's tray into the lot. */
function DepotTray({ lane, c, r }: { lane: Lane; c: number; r: number }) {
  const { svgRef } = useSim();
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [picked, setPicked] = useState(false);
  const deliver = () => {
    const mb = lane === "orders" ? ORDER_MB : SHIP_MB;
    useTour.getState().set({ delivered: [...useTour.getState().delivered, { lane, mb }] });
    useUiStore.getState().announce(`Delivered one ${lane === "orders" ? "order" : "shipment"} file to the landing lot. No compute was used.`);
    setPicked(false);
  };
  const f = { c0: c, c1: c + 0.6, r0: r, r1: r + 0.5, h: 0.2 };
  const name = lane === "orders" ? "WEB STORE" : "SHIPPING SYSTEM";
  return (
    <g>
      <Hoverable
        info={{
          objectId: "source-depot",
          factory: name,
          real: lane === "orders" ? "Source system: web store" : "Source system: shipping",
          description: lane === "orders" ? "Writes an order file (JSON) every 5 minutes" : "Writes a shipment file (CSV) every hour",
          metrics: ["Drag a spare envelope into the landing lot"],
        }}
        focusable
        label={`${name} tray: pick up a spare envelope, then Tab to the landing lot and press Enter`}
        onActivate={() => setPicked((p) => !p)}
      >
        <g
          style={{ cursor: "grab", touchAction: "none" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag(framePoint(svgRef.current, e.clientX, e.clientY));
          }}
          onPointerMove={(e) => drag && setDrag(framePoint(svgRef.current, e.clientX, e.clientY))}
          onPointerUp={(e) => {
            if (!drag) return;
            const p = framePoint(svgRef.current, e.clientX, e.clientY);
            setDrag(null);
            if (inPolygon([p.x, p.y], LOT_FRAME)) deliver();
          }}
        >
          <polygon points={pts(boxFaces(WORLD_SPACE, { ...f, h: 0 }).ground)} fill="transparent" stroke={picked ? "var(--focus-ring)" : "none"} strokeWidth={2} style={{ vectorEffect: "non-scaling-stroke" }} />
          <Box f={{ c0: c + 0.08, c1: c + 0.52, r0: r + 0.08, r1: r + 0.42, h: 0.28 }} mat="raw" shadow={false} />
        </g>
      </Hoverable>
      {drag && <DragGhost at={drag} />}
      {picked && <LotTarget onDrop={deliver} />}
    </g>
  );
}

/** The envelope following the pointer (drawn in world space under the camera group's inverse). */
function DragGhost({ at: p }: { at: { x: number; y: number } }) {
  const { camera } = useSim();
  const st = camera.station;
  const s = st.s;
  const [fx, fy] = W(st.fc, st.fr);
  const wx = (p.x - st.cx) / s + fx;
  const wy = (p.y - st.cy) / s + fy;
  return (
    <g transform={`translate(${wx} ${wy})`} opacity={0.85} pointerEvents="none">
      <Box f={{ c0: -0.25, c1: 0.25, r0: -0.18, r1: 0.18, h: 0.08 }} mat="raw" />
    </g>
  );
}

/** Keyboard drop target: the landing lot's diamond with the info ring. */
function LotTarget({ onDrop }: { onDrop: () => void }) {
  return (
    <polygon
      points={pts(boxFaces(WORLD_SPACE, { c0: LOT.c0, c1: LOT.c1, r0: LOT.r0, r1: LOT.r1, h: 0 }).ground)}
      fill="transparent"
      stroke="var(--focus-ring)"
      strokeWidth={2}
      style={{ vectorEffect: "non-scaling-stroke", outline: "none" }}
      tabIndex={0}
      role="button"
      aria-label="Landing lot: drop the envelope here"
      onClick={onDrop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onDrop();
        }
      }}
    />
  );
}

/** Inspect lens (S2.4): five envelopes fanned, newest on top, with real file names. */
function LensContent({ lane }: { lane: Lane }) {
  const files =
    lane === "orders"
      ? ["2335", "2340", "2345", "2350", "2355"].map((hm) => [`orders-20261201-${hm}.json`, `10.1 MB · ${hm.slice(0, 2)}:${hm.slice(2)}`])
      : ["19", "20", "21", "22", "23"].map((h) => [`shipments-20261201-${h}.csv`, `17.2 MB · ${h}:00`]);
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-1 px-7 pt-2">
      <div className="relative h-[120px] w-full">
        {files.map(([name, meta], i) => (
          <div
            key={name}
            className="absolute top-2 w-[104px] rounded-1 border border-[var(--mat-raw-edge)] bg-[var(--mat-raw-top)] px-1.5 py-1 shadow-e1"
            style={{ left: `${4 + i * 22}%`, transform: `rotate(${(i - 2) * 5}deg) translateY(${Math.abs(i - 2) * 6}px)`, zIndex: i }}
          >
            <p className="truncate font-mono text-[9px] leading-3 font-medium text-[#3D3529]">{name}</p>
            <p className="font-mono text-[9px] leading-3 text-[#3D3529]/80">{meta}</p>
          </div>
        ))}
      </div>
      <p className="type-mono-s text-text-secondary">{lane === "orders" ? "+283 more · 2.9 GB" : "+19 more · 410 MB"}</p>
    </div>
  );
}

function Scene() {
  const lens = useTour((s) => s.lens);
  const showYesterday = useTour((s) => s.showYesterday);
  const orders = usePassed(ORDER_ARRIVALS) * 12;
  const shipments = usePassed(SHIP_ARRIVALS);
  const delivered = useTour((s) => s.delivered);
  const samples = usePassed([9 * HOUR + TRIP, 9 * HOUR + HOUR / 2 + TRIP]);
  const outline = LINES.S2.find((l) => l.name.startsWith("Dashed slab"))!;
  const lensAt = lens === "orders" ? { cx: 315, cy: 384 } : { cx: 259, cy: 384 };
  const dimPlates = showYesterday ? 1 : 0.6;
  return (
    <>
      <World>
        <WorldLine points={[...outline.pts, outline.pts[0]]} stroke="#90A5B1" dash="6 4" width={1.25} />
        <Deliveries />
        <LanePulse />
        {ORDER_ARRIVALS.map((a, i) => (
          <Cart key={`o${i}`} depart={a - TRIP} path={ORDER_PATH} load={12} />
        ))}
        {SHIP_ARRIVALS.map((a, i) => (
          <Cart key={`s${i}`} depart={a - TRIP} path={SHIP_PATH} load={1} />
        ))}
        <DepotTray lane="orders" c={-4.9} r={16.1} />
        <DepotTray lane="shipments" c={-4.9} r={23.1} />
      </World>
      <Screen>
        <ScenePlates
          scene="S2"
          show={(p) =>
            (p.id !== "env-orders" || orders > 0) &&
            (p.id !== "env-ship" || shipments > 0) &&
            (p.id !== "env-orders-new" || samples > 0) &&
            (p.id !== "env-ship-new" || samples > 1)
          }
          rect={(p) => (p.id === "env-orders" ? [p.rect[0], 312, p.rect[2], 352] : undefined)}
        />
        {orders > 0 && <AnchoredCount station={ST} at={[8.5, 21, 0.62]} count={orders + delivered.filter((d) => d.lane === "orders").length} dx={30} dy={8} />}
        {shipments > 0 && <AnchoredCount station={ST} at={[4.6, 23, 0.32]} count={shipments + delivered.filter((d) => d.lane === "shipments").length} dx={-34} dy={16} />}
        <g opacity={dimPlates}>
          <AnchoredCount station={ST} at={[14, 24.5, 1.5]} count={4374} />
          <AnchoredCount station={ST} at={[14, 21, 1]} count={730} />
          <AnchoredCount station={ST} at={[23, 23, 1.5]} count={1460} />
          <AnchoredCount station={ST} at={[32.5, 23.5, 1.5]} count={410} />
        </g>
        <InspectLens
          cx={lensAt.cx}
          cy={lensAt.cy}
          r={140}
          open={lens !== null}
          onClose={() => useTour.getState().set({ lens: null })}
          label={lens === "orders" ? "ORDERS lane" : "SHIPMENTS lane"}
        >
          {lens && <LensContent lane={lens} />}
        </InspectLens>
      </Screen>
    </>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function useFiles() {
  const orders = usePassed(ORDER_ARRIVALS) * 12;
  const shipments = usePassed(SHIP_ARRIVALS);
  const delivered = useTour((s) => s.delivered);
  const files = orders + shipments + delivered.length;
  const mb = orders * ORDER_MB + shipments * SHIP_MB + delivered.reduce((a, d) => a + d.mb, 0);
  return { files, gb: Math.round(mb / 100) / 10, delivered };
}

/** On the way out the clock rolls to WED 02:00 at this station (`dur-roll`), then the camera moves. */
function Overlays() {
  const t = useT();
  const { player, reduced } = useSim();
  const { leaving } = useLessonRuntime();
  const showYesterday = useTour((s) => s.showYesterday);
  const { files } = useFiles();
  const roll = useMotionValue(0);
  const time = useTransform([t, roll], ([v, r]: number[]) => clock(r > 0 ? at("TUE", 23, 59) + r * (at("WED", 2) - at("TUE", 23, 59)) : simAt(v)));
  useEffect(() => {
    if (!leaving) return;
    if (reduced) {
      roll.set(1);
      return;
    }
    const c = animate(roll, 1, { duration: sec(DUR.roll), ease: EASE.standard });
    return () => c.stop();
  }, [leaving, reduced, roll]);
  return (
    <>
      <ClockOverlay time={time} />
      <MiniOverlay label="Files landed" value={files.toLocaleString("en-US")} />
      <ControlsOverlay>
        <Switch label="Show yesterday's tables" checked={showYesterday} onChange={(v) => useTour.getState().set({ showYesterday: v })} />
        <ControlButton onClick={() => player.seek(END)}>Skip to 23:59</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { files, gb, delivered } = useFiles();
  const live = usePassed([1, DAY]) === 1;
  const facts: Fact[] = [
    { id: "files", label: "Files landed today", value: files, sub: "from 0", live },
    { id: "data", label: "Data landed", value: gb, unit: "GB", sub: "from 0 · 2.9 GB JSON + 410 MB CSV", live },
    { id: "formats", label: "Formats", value: "JSON · CSV" },
    { id: "compute", label: "Compute running", value: "None · 0 DBUs" },
  ];
  const extra: FactoryEvent[] = delivered.map((d, i) => ({
    id: `you-${i}`,
    time: "23:59",
    signal: "info",
    text: `1 file delivered by you · ${d.lane} · ${d.mb} MB`,
  }));
  const log = useLog(2, [ORDER_ARRIVALS[0], SHIP_ARRIVALS[0], DAY], extra);
  return <PanelBody n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Storage yard",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "night", label: "Night and morning", at: 0 },
      { id: "day", label: "Day", at: 8 * HOUR },
      { id: "evening", label: "Evening", at: 16 * HOUR },
      { id: "end", label: "End of day", at: DAY },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S2"),
  realNames: ["ADLS Gen2", "storage account", "container", "abfss:// path", "JSON", "CSV"],
  leave: async ({ wait, setLeaving }) => {
    setLeaving(true);
    await wait(DUR.roll);
  },
};
