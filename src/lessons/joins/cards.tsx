"use client";

import { Card } from "@/components/cards/Card";
import { Slider } from "@/components/ui/Slider";
import { cn } from "@/lib/cn";
import { BIG_STOPS, fmtSize, NAME, network, NODE, pick, SMALL_STOPS, STRATEGIES, type Strategy } from "./model";

/** Bar width on a log scale from 1 KB to 10 TB. */
const barWidth = (bytes: number) => Math.min(1, Math.max(0.02, (Math.log10(Math.max(bytes, 1)) - 3) / 10));

/** The panel card of the Mechanism steps: what Spark would plan for these sizes, and what each strategy sends over the network. */
export function StrategyCard({ small, big, focus }: { small: number; big: number; focus: Strategy }) {
  const p = pick(small);
  return (
    <Card as="section" aria-label="Which join strategy Spark picks">
      <h3 className="type-overline text-tone">What Spark picks · default settings, no hint</h3>
      <p className="mt-2 type-body text-text-primary">
        <span className="font-mono font-semibold">{NODE[p.strategy]}</span>: {p.rule}, the broadcast threshold.
      </p>
      <ul className="mt-3 flex flex-col gap-2" aria-label="Network bytes of each strategy, modelled">
        {STRATEGIES.map((s) => (
          <li key={s} className={cn("grid grid-cols-[120px_1fr_72px] items-center gap-2 type-mono-xs", s === focus ? "font-semibold text-text-primary" : "text-text-secondary")}>
            <span>
              {s === p.strategy ? "▶ " : ""}
              {NAME[s].replace(" join", "")}
            </span>
            <span className="h-2 rounded-full bg-surface-sunk">
              <span className="block h-2 rounded-full bg-progress-fill" style={{ width: `${barWidth(network(s, big, small)) * 100}%` }} />
            </span>
            <span className="text-right">{fmtSize(network(s, big, small))}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 type-body-s text-text-secondary">
        Network bytes are modelled from these sizes on 4 workers (log scale), not measured. Shuffle hash moves the same bytes as sort-merge: it saves the sort, not the shuffle.
      </p>
    </Card>
  );
}

/** The two size sliders of the Mechanism steps: stops, not free values, so the threshold sits on a tick. */
export function SizeSliders({ smallIdx, bigIdx, onSmall, onBig }: { smallIdx: number; bigIdx: number; onSmall: (i: number) => void; onBig: (i: number) => void }) {
  return (
    <>
      <Slider label="Products size" value={smallIdx} min={0} max={SMALL_STOPS.length - 1} step={1} onChange={onSmall} format={(i) => fmtSize(SMALL_STOPS[i])} />
      <Slider label="Orders size" value={bigIdx} min={0} max={BIG_STOPS.length - 1} step={1} onChange={onBig} format={(i) => (i === 0 ? `${fmtSize(BIG_STOPS[0])} real` : fmtSize(BIG_STOPS[i]))} />
    </>
  );
}
