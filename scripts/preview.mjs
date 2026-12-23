// Serves the static export in out/ for a local look at the production build: `npm run build`, then `npm run preview`.
// Pages live at <route>/index.html, unknown addresses get 404.html with a 404 status, and nothing outside out/ is served.
// PORT sets the port (default 4173).
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = resolve(join(dirname(fileURLToPath(import.meta.url)), "..", "out"));
const PORT = Number(process.env.PORT) || 4173;

if (!existsSync(OUT)) {
  console.error('preview: out/ does not exist. Run "npm run build" first.');
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
};

createServer((req, res) => {
  let path;
  try {
    path = normalize(join(OUT, decodeURIComponent((req.url ?? "/").split("?")[0])));
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (!path.startsWith(OUT)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(path) && statSync(path).isDirectory()) {
    if (!(req.url ?? "").split("?")[0].endsWith("/")) {
      res.writeHead(308, { Location: `${req.url}/` }).end();
      return;
    }
    path = join(path, "index.html");
  }
  let status = 200;
  if (!existsSync(path) || !statSync(path).isFile()) {
    path = join(OUT, "404.html");
    status = 404;
  }
  res.writeHead(status, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
}).listen(PORT, () => console.log(`preview: http://localhost:${PORT}/  (serving out/)`));
