// Layout audit for a lesson: while a step plays (and while scripted clicks drive its what-ifs), sample the page
// every ~220 ms and report plates that overlap each other, leave the scene, or sit under an overlay (control panel,
// facts mini, zone sign, view toggle); overlays that overlap each other or leave the scene; and clipped control text.
//
//   npm i --no-save playwright-core            (once; not a project dependency)
//   npm run dev -- -p 3000                     (or `npx next start` after a build)
//   node tools/qa/layout-audit.mjs <slug> <steps> [theme] [view] [width] [height] [durationMs] [clicks]
//
//   <steps>   "1,2,3"          [theme] light|dark   [view] factory|technical   [width x height] default 1280 x 800
//   [clicks]  "3@6500=Seal page v1|6@800=in the last row group only|6@1400=Lock in"   (step@ms=name of a button or radio)
//
// Run it in both views and in each theme, at 1440 x 900 (the reference frame) and at about 1,000 px, and script a
// click for every what-if, picked and answered state: the default frame hides most collisions. Quote the clicks
// argument in PowerShell. Env: LF_URL (default http://localhost:3000), LF_CHANNEL (default "msedge"; "" = bundled Chromium).
// Exit code 1 when any issue or console error is found.
import { chromium } from "playwright-core";

const [slug, stepsArg, theme = "light", view = "factory", width = "1280", height = "800", durationArg = "10000", clicksArg = ""] = process.argv.slice(2);
if (!slug || !stepsArg) {
  console.error("usage: node tools/qa/layout-audit.mjs <slug> <steps> [theme] [view] [width] [height] [durationMs] [clicks]");
  process.exit(2);
}
const base = process.env.LF_URL ?? "http://localhost:3000";
const channel = process.env.LF_CHANNEL ?? "msedge";
const duration = Number(durationArg);
const clicks = {};
for (const part of clicksArg.split("|").filter(Boolean)) {
  const m = /^(\d+)@(\d+)=(.+)$/.exec(part);
  if (m) (clicks[m[1]] ??= []).push({ at: Number(m[2]), text: m[3] });
}

const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
const ctx = await browser.newContext({ viewport: { width: Number(width), height: Number(height) } });
await ctx.addInitScript(
  ([theme, view]) => {
    localStorage.setItem("lf-preferences", JSON.stringify({ state: { theme, view, homeView: "factory", coachMarksSeen: { "view-toggle": true }, showPredictAccuracy: false, synapseLens: false }, version: 1 }));
  },
  [theme, view],
);
const page = await ctx.newPage();
const consoleIssues = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) consoleIssues.push(`${m.type()}: ${m.text().slice(0, 200)}`);
});
page.on("pageerror", (e) => consoleIssues.push(`pageerror: ${e.message.slice(0, 200)}`));

const overlap = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 2 && h > 2 ? Math.round(w * h) : 0;
};
const outside = (a, s) => a.x < s.x - 1 || a.y < s.y - 1 || a.x + a.w > s.x + s.w + 1 || a.y + a.h > s.y + s.h + 1;

