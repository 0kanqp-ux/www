// Kleiner statischer Server für die Salzkrümel-Website.
// Start: bun salzkruemel/server.ts  (oder: bun run site)
import { join } from "node:path";

const PORT = Number(process.env.PORT) || 5188;
const HOST = "127.0.0.1";
const ROOT = import.meta.dir;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

Bun.serve({
  port: PORT,
  hostname: HOST,
  async fetch(req) {
    const url = new URL(req.url);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    // Kein Ausbruch aus dem Ordner erlauben.
    const path = join(ROOT, pathname);
    if (!path.startsWith(ROOT)) return new Response("Not found", { status: 404 });
    const file = Bun.file(path);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    const ext = pathname.slice(pathname.lastIndexOf(".")).toLowerCase();
    return new Response(file, {
      headers: {
        "content-type": MIME[ext] ?? file.type ?? "application/octet-stream",
        "cache-control": "no-store",
      },
    });
  },
});

console.log(`Salzkrümel-Website läuft auf http://${HOST}:${PORT}`);
