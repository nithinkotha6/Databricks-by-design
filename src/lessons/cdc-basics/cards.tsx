"use client";

import type { ReactNode } from "react";
import { keyTag, opLabel, SNAPSHOT_N, SNAPSHOT_N1, type ChangeRecord, type OrderImage } from "../change-desk";
import { bronzeRows, BATCH_SIZES, DIFF, fileName, fmtBig, fmtRate, fmtRatio, PART_ORDER, PARTS, type CardAt } from "./model";
import type { Apply, Method, Part } from "./store";
import type { CdcCost } from "../change-desk";

/* Cards drawn in the Screen layer's frame coordinates, below the raised scene. Rows, keys and sequence numbers are illustrative; cost numbers are modelled. */

const INK = "#1B3139";
const MUTED = "#5A6F77";
const MONO = "font-mono";
const CARD = { x: 52, y: 512, w: 560 } as const;

function Frame({ title, h, aria, children }: { title: string; h: number; aria: string; children: ReactNode }) {
  return (
    <g role="img" aria-label={aria}>
      <rect x={CARD.x} y={CARD.y} width={CARD.w} height={h} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={CARD.x + 14} y={CARD.y + 20} className={MONO} fontSize={10} fontWeight={700} fill={INK}>
        {title}
      </text>
      <g transform={`translate(${CARD.x} ${CARD.y})`}>{children}</g>
    </g>
  );
}

const T = ({ x, y, children, size = 9, weight = 500, fill = INK, anchor = "start" }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end" }) => (
  <text x={x} y={y} textAnchor={anchor} className={MONO} fontSize={size} fontWeight={weight} fill={fill}>
    {children}
  </text>
);

const imageText = (r: OrderImage | undefined) => (r ? `${r.status} ${r.price.toFixed(2)}` : "(not there)");

/* ── Step 2: snapshot N-1 and N, and what a comparison finds ──────────────────────────────── */

const KEYS = Array.from({ length: 12 }, (_, i) => 1000000001 + i);

export function SnapshotCard({ prior, done }: { prior: boolean; done: boolean }) {
  const prev = new Map(SNAPSHOT_N1.map((r) => [r.order_id, r]));
  const now = new Map(SNAPSHOT_N.map((r) => [r.order_id, r]));
  const found = new Map(DIFF.map((s) => [s.key, s]));
  const ROW = 12.5;
  return (
    <Frame title="TWO SNAPSHOTS · ILLUSTRATIVE ROWS" h={64 + KEYS.length * ROW + 22} aria={`Snapshot N-1 has ${prev.size} rows and snapshot N has ${now.size}. ${prior ? "Comparing them finds the changes and the delete." : "Without N-1 nothing can be compared."}`}>
      <T x={14} y={42} weight={700}>
        key
      </T>
      <T x={62} y={42} weight={700}>
        N-1 (last night)
      </T>
      <T x={212} y={42} weight={700}>
        N (tonight)
      </T>
      <T x={362} y={42} weight={700}>
        what a comparison finds
      </T>
      <line x1={14} x2={CARD.w - 14} y1={48} y2={48} stroke="var(--mat-paper-edge)" />
      {KEYS.map((k, i) => {
        const y = 62 + i * ROW;
        const p = prev.get(k);
        const n = now.get(k);
        const s = found.get(k);
        const changed = !!s;
        return (
          <g key={k}>
            <T x={14} y={y}>
              {keyTag(k)}
            </T>
            <T x={62} y={y} fill={p ? INK : MUTED}>
              {imageText(p)}
            </T>
            <T x={212} y={y} weight={changed ? 700 : 500} fill={n ? INK : MUTED}>
              {n ? imageText(n) : "(missing)"}
            </T>
            <T x={362} y={y} weight={700} fill={changed && prior && done ? INK : MUTED}>
              {!changed ? "" : !prior ? "?" : done ? `${opLabel(s.op)} ${s.op === "I" ? "insert" : s.op === "U" ? "update" : "delete"}` : ""}
            </T>
          </g>
        );
      })}
      <T x={14} y={64 + KEYS.length * ROW + 10} fill={MUTED}>
        {prior ? `${SNAPSHOT_N.length} rows sent to carry ${DIFF.filter((s) => s.op !== "D").length} changed or new rows and ${DIFF.filter((s) => s.op === "D").length} delete` : "Without N-1 the missing row can be anything: a delete, or a row never sent"}
      </T>
    </Frame>
  );
}

