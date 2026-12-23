import type { CSSProperties } from "react";
import { PRODUCT_NAME } from "@/lib/brand";
import { GRID, HAIRLINE, INK, LAVA, MARK_BOX, MARK_DOT, MARK_SLABS, MUTE, RED, routeX, RULE } from "@/lib/completion/design";
import { COMPLETION_LINES, COMPLETION_NOTE, ROUTE_INTRO, ROUTE_STATIONS } from "@/lib/completion/route";
import { DISCLAIMER, formatDate, SELF_DECLARED_NOTE, stampDate, type CompletionRecord } from "@/lib/completion/record";
import type { TrackRow } from "@/lib/completion/pdf";

/**
 * The Learning Completion Record as a sheet of paper: the approved Option A page (the route) and the optional
 * Option B page (route detail). Laid out on the same 792 x 612 pt grid as the PDF, always in paper colours.
 */
const SANS = "var(--font-dm-sans), 'DM Sans', system-ui, sans-serif";
const MONO = "var(--font-dm-mono), 'DM Mono', ui-monospace, monospace";
const BARLOW = "var(--font-barlow), 'Barlow Semi Condensed', 'Arial Narrow', sans-serif";

/** A line of text whose baseline sits at `y` on the grid. */
function T({ x, y, size, font = SANS, color = INK, align = "left", weight = 400, spacing, children }: {
  x: number;
  y: number;
  size: number;
  font?: string;
  color?: string;
  align?: "left" | "center" | "right";
  weight?: number;
  spacing?: string;
  children: React.ReactNode;
}) {
  const anchor: CSSProperties = align === "left" ? { left: x } : align === "right" ? { right: GRID.w - x } : { left: x, transform: "translateX(-50%)" };
  return (
    <div style={{ position: "absolute", top: y - size * 0.93, ...anchor, fontFamily: font, fontSize: size, fontWeight: weight, lineHeight: 1.2, color, whiteSpace: "nowrap", letterSpacing: spacing }}>
      {children}
    </div>
  );
}

function Rule({ y, color, thickness }: { y: number; color: string; thickness: number }) {
  return <div style={{ position: "absolute", left: GRID.left, width: GRID.right - GRID.left, top: y - thickness / 2, height: thickness, background: color }} />;
}

const svgPath = (pts: string) => "M" + pts.split(" ").join(" L") + " Z";

function Mark() {
  const u = MARK_BOX.size;
  return (
    <svg aria-hidden width={24 * u} height={24 * u} viewBox="0 0 24 24" style={{ position: "absolute", left: MARK_BOX.atX - MARK_BOX.x0 * u, top: MARK_BOX.atY - MARK_BOX.y0 * u }}>
      {MARK_SLABS.map(([base, right, top, edge, l, r, t]) => (
        <g key={base} stroke={edge} strokeWidth={0.35 / u} strokeLinejoin="round">
          <path d={svgPath(l)} fill={base} />
          <path d={svgPath(r)} fill={right} />
          <path d={svgPath(t)} fill={top} />
        </g>
      ))}
      <circle cx={MARK_DOT.x} cy={MARK_DOT.y} r={MARK_DOT.r} fill={LAVA} />
    </svg>
  );
}

function Header({ right }: { right: string }) {
  return (
    <>
      <Mark />
      <T x={81} y={53.5} size={15.5} weight={600}>
        {PRODUCT_NAME}
      </T>
      <T x={GRID.right} y={50} size={8.2} weight={600} align="right" spacing="0.14em">
        {right}
      </T>
      <Rule y={70.5} color={INK} thickness={0.9} />
    </>
  );
}

function Footer({ record, page, pages }: { record: CompletionRecord; page: number; pages: number }) {
  return (
    <>
      <T x={GRID.left} y={585} size={7.7} color={MUTE}>
        {PRODUCT_NAME} · Course {record.courseVersion}
      </T>
      {pages > 1 && (
        <T x={GRID.right} y={585} size={7.7} color={MUTE} align="right">
          Page {page} of {pages}
        </T>
      )}
    </>
  );
}

