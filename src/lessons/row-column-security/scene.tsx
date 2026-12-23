"use client";

import { useSweptView } from "@/sim/context";
import { Floor } from "@/sim/primitives/shapes";
import type { PlateItem } from "../kit";
import { EMPLOYEES, FilterScreen, FunctionCabinet, Mover, QueryToken, RedactionBar, RowStrip, UserPuck } from "../security-office";
import { ANALYST, FIRST_NAME, GROUP, passIndices, ROWS, ssnHidden, type Who } from "./model";
import { CABINET, laneFloor, PUCK_AT, rowPath, SCREEN, ssnColumn, tokenPath } from "./world";

/* Parts shared by the steps: the result lanes, the analysts, one run of the query, the filter screen and the redaction bar, the SQL cabinets, and the code card. */

/** Timings (ms) of one analyst's run: the query token walks to the table, then each kept row slides out through its slot of the screen. */
export const RUN = { token: 700, wait: 50, stagger: 150, slide: 1000 } as const;
/** When the last row of a run lands. */
export const runEnd = (t0: number, rows: number): number => t0 + RUN.token + RUN.wait + Math.max(0, rows - 1) * RUN.stagger + RUN.slide;

/** The floor of each analyst's lane (a dashed result tray). */
export function Lanes({ who }: { who: readonly Who[] }) {
  return (
    <>
      {who.map((w) => (
        <Floor key={w} f={laneFloor(w)} fill="color-mix(in srgb, var(--mat-machine-base) 9%, transparent)" stroke="var(--mat-machine-edge)" dash="5 4" strokeWidth={1.5} />
      ))}
    </>
  );
}

/** An analyst's puck at the north end of their lane. */
export function Analyst({ who }: { who: Who }) {
  const u = ANALYST[who];
  return <UserPuck c={PUCK_AT[who][0]} r={PUCK_AT[who][1]} initials={u.initials} name={u.name} email={u.email} scale={1.5} />;
}

/** One run of `SELECT * FROM employees` by one analyst starting at `t0`: the query token, then a copy of every row the filter keeps. */
export function Run({ who, t0, filter, mask }: { who: Who; t0: number; filter: boolean; mask: boolean }) {
  const hide = ssnHidden(who, mask);
  return (
    <>
      <Mover path={tokenPath(who)} t0={t0} t1={t0 + RUN.token} showAfter={false}>
        <QueryToken />
      </Mover>
      {passIndices(who, filter).map((i, j) => {
        const start = t0 + RUN.token + RUN.wait + j * RUN.stagger;
        return (
          <Mover key={i} path={rowPath(who, i)} t0={start} t1={start + RUN.slide}>
            <RowStrip row={EMPLOYEES[i]} masked={hide} hover={false} />
          </Mover>
        );
      })}
    </>
  );
}

/** The filter screen as the viewer's badge sees it: a slot is open for each row the viewer may see. */
export function FilterRule({ viewer }: { viewer: Who }) {
  const kept = passIndices(viewer, true);
  return <FilterScreen c={SCREEN.c} r0={SCREEN.r0} r1={SCREEN.r1} open={Array.from({ length: ROWS }, (_, i) => kept.includes(i))} />;
}

/** The redaction bar over the bay's ssn column: covering for a viewer who is not in hr-staff, lifted aside for one who is. */
export function SsnBar({ viewer }: { viewer: Who }) {
  return <RedactionBar f={ssnColumn} masked={ssnHidden(viewer, true)} cells={ROWS} />;
}

/** The two SQL functions' cabinets on the bay's north edge. */
export function Cabinets({ filter, mask }: { filter?: boolean; mask?: boolean }) {
  return (
    <>
      {filter && <FunctionCabinet c={CABINET.filter[0]} r={CABINET.filter[1]} z={0} name="region_filter" full="contoso.hr.region_filter" />}
      {mask && <FunctionCabinet c={CABINET.mask[0]} r={CABINET.mask[1]} z={0} name="mask_ssn" full="contoso.hr.mask_ssn" />}
    </>
  );
}

