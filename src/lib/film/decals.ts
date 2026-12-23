// Decals that live on the ground and on walls, and the Showroom's big board (the question, and the answer).
import { FONT } from "./fonts";
import { clamp, mix } from "./math";
import type { BoardFace, BoardState, Cam, Footprint, Vec2 } from "./types";

export const BOARD: Footprint = { c0: 39.5, c1: 43.3, r0: 12, r1: 12.2, h: 2.5 };
const BOARD_W = 380, BOARD_H = 250; // the face, in hundredths of a tile
// whole numbers with thousands separators (en-US), without depending on Intl
export const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// inner coordinates are hundredths of a tile; x runs along +c, y runs down the wall (wall) or along +r (ground)
const place = (o: Vec2, u: Vec2, v: Vec2, inner: string): string => `<g transform="matrix(${((u[0] - o[0]) / 100).toFixed(5)} ${((u[1] - o[1]) / 100).toFixed(5)} ${((v[0] - o[0]) / 100).toFixed(5)} ${((v[1] - o[1]) / 100).toFixed(5)} ${o[0].toFixed(2)} ${o[1].toFixed(2)})">${inner}</g>`;
export const ground = (cam: Cam, c: number, r: number, h: number, inner: string): string => place(cam.P(c, r, h), cam.P(c + 1, r, h), cam.P(c, r + 1, h), inner);
// a ground decal whose x and y axes run along any two world directions (the record is read along -c in the far-corner view)
export const groundAxes = (cam: Cam, c: number, r: number, h: number, ex: Vec2, ey: Vec2, inner: string): string => place(cam.P(c, r, h), cam.P(c + ex[0], r + ex[1], h), cam.P(c + ey[0], r + ey[1], h), inner);
export const wall = (cam: Cam, c: number, r: number, h1: number, inner: string): string => place(cam.P(c, r, h1), cam.P(c + 1, r, h1), cam.P(c, r, h1 - 1), inner);

// ---------------------------------------------------------------- the big board
// st: { vis 0..1 (how lit), q 0..1 (the question), dot 0..1 (the question token), o, w, num 0..1, text, pulse }
export function boardFace(st: BoardState): BoardFace {
  return (cam, f) => {
    const [nu, nv] = cam.rot(0, 1), front = nu + nv > 0, r = front ? f.r1 : f.r0;
    const vis = clamp(st.vis), panel = mix("#14242B", "#EAF3F7", vis), ink = vis > 0.5 ? "#1B3139" : mix("#6F8F9C", "#1B3139", vis * 1.2);
    const W = BOARD_W, H = BOARD_H;
    let g = `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="${panel}"/>`;
    if (st.text) {
      g += `<rect x="6" y="6" width="${W - 12}" height="38" fill="${mix("#1B3139", "#24434D", 1 - vis)}"/><text x="22" y="33" style="font-family:${FONT.barlow}" font-weight="700" font-size="22" letter-spacing="2.4" fill="#EAF3F7" fill-opacity="${(0.55 + 0.45 * vis).toFixed(2)}">DELIVERY PERFORMANCE</text>`;
    } else g += `<rect x="6" y="6" width="${W - 12}" height="38" fill="${mix("#1B3139", "#24434D", 1 - vis)}"/>`;
    // the question: the course's own words, large
    if (st.q > 0.01) {
      const a = st.q.toFixed(2);
      if (st.text) g += `<g fill="${ink}" fill-opacity="${a}" style="font-family:${FONT.sans}" font-weight="600" font-size="27"><text x="24" y="104">How many orders</text><text x="24" y="142">shipped late yesterday,</text><text x="24" y="180">by region?</text></g>`;
      else g += `<g fill="${ink}" fill-opacity="${a}"><rect x="26" y="84" width="170" height="14"/><rect x="26" y="120" width="230" height="14"/><rect x="26" y="156" width="120" height="14"/></g>`;
      if (st.dot > 0.01) { const pr = 1 + 0.16 * Math.sin(st.pulse * 2 * Math.PI); g += `<circle cx="330" cy="168" r="${(15 * pr).toFixed(1)}" fill="#FF3621" fill-opacity="${(0.25 * st.dot).toFixed(2)}"/><circle cx="330" cy="168" r="${(9 * pr).toFixed(1)}" fill="#FF3621" fill-opacity="${st.dot.toFixed(2)}"/>`; }
    }
    // the answer: four regions, West the longest, and the total
    if (st.o > 0.005 || st.w > 0.005) {
      const rows: [string, number, number][] = [["WEST", 1640, st.w], ["SOUTH", 1205, st.o], ["NORTH", 862, st.o], ["EAST", 475, st.o]], x0 = 98, L = 130;
      if (st.text) g += `<text x="26" y="70" style="font-family:${FONT.sans}" font-weight="600" font-size="15" fill="${ink}" fill-opacity=".7">Late shipments yesterday, by region</text>`;
      rows.forEach(([name, v, k], i) => {
        const y = 86 + i * 38, west = i === 0, len = (v / 1640) * L * k * (1 + (st.pulse2 || 0) * 0.04);
        if (st.text) g += `<text x="26" y="${y + 21}" style="font-family:${FONT.barlow}" font-weight="700" font-size="16" letter-spacing="1" fill="${ink}">${name}</text>`;
        g += `<rect x="${x0}" y="${y}" width="${Math.max(0.01, len).toFixed(1)}" height="30" fill="${west ? "#DBAB37" : "#6A8E9A"}"${west && k > 0.05 ? ` stroke="#FF3621" stroke-width="${(2.4 * st.rim).toFixed(2)}"` : ""}/>`;
        if (st.text && k > 0.6) g += `<text x="${x0 + len + 8}" y="${y + 21}" style="font-family:${FONT.mono}" font-weight="500" font-size="15" fill="${ink}" fill-opacity="${((k - 0.6) / 0.4).toFixed(2)}">${fmt(v * k)}</text>`;
      });
      if (st.text) g += `<text x="256" y="152" style="font-family:${FONT.mono}" font-weight="500" font-size="33" fill="${ink}" fill-opacity="${clamp(st.num * 3).toFixed(2)}">${fmt(4182 * st.num)}</text><text x="258" y="172" style="font-family:${FONT.sans}" font-weight="600" font-size="12" fill="${ink}" fill-opacity=".7">late shipments</text>`;
      else g += `<rect x="262" y="118" width="${(96 * st.num).toFixed(1)}" height="34" fill="${ink}" fill-opacity=".85"/>`;
    }
    // an edge light so the board reads as an object when it is dark
    g += `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="none" stroke="#9DB1B9" stroke-opacity=".6" stroke-width="2"/>`;
    return wall(cam, f.c0, r, f.h, g);
  };
}
