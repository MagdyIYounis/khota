// khota docs engine — Mermaid diagrams → inline SVG, rendered server-side.
// Zero dependencies at runtime.
//
// We already detect a headless Chrome for PDF; reuse it to turn ```mermaid
// sources into static inline SVG, so the output stays self-contained and runs NO
// script. The Mermaid library is loaded from a vendored file if present
// (ui/vendor/mermaid.min.js, offline), otherwise from a CDN at build time.
// If no Chrome, no Mermaid, or anything fails, each diagram returns null and the
// caller keeps the diagram's source as a code block (graceful degradation).

import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";
import { detectRenderer } from "./pdf.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VENDOR = path.join(HERE, "..", "..", "ui", "vendor", "mermaid.min.js");
const CDN = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";

// A Chromium-family renderer is required (wkhtmltopdf can't run Mermaid's JS).
export function mermaidRenderer(cfg = {}) {
  const r = detectRenderer(cfg?.pdf?.renderer);
  return r && r.kind === "chrome" ? r : null;
}

function pathToFileUrl(p) {
  const abs = path.resolve(p).replace(/\\/g, "/");
  return "file://" + (abs.startsWith("/") ? abs : "/" + abs);
}

function run(bin, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => {
      if (err && !stdout) return reject(err);
      resolve(String(stdout || ""));
    });
  });
}

// Render an array of Mermaid sources. Returns an array the same length, each item
// an SVG string or null (render it as a code block instead).
export async function renderMermaid(sources, { cfg = {}, timeoutMs = 20000 } = {}) {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const chrome = mermaidRenderer(cfg);
  if (!chrome) return sources.map(() => null);

  const scriptTag = existsSync(VENDOR)
    ? `<script>${readFileSync(VENDOR, "utf8")}</script>`
    : `<script src="${CDN}"></script>`;
  const defs = JSON.stringify(sources);
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8">${scriptTag}</head>
<body><div id="out"></div>
<script>
(async () => {
  try {
    const defs = ${defs};
    if (!window.mermaid) { document.body.setAttribute('data-err','no-mermaid'); return; }
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });
    const out = document.getElementById('out');
    for (let i = 0; i < defs.length; i++) {
      try { const { svg } = await mermaid.render('kd' + i, defs[i]); out.insertAdjacentHTML('beforeend', '<!--KDSTART' + i + '-->' + svg + '<!--KDEND' + i + '-->'); }
      catch (e) { out.insertAdjacentHTML('beforeend', '<!--KDSTART' + i + '--><!--KDEND' + i + '-->'); }
    }
    document.body.setAttribute('data-done', '1');
  } catch (e) { document.body.setAttribute('data-err', String((e && e.message) || e)); }
})();
</script></body></html>`;

  const tmp = mkdtempSync(path.join(os.tmpdir(), "khota-mmd-"));
  const htmlPath = path.join(tmp, "m.html");
  writeFileSync(htmlPath, page, "utf8");
  try {
    const dom = await run(
      chrome.bin,
      ["--headless", "--disable-gpu", `--virtual-time-budget=${timeoutMs}`, "--run-all-compositor-stages-before-draw", "--dump-dom", pathToFileUrl(htmlPath)],
      timeoutMs + 15000
    );
    return sources.map((_, i) => {
      const m = dom.match(new RegExp("<!--KDSTART" + i + "-->([\\s\\S]*?)<!--KDEND" + i + "-->"));
      const svg = m && m[1].trim();
      return svg && /<svg[\s\S]*<\/svg>/i.test(svg) ? svg : null;
    });
  } catch {
    return sources.map(() => null);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
