// khota docs engine — HTML → PDF via a locally detected renderer. Zero dependencies.
//
// Prefers a Chromium-family browser in headless mode (print-to-pdf); falls back
// to wkhtmltopdf. If nothing is found, the caller keeps the HTML and tells the
// user how to enable PDF — PDF is never required for the engine to succeed.

import { execFile, execFileSync } from "node:child_process";
import { existsSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// macOS app bundles (no PATH entry) + PATH binaries, in preference order.
const CHROME_APPS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
];
const CHROME_BINS = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"];

function whichSync(name) {
  if (name.includes("/")) return existsSync(name) ? name : null;
  try {
    const finder = process.platform === "win32" ? "where" : "which";
    const out = execFileSync(finder, [name], { encoding: "utf8" });
    return out.split(/\r?\n/).find(Boolean) || null;
  } catch {
    return null;
  }
}

// Returns {kind, bin} or null. `configured` is cfg.pdf.renderer ("auto" or a path).
export function detectRenderer(configured = "auto") {
  if (configured && configured !== "auto") {
    const bin = whichSync(configured);
    if (bin) return { kind: /wkhtmltopdf/i.test(bin) ? "wkhtmltopdf" : "chrome", bin, source: "configured" };
    return null;
  }
  for (const app of CHROME_APPS) if (existsSync(app)) return { kind: "chrome", bin: app, source: "app" };
  for (const name of CHROME_BINS) {
    const bin = whichSync(name);
    if (bin) return { kind: "chrome", bin, source: "path" };
  }
  const wk = whichSync("wkhtmltopdf");
  if (wk) return { kind: "wkhtmltopdf", bin: wk, source: "path" };
  return null;
}

function run(bin, args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

// Render an HTML string to `outPath`. Returns {ok, renderer} or throws with a
// reason the caller surfaces. `renderer` may be passed in (from detectRenderer).
export async function renderPdfFromHtml(html, outPath, { cfg = {}, renderer } = {}) {
  const r = renderer || detectRenderer(cfg?.pdf?.renderer);
  if (!r) {
    const e = new Error("no PDF renderer found (looked for Chrome/Chromium/Edge/Brave and wkhtmltopdf)");
    e.code = "NO_RENDERER";
    throw e;
  }
  const tmp = mkdtempSync(path.join(os.tmpdir(), "khota-pdf-"));
  const htmlPath = path.join(tmp, "doc.html");
  writeFileSync(htmlPath, html, "utf8");
  try {
    if (r.kind === "chrome") {
      await run(r.bin, [
        "--headless",
        "--disable-gpu",
        "--no-pdf-header-footer",
        `--print-to-pdf=${outPath}`,
        pathToFileUrl(htmlPath),
      ]);
    } else {
      await run(r.bin, ["--enable-local-file-access", "--quiet", htmlPath, outPath]);
    }
    if (!existsSync(outPath)) throw new Error(`${r.kind}: no output produced`);
    return { ok: true, renderer: r };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function pathToFileUrl(p) {
  const abs = path.resolve(p).replace(/\\/g, "/");
  return "file://" + (abs.startsWith("/") ? abs : "/" + abs);
}