/* ── Step 3: open a slip ──────────────────────────────────────────────────────────────────── */

const ROW3 = 28;

export function SlipCard({ slip, open, part, onPart, apply, result, done }: { slip: ChangeRecord; open: boolean; part: Part | null; onPart: (p: Part | null) => void; apply: Apply; result: CardAt; done: boolean }) {
  return (
    <Frame title={open ? `A CHANGE SLIP · ${keyTag(slip.key)} · SEQUENCE ${slip.seq} · ILLUSTRATIVE` : "A CHANGE SLIP"} h={open ? 44 + PART_ORDER.length * ROW3 + 36 : 64} aria="The four parts of a change slip">
      {!open && (
        <T x={14} y={44} fill={MUTED}>
          Open a slip to read its four parts.
        </T>
      )}
      {open &&
        PART_ORDER.map((id, i) => {
          const on = part === id;
          return (
            <g
              key={id}
              transform={`translate(10 ${32 + i * ROW3})`}
              role="button"
              tabIndex={0}
              aria-label={`${PARTS[id].label}: ${PARTS[id].value(slip)}. ${PARTS[id].gloss}`}
              aria-pressed={on}
              className="cursor-pointer outline-none"
              onClick={() => onPart(on ? null : id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPart(on ? null : id);
                }
              }}
            >
              <rect width={CARD.w - 20} height={ROW3 - 4} rx={4} fill={on ? "var(--mat-paper-edge)" : "transparent"} fillOpacity={on ? 0.35 : 1} stroke={on ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={on ? 2 : 1} />
              <text x={8} y={(ROW3 - 4) / 2} dominantBaseline="central" className={MONO} fontSize={9.5} fontWeight={700} fill={INK}>
                {PARTS[id].label}
              </text>
              <text x={150} y={(ROW3 - 4) / 2} dominantBaseline="central" className={MONO} fontSize={10} fontWeight={700} fill={INK}>
                {PARTS[id].value(slip)}
              </text>
              <text x={CARD.w - 28} y={(ROW3 - 4) / 2} textAnchor="end" dominantBaseline="central" className={MONO} fontSize={8.5} fill={MUTED}>
                {PARTS[id].gloss}
              </text>
            </g>
          );
        })}
      {open && (
        <T x={14} y={44 + PART_ORDER.length * ROW3 + 14} weight={700} fill={done ? (result.seq === 7 ? "var(--success-text)" : "var(--danger-text)") : MUTED}>
          {done ? `${apply === "arrival" ? "In arrival order" : "In sequence order"}: card ${keyTag(slip.key)} ends at ${result.value}, sequence ${result.seq} ${result.seq === 7 ? "✓" : "✕ the older slip won"}` : "Applying the two slips for order #04…"}
        </T>
      )}
    </Frame>
  );
}

/* ── Step 5: the records that landed in bronze ────────────────────────────────────────────── */