// Everything is measured in the page: plates are SVG rects filled with --plate-bg (a fading plate counts only while it is mostly opaque),
// callouts are foreignObjects other than the lens, overlays are the absolutely positioned children of the scene's host.
const sample = () =>
  page.evaluate(() => {
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    };
    const opacityOf = (el, stop) => {
      let o = 1;
      for (let n = el.parentElement; n && n !== stop; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
      return Math.round(o * 100) / 100;
    };
    const svg = document.querySelector("svg[role=img]");
    if (!svg) return { error: "no scene svg" };
    const plates = [...svg.querySelectorAll("rect")]
      .filter((el) => el.getAttribute("fill") === "var(--plate-bg)")
      .map((el) => ({ el, o: opacityOf(el, svg) }))
      .filter(({ o }) => o > 0.6)
      .map(({ el, o }) => ({ ...box(el), o, text: (el.parentElement.querySelector("text")?.textContent ?? "").slice(0, 44) }));
    for (const fo of svg.querySelectorAll("foreignObject:not([role=img])")) {
      const o = opacityOf(fo, svg);
      const inner = fo.firstElementChild ? box(fo.firstElementChild) : box(fo);
      if (o > 0.6 && inner.w > 4 && inner.h > 4) plates.push({ ...inner, o, text: "[callout] " + (fo.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 34) });
    }
    const overlays = [...svg.parentElement.querySelectorAll(":scope > div.absolute, :scope > section")]
      .filter((el) => getComputedStyle(el).display !== "none" && !el.matches("[role=dialog]"))
      .map((el) => ({ ...box(el), name: (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").slice(0, 28) }));
    const clipped = [...document.querySelectorAll("section[aria-label=Controls] button, section[aria-label=Controls] label, section[aria-label=Controls] span")]
      .filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
      .map((el) => (el.textContent ?? "").slice(0, 30));
    return { scene: box(svg), plates, overlays, clipped };
  });

const press = async (text) => {
  for (const [role, exact] of [["button", true], ["radio", true], ["button", false], ["radio", false]]) {
    const loc = page.getByRole(role, { name: text, exact }).first();
    if (await loc.count()) {
      if (!(await loc.isEnabled().catch(() => false))) return false;
      await loc.click().catch(() => {});
      return true;
    }
  }
  return false;
};

const round = (p) => `${Math.round(p.x)},${Math.round(p.y)} ${Math.round(p.w)}×${Math.round(p.h)} o=${p.o}`;
let total = 0;
for (const n of stepsArg.split(",").map(Number)) {
  await page.goto(`${base}/${slug}/${n}`, { waitUntil: "networkidle" });
  await page.waitForSelector("svg[role=img]", { timeout: 20000 }).catch(() => {});
  const todo = [...(clicks[n] ?? [])].sort((a, b) => a.at - b.at);
  const seen = new Map();
  const t0 = Date.now();
  let maxPlates = 0;
  while (Date.now() - t0 < duration) {
    const t = Date.now() - t0;
    while (todo.length && todo[0].at <= t) {
      const c = todo.shift();
      if (!(await press(c.text))) seen.set(`[script] "${c.text}" not pressable at ${t} ms`, t);
    }
    const r = await sample();
    if (r.error) {
      seen.set(r.error, t);
      break;
    }
    maxPlates = Math.max(maxPlates, r.plates.length);
    r.plates.forEach((p, i) => {
      for (const q of r.plates.slice(i + 1)) {
        const a = overlap(p, q);
        if (a) seen.set(`plates overlap (${a}px²): "${p.text}" [${round(p)}] × "${q.text}" [${round(q)}]`, t);
      }
      if (outside(p, r.scene)) seen.set(`plate outside the scene: "${p.text}"`, t);
      for (const o of r.overlays) if (overlap(p, o)) seen.set(`plate under overlay "${o.name}": "${p.text}"`, t);
    });
    r.overlays.forEach((o, i) => {
      for (const q of r.overlays.slice(i + 1)) {
        const a = overlap(o, q);
        if (a) seen.set(`overlays overlap (${a}px²): "${o.name}" × "${q.name}"`, t);
      }
      if (outside(o, r.scene)) seen.set(`overlay outside the scene: "${o.name}"`, t);
    });
    r.clipped.forEach((c) => seen.set(`clipped control text: "${c}"`, t));
    await page.waitForTimeout(220);
  }
  total += seen.size;
  console.log(`step ${n}: up to ${maxPlates} plates${seen.size ? "" : " · clean"}`);
  for (const [k, t] of seen) console.log(`  - ${k}  (first at ${t} ms)`);
}
const uniqueConsole = [...new Set(consoleIssues)];
console.log(`\n${slug} ${theme}/${view} ${width}x${height}: ${total} issue(s)`);
console.log("console issues:", uniqueConsole.length ? "\n" + uniqueConsole.join("\n") : "none");
await browser.close();
process.exit(total || uniqueConsole.length ? 1 : 0);
