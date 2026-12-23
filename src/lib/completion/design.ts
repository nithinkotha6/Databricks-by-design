/**
 * The Learning Completion Record is a paper object: it keeps these colours in light and dark themes, on screen,
 * in print and in the PDF. One place, so the three can't drift.
 */
export const INK = "#1B3139";
export const MUTE = "#5A6F77";
export const RULE = "#AEB8BC";
export const HAIRLINE = "#C9CFD2";
export const RED = "#A01830";
export const LAVA = "#FF3621";

/** The record's design grid: US Letter landscape in points (1/72 in), y measured from the top. */
export const GRID = { w: 792, h: 612, left: 42, right: 750 } as const;

/** Where the nine route stops sit along the line. */
export const routeX = (i: number, count: number) => 84 + (i * (708 - 84)) / (count - 1);

/** The sawtooth mark on the app's 24-unit grid: [base, right, top, edge, left points, right points, top points], bronze to gold. */
export const MARK_SLABS = [
  ["#B5693B", "#905936", "#CB9676", "#523F2F", "3.25,19.18 10.25,22.68 10.25,18.83 3.25,15.33", "13.75,20.93 10.25,22.68 10.25,18.83 13.75,17.08", "6.75,13.58 13.75,17.08 10.25,18.83 3.25,15.33"],
  ["#9AA8B5", "#7B8A96", "#B8C2CB", "#475962", "6.75,17.43 13.75,20.93 13.75,14.8 6.75,11.3", "17.25,19.18 13.75,20.93 13.75,14.8 17.25,13.05", "10.25,9.55 17.25,13.05 13.75,14.8 6.75,11.3"],
  ["#D9A62A", "#AC8929", "#E4C16A", "#625828", "10.25,15.68 17.25,19.18 17.25,10.78 10.25,7.28", "20.75,17.43 17.25,19.18 17.25,10.78 20.75,9.03", "13.75,5.53 20.75,9.03 17.25,10.78 10.25,7.28"],
] as const;
export const MARK_DOT = { x: 15.5, y: 2.93, r: 1.6 } as const;
/** The mark's drawn box on its 24 grid, and where it sits on the page. */
export const MARK_BOX = { x0: 3.25, y0: 1.33, size: 31.5 / 24, atX: 44, atY: 33 } as const;