function Stamp({ record }: { record: CompletionRecord }) {
  return (
    <div aria-hidden style={{ position: "absolute", left: 688 - 63, top: 524 - 27, width: 126, height: 54, transform: "rotate(-4.5deg)", color: RED, border: `1.5px solid ${RED}`, borderRadius: 3, boxSizing: "border-box" }}>
      <div style={{ position: "absolute", inset: 2, border: `0.8px solid ${RED}`, borderRadius: 2 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 8, textAlign: "center", fontFamily: BARLOW, fontWeight: 700, fontSize: 20.5, letterSpacing: "0.08em", lineHeight: 1 }}>COMPLETE</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 35, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 7, letterSpacing: "0.24em", lineHeight: 1 }}>{stampDate(record.completedAt)}</div>
    </div>
  );
}

export function RecordPage({ record, pages }: { record: CompletionRecord; pages: number }) {
  const name = record.learner;
  const nameSize = Math.max(22, Math.min(49, Math.floor((GRID.right - GRID.left) / (name.length * 0.5))));
  const [l1, l2] = COMPLETION_LINES(record.lessonsTotal);
  const n = ROUTE_STATIONS.length;
  const stats: Array<[string, string, number]> = [
    ["COMPLETED", formatDate(record.completedAt), GRID.left],
    ["LESSONS", `${record.lessons} of ${record.lessonsTotal}`, 219],
    ["STEPS", String(record.steps), 359],
    ["TRACKS", String(record.tracks), 473],
    ["RECORD ID", record.id, 588],
  ];
  return (
    <>
      <Header right="LEARNING COMPLETION RECORD" />
      <T x={GRID.left} y={108} size={11} color={MUTE}>
        This record shows that
      </T>
      <T x={GRID.left - 1} y={159} size={nameSize} weight={500} spacing="-0.01em">
        {name}
      </T>
      <T x={GRID.left} y={190} size={16.4}>
        {l1}
      </T>
      <T x={GRID.left} y={214} size={16.4}>
        {l2}
      </T>
      <div style={{ position: "absolute", left: GRID.left, top: 240 - 10.4 * 0.93, width: 580, fontFamily: SANS, fontSize: 10.4, lineHeight: "16.4px", color: MUTE }}>{ROUTE_INTRO}</div>

      <div style={{ position: "absolute", left: routeX(0, n) - 18, width: routeX(n - 1, n) - routeX(0, n) + 36, top: 315.5 - 0.575, height: 1.15, background: INK }} />
      {ROUTE_STATIONS.map((st, i) => {
        const last = i === n - 1;
        const x = routeX(i, n);
        const r = last ? 5.7 : 4.9;
        return (
          <div key={st.code}>
            {st.building.map((l, j) => (
              <T key={l} x={x} y={290.5 + j * 10} size={8.6} font={BARLOW} weight={600} align="center" spacing="0.06em">
                {l.toUpperCase()}
              </T>
            ))}
            <div style={{ position: "absolute", left: x - r, top: 315.5 - r, width: r * 2, height: r * 2, boxSizing: "border-box", borderRadius: "50%", background: "#fff", border: `${last ? 1.5 : 1.15}px solid ${last ? RED : INK}` }} />
            {st.topic.map((l, j) => (
              <T key={l} x={x} y={333.6 + j * 10.3} size={9.1} weight={500} align="center">
                {l}
              </T>
            ))}
            <T x={x} y={355} size={8.4} font={MONO} color={MUTE} align="center">
              {st.code}
            </T>
          </div>
        );
      })}

      <Rule y={408.8} color={RULE} thickness={0.6} />
      {stats.map(([label, value, x]) => (
        <div key={label}>
          <T x={x} y={429} size={7.4} weight={600} color={MUTE} spacing="0.13em">
            {label}
          </T>
          <T x={x} y={449} size={15} font={MONO} weight={500}>
            {value}
          </T>
        </div>
      ))}

      <T x={GRID.left} y={539} size={8.8} color={MUTE}>
        {DISCLAIMER}
      </T>
      <T x={GRID.left} y={554} size={8.8} color={MUTE}>
        {COMPLETION_NOTE}
      </T>
      {record.named && (
        <T x={GRID.left} y={568} size={8} color={MUTE}>
          {SELF_DECLARED_NOTE}
        </T>
      )}
      <Stamp record={record} />
      <Footer record={record} page={1} pages={pages} />
    </>
  );
}

