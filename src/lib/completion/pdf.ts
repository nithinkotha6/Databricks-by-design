import type { PDFFont, PDFPage } from "pdf-lib";
import { PRODUCT_NAME } from "../brand";
import { GRID, HAIRLINE, INK, LAVA, MARK_BOX, MARK_DOT, MARK_SLABS, MUTE, RED, routeX, RULE } from "./design";
import { COMPLETION_LINES, COMPLETION_NOTE, ROUTE_INTRO, ROUTE_STATIONS } from "./route";
import { DISCLAIMER, formatDate, SELF_DECLARED_NOTE, stampDate, type CompletionRecord } from "./record";

/**
 * The Learning Completion Record as a PDF: the approved Option A page (the route) and, only if the learner chose it,
 * Option B (route detail, with the dates from their own record). Vector text and shapes with the product's own
 * typefaces embedded, so it stays sharp, selectable and small. pdf-lib is loaded only when this runs.
 *
 * Laid out on a 792 x 612 pt (US Letter, landscape) design grid, measured from the approved mockups; A4 is the same
 * layout, scaled to fit and centred. y is measured from the top of the page.
 */
export interface TrackRow {
  number: string;
  name: string;
  subject: string;
  lessons: number;
  /** When the track's last lesson was completed, if the learner's progress still holds it. */
  completedAt?: string;
}

export interface RecordPdfInput {
  record: CompletionRecord;
  tracks: TrackRow[];
  includeRouteDetail: boolean;
  paper: "letter" | "a4";
}

const W = GRID.w;
const H = GRID.h;
const LEFT = GRID.left;
const RIGHT = GRID.right;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];

type FontKind = "sans" | "sansMedium" | "sansSemi" | "mono" | "monoMedium" | "barlow" | "barlowBold";

/**
 * The static WOFF files (not the variable WOFF2): fontkit converts WOFF to a real TrueType subset that every PDF
 * viewer can read, and each weight is a true weight rather than a faked one.
 */
