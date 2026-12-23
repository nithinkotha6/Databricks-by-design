"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Stamp as StampIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useUiStore } from "@/stores/ui";
import { useGate, usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { framePoint, Screen, World } from "@/sim/Stage";
import { W, type Footprint } from "@/sim/iso";
import { pointAt } from "@/sim/path";
import { Box, Floor } from "@/sim/primitives/shapes";
import { Bot, Crate, Stack } from "@/sim/primitives/objects";
import { Callout, CodeCard, CountPlate, Leader } from "@/sim/primitives/plates";
import { Crew, landTotal } from "@/sim/primitives/compute";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import { useLessonRuntime } from "../runtime";
import type { StepDef } from "../types";
import { Occluder } from "./campus";
import { ClockOverlay, ControlButton, ControlsOverlay, LargeControl, MiniOverlay, PanelBody, ScenePlates, useLog } from "./kit";
import { FIXED, PLATES, STATIONS, WORLD } from "./spec";
import { useTour } from "./store";
import { at, clock, legendOf } from "./story";

/* Screen 4 · Delta — a ledger turns files into a table (screen spec S4). The Delta Commit moment. */

const S = 3000;
const T = { reader: 2000, seal: S, flip: S + 720, ship: S + 1300, end: S + 2000 } as const;
const SLOTS: Array<[number, number]> = [[13, 25], [14, 25], [15, 25], [13, 26], [14, 26], [15, 26]];
const CARRY = (k: number) => ({ from: k * 120, drop: k * 120 + 700 });
const LEDGER = WORLD["ledger-orders"];
const LECTERN = 0.45;
const BINDER = { x0: 398, y0: 426, x1: 446, y1: 474 };
const PAGE = { x: 438, y: 456, w: 32, h: 22 };
const BOOTH = WORLD["control-booth"];
const ROW1 = ["ws-1", "ws-2", "ws-3", "ws-4"].map((id) => WORLD[id] as Footprint);

const simAt = (t: number) => {
  const s0 = at("WED", 2, 4, 10);
  if (t < T.reader) return s0 + (t / T.reader) * 2;
  if (t < S) return s0 + 2 + ((t - T.reader) / 1000) * 3;
  if (t < T.ship) return s0 + 5 + Math.min(1, (t - S) / 600) * 4;
  return s0 + 10;
};

/** Six bots carry tonight's crates from the slab corner down the lane into their slots (beat ①). */
function Carrier({ k }: { k: number }) {
  const t = useT();
  const { from, drop } = CARRY(k);
  const [c, r] = SLOTS[k];
  const path = [W(11.5, 20.2), W(11.5, 25.5), W(c + 0.5, r + 0.5)];
  const back = [W(c + 0.5, r + 0.5), W(11.5, 25.5), W(11.5, 20.2)];
  const x = useTransform(t, (v) => (v < drop ? pointAt(path, Math.max(0, (v - from) / 700))[0] : pointAt(back, Math.min(1, (v - drop) / 600))[0]));
  const y = useTransform(t, (v) => (v < drop ? pointAt(path, Math.max(0, (v - from) / 700))[1] : pointAt(back, Math.min(1, (v - drop) / 600))[1]));
  const opacity = useTransform(t, (v): number => (v < from || v > drop + 600 ? 0 : v > drop ? 0.5 : 1));
  const carrying = useTransform(t, (v): number => (v < drop ? 1 : 0));
  return (
    <motion.g style={{ x, y, opacity }}>
      <Bot c={0} r={0} kind="worker" scale={0.9} bob={false} />
      <motion.g style={{ opacity: carrying }}>
        <g transform="translate(0 -34)">
          <Box f={{ c0: -0.3, c1: 0.3, r0: -0.3, r1: 0.3, h: 0.35 }} mat="bronze" shadow={false} />
        </g>
      </motion.g>
    </motion.g>
  );
}

/** Tonight's crates: dashed until the seal, then solid in the same frame (beat ④). Ledger off: solid as they land. */
function NewCrates({ sealed, ledgerOn }: { sealed: boolean; ledgerOn: boolean }) {
  const landed = usePassed(SLOTS.map((_, k) => CARRY(k).drop));
  return (
    <g>
      {SLOTS.slice(0, landed).map(([c, r], k) => (
        <Hoverable
          key={k}
          info={
            sealed || !ledgerOn
              ? { objectId: "crate", factory: "CRATE", real: `part-0000${k}-3f9c…-c000.zstd.parquet`, description: ledgerOn ? "In version 731" : "A plain file: readers see it at once", metrics: ["102 MB · 235.4K rows"] }
              : { objectId: "crate", factory: "NEW CRATE", real: `part-0000${k}-3f9c…-c000.zstd.parquet`, description: "Written, not committed: invisible to every reader", metrics: ["102 MB"] }
          }
        >
          <motion.g initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
            <Crate c={c} r={r} layer="bronze" state={sealed || !ledgerOn ? "live" : "dashed"} flag={!sealed && ledgerOn} />
          </motion.g>
        </Hoverable>
      ))}
    </g>
  );
}

/** The ledger on its lectern (S4.3): a binder thick with 730 pages, two summary-sheet tabs, the ribbon. */
function Ledger({ ghost }: { ghost: boolean }) {
  const f = LEDGER;
  return (
    <g opacity={ghost ? 0.3 : 1} strokeDasharray={ghost ? "2 2" : undefined}>
      <Box f={{ c0: f.c0 + 0.18, c1: f.c1 - 0.18, r0: f.r0 + 0.18, r1: f.r1 - 0.18, h: LECTERN }} mat="machine" />
      <g transform={`translate(0 ${-LECTERN * 32})`}>
        <Hoverable info={{ objectId: "ledger", factory: "LEDGER", real: "_delta_log/ · bronze.orders_raw", description: "The table is whatever its ledger lists" }}>
          <Box f={{ ...f, h: 0.3 }} mat="paper" shadow={false} />
          <Box f={{ c0: f.c0, c1: f.c0 + 0.1, r0: f.r0, r1: f.r1, h: 0.32 }} mat="machine" shadow={false} />
        </Hoverable>
      </g>
    </g>
  );
}

/** Screen-space ledger parts at L2 (S4.3): version tab, divider tabs and ribbon, page 731, the wax seal. */
function LedgerParts({ sealed, ledgerOn, onSeal, canSeal }: { sealed: boolean; ledgerOn: boolean; onSeal: () => void; canSeal: boolean }) {
  const t = useT();
  const { svgRef, reduced } = useSim();
  const onShelf = usePassed([T.reader - 200]) > 0;
  const lift = useTransform(t, [S, S + 300, S + 600], [0, 1, 1], { clamp: true });
  const px = useTransform(lift, [0, 1], [PAGE.x, 406]);
  const py = useTransform(t, [S, S + 300, S + 420, S + 600], [PAGE.y, 418, 430, 428], { clamp: true });
  const rot = useTransform(t, [S + 300, S + 420, S + 520, S + 600], [0, 2, -1, 0], { clamp: true });
  const stamp = useTransform(t, [S + 420, S + 600], [1.12, 1], { clamp: true });
  const stampOn = useTransform(t, (v): number => (v >= S + 420 ? 1 : 0));
  const [drag, setDrag] = useState<{ ox: number; oy: number } | null>(null);
  const [picked, setPicked] = useState(false);
  const [over, setOver] = useState(false);
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const { waiting } = useGate("seal");
  const onBinder = (x: number, y: number) => x >= BINDER.x0 - 8 && x <= BINDER.x1 + 8 && y >= BINDER.y0 - 8 && y <= BINDER.y1 + 4;
  const version = sealed ? "v731" : "v730";
  if (!ledgerOn) return null;
  return (
    <g>
      {/* Version tab: rolls v730 → v731 */}
      <Hoverable info={{ objectId: "ledger", factory: "VERSION TAB", real: version, description: "Earlier versions stay readable for a while (time travel)" }}>
        <rect x={436} y={423} width={28} height={14} rx={2} fill="var(--plate-bg)" stroke="var(--plate-border)" />
        <motion.text key={version} x={450} y={430} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fontWeight={600} fill="var(--plate-text)" initial={reduced ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: sec(DUR.count) }}>
          {version}
        </motion.text>
      </Hoverable>
      {/* Divider tabs (Σ) and the bookmark ribbon at the v730 checkpoint */}
      <Hoverable info={{ objectId: "checkpoint-sheet", factory: "SUMMARY SHEET", real: "00000000000000000730.checkpoint.parquet", description: "Checkpoint: a summary, so readers don't replay 730 pages" }}>
        {[404, 412].map((x) => (
          <g key={x}>
            <rect x={x - 4} y={454} width={8} height={6} rx={1} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={0.75} />
            <text x={x} y={457.5} textAnchor="middle" dominantBaseline="central" fontSize={5} fill="#1B3139">
              Σ
            </text>
          </g>
        ))}
        <path d="M412 460 v12 l-2 -2 l-2 2 v-12" fill="var(--ink)" transform="translate(2 0)" />
      </Hoverable>
      {/* Page 731: waits on the shelf, dashed, until the seal; then drops onto the binder */}
      {onShelf && (
        <motion.g style={{ x: sealed ? px : dx, y: sealed ? py : dy, rotate: sealed ? rot : 0 }}>
          <g transform={sealed ? undefined : `translate(${PAGE.x} ${PAGE.y})`}>
            <Hoverable
              info={{ objectId: "ledger-page", factory: "PAGE 731", real: "00000000000000000731.json", description: sealed ? "WRITE · 6 files added · 02:04:19" : "Drafted, not sealed: no reader sees it yet" }}
            >
              <g
                role="button"
                tabIndex={sealed || !canSeal ? -1 : 0}
                aria-label="Page 731: drag it onto the binder to seal the commit, or press Enter, Tab to the binder, and press Enter"
                aria-pressed={picked}
                style={{ cursor: sealed || !canSeal ? "default" : drag ? "grabbing" : "grab", outline: "none", touchAction: "none" }}
                onKeyDown={(e) => {
                  if (sealed || !canSeal || (e.key !== "Enter" && e.key !== " ")) return;
                  e.preventDefault();
                  setPicked((p) => !p);
                }}
                onPointerDown={(e) => {
                  if (sealed || !canSeal) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = framePoint(svgRef.current, e.clientX, e.clientY);
                  setDrag({ ox: p.x, oy: p.y });
                }}
                onPointerMove={(e) => {
                  if (!drag) return;
                  const p = framePoint(svgRef.current, e.clientX, e.clientY);
                  dx.set(p.x - drag.ox);
                  dy.set(p.y - drag.oy);
                  setOver(onBinder(p.x, p.y));
                }}
                onPointerUp={(e) => {
                  if (!drag) return;
                  const p = framePoint(svgRef.current, e.clientX, e.clientY);
                  setDrag(null);
                  setOver(false);
                  dx.set(0);
                  dy.set(0);
                  if (onBinder(p.x, p.y)) onSeal();
                }}
              >
                <rect
                  width={PAGE.w}
                  height={PAGE.h}
                  rx={1.5}
                  fill="var(--mat-paper-top)"
                  stroke={sealed ? "var(--mat-paper-edge)" : "var(--ink)"}
                  strokeDasharray={sealed ? undefined : "3 2"}
                  strokeWidth={1}
                />
                {[6, 10, 14].map((y) => (
                  <line key={y} x1={5} x2={PAGE.w - 5} y1={y} y2={y} stroke="var(--mat-paper-edge)" strokeWidth={0.6} opacity={0.6} />
                ))}
                <text x={PAGE.w / 2} y={PAGE.h - 4} textAnchor="middle" className="font-mono" fontSize={6} fill="#1B3139">
                  731
                </text>
                {!sealed && waiting && <motion.rect width={PAGE.w} height={PAGE.h} rx={2} fill="none" stroke="var(--focus-ring)" strokeWidth={2} animate={reduced ? undefined : { opacity: [0, 1, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}
              </g>
            </Hoverable>
          </g>
          {/* The navy wax seal stamps COMMITTED */}
          {sealed && (
            <motion.g style={{ opacity: stampOn, scale: stamp, x: 16, y: 10 }}>
              <circle r={7} fill="var(--color-navy-800, #1B3139)" stroke="#F9F7F4" strokeWidth={0.75} />
              <path d="m-3 0 2 2 4-4" fill="none" stroke="#F9F7F4" strokeWidth={1.25} strokeLinecap="round" />
            </motion.g>
          )}
        </motion.g>
      )}
      {sealed && (
        <motion.g style={{ opacity: stampOn, scale: stamp, rotate: -6, x: 376, y: 404 }}>
          <rect x={-30} y={-8} width={60} height={16} rx={2} fill="var(--plate-bg)" stroke="#98102A" strokeWidth={1.5} className="dark:stroke-[var(--text-brand)]" />
          <text textAnchor="middle" dominantBaseline="central" className="font-sign" fontSize={9} fontWeight={700} letterSpacing="0.06em" fill="#98102A">
            COMMITTED
          </text>
        </motion.g>
      )}
      {/* Drop target: the binder (info ring while the page hovers it) */}
      <rect
        x={BINDER.x0}
        y={BINDER.y0}
        width={BINDER.x1 - BINDER.x0}
        height={BINDER.y1 - BINDER.y0}
        rx={4}
        fill="transparent"
        pointerEvents={picked ? "all" : "none"}
        stroke={over || picked ? "var(--focus-ring)" : "none"}
        strokeWidth={2}
        tabIndex={picked ? 0 : -1}
        role="button"
        aria-label="Binder: seal page 731 here"
        style={{ outline: "none" }}
        onClick={() => picked && onSeal()}
        onKeyDown={(e) => {
          if (picked && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setPicked(false);
            onSeal();
          }
        }}
      />
    </g>
  );
}

/** The reader's clipboard plate: v730 · 4,374 until the flip, then v731 · 4,380 in one step. Ledger off: a torn read. */
function ReaderPlate({ sealed, ledgerOn, torn }: { sealed: boolean; ledgerOn: boolean; torn: number | null }) {
  const p = PLATES.S4.find((x) => x.id === "reader-bot")!;
  const [x0, y0, x1, y1] = p.rect;
  const flipped = usePassed([T.flip]) > 0 && sealed;
  const tech = useSweptView((x0 + x1) / 2) === "technical";
  const text = !ledgerOn
    ? torn !== null
      ? tech
        ? `Folder listing · ${torn.toLocaleString("en-US")} files`
        : `TABLE · ${torn.toLocaleString("en-US")} FILES`
      : tech
        ? "Folder listing · 4,374 files"
        : "TABLE · 4,374 FILES"
    : tech
      ? `Snapshot · version ${flipped ? 731 : 730} · ${flipped ? "4,380" : "4,374"} files`
      : `TABLE v${flipped ? 731 : 730} · ${flipped ? "4,380" : "4,374"} FILES`;
  return (
    <g>
      <Leader from={p.from!} to={p.to} />
      <rect x={x0 + 0.5} y={y0 + 0.5} width={x1 - x0 - 1} height={y1 - y0 - 1} rx={4} fill={torn !== null && !ledgerOn ? "url(#lf-caution)" : "var(--plate-bg)"} stroke="var(--plate-border)" />
      {torn !== null && !ledgerOn && <rect x={x0 + 4} y={y0 + 4} width={x1 - x0 - 8} height={y1 - y0 - 8} rx={2} fill="var(--plate-bg)" opacity={0.92} />}
      <motion.text key={text} x={x0 + 8} y={(y0 + y1) / 2} dominantBaseline="central" className={tech ? "font-mono" : "font-sign"} fontSize={tech ? 12 : 14} fontWeight={tech ? 500 : 600} letterSpacing={tech ? 0 : "0.05em"} fill="var(--plate-text)" initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: sec(DUR.quick) }}>
        {text}
      </motion.text>
      {torn !== null && !ledgerOn && (
        <foreignObject x={x0} y={y1 + 4} width={x1 - x0} height={24}>
          <div data-signal="warning" className="flex h-6 items-center rounded-1 bg-tone-bg px-2 type-label text-tone">
            Incomplete read: half of Tuesday.
          </div>
        </foreignObject>
      )}
    </g>
  );
}

function DeltaLogListing({ sealed }: { sealed: boolean }) {
  const rows = ["00000000000000000729.json", "00000000000000000730.json", "00000000000000000730.checkpoint.parquet", "_last_checkpoint"];
  return (
    <Callout rect={FIXED.S4["delta-log-listing"].rect} views="technical" leader={{ from: [377, 300], to: [422, 438] }}>
      <div className="h-full rounded-3 bg-code-bg p-3 shadow-e2">
        <p className="type-overline text-code-comment">_delta_log/</p>
        <div className="mt-1 type-mono-s text-code-fg">
          {rows.map((r) => (
            <p key={r} className="truncate">
              {r}
            </p>
          ))}
          {sealed && (
            <p className="flex items-center justify-between text-[var(--code-add)]">
              00000000000000000731.json <span className="type-mono-xs">+ new</span>
            </p>
          )}
        </div>
      </div>
    </Callout>
  );
}

function CommitJson({ show }: { show: boolean }) {
  const key = (s: string) => <span style={{ color: "var(--code-key)" }}>{s}</span>;
  const str = (s: string) => <span style={{ color: "var(--code-string)" }}>{s}</span>;
  return (
    <Callout rect={FIXED.S4["commit-json"].rect} views="technical" show={show} leader={{ from: [259, 504], to: [422, 450] }}>
      <CodeCard
        title="00000000000000000731.json"
        lines={[
          <span key={1} className="whitespace-pre-wrap">
            <span className="text-code-comment">1 </span>
            {"{"}
            <span style={{ color: "var(--code-meta)" }}>&quot;commitInfo&quot;</span>
            {":{"}
            {key('"operation"')}:{str('"WRITE"')},{key('"operationParameters"')}:{"{"}
            {key('"mode"')}:{str('"Append"')}
            {"},"}
            {key('"operationMetrics"')}:{"{"}
            {key('"numFiles"')}:{str('"6"')},{key('"numOutputRows"')}:{str('"1412480"')}
            {"}}}"}
          </span>,
          <span key={2} className="whitespace-pre-wrap">
            <span style={{ color: "var(--code-add)" }}>+ </span>
            {"{"}
            {key('"add"')}:{"{"}
            {key('"path"')}:{str('"part-00000-3f9c…-c000.zstd.parquet"')},{key('"size"')}:<span style={{ color: "var(--code-number)" }}>106954752</span>,{key('"stats"')}:{str('"{\\"numRecords\\":235413,…}"')}
            {"}}"}
          </span>,
          <span key={3} className="text-code-comment">
            … 5 more add actions
          </span>,
        ]}
        className="[&_pre]:whitespace-pre-wrap [&_pre]:break-all"
      />
    </Callout>
  );
}

function Scene() {
  const t = useT();
  const ledgerOn = useTour((s) => s.ledgerOn);
  const reads = useTour((s) => s.reads);
  const { released: sealed } = useGate("seal");
  const { player } = useSim();
  const written = usePassed([CARRY(5).drop]) > 0;
  const total = landTotal(4);
  const e = useMotionValue(total);
  const lastRead = reads.length ? reads[reads.length - 1] : null;
  const torn = !ledgerOn && lastRead?.torn ? Number(lastRead.label.replace(/\D/g, "")) : null;
  const sealOn = sealed && ledgerOn;
  const showJson = usePassed([S + 760]) > 0 && sealOn;
  const shipCrate = useTransform(t, [T.ship, T.ship + 300], [0, 1], { clamp: true });
  return (
    <>
      <World>
        <Crew e={e} booth={BOOTH} stations={ROW1} ready />
        {/* The write lane down the bay's west side */}
        <Floor f={{ c0: 11.2, c1: 11.8, r0: 20, r1: 25.5, h: 0 }} fill="color-mix(in srgb, var(--scene-lane) 10%, transparent)" stroke="var(--scene-lane)" dash="5 4" strokeWidth={1} />
        {/* bronze.shipments_raw behind, at 50%: one crate arrives and seals v731 a beat later */}
        <g opacity={0.5}>
          <Stack f={{ c0: 12, c1: 16, r0: 20.5, r1: 21.5, h: 1 }} layer="bronze" />
          <motion.g style={{ opacity: shipCrate }}>
            <Crate c={12.25} r={21.75} layer="bronze" />
          </motion.g>
          <Box f={{ ...WORLD["ledger-ship"], h: 0.75 }} mat="paper" />
        </g>
        {/* bronze.orders_raw: the live stack and tonight's six crates */}
        <Hoverable info={{ objectId: "crate", factory: "CRATE STACK", real: "bronze.orders_raw · 4,374 files", description: "Every file listed in version 730" }}>
          <Stack f={WORLD["old-stack"]} layer="bronze" />
        </Hoverable>
        <Ledger ghost={!ledgerOn} />
        <Hoverable info={{ objectId: "reader-bot", factory: "READER", real: "Snapshot reader", description: "Every query reads the ledger first", metrics: [sealOn ? "v731 · 4,380 files" : "v730 · 4,374 files"] }}>
          <ReaderBot />
        </Hoverable>
        <NewCrates sealed={sealOn} ledgerOn={ledgerOn} />
        {SLOTS.map((_, k) => (
          <Carrier key={k} k={k} />
        ))}
        <Occluder id="turnstile-bronze" />
        <Occluder id="security-office" dim />
      </World>
      <Screen>
        <ScenePlates
          scene="S4"
          show={(p) => p.id !== "reader-bot" && p.id !== "old-stack" && (p.id !== "new-crates" || written) && (p.id !== "ledger-orders" || ledgerOn)}
          text={(p) => {
            if (p.id === "bay-orders-raw" && !ledgerOn) return { factory: ["BRONZE · ORDERS RAW · NO LEDGER"], technical: ["contoso.bronze.orders_raw", "Plain Parquet folder (no _delta_log)"] };
            if (p.id === "ledger-orders") return { factory: [`LEDGER · ${sealOn ? "v731" : "v730"}`], technical: [`_delta_log/ · ${sealOn ? "v731" : "v730"}`] };
            if (p.id === "new-crates" && !sealOn) return { factory: ["6 NEW CRATES", ledgerOn ? "NOT IN THE LEDGER YET" : "VISIBLE AS THEY LAND"] };
            return undefined;
          }}
        />
        {(() => {
          const p = PLATES.S4.find((x) => x.id === "old-stack")!;
          return <CountPlate rect={p.rect} count={4374} from={p.from} to={p.to} />;
        })()}
        <ReaderPlate sealed={sealOn} ledgerOn={ledgerOn} torn={torn} />
        <LedgerParts sealed={sealOn} ledgerOn={ledgerOn} canSeal={written} onSeal={() => player.release("seal")} />
        {ledgerOn && <DeltaLogListing sealed={sealOn} />}
        <CommitJson show={showJson} />
      </Screen>
    </>
  );
}

/** The reader flips to the checkpoint tab, then page by page (beat ②), and again at the flip (④). */
function ReaderBot() {
  const t = useT();
  const { reduced } = useSim();
  const flip = useTransform(t, (v) => (v >= T.reader && v < S ? Math.floor((v - T.reader) / 160) % 2 : v >= T.flip && v < T.flip + 160 ? 1 : 0));
  const y = useTransform(flip, [0, 1], [0, reduced ? 0 : -2]);
  const c = (WORLD["reader-bot"].c0 + WORLD["reader-bot"].c1) / 2;
  const r = (WORLD["reader-bot"].r0 + WORLD["reader-bot"].r1) / 2;
  return (
    <motion.g style={{ y }}>
      <Bot c={c} r={r} kind="reader" scale={0.9} />
    </motion.g>
  );
}

/* ── Overlays and panel ───────────────────────────────────────────────────────────────────── */

function useDelta() {
  const { player } = useSim();
  const ledgerOn = useTour((s) => s.ledgerOn);
  const { released: writeReleased, waiting: writeWaiting } = useGate("write");
  const { released: sealed, waiting: sealWaiting } = useGate("seal");
  const written = usePassed([CARRY(5).drop]) > 0;
  const landed = usePassed(SLOTS.map((_, k) => CARRY(k).drop));
  const write = () => player.release("write");
  const seal = () => {
    if (!written && !writeReleased) player.release("write");
    useUiStore.getState().announce("Page 731 sealed. Version 731 committed: all six files at once.");
    player.release("seal");
  };
  const read = () => {
    const s = useTour.getState();
    const id = s.reads.length;
    if (!ledgerOn) {
      const files = 4374 + landed;
      const torn = landed > 0 && landed < 6;
      useTour.getState().set({ reads: [...s.reads, { id, label: String(files), torn }] });
      useUiStore.getState().announce(torn ? `The reader saw ${files} files: an incomplete write.` : `The reader saw ${files} files.`);
    } else {
      const v = sealed && player.t.get() >= T.flip ? "v731 · 4,380 files" : "v730 · 4,374 files";
      useTour.getState().set({ reads: [...s.reads, { id, label: v, torn: false }] });
      useUiStore.getState().announce(`The reader saw ${v}. Never a version in between.`);
    }
  };
  const setLedger = (on: boolean) => {
    player.reset();
    useTour.getState().set({ ledgerOn: on, reads: [] });
    if (!on) player.release("write");
  };
  return { ledgerOn, writeWaiting, writeReleased, sealWaiting, sealed, written, write, seal, read, setLedger };
}

function Overlays() {
  const t = useT();
  const d = useDelta();
  const { player, reduced } = useSim();
  const { leaving } = useLessonRuntime();
  const flipped = usePassedFlip();
  const roll = useMotionValue(0);
  const time = useTransform([t, roll], ([v, r]: number[]) => clock(r > 0 ? at("WED", 2, 4, 20) + r * (at("WED", 2, 6, 30) - at("WED", 2, 4, 20)) : simAt(v), { secs: true }));
  useEffect(() => {
    if (!leaving) return;
    if (reduced) {
      roll.set(1);
      return;
    }
    const c = animate(roll, 1, { duration: sec(DUR.roll), ease: EASE.standard });
    return () => c.stop();
  }, [leaving, reduced, roll]);
  const version = d.ledgerOn ? (d.sealed && flipped ? "v731" : "v730") : "no versions";
  return (
    <>
      <ClockOverlay time={time} />
      <MiniOverlay label="Version" value={version} />
      <ControlsOverlay>
        <ControlButton onClick={d.write} disabled={d.writeReleased}>
          Write files
        </ControlButton>
        <motion.div
          className={cn("rounded-2", d.sealWaiting && d.ledgerOn && "ring-focus-ring")}
          animate={d.sealWaiting && d.ledgerOn ? { boxShadow: ["0 0 0 0 rgba(34,114,180,0.55)", "0 0 0 6px rgba(34,114,180,0)"] } : { boxShadow: "0 0 0 0 rgba(34,114,180,0)" }}
          transition={d.sealWaiting && d.ledgerOn ? { duration: 1.2, repeat: Infinity } : { duration: 0 }}
        >
          <LargeControl
            icon={<StampIcon size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
            label="Seal the commit"
            state={d.sealed ? "Sealed" : d.written ? "Ready" : undefined}
            disabled={!d.ledgerOn || d.sealed || !d.written}
            title={!d.written ? "Write the files first" : undefined}
            onClick={d.seal}
          />
        </motion.div>
        <ControlButton onClick={d.read}>Read now</ControlButton>
        <ControlSegmented
          label="What-if · Ledger"
          value={d.ledgerOn ? "on" : "off"}
          onChange={(v) => d.setLedger(v === "on")}
          options={[
            { value: "on", label: "On" },
            { value: "off", label: "Off" },
          ]}
        />
        <ShowMeLink
          onClick={() => {
            if (!d.ledgerOn) d.setLedger(true);
            player.release("seal", { autoplay: false });
            player.release("write");
          }}
        />
      </ControlsOverlay>
    </>
  );
}

function usePassedFlip() {
  return usePassed([T.flip]) > 0;
}

function Panel() {
  const d = useDelta();
  const reads = useTour((s) => s.reads);
  const flipped = usePassedFlip() && d.sealed;
  const live = usePassed([1, T.reader, T.end]) % 2 === 1;
  const committed = d.ledgerOn && flipped;
  const facts: Fact[] = [
    { id: "version", label: "Table version", value: d.ledgerOn ? (committed ? "v731" : "v730") : "no versions", sub: committed ? "from v730" : undefined, live },
    { id: "files", label: "Live files", value: committed ? 4380 : 4374, sub: committed ? "from 4,374 · +6" : undefined, whatIf: d.ledgerOn ? undefined : "4,376 → 4,380 as written", live },
    { id: "uncommitted", label: "Uncommitted files", value: !d.ledgerOn ? "—" : committed ? 0 : d.written ? 6 : 0, delta: committed ? -6 : undefined, better: "lower", sub: committed ? "was 6 before the seal" : undefined },
    { id: "reader", label: "Reader sees", value: d.ledgerOn ? "v730, then v731 — never in between" : "4,376, then 4,378: half of Tuesday" },
  ];
  const extra: FactoryEvent[] = reads
    .filter((r) => r.torn)
    .map((r) => ({ id: `torn-${r.id}`, time: "02:04:14", signal: "warning", text: `Reader saw ${Number(r.label).toLocaleString("en-US")} files: an incomplete write` }));
  const log = useLog(4, [CARRY(5).drop + 300, d.sealed && d.ledgerOn ? T.flip : Infinity, d.sealed && d.ledgerOn ? T.ship : Infinity], extra);
  return <PanelBody n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: STATIONS.S4,
  zone: "Bronze bay",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "write", label: "Write", at: 0, gate: "write", soft: true },
      { id: "reader", label: "Reader check", at: T.reader },
      { id: "seal", label: "Seal", at: T.seal, gate: "seal" },
      { id: "flip", label: "Atomic flip", at: T.flip },
      { id: "ship", label: "Shipments commit", at: T.ship },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: legendOf("S4"),
  realNames: ["Delta Lake", "Parquet", "_delta_log", "commit", "version", "checkpoint"],
  leave: async ({ release, isReleased, wait, setLeaving }) => {
    // Pressing Next without sealing plays ①–⑤ on the way out; then the clock fast-forwards to 02:06:30.
    if (useTour.getState().ledgerOn && !isReleased("seal")) {
      const fromWrite = !isReleased("write");
      release("write");
      release("seal");
      await wait(fromWrite ? T.end : T.end - S);
    }
    setLeaving(true);
    await wait(DUR.roll);
  },
};