/** The two analysts' plates (a label above each puck). */
export const analystPlates = (who: readonly Who[], extra?: Partial<Record<Who, string[]>>): PlateItem[] =>
  who.map((w) => ({
    id: `analyst-${w}`,
    at: [PUCK_AT[w][0], PUCK_AT[w][1], 0.9],
    dx: w === "west" ? -70 : -20,
    dy: -26,
    factory: [FIRST_NAME[w].toUpperCase(), ...(extra?.[w] ?? [GROUP[w]])],
    technical: [ANALYST[w].email.split("@")[0], ...(extra?.[w] ?? [GROUP[w]])],
  }));

/** The factory-log rows of one run (for `useTimedLog`): the query, then what came back. */
export const runLog = (who: Who, t0: number, filter: boolean, mask: boolean, ssn: boolean): Array<{ at: number; line: string }> => {
  const n = passIndices(who, filter).length;
  const hidden = ssnHidden(who, mask);
  return [
    { at: t0 + 1, line: `● ${FIRST_NAME[who]} (${GROUP[who]}) runs SELECT * FROM employees` },
    {
      at: t0 + RUN.token + RUN.wait + 400,
      line: `${n < ROWS || hidden ? "✓" : "●"} ${FIRST_NAME[who]} gets ${n} of ${ROWS} rows${ssn ? (hidden ? ", ssn masked" : ", ssn visible") : ""}`,
    },
  ];
};

/* ── The code card: a dark card of SQL in the Screen layer, in frame coordinates ───────────────────────────── */

const KEYWORDS = /\b(CREATE|FUNCTION|RETURN|RETURNS|IF|CASE|WHEN|THEN|ELSE|END|ALTER|TABLE|SET|ROW|FILTER|ON|MASK|DROP|COLUMN|COLUMNS|POLICY|TO|EXCEPT|FOR|TABLES|MATCH|AS|TAGS|STRING|SELECT|FROM)\b/;

function Sql({ text }: { text: string }) {
  return (
    <>
      {text.split(KEYWORDS).map((part, i) =>
        i % 2 ? (
          <tspan key={i} fill="var(--code-keyword)" fontWeight={700}>
            {part}
          </tspan>
        ) : (
          part
        ),
      )}
    </>
  );
}

export interface CodeCardProps {
  x: number;
  y: number;
  w: number;
  /** The title line in Factory View and in Technical View. */
  title: readonly [string, string];
  lines: readonly string[];
  /** A small line under the code (in the card). */
  foot?: string;
}

const LH = 14;

/** `lines` as SQL: a dark card, keywords coloured, drawn in frame coordinates (put it in a <Screen>). */
export function CodeCard({ x, y, w, title, lines, foot }: CodeCardProps) {
  const view = useSweptView(x + w / 2);
  const h = 28 + lines.length * LH + (foot ? 18 : 6);
  return (
    <g transform={`translate(${x} ${y})`} style={{ pointerEvents: "none" }}>
      <rect width={w} height={h} rx={6} fill="var(--code-bg)" stroke="var(--border-default)" />
      <text x={10} y={15} className="font-mono" fontSize={9.5} fontWeight={700} letterSpacing="0.06em" fill="var(--code-comment)">
        {view === "technical" ? title[1] : title[0]}
      </text>
      {lines.map((line, i) => (
        <text key={i} x={10} y={36 + i * LH} className="font-mono" fontSize={10} fill="var(--code-fg)" style={{ whiteSpace: "pre" }}>
          <Sql text={line} />
        </text>
      ))}
      {foot && (
        <text x={10} y={h - 8} className="font-mono" fontSize={9} fill="var(--code-comment)">
          {foot}
        </text>
      )}
    </g>
  );
}
