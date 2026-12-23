// Checks the static export in out/ before it is served or uploaded (it runs after every build).
//   node scripts/verify-export.mjs [out-dir]          checks only; exits 1 on a failed check
//   node scripts/verify-export.mjs [out-dir] --fix    first flattens nested __next.* folders, then checks
//
// Next.js 16.5 on Windows writes some segment payloads into nested folders (`__next.track/$d$trackId/__PAGE__.txt`)
// instead of flat names (`__next.track.$d$trackId.__PAGE__.txt`), so the browser's background requests for them 404.
// Navigation still works. Linux builds, such as Vercel's, are expected to produce flat names already, in which case
// --fix does nothing; it is part of `npm run build` so the output is right on every platform.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const fix = args.includes("--fix");
const OUT = resolve(args.find((a) => !a.startsWith("--")) ?? "out");

if (!existsSync(OUT)) {
  console.error(`verify-export: ${OUT} does not exist. Run "npm run build" first.`);
  process.exit(1);
}

function walk(dir, visit) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    visit(path, entry);
    if (entry.isDirectory()) walk(path, visit);
  }
}

const nestedPayloadFolders = () => {
  const found = [];
  walk(OUT, (path, entry) => {
    if (entry.isDirectory() && entry.name.startsWith("__next.")) found.push(path);
  });
  return found;
};

if (fix) {
  const all = nestedPayloadFolders();
  const roots = all.filter((p) => !all.some((q) => q !== p && p.startsWith(q + sep)));
  let moved = 0;
  for (const root of roots) {
    const parent = join(root, "..");
    const files = [];
    walk(root, (path, entry) => {
      if (entry.isFile()) files.push(path);
    });
    for (const file of files) {
      mkdirSync(parent, { recursive: true });
      renameSync(file, join(parent, relative(parent, file).split(sep).join(".")));
      moved++;
    }
    rmSync(root, { recursive: true, force: true });
  }
  console.log(moved ? `--fix: flattened ${moved} payload file(s) from ${roots.length} nested folder(s)` : "--fix: payload files are already flat, nothing to repair");
}

let files = 0;
let bytes = 0;
walk(OUT, (path, entry) => {
  if (entry.isFile()) {
    files++;
    bytes += statSync(path).size;
  }
});

const nested = nestedPayloadFolders();
const checks = [
  ["404.html exists", existsSync(join(OUT, "404.html"))],
  ["completion/index.html exists", existsSync(join(OUT, "completion", "index.html"))],
  ["robots.txt exists", existsSync(join(OUT, "robots.txt"))],
  ["sitemap.xml exists", existsSync(join(OUT, "sitemap.xml"))],
  [`no nested __next.* folders (found ${nested.length})`, nested.length === 0],
];

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
console.log(`INFO  ${files.toLocaleString("en-US")} files, ${(bytes / 1048576).toFixed(1)} MB in ${relative(process.cwd(), OUT) || "."}`);
if (nested.length && !fix) console.log("HINT  re-run with --fix to flatten the payload folders (Windows builds)");

process.exit(failed ? 1 : 0);
