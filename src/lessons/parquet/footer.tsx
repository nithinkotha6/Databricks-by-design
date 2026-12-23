"use client";

import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { JsonViewer } from "@/components/lesson/JsonViewer";
import { FOOTER, PAGE_INDEX_BYTES, fmtInt, groupBytes } from "../ledger-room/artifacts";

/*
 * The real footer in the Inspect drawer (step 5): the schema and per-chunk statistics as tables,
 * the same footer decoded as JSON, and a byte map of the file to scale. All of it comes from the
 * Parquet file measured by tools/track02-artifacts (delta-rs 1.7.0), not from a mock.
 */

const cell = "px-2 py-1 whitespace-nowrap";
const head = `${cell} text-left type-overline text-text-secondary`;

/** The footer length the file's last eight bytes encode: four little-endian bytes, then the closing magic. */
const TAIL = FOOTER.tailHex.split(" ");
export const TAIL_LENGTH = parseInt(TAIL.slice(0, 4).reverse().join(""), 16);
const TAIL_MAGIC = String.fromCharCode(...TAIL.slice(4).map((h) => parseInt(h, 16)));

export function FooterTab({ chunk, onChunk }: { chunk: [number, number] | null; onChunk: (c: [number, number] | null) => void }) {
  // A row picked from outside (Show me) scrolls into view.
  useEffect(() => {
    if (chunk) document.querySelector(`[data-chunk-row="${chunk[0]}-${chunk[1]}"]`)?.scrollIntoView({ block: "nearest" });
  }, [chunk]);
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Schema">
        <h4 className="type-overline text-text-secondary">Schema · {FOOTER.schema.length} columns · name, physical type, logical type</h4>
        <ul className="mt-1 grid grid-cols-1 gap-x-6 gap-y-0.5 type-mono-xs text-text-primary sm:grid-cols-2 lg:grid-cols-3">
          {FOOTER.schema.map((f) => (
            <li key={f.name} className="flex flex-wrap gap-x-2 border-t border-border-subtle py-1">
              <span className="font-semibold">{f.name}</span>
              <span>{f.physical}</span>
              <span className="text-text-secondary">{f.logical ?? "—"}</span>
            </li>
          ))}
        </ul>
      </section>
      {FOOTER.rowGroups.map((g) => (
        <section key={g.index} aria-label={`Row group ${g.index + 1}`} className="overflow-x-auto">
          <h4 className="type-overline text-text-secondary">
            Row group {g.index + 1} · {fmtInt(g.numRows)} rows · {fmtInt(g.totalByteSize)} bytes
          </h4>
          <table className="mt-1 type-mono-xs text-text-primary">
            <thead>
              <tr>
                {["Column", "Encodings", "Codec", "Compressed", "Uncompressed", "Nulls", "Min", "Max"].map((h) => (
                  <th key={h} className={cn(head, ["Compressed", "Uncompressed", "Nulls"].includes(h) && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {g.chunks.map((c, i) => {
                const on = chunk?.[0] === g.index && chunk?.[1] === i;
                const stats = c.column === "order_ts";
                return (
                  <tr
                    key={c.column}
                    tabIndex={0}
                    aria-selected={on}
                    data-chunk-row={`${g.index}-${i}`}
                    onClick={() => onChunk(on ? null : [g.index, i])}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onChunk(on ? null : [g.index, i]);
                      }
                    }}
                    className={cn("cursor-pointer border-t border-border-subtle outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-focus-ring", on && "bg-surface-selected")}
                  >
                    <td className={cell}>{c.column}</td>
                    <td className={cell}>{c.encodings.join(" · ")}</td>
                    <td className={cell}>{c.compression}</td>
                    <td className={cn(cell, "text-right")}>{fmtInt(c.compressed)}</td>
                    <td className={cn(cell, "text-right")}>{fmtInt(c.uncompressed)}</td>
                    <td className={cn(cell, "text-right")}>{c.nullCount ?? "—"}</td>
                    <td className={cn(cell, (stats || on) && "bg-info-tint", on && "font-semibold")}>{String(c.min)}</td>
                    <td className={cn(cell, (stats || on) && "bg-info-tint", on && "font-semibold")}>{String(c.max)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

/** The footer as JSON, one document per line: the file's metadata, its schema, then each row group. */
const DECODED = [
  JSON.stringify({ file: FOOTER.file, created_by: FOOTER.createdBy, format_version: FOOTER.formatVersion, num_rows: FOOTER.numRows, num_row_groups: FOOTER.numRowGroups, footer_bytes: FOOTER.footerBytes }),
  JSON.stringify({ schema: FOOTER.schema.map((f) => ({ name: f.name, physical_type: f.physical, logical_type: f.logical })) }),
  ...FOOTER.rowGroups.map((g) =>
    JSON.stringify({
      row_group: {
        index: g.index,
        num_rows: g.numRows,
        total_byte_size: g.totalByteSize,
        columns: g.chunks.map((c) => ({
          path_in_schema: c.column,
          codec: c.compression,
          encodings: c.encodings,
          total_compressed_size: c.compressed,
          total_uncompressed_size: c.uncompressed,
          statistics: { min: c.min, max: c.max, null_count: c.nullCount },
        })),
      },
    }),
  ),
];

export function DecodedTab({ selected, onSelect }: { selected: number | null; onSelect: (index: number | null) => void }) {
  return <JsonViewer lines={DECODED} caption="Decoded from the Thrift-encoded footer" selected={selected} onSelect={onSelect} />;
}

/** Row group `i`'s share of the file, in bytes. */
const segments = [
  { id: "head", label: "PAR1", bytes: TAIL_MAGIC.length, tone: "bg-ink" },
  ...FOOTER.rowGroups.map((g, i) => ({ id: `rg${i}`, label: `row group ${i + 1}`, bytes: groupBytes(i), tone: i % 2 ? "bg-navy-300" : "bg-navy-500" })),
  { id: "index", label: "page index", bytes: PAGE_INDEX_BYTES, tone: "bg-warning" },
  { id: "footer", label: "footer", bytes: FOOTER.footerBytes, tone: "bg-lava-500" },
  { id: "length", label: "footer length", bytes: 4, tone: "bg-info" },
  { id: "tail", label: "PAR1", bytes: TAIL_MAGIC.length, tone: "bg-ink" },
];

function Bar({ items, className }: { items: typeof segments; className?: string }) {
  const total = items.reduce((s, x) => s + x.bytes, 0);
  return (
    <div className={cn("flex h-7 w-full overflow-hidden rounded-1 border border-border-default", className)} role="img" aria-label={items.map((x) => `${x.label} ${fmtInt(x.bytes)} bytes`).join(", ")}>
      {items.map((x) => (
        <span key={x.id} title={`${x.label} · ${fmtInt(x.bytes)} bytes`} className={cn("block h-full shrink-0 border-r border-surface-panel", x.tone)} style={{ width: `${(x.bytes / total) * 100}%`, minWidth: 3 }} />
      ))}
    </div>
  );
}

export function LayoutTab() {
  const tail = segments.slice(-4);
  const tailBytes = tail.reduce((s, x) => s + x.bytes, 0);
  return (
    <div className="flex flex-col gap-4 type-mono-xs text-text-primary">
      <section>
        <h4 className="type-overline text-text-secondary">The whole file, to scale · {fmtInt(FOOTER.sizeBytes)} bytes</h4>
        <Bar items={segments} className="mt-2" />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {segments.map((x) => (
            <li key={x.id} className="flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-full", x.tone)} aria-hidden />
              {x.label} · {fmtInt(x.bytes)}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4 className="type-overline text-text-secondary">The last {fmtInt(tailBytes)} bytes, magnified</h4>
        <Bar items={tail} className="mt-2" />
        <p className="mt-2 text-text-secondary">
          Page index {fmtInt(PAGE_INDEX_BYTES)} bytes: an optional extra for skipping pages, out of scope here. Footer {fmtInt(FOOTER.footerBytes)} bytes. Then the last 8 bytes:
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-2">
          <span className="rounded-1 bg-code-bg px-2 py-1 text-code-fg">{TAIL.slice(0, 4).join(" ")}</span>
          <span className="text-text-secondary">= footer length {fmtInt(TAIL_LENGTH)}, little-endian</span>
          <span className="rounded-1 bg-code-bg px-2 py-1 text-code-fg">{TAIL.slice(4).join(" ")}</span>
          <span className="text-text-secondary">= {TAIL_MAGIC}</span>
        </p>
      </section>
    </div>
  );
}