export function RouteDetailPage({ record, tracks }: { record: CompletionRecord; tracks: TrackRow[] }) {
  const cols = { no: GRID.left + 6, track: 85.5, subject: 258, lessons: 598, done: 658 };
  const pitch = Math.min(23.2, 372 / Math.max(1, tracks.length + 1));
  const head = { size: 7.3, weight: 600, color: MUTE, spacing: "0.14em" } as const;
  const yTotal = 194.5 + tracks.length * pitch + 1;
  return (
    <>
      <Header right="LEARNING COMPLETION RECORD · ROUTE DETAIL" />
      <T x={GRID.left} y={107} size={25} weight={600}>
        Route detail
      </T>
      <div style={{ position: "absolute", left: GRID.left, top: 128 - 9.6 * 0.93, width: 480, fontFamily: SANS, fontSize: 9.6, lineHeight: "15px", color: MUTE }}>
        {record.learner} · each track and the date its last lesson was completed. These dates come from your own progress record and appear here only because you chose to include them.
      </div>
      <T x={GRID.right} y={143} size={9} font={MONO} color={MUTE} align="right">
        {record.id}
      </T>
      <T x={cols.no} y={169} {...head}>NO.</T>
      <T x={cols.track} y={169} {...head}>TRACK</T>
      <T x={cols.subject} y={169} {...head}>SUBJECT</T>
      <T x={cols.lessons} y={169} {...head}>LESSONS</T>
      <T x={cols.done} y={169} {...head}>COMPLETED</T>
      <Rule y={178.6} color={INK} thickness={0.9} />
      {tracks.map((t, i) => {
        const y = 194.5 + i * pitch;
        return (
          <div key={t.number}>
            <T x={cols.no} y={y} size={8.8} font={MONO} weight={500}>{t.number}</T>
            <T x={cols.track} y={y} size={9.6} weight={600}>{t.name}</T>
            <T x={cols.subject} y={y} size={9.6} color={MUTE}>{t.subject}</T>
            <T x={cols.lessons} y={y} size={8.8} font={MONO} weight={500}>{t.lessons}</T>
            <T x={cols.done} y={y} size={8.8} font={MONO} weight={500}>{t.completedAt ? formatDate(t.completedAt) : "—"}</T>
            <Rule y={y + pitch * 0.5 + 1.3} color={HAIRLINE} thickness={0.5} />
          </div>
        );
      })}
      <T x={cols.track} y={yTotal} size={9.6} weight={600}>Total</T>
      <T x={cols.lessons} y={yTotal} size={8.8} font={MONO} weight={500}>{record.lessons}</T>
      <T x={cols.done} y={yTotal} size={8.8} font={MONO} weight={500}>{record.steps} steps</T>
      <Footer record={record} page={2} pages={2} />
    </>
  );
}

/** One sheet at its natural 792 x 612 size; scale it with a wrapper. */
export function Sheet({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <section role="img" aria-label={label} className="lf-sheet" style={{ position: "relative", width: GRID.w, height: GRID.h, background: "#fff", color: INK, overflow: "hidden", fontFamily: SANS }}>
      {children}
    </section>
  );
}