async function fontBytes(kind: FontKind): Promise<ArrayBuffer> {
  const url = {
    sans: new URL("../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff", import.meta.url),
    sansMedium: new URL("../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff", import.meta.url),
    sansSemi: new URL("../../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff", import.meta.url),
    mono: new URL("../../../node_modules/@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff", import.meta.url),
    monoMedium: new URL("../../../node_modules/@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff", import.meta.url),
    barlow: new URL("../../../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-600-normal.woff", import.meta.url),
    barlowBold: new URL("../../../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff", import.meta.url),
  }[kind];
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font ${kind} could not be loaded (${res.status}).`);
  return res.arrayBuffer();
}

export async function buildRecordPdf(input: RecordPdfInput): Promise<Uint8Array> {
  const { PDFDocument, rgb, setCharacterSpacing, degrees } = await import("pdf-lib");
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  const { record } = input;

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const kinds: FontKind[] = ["sans", "sansMedium", "sansSemi", "mono", "monoMedium", "barlow", "barlowBold"];
  const embedded = await Promise.all(kinds.map(async (kind) => doc.embedFont(await fontBytes(kind), { subset: true })));
  const fonts = Object.fromEntries(kinds.map((kind, i) => [kind, embedded[i]])) as Record<FontKind, PDFFont>;

  // The record's name is typed by the learner. The embedded fonts cover Latin text only, so anything else prints as "?".
  const printable = new Set(fonts.sansMedium.getCharacterSet());
  const learner = Array.from(record.learner)
    .map((ch) => (printable.has(ch.codePointAt(0) ?? 0) ? ch : "?"))
    .join("");

  doc.setTitle(`Learning Completion Record · ${learner}`);
  doc.setSubject("Recognizes completion of course content. It is not an assessment or certification.");
  doc.setAuthor(PRODUCT_NAME);
  doc.setCreator(PRODUCT_NAME);
  doc.setProducer(PRODUCT_NAME);
  doc.setCreationDate(new Date(record.completedAt));
  doc.setModificationDate(new Date(record.completedAt));

  const [pw, ph] = input.paper === "a4" ? [841.89, 595.28] : [W, H];
  const k = Math.min(pw / W, ph / H);
  const ox = (pw - W * k) / 2;
  const oy = (ph - H * k) / 2;
  const pages = input.includeRouteDetail ? 2 : 1;

  interface TextOpts {
    font: PDFFont;
    size: number;
    color?: string;
    align?: "left" | "center" | "right";
    spacing?: number;
    rotate?: number;
  }

  const X = (x: number) => ox + x * k;
  const Y = (y: number) => ph - (oy + y * k);

  const widthOf = (s: string, o: TextOpts) => o.font.widthOfTextAtSize(s, o.size) + (o.spacing ?? 0) * Math.max(0, s.length - 1);

  function text(page: PDFPage, s: string, x: number, y: number, o: TextOpts) {
    const w = widthOf(s, o);
    const x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
    const [r, g, b] = hex(o.color ?? INK);
    if (o.spacing) page.pushOperators(setCharacterSpacing(o.spacing * k));
    page.drawText(s, { x: X(x0), y: Y(y), size: o.size * k, font: o.font, color: rgb(r, g, b), ...(o.rotate ? { rotate: degrees(o.rotate) } : {}) });
    if (o.spacing) page.pushOperators(setCharacterSpacing(0));
  }

  const line = (page: PDFPage, x1: number, y1: number, x2: number, y2: number, color: string, thickness: number) => {
    const [r, g, b] = hex(color);
    page.drawLine({ start: { x: X(x1), y: Y(y1) }, end: { x: X(x2), y: Y(y2) }, thickness: thickness * k, color: rgb(r, g, b) });
  };

  const wrap = (s: string, o: TextOpts, maxWidth: number) => {
    const out: string[] = [];
    let current = "";
    for (const word of s.split(" ")) {
      const next = current ? `${current} ${word}` : word;
      if (current && widthOf(next, o) > maxWidth) {
        out.push(current);
        current = word;
      } else current = next;
    }
    return current ? [...out, current] : out;
  };

  const path = (pts: string) => "M" + pts.split(" ").join(" L") + " Z";

  function header(page: PDFPage, right: string) {
    // The sawtooth mark: three ascending slabs and the lava dot, from the app's own geometry (24-unit grid).
    const u = MARK_BOX.size;
    const originX = MARK_BOX.atX - MARK_BOX.x0 * u;
    const originY = MARK_BOX.atY - MARK_BOX.y0 * u;
    for (const [base, rightFace, top, edge, left, rt, tp] of MARK_SLABS) {
      for (const [pts, fill] of [[left, base], [rt, rightFace], [tp, top]] as const) {
        const [r, g, b] = hex(fill);
        const [er, eg, eb] = hex(edge);
        page.drawSvgPath(path(pts), { x: X(originX), y: Y(originY), scale: u * k, color: rgb(r, g, b), borderColor: rgb(er, eg, eb), borderWidth: 0.35 });
      }
    }
    const [lr, lg, lb] = hex(LAVA);
    page.drawCircle({ x: X(originX + MARK_DOT.x * u), y: Y(originY + MARK_DOT.y * u), size: MARK_DOT.r * u * k, color: rgb(lr, lg, lb) });
    text(page, PRODUCT_NAME, 81, 53.5, { font: fonts.sansSemi, size: 15.5 });
    text(page, right, RIGHT, 50, { font: fonts.sansMedium, size: 8.2, color: INK, align: "right", spacing: 1.15 });
    line(page, LEFT, 70.5, RIGHT, 70.5, INK, 0.9);
  }

  function footer(page: PDFPage, n: number) {
    text(page, `${PRODUCT_NAME} · Course ${record.courseVersion}`, LEFT, 585, { font: fonts.sans, size: 7.7, color: MUTE });
    if (pages > 1) text(page, `Page ${n} of ${pages}`, RIGHT, 585, { font: fonts.sans, size: 7.7, color: MUTE, align: "right" });
  }

  // ------------------------------------------------------------------ page 1: the record
  const p1 = doc.addPage([pw, ph]);
  header(p1, "LEARNING COMPLETION RECORD");
  text(p1, "This record shows that", LEFT, 108, { font: fonts.sans, size: 11, color: MUTE });

  const name = learner;
  let nameSize = 49;
  while (nameSize > 22 && widthOf(name, { font: fonts.sansMedium, size: nameSize }) > RIGHT - LEFT) nameSize -= 1;
  text(p1, name, LEFT - 1, 159, { font: fonts.sansMedium, size: nameSize });

  const [l1, l2] = COMPLETION_LINES(record.lessonsTotal);
  text(p1, l1, LEFT, 190, { font: fonts.sans, size: 16.4 });
  text(p1, l2, LEFT, 214, { font: fonts.sans, size: 16.4 });
  const intro = { font: fonts.sans, size: 10.4, color: MUTE };
  wrap(ROUTE_INTRO, intro, 580).forEach((l, i) => text(p1, l, LEFT, 240 + i * 16.4, intro));

  const n = ROUTE_STATIONS.length;
  const cx = (i: number) => routeX(i, n);
  line(p1, cx(0) - 18, 315.5, cx(n - 1) + 18, 315.5, INK, 1.15);
  ROUTE_STATIONS.forEach((st, i) => {
    st.building.forEach((l, j) => text(p1, l.toUpperCase(), cx(i), 290.5 + j * 10, { font: fonts.barlow, size: 8.6, align: "center", spacing: 0.5 }));
    const last = i === n - 1;
    const [r, g, b] = hex(last ? RED : INK);
    p1.drawCircle({ x: X(cx(i)), y: Y(315.5), size: (last ? 5.7 : 4.9) * k, color: rgb(1, 1, 1), borderColor: rgb(r, g, b), borderWidth: (last ? 1.5 : 1.15) * k });
    st.topic.forEach((l, j) => text(p1, l, cx(i), 333.6 + j * 10.3, { font: fonts.sansMedium, size: 9.1, align: "center" }));
    text(p1, st.code, cx(i), 355, { font: fonts.mono, size: 8.4, color: MUTE, align: "center" });
  });

  line(p1, LEFT, 408.8, RIGHT, 408.8, RULE, 0.6);
  const stats: Array<[string, string, number]> = [
    ["COMPLETED", formatDate(record.completedAt), LEFT],
    ["LESSONS", `${record.lessons} of ${record.lessonsTotal}`, 219],
    ["STEPS", String(record.steps), 359],
    ["TRACKS", String(record.tracks), 473],
    ["RECORD ID", record.id, 588],
  ];
  for (const [label, value, x] of stats) {
    text(p1, label, x, 429, { font: fonts.sansMedium, size: 7.4, color: MUTE, spacing: 1 });
    text(p1, value, x, 449, { font: fonts.monoMedium, size: 15 });
  }

  text(p1, DISCLAIMER, LEFT, 539, { font: fonts.sans, size: 8.8, color: MUTE });
  text(p1, COMPLETION_NOTE, LEFT, 554, { font: fonts.sans, size: 8.8, color: MUTE });
  if (record.named) text(p1, SELF_DECLARED_NOTE, LEFT, 568, { font: fonts.sans, size: 8, color: MUTE });

  // The stamp, a little off true, as if pressed by hand.
  const sx = 688;
  const sy = 524;
  const a = (-4.5 * Math.PI) / 180;
  const corner = (dx: number, dy: number): [number, number] => [sx + dx * Math.cos(a) - dy * Math.sin(a), sy + dx * Math.sin(a) + dy * Math.cos(a)];
  const [sr, sg, sb] = hex(RED);
  const stampLine = (p: [number, number], q: [number, number], t: number) =>
    p1.drawLine({ start: { x: X(p[0]), y: Y(p[1]) }, end: { x: X(q[0]), y: Y(q[1]) }, thickness: t * k, color: rgb(sr, sg, sb), lineCap: 1 });
  for (const [hw, hh, t] of [[63, 27, 1.5], [59, 23, 0.8]] as const) {
    const pts = [corner(-hw, -hh), corner(hw, -hh), corner(hw, hh), corner(-hw, hh)];
    pts.forEach((p, i) => stampLine(p, pts[(i + 1) % 4], t));
  }
  const stampLabel: TextOpts = { font: fonts.barlowBold, size: 20.5, color: RED, spacing: 1.6, rotate: 4.5 };
  const [tx, ty] = corner(-widthOf("COMPLETE", stampLabel) / 2, 6);
  text(p1, "COMPLETE", tx, ty, stampLabel);
  const date: TextOpts = { font: fonts.monoMedium, size: 7, color: RED, spacing: 1.7, rotate: 4.5 };
  const [dx, dy] = corner(-widthOf(stampDate(record.completedAt), date) / 2, 19.5);
  text(p1, stampDate(record.completedAt), dx, dy, date);
  footer(p1, 1);

  // ------------------------------------------------------------------ page 2: route detail (optional)
  if (input.includeRouteDetail) {
    const p2 = doc.addPage([pw, ph]);
    header(p2, "LEARNING COMPLETION RECORD · ROUTE DETAIL");
    text(p2, "Route detail", LEFT, 107, { font: fonts.sansSemi, size: 25 });
    const note = { font: fonts.sans, size: 9.6, color: MUTE };
    wrap(`${learner} · each track and the date its last lesson was completed. These dates come from your own progress record and appear here only because you chose to include them.`, note, 480).forEach((l, i) => text(p2, l, LEFT, 128 + i * 15, note));
    text(p2, record.id, RIGHT, 143, { font: fonts.mono, size: 9, color: MUTE, align: "right" });

    const cols = { no: LEFT + 6, track: 85.5, subject: 258, lessons: 598, done: 658 };
    const head = { font: fonts.sansMedium, size: 7.3, color: MUTE, spacing: 1 } as const;
    text(p2, "NO.", cols.no, 169, head);
    text(p2, "TRACK", cols.track, 169, head);
    text(p2, "SUBJECT", cols.subject, 169, head);
    text(p2, "LESSONS", cols.lessons, 169, head);
    text(p2, "COMPLETED", cols.done, 169, head);
    line(p2, LEFT, 178.6, RIGHT, 178.6, INK, 0.9);

    const pitch = Math.min(23.2, 372 / Math.max(1, input.tracks.length + 1));
    input.tracks.forEach((t, i) => {
      const y = 194.5 + i * pitch;
      text(p2, t.number, cols.no, y, { font: fonts.monoMedium, size: 8.8 });
      text(p2, t.name, cols.track, y, { font: fonts.sansSemi, size: 9.6 });
      text(p2, t.subject, cols.subject, y, { font: fonts.sans, size: 9.6, color: MUTE });
      text(p2, String(t.lessons), cols.lessons, y, { font: fonts.monoMedium, size: 8.8 });
      text(p2, t.completedAt ? formatDate(t.completedAt) : "—", cols.done, y, { font: fonts.monoMedium, size: 8.8 });
      line(p2, LEFT, y + pitch * 0.5 + 1.3, RIGHT, y + pitch * 0.5 + 1.3, HAIRLINE, 0.5);
    });
    const yTotal = 194.5 + input.tracks.length * pitch + 1;
    text(p2, "Total", cols.track, yTotal, { font: fonts.sansSemi, size: 9.6 });
    text(p2, String(record.lessons), cols.lessons, yTotal, { font: fonts.monoMedium, size: 8.8 });
    text(p2, `${record.steps} steps`, cols.done, yTotal, { font: fonts.monoMedium, size: 8.8 });
    footer(p2, 2);
  }

  return doc.save();
}
