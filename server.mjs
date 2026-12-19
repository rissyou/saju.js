// 로컬 개발 서버: npm run dev → http://localhost:3000
// 정적 파일과 /api/reading 을 Vercel과 같은 방식으로 띄웁니다. .env 파일의 ANTHROPIC_API_KEY 를 읽습니다.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));
const { default: handler } = await import("./api/reading.mjs");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".css": "text/css; charset=utf-8" };
const PUBLIC = new Set(["/index.html", "/saju.js", "/prompt.js", "/favicon.svg"]);
const PORT = Number(process.env.PORT || 3000);

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/reading") {
    let raw = "";
    for await (const c of req) { raw += c; if (raw.length > 4096) { res.writeHead(413).end(); return; } }
    try { req.body = raw ? JSON.parse(raw) : null; } catch { req.body = null; }
    res.status = code => { res.statusCode = code; return res; };
    res.json = obj => { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); };
    return handler(req, res);
  }
  const path = url.pathname === "/" ? "/index.html" : normalize(url.pathname).replace(/\\/g, "/");
  if (!PUBLIC.has(path)) { res.writeHead(404).end("Not found"); return; }
  res.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream" });
  res.end(await readFile(join(root, path)));
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
