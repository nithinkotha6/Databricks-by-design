// Checks the static export in out/ before it is served or uploaded (it runs after every build).
//   node scripts/verify-export.mjs [out-dir]          checks only; exits 1 on a failed check
//   node scripts/verify-export.mjs [out-dir] --fix    first flattens nested __next.* folders, then checks
//
// Next.js 16.5 on Windows writes some segment payloads into nested folders (`__next.track/$d$trackId/__PAGE__.txt`)
// instead of flat names (`__next.track.$d$trackId.__PAGE__.txt`), so the browser's background requests for them 404.
// Navigation still works. Linux builds, such as Vercel's, are expected to produce flat names already, in which case
// --fix does nothing; it is part of `npm run build` so the output is right on every platform.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { REQUIRED_FILES, SOURCE_DIR } from "./source-package.config.mjs";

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

/** Names in a ZIP's central directory (the packages we write carry no ZIP64 records and no comment). */
function zipNames(buffer) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) return null;
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(at) !== 0x02014b50) return null;
    const nameLength = buffer.readUInt16LE(at + 28);
    const skip = nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
    names.push(buffer.toString("utf8", at + 46, at + 46 + nameLength));
    at += 46 + skip;
  }
  return names;
}

function sourcePackage() {
  const dir = join(OUT, SOURCE_DIR);
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) return [["source package: manifest.json exists", false]];
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    return [["source package: manifest.json is valid JSON", false]];
  }
  const zipPath = join(dir, String(manifest.zip));
  if (!/^[\w.-]+\.zip$/.test(String(manifest.zip)) || !existsSync(zipPath)) return [["source package: the ZIP named in the manifest exists", false]];
  const zip = readFileSync(zipPath);
  const names = zipNames(zip);
  return [
    ["source package: SHA-256 matches the manifest", createHash("sha256").update(zip).digest("hex") === manifest.sha256],
    [`source package: ${manifest.files} files in the manifest, ${names?.length ?? "unreadable"} in the ZIP`, !!names && names.length === manifest.files],
    ["source package: required project files are inside", !!names && REQUIRED_FILES.every((f) => names.includes(f))],
    ["source package: no build output, version-control data or secrets inside", !!names && !names.some((n) => /(^|\/)(node_modules|\.next|out|\.git)\//.test(n) || /(^|\/)\.env/.test(n))],
  ];
}

const nested = nestedPayloadFolders();
const checks = [
  ["404.html exists", existsSync(join(OUT, "404.html"))],
  ["completion/index.html exists", existsSync(join(OUT, "completion", "index.html"))],
  ["robots.txt exists", existsSync(join(OUT, "robots.txt"))],
  ["sitemap.xml exists", existsSync(join(OUT, "sitemap.xml"))],
  [`no nested __next.* folders (found ${nested.length})`, nested.length === 0],
  ...sourcePackage(),
];

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
console.log(`INFO  ${files.toLocaleString("en-US")} files, ${(bytes / 1048576).toFixed(1)} MB in ${relative(process.cwd(), OUT) || "."}`);
if (nested.length && !fix) console.log("HINT  re-run with --fix to flatten the payload folders (Windows builds)");

process.exit(failed ? 1 : 0);
