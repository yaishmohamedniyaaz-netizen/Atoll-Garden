import { execFileSync } from "node:child_process";
import { createServer } from "node:http";

export const APPROVED_TAG = process.env.ATOLL_BASE_REF || "plants-painted-v1";

// Serve the tagged files directly from Git, without checking out another tree.
export async function serveApprovedBoard(root, ref = APPROVED_TAG) {
  const types = {
    html: "text/html",
    js: "text/javascript",
    css: "text/css",
    webmanifest: "application/manifest+json",
    png: "image/png",
    webp: "image/webp",
    svg: "image/svg+xml",
    ttf: "font/ttf"
  };
  const files = new Map();
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname.slice(1)) || "index.html";
    try {
      if (!files.has(path)) {
        files.set(path, execFileSync("git", ["show", ref + ":" + path], {
          cwd: root, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"]
        }));
      }
      res.writeHead(200, { "Content-Type": types[path.split(".").pop()] || "application/octet-stream" });
      res.end(files.get(path));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return { url: "http://127.0.0.1:" + server.address().port + "/", close: () => server.close() };
}
