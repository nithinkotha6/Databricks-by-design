"use client";

import { W } from "@/sim/iso";
import { FULL, FULL_MS, leaveAt } from "./model";
import {
  Chip,
  DRIFT_FILES,
  ExitBase,
  FileEnvelope,
  Mover,
  TemplateBase,
  useMark,
  type ChipTone,
  type ExitBaseProps,
  type LanePath,
  type TemplateBaseProps,
} from "../receiving-docks";

/* Shared drawing of lesson 07.03: a parcel on the belt (a kraft envelope with an optional tag chip) and the line east of the dock. */

/** A JSON parcel: the kit's envelope with a tag chip above it (the field that is new, or wrong). Draw it at c = 0, r = 0 inside a `Mover`. */
export function Parcel({ name, tag, tone = "amber", format = "json" }: { name: string; tag?: string; tone?: ChipTone; format?: "json" | "parquet" }) {
  const { px } = useMark();
  const [x, y] = W(0, 0, 0.5);
  return (
    <g>
      <FileEnvelope c={0} r={0} format={format} name={name} scale={1.35} />
      {tag && <Chip x={x} y={y - px(13)} text={tag} size={px(6.5)} tone={tone} />}
    </g>
  );
}

/** A loose field chip (a fragment that leaves its parcel). Draw it inside a `Mover`. */
export function Fragment({ text, tone = "amber" }: { text: string; tone?: ChipTone }) {
  const { px } = useMark();
  const [x, y] = W(0, 0, 0.45);
  return <Chip x={x} y={y - px(2)} text={text} size={px(6.5)} tone={tone} />;
}

export interface RideProps {
  path: LanePath;
  t0: number;
  t1: number;
  name: string;
  tag?: string;
  tone?: ChipTone;
  format?: "json" | "parquet";
  showBefore?: boolean;
  showAfter?: boolean;
}

/** A parcel riding a stretch of belt. */
export function Ride({ path, t0, t1, name, tag, tone, format, showBefore = false, showAfter = true }: RideProps) {
  return (
    <Mover path={path} t0={t0} t1={t1} ease={false} showBefore={showBefore} showAfter={showAfter}>
      <Parcel name={name} tag={tag} tone={tone} format={format} />
    </Mover>
  );
}

/** The two parcels that match the template: they ride past the scan gate and leave the view. */
export function Normals() {
  return (
    <>
      {[0, 1].map((k) => (
        <Ride key={k} path={FULL} t0={leaveAt(k)} t1={leaveAt(k) + FULL_MS} name={DRIFT_FILES[k].name} showAfter={false} />
      ))}
    </>
  );
}

export interface LineProps {
  tpl?: TemplateBaseProps;
  sink?: ExitBaseProps["sink"];
  rows?: string;
  belt?: boolean;
}

/** The template zone and the exit zone as one piece, so every step draws them the same way (the dock is the lesson's Base). */
export function Line({ tpl, sink = "open", rows, belt = true }: LineProps) {
  return (
    <>
      <TemplateBase belt={belt} {...tpl} />
      <ExitBase belt={belt} sink={sink} rows={rows} />
    </>
  );
}
