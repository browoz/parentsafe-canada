import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIST_DIR = path.resolve(import.meta.dirname, "dist");
const NOT_FOUND_FILE = path.join(DIST_DIR, "404.html");
const PORT = Number(process.env.PORT || 8080);
const HOST = "0.0.0.0";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const COMPRESSIBLE = new Set([
  ".html",
  ".js",
  ".mjs",
  ".css",
  ".json",
  ".xml",
  ".svg",
  ".txt",
]);

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self';",
};

const REDIRECTS = new Map([
  ["/index.html", "/"],
  ["/pa", "/pa/"],
  ["/pa/index.html", "/pa/"],
  ["/hi", "/hi/"],
  ["/hi/index.html", "/hi/"],
]);

function sendBuffer(req, res, statusCode, ext, data, cacheControl, extraHeaders = {}) {
  const headers = {
    ...SECURITY_HEADERS,
    ...extraHeaders,
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": cacheControl,
  };

  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  if (COMPRESSIBLE.has(ext) && /\bgzip\b/i.test(acceptEncoding)) {
    const zipped = zlib.gzipSync(data);
    headers["Content-Encoding"] = "gzip";
    headers["Vary"] = "Accept-Encoding";
    headers["Content-Length"] = String(zipped.length);
    res.writeHead(statusCode, headers);
    res.end(req.method === "HEAD" ? undefined : zipped);
    return;
  }

  headers["Content-Length"] = String(data.length);
  res.writeHead(statusCode, headers);
  res.end(req.method === "HEAD" ? undefined : data);
}

function send404(req, res) {
  fs.readFile(NOT_FOUND_FILE, (err, data) => {
    const extra = { "X-Robots-Tag": "noindex, nofollow" };
    if (err) {
      sendBuffer(req, res, 404, ".txt", Buffer.from("404 Not Found\n"), "no-cache", extra);
      return;
    }
    sendBuffer(req, res, 404, ".html", data, "no-cache", extra);
  });
}

function sendFile(req, res, filePath, reqPath) {
  const ext = path.extname(filePath).toLowerCase();
  const cacheControl = reqPath.startsWith("/assets/")
    ? "public, max-age=31536000, immutable"
    : "no-cache";

  fs.readFile(filePath, (err, data) => {
    if (err) {
      send404(req, res);
      return;
    }
    sendBuffer(req, res, 200, ext, data, cacheControl);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...SECURITY_HEADERS, Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }

  let pathname = "/";
  try {
    pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  // Canonical redirects for duplicate index.html paths and missing trailing slashes
  const target = REDIRECTS.get(pathname);
  if (target) {
    res.writeHead(301, {
      ...SECURITY_HEADERS,
      Location: target,
      "Cache-Control": "public, max-age=3600",
    });
    res.end();
    return;
  }

  if (pathname === "/") {
    sendFile(req, res, path.join(DIST_DIR, "index.html"), pathname);
    return;
  }

  if (pathname === "/404.html") {
    send404(req, res);
    return;
  }

  const normalized = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const candidate = path.resolve(DIST_DIR, "." + path.sep + normalized);

  if (!candidate.startsWith(DIST_DIR + path.sep)) {
    res.writeHead(403, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(candidate, (err, stat) => {
    if (!err && stat.isFile()) {
      sendFile(req, res, candidate, pathname);
      return;
    }
    if (!err && stat.isDirectory()) {
      if (!pathname.endsWith("/")) {
        res.writeHead(301, {
          ...SECURITY_HEADERS,
          Location: `${pathname}/`,
          "Cache-Control": "public, max-age=3600",
        });
        res.end();
        return;
      }
      const idx = path.join(candidate, "index.html");
      if (fs.existsSync(idx)) {
        sendFile(req, res, idx, pathname);
        return;
      }
    }
    send404(req, res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`ParentSafe Canada static server listening on http://${HOST}:${PORT}`);
});
