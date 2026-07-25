import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import worker from "../dist/server/index.js";

const clientRoot = resolve("dist/client");
const contentTypes = new Map([
  [".css", "text/css"],
  [".html", "text/html"],
  [".js", "text/javascript"],
  [".json", "application/json"],
]);

const assets = {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/") return new Response("Not found", { status: 404 });
    const relativePath = decodeURIComponent(pathname).replace(/^\/+/, "");
    if (relativePath.includes("..")) return new Response("Forbidden", { status: 403 });
    try {
      const body = await readFile(resolve(clientRoot, relativePath));
      return new Response(request.method === "HEAD" ? null : body, {
        headers: { "content-type": contentTypes.get(extname(relativePath)) ?? "application/octet-stream" },
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  },
};

const rootResponse = await worker.fetch(new Request("https://example.test/"), { ASSETS: assets });
if (rootResponse.status !== 200 || !(await rootResponse.text()).includes('<div id="root"></div>')) {
  throw new Error(`Root route failed Sites asset smoke test: HTTP ${rootResponse.status}`);
}

const html = await readFile(resolve(clientRoot, "index.html"), "utf8");
const assetPath = html.match(/(?:src|href)="\.?([^"]+\.(?:js|css))"/)?.[1];
if (!assetPath) throw new Error("No JavaScript or CSS asset found in built index.html.");
const assetResponse = await worker.fetch(new Request(`https://example.test${assetPath}`), { ASSETS: assets });
if (assetResponse.status !== 200) {
  throw new Error(`Built asset failed Sites asset smoke test: HTTP ${assetResponse.status}`);
}

console.log(`Sites smoke passed: / → ${rootResponse.status}, ${assetPath} → ${assetResponse.status}`);
