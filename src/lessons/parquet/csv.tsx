"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { ObjectGlyph } from "@/components/icons/ObjectGlyph";
import { CSV_BYTES, fmtMB } from "../ledger-room/artifacts";

/*
 * What the reader does against the CSV file (step 6's Format what-if), flat, in the Inspect lens:
 * a CSV file has no footer, no columns, and no statistics, so the only way to answer is to read it
 * end to end. The ribbon stands for the file's rows; the head sweeps it while the byte counter climbs.
 */

const COLS = 12;
const ROWS = 5;
const PITCH = 25;
const WIDTH = COLS * PITCH - 3;
const X0 = 200 - WIDTH / 2;
const Y0 = 130;
const ROW = 19;

/** The bytes read so far, as text, for `scan` running 0 → 1 across the file. */
export const useCsvBytesText = (scan: MotionValue<number>) => useTransform(scan, (v) => fmtMB(CSV_BYTES * v));

/** One row of the ribbon: lit from its left end as far as the scan has reached. */
function LitRow({ scan, row }: { scan: MotionValue<number>; row: number }) {
  const width = useTransform(scan, (v) => Math.min(1, Math.max(0, v * ROWS - row)) * WIDTH);
  return <motion.rect x={X0 - 2} y={Y0 + row * ROW - 2} height={16 + 2} rx={3} fill="var(--info-fill)" opacity={0.4} style={{ width }} />;
}

export function CsvScan({ scan, technical }: { scan: MotionValue<number>; technical: boolean }) {
  const text = useCsvBytesText(scan);
  const rowAt = (v: number) => Math.min(ROWS - 1, Math.floor(v * ROWS));
  const headX = useTransform(scan, (v) => X0 + Math.min(1, Math.max(0, v * ROWS - rowAt(v))) * WIDTH);
  const headY = useTransform(scan, (v) => Y0 + rowAt(v) * ROW + 7);
  return (
    <svg viewBox="0 0 400 400" className="block h-full w-full" role="group" aria-label="The CSV file read from the first byte to the last">
      <text x={200} y={96} textAnchor="middle" className={technical ? "font-mono" : "font-sign"} fontSize={technical ? 10 : 11} fontWeight={600} letterSpacing={technical ? 0 : "0.06em"} fill="var(--text-secondary)">
        {technical ? "row-major · CSV · no footer, no statistics" : "KRAFT CRATE: NO SLIP, NO COMPARTMENTS"}
      </text>
      {Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLS }, (_, c) => (
          <rect key={`${r}-${c}`} x={X0 + c * PITCH} y={Y0 + r * ROW} width={22} height={14} rx={2} fill="var(--mat-raw-top)" stroke="var(--mat-raw-edge)" strokeWidth={0.75} style={{ vectorEffect: "non-scaling-stroke" }} />
        )),
      )}
      {Array.from({ length: ROWS }, (_, r) => (
        <LitRow key={r} scan={scan} row={r} />
      ))}
      <motion.g style={{ x: headX, y: headY }}>
        <g transform="translate(-10 -12)">
          <ObjectGlyph id="reader-bot" size={24} className="text-text-primary" />
        </g>
      </motion.g>
      <text x={200} y={262} textAnchor="middle" className="font-mono" fontSize={11} fill="var(--text-secondary)">
        {technical ? "bytes read" : "read so far"}
      </text>
      <motion.text x={200} y={286} textAnchor="middle" className="font-mono" fontSize={20} fontWeight={600} fill="var(--text-primary)">
        {text}
      </motion.text>
      <text x={200} y={314} textAnchor="middle" className="font-mono" fontSize={10} fill="var(--text-secondary)">
        {technical ? `every byte of ${fmtMB(CSV_BYTES)} is read: no row groups to skip` : "nothing to rule out, so the whole file is read"}
      </text>
    </svg>
  );
}
