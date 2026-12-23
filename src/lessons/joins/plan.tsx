"use client";

import type { DrawerTab } from "@/components/lesson/InspectDrawer";
import { cn } from "@/lib/cn";
import { NODE, type Strategy } from "./model";

/*
 * The EXPLAIN plans behind step 7's Inspect drawer. They are ILLUSTRATIVE: the node names, their order and the
 * `hashpartitioning(…, 200)` are what a real physical plan shows for these joins; expression ids, plan ids and
 * scan options are simplified or left out, and `products` is a made-up table.
 */

export type Target = "plan" | "orders" | "products" | "copy" | "bhj" | "hub" | "sort" | "smj" | "shj";
export interface PlanLine {
  text: string;
  target?: Target;
}

const L = (text: string, target?: Target): PlanLine => ({ text, target });

const ORDERS_SCAN = "FileScan parquet contoso.silver.orders[order_id,order_ts,product_id,price]";
const PRODUCTS_SCAN = "FileScan parquet products[product_id,product_name]";

export const PLANS: Record<Strategy, PlanLine[]> = {
  broadcast: [
    L("== Physical Plan =="),
    L("AdaptiveSparkPlan isFinalPlan=false", "plan"),
    L("+- Project [order_id, order_ts, product_name, price]"),
    L("   +- BroadcastHashJoin [product_id#5L], [product_id#10L], Inner, BuildRight, false", "bhj"),
    L("      :- Filter isnotnull(product_id#5L)"),
    L(`      :  +- ${ORDERS_SCAN}`, "orders"),
    L("      +- BroadcastExchange HashedRelationBroadcastMode(List(input[0, bigint, false]),false)", "copy"),
    L("         +- Filter isnotnull(product_id#10L)"),
    L(`            +- ${PRODUCTS_SCAN}`, "products"),
  ],
  "sort-merge": [
    L("== Physical Plan =="),
    L("AdaptiveSparkPlan isFinalPlan=false", "plan"),
    L("+- Project [order_id, order_ts, product_name, price]"),
    L("   +- SortMergeJoin [product_id#5L], [product_id#10L], Inner", "smj"),
    L("      :- Sort [product_id#5L ASC NULLS FIRST], false, 0", "sort"),
    L("      :  +- Exchange hashpartitioning(product_id#5L, 200), ENSURE_REQUIREMENTS", "hub"),
    L("      :     +- Filter isnotnull(product_id#5L)"),
    L(`      :        +- ${ORDERS_SCAN}`, "orders"),
    L("      +- Sort [product_id#10L ASC NULLS FIRST], false, 0", "sort"),
    L("         +- Exchange hashpartitioning(product_id#10L, 200), ENSURE_REQUIREMENTS", "hub"),
    L("            +- Filter isnotnull(product_id#10L)"),
    L(`               +- ${PRODUCTS_SCAN}`, "products"),
  ],
  "shuffle-hash": [
    L("== Physical Plan =="),
    L("AdaptiveSparkPlan isFinalPlan=false", "plan"),
    L("+- Project [order_id, order_ts, product_name, price]"),
    L("   +- ShuffledHashJoin [product_id#5L], [product_id#10L], Inner, BuildRight", "shj"),
    L("      :- Exchange hashpartitioning(product_id#5L, 200), ENSURE_REQUIREMENTS", "hub"),
    L("      :  +- Filter isnotnull(product_id#5L)"),
    L(`      :     +- ${ORDERS_SCAN}`, "orders"),
    L("      +- Exchange hashpartitioning(product_id#10L, 200), ENSURE_REQUIREMENTS", "hub"),
    L("         +- Filter isnotnull(product_id#10L)"),
    L(`            +- ${PRODUCTS_SCAN}`, "products"),
  ],
};

const TAB_LABEL: Record<Strategy, string> = { broadcast: "Small ⋈ orders", "sort-merge": "Big ⋈ orders", "shuffle-hash": "With a hash hint" };
const TAB_NOTE: Record<Strategy, string> = {
  broadcast: "products is 8 MB: under the 10 MB threshold",
  "sort-merge": "products is 5 GB: over the threshold",
  "shuffle-hash": "same 5 GB, hinted /*+ SHUFFLE_HASH(products) */",
};

const NODES = new RegExp(`\\b(AdaptiveSparkPlan|Project|BroadcastHashJoin|SortMergeJoin|ShuffledHashJoin|BroadcastExchange|Exchange|Sort|Filter|FileScan)\\b`);
const HEAD = new Set(Object.values(NODE));

function Colored({ text }: { text: string }) {
  return (
    <>
      {text.split(NODES).map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ color: HEAD.has(part) ? "var(--code-keyword)" : "var(--code-key)" }} className={HEAD.has(part) ? "font-semibold" : undefined}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** One plan in the drawer: a line that stands for a part of the floor can be picked, which rings that part in the scene. */
function PlanView({ strategy, selected, onSelect }: { strategy: Strategy; selected: number | null; onSelect: (line: number) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-mono-xs text-text-secondary">
        EXPLAIN · {TAB_NOTE[strategy]} · illustrative plan, simplified from real output (ids and scan options left out). Pick a line to ring its part of the floor.
      </p>
      <div role="list" className="overflow-x-auto rounded-2 bg-code-bg py-2 type-mono-xs text-code-fg">
        {PLANS[strategy].map((line, i) => {
          const body = (
            <span className="whitespace-pre">
              <Colored text={line.text} />
            </span>
          );
          return line.target ? (
            <div key={i} role="listitem">
              <button
                type="button"
                aria-pressed={selected === i}
                onClick={() => onSelect(i)}
                className={cn("block w-full px-3 py-0.5 text-left hover:bg-white/10", selected === i && "bg-white/15 ring-1 ring-inset ring-focus-ring")}
              >
                {body}
              </button>
            </div>
          ) : (
            <div key={i} role="listitem" className="px-3 py-0.5 text-code-comment">
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A drawer tab for one strategy's plan. */
export function planTab(strategy: Strategy, selected: number | null, onSelect: (line: number) => void): DrawerTab {
  return { id: strategy, label: TAB_LABEL[strategy], content: <PlanView strategy={strategy} selected={selected} onSelect={onSelect} /> };
}
