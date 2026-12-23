// Builds the downloadable source package at build time, with no server involved:
//   public/source/databricks-by-design-source-v<version>.zip   the project, ready to extract, install and push
//   public/source/manifest.json                                 what the Settings dialog shows next to the button
// Next.js copies public/ into the exported site, so the ZIP is built from the same checkout as the site it is served with.
//
// It walks the project (it does not need git), skips what source-package.config.mjs excludes, writes text files with LF
// line endings, and produces the same bytes for the same input.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";
import { EXCLUDED_DIRS_ANYWHERE, EXCLUDED_FILES, EXCLUDED_ROOT_DIRS, PACKAGE_NAME, REQUIRED_FILES, SOURCE_DIR } from "./source-package.config.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "public", SOURCE_DIR);

// ZIP stores a date and time per file; a fixed one keeps the package reproducible.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

function listFiles() {
  const files = [];
  (function walk(dir, rel) {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const e of entries) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) {
        if (EXCLUDED_DIRS_ANYWHERE.some((re) => re.test(e.name)) || EXCLUDED_ROOT_DIRS.includes(path)) continue;
        walk(join(dir, e.name), path);
      } else if (e.isFile()) {
        if (EXCLUDED_FILES.some((re) => re.test(e.name))) continue;
        files.push(path);
      }
    }
  })(ROOT, "");
  return files;
}

const isText = (buffer) => !buffer.includes(0);

function zipOf(entries) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const { path, data } of entries) {
    const name = Buffer.from(path, "utf8");
    const crc = crc32(data) >>> 0;
    const deflated = deflateRawSync(data, { level: 9 });
    const packed = deflated.length < data.length ? deflated : data;
    const method = packed === deflated ? 8 : 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // names are UTF-8
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, packed);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE((3 << 8) | 20, 4); // made on Unix, so the mode below applies
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(method, 10);
    entry.writeUInt16LE(DOS_TIME, 12);
    entry.writeUInt16LE(DOS_DATE, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    offset += local.length + name.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/** The commit being built, and whether the files differ from it (only a local build can; a host builds a clean checkout). */
function commitId() {
  const fromHost = process.env.VERCEL_GIT_COMMIT_SHA?.trim();
  if (fromHost && /^[0-9a-f]{40}$/i.test(fromHost)) return { commit: fromHost.toLowerCase(), modified: false };
  const git = (...args) => execFileSync("git", args, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], encoding: "utf8" }).trim();
  try {
    const commit = git("rev-parse", "HEAD");
    if (!/^[0-9a-f]{40}$/.test(commit)) return { commit: null, modified: false };
    return { commit, modified: git("status", "--porcelain").length > 0 };
  } catch {
    return { commit: null, modified: false };
  }
}

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const curriculum = join(ROOT, "src", "content", "generated", "curriculum.ts");
const courseVersion = (existsSync(curriculum) && readFileSync(curriculum, "utf8").match(/"version":\s*"([^"]+)"/)?.[1]) || "unknown";

const paths = listFiles();
const missing = REQUIRED_FILES.filter((p) => !paths.includes(p));
if (missing.length) {
  console.error(`source package: required files are missing: ${missing.join(", ")}`);
  process.exit(1);
}

const entries = paths.map((path) => {
  const raw = readFileSync(join(ROOT, path));
  return { path, data: isText(raw) ? Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8") : raw };
});

const { commit, modified } = commitId();
const zip = zipOf(entries);
const fileName = `${PACKAGE_NAME}-source-v${pkg.version}.zip`;
rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, fileName), zip);
writeFileSync(
  join(OUT_DIR, "manifest.json"),
  JSON.stringify({ zip: fileName, version: pkg.version, courseVersion, commit, modified, files: entries.length, bytes: zip.length, sha256: createHash("sha256").update(zip).digest("hex") }, null, 2) + "\n",
);
console.log(`source package: ${entries.length} files, ${(zip.length / 1048576).toFixed(2)} MB -> public/${SOURCE_DIR}/${fileName}`);
