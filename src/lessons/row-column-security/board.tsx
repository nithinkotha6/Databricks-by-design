"use client";

import { useSweptView } from "@/sim/context";
import { INK } from "../security-office";
import { CHECK_LABEL, fmtCost, partitionsRead, REGIONS, relativeCost, type CheckFn, type Pattern, type Predicate } from "./model";

/* Step 6's cost board: a paper card in the Screen layer (frame coordinates). Everything on it is MODELLED and illustrative. */

const W = 300;
const CELL = 66;

/** The bar's full width stands for 4 partitions read with a Python UDF check, the worst case of the model. */
const WORST = relativeCost("python", "filter", "call");

export function CostBoard({ x, y, fn, pattern, predicate }: { x: number; y: number; fn: CheckFn; pattern: Pattern; predicate: Predicate }) {
  const view = useSweptView(x + W / 2);
  const read = partitionsRead(pattern, predicate);
  const cost = relativeCost(fn, pattern, predicate);
  const worse = read > 1;
  const row = (label: string, value: string, yy: number, ok: boolean) => (
    <g transform={`translate(12 ${yy})`}>
      <text className="font-mono" fontSize={9.5} fill={INK} opacity={0.7}>
        {label}
      </text>
      <text x={W - 24} textAnchor="end" className="font-mono" fontSize={9.5} fontWeight={700} fill={ok ? "var(--success-text)" : "var(--danger-text)"}>
        {value}
      </text>
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`} style={{ pointerEvents: "none" }}>
      <rect x={0.5} y={0.5} width={W - 1} height={178} rx={6} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" />
      <rect x={0.5} y={0.5} width={W - 1} height={24} rx={6} fill={INK} />
      <rect x={0.5} y={14} width={W - 1} height={11} fill={INK} />
      <text x={12} y={13} dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={700} letterSpacing="0.05em" fill="#F9F5ED">
        {view === "technical" ? "partitions read · relative cost · modelled" : "WHAT THE QUERY COSTS · MODELLED"}
      </text>
      <text x={12} y={39} className="font-mono" fontSize={10} fill={INK}>
        {predicate === "plain" ? "WHERE region = 'West'" : "WHERE some_fn(region) = 'West'"}
      </text>
      <text x={12} y={52} className="font-mono" fontSize={9} fill={INK} opacity={0.65}>
        {`table partitioned by region · illustrative`}
      </text>
      {REGIONS.map((name, i) => {
        const lit = i < read;
        return (
          <g key={name} transform={`translate(${12 + i * (CELL + 6)} 59)`} opacity={lit ? 1 : 0.4}>
            <rect width={CELL} height={24} rx={4} fill={lit ? "var(--info-fill)" : "none"} stroke={INK} strokeWidth={1} strokeDasharray={lit ? undefined : "3 2"} />
            <text x={CELL / 2} y={13} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={9.5} fontWeight={700} fill={lit ? "var(--bg-scene)" : INK}>
              {name}
            </text>
          </g>
        );
      })}
      <text x={12} y={98} className="font-mono" fontSize={10} fontWeight={700} fill={worse ? "var(--danger-text)" : INK}>
        {`${read} of ${REGIONS.length} partitions read`}
      </text>
      <g transform="translate(12 106)">
        <rect width={W - 24} height={12} rx={3} fill="none" stroke={INK} strokeWidth={1} />
        <rect x={1} y={1} width={Math.max(4, ((W - 26) * cost) / WORST)} height={10} rx={2} fill={worse ? "var(--warning-fill)" : "var(--info-fill)"} />
      </g>
      <text x={12} y={134} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
        {`Relative cost ${fmtCost(cost)}`}
      </text>
      <text x={W - 12} y={134} textAnchor="end" className="font-mono" fontSize={9} fill={INK} opacity={0.65}>
        {`check: ${CHECK_LABEL[fn]}`}
      </text>
      {row("Secure-view barrier against probing", pattern === "filter" ? "yes" : "none", 152, pattern === "filter")}
      {row("Rule metadata in the catalog", pattern === "filter" ? "yes" : "no", 168, pattern === "filter")}
    </g>
  );
}