export function BronzeCard({ landed, shown }: { landed: number; shown: number }) {
  const rows = bronzeRows(landed);
  const ROW = 12;
  return (
    <Frame title="ILLUSTRATIVE SCENARIO · contoso.bronze.orders · APPEND-ONLY" h={62 + rows.length * ROW + 14} aria={`${rows.length} change records have landed in bronze, in ${landed} files. None was updated or removed.`}>
      <T x={14} y={40} weight={700}>
        file
      </T>
      <T x={104} y={40} weight={700}>
        op
      </T>
      <T x={140} y={40} weight={700}>
        key
      </T>
      <T x={196} y={40} weight={700}>
        seq
      </T>
      <T x={240} y={40} weight={700}>
        row image
      </T>
      <T x={380} y={40} weight={700}>
        note
      </T>
      <line x1={14} x2={CARD.w - 14} y1={46} y2={46} stroke="var(--mat-paper-edge)" />
      {rows.map((s, i) => {
        const y = 60 + i * ROW;
        const again = rows.slice(0, i).some((p) => p.key === s.key);
        let n = 0;
        let left = i;
        while (left >= BATCH_SIZES[n]) left -= BATCH_SIZES[n++];
        const latest = n === landed - 1;
        const w = latest && i < shown ? 700 : 500;
        return (
          <g key={s.id} opacity={i < shown ? 1 : 0.25}>
            <T x={14} y={y} weight={w} fill={latest ? INK : MUTED}>
              {fileName(n + 1)}
            </T>
            <T x={104} y={y} weight={700}>
              {`${opLabel(s.op)} ${s.op}`}
            </T>
            <T x={140} y={y} weight={w}>
              {keyTag(s.key)}
            </T>
            <T x={196} y={y} weight={w}>
              {String(s.seq)}
            </T>
            <T x={240} y={y} weight={w}>
              {imageText(s.image)}
            </T>
            <T x={380} y={y} fill={MUTED}>
              {s.op === "D" ? "a delete is a row too" : again ? "same key again" : ""}
            </T>
          </g>
        );
      })}
    </Frame>
  );
}

/* ── Step 6: the modelled cost meter ──────────────────────────────────────────────────────── */

export function CostCard({ rate, cost, method }: { rate: number; cost: CdcCost; method: Method }) {
  const max = Math.max(cost.snapshotReadBytes, cost.logReadBytes);
  const BAR = 300;
  const bar = (y: number, label: string, sub: string, bytes: number, on: boolean) => (
    <g opacity={on ? 1 : 0.55}>
      <T x={14} y={y} weight={700}>
        {label}
      </T>
      <T x={14} y={y + 12} fill={MUTED}>
        {sub}
      </T>
      <rect x={196} y={y - 8} width={BAR} height={18} rx={3} fill="transparent" stroke="var(--mat-paper-edge)" />
      <rect x={196} y={y - 8} width={Math.max(2, (bytes / max) * BAR)} height={18} rx={3} fill={on ? "var(--info-fill)" : "var(--mat-machine-right)"} />
      <T x={196 + BAR + 8} y={y + 4} weight={700}>
        {fmtBig(bytes)}
      </T>
    </g>
  );
  return (
    <Frame title="MODELLED · READS PER NIGHT ON contoso.silver.orders" h={176} aria={`Reading two snapshots costs ${fmtBig(cost.snapshotReadBytes)}; reading the change records costs ${fmtBig(cost.logReadBytes)} at a ${fmtRate(rate)} change rate (modelled).`}>
      {bar(54, "Snapshot diff", "reads N-1 and N in full", cost.snapshotReadBytes, method === "diff")}
      {bar(98, "Log-based CDC", `reads ${cost.changedRows.toLocaleString("en-US")} change records`, cost.logReadBytes, method === "log")}
      <line x1={14} x2={CARD.w - 14} y1={126} y2={126} stroke="var(--mat-paper-edge)" />
      <T x={14} y={146} weight={700}>
        {`${fmtRate(rate)} of ${cost.rowsInSnapshot.toLocaleString("en-US")} rows change: the snapshot diff reads ${fmtRatio(cost.ratio)} the bytes`}
      </T>
      <T x={14} y={162} fill={MUTED}>
        Real table size; assumed change rate and a 64-byte header per record; source-side capture work not counted.
      </T>
    </Frame>
  );
}
