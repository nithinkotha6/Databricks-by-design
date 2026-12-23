"use client";

import { GenealogyBase, impactOf, LINEAGE_NODES, type LineageNodeId } from "../security-office";
import { useLineage } from "./store";

/*
 * The base world, drawn once under every step: the genealogy zone of the Security Office. It is driven by store state only (the learner's
 * choices); everything that follows the playhead (threads drawing in, rings lighting, tokens, the records board) is drawn in a step's Scene.
 *   1, 4  the whole graph (a change lights up in the Scene)       5  adds the dashed Power BI node
 *   2     only the shipments threads: the orders threads draw in during the run
 *   3     the column threads appear at the column level           6  the whole graph; the drawer's picked row lights in the Scene
 *   7     the orders path, dimmed: the gates and cameras stand in the free half
 *   8     the whole graph with the impact path lit, the column threads and the Power BI node
 */

const ALL = LINEAGE_NODES.map((n) => n.id) as LineageNodeId[];
/** Step 7 keeps the top half of the graph (the orders path) and hides the shipments row so the gates have room. */
const AUDIT_NODES: LineageNodeId[] = ALL.filter((id) => !id.includes("shipments") && id !== "powerbi");
const IMPACT = ["t_bronze_orders", ...impactOf("t_bronze_orders")] as LineageNodeId[];
const SHIPMENT_THREADS = [4, 5];

export function Base({ n }: { n: number }) {
  const level = useLineage((s) => s.level);
  return (
    <GenealogyBase
      shown={n === 7 ? AUDIT_NODES : ALL}
      threads={n === 2 ? SHIPMENT_THREADS : undefined}
      columnThread={n === 3 ? (level === "column" ? "drawn" : "off") : n === 8 ? "highlighted" : "off"}
      highlight={n === 8 ? IMPACT : []}
      outside={n === 5 || n === 8}
      board={false}
      cctv={n !== 7}
      dim={n === 7}
    />
  );
}
