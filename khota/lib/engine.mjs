// khota docs engine — orchestration. Zero dependencies.
//
// Pipeline (Claude stays the analyst/validator; the provider only simplifies):
//   prepare()  save the ORIGINAL untouched + a sanitized copy; guard recursion
//   generate() Gemini only — produce simplified Markdown via subprocess
//              (Claude provider is manual: Claude writes the simplified md itself)
//   render()   emit the requested formats, each stamped with its provider
//
// Between generate and render, the `docs` skill has Claude validate the simplified
// content against the original and fix any dropped requirement.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { resolve as resolveConfig, ensureDocsDir, DOCS_DIR } from "./config.mjs";
import { redact, assertSafeSource, generatedBanner, isGenerated } from "./sanitize.mjs";
import { getProvider, CODES, ProviderError } from "./providers/index.mjs";
import { renderHtml } from "./render/html.mjs";
import { renderPdfFromHtml, detectRenderer } from "./render/pdf.mjs";

export function slugify(s) {
  return (
    String(s || "document")
      .replace(/\.[a-z0-9]+$/i, "")
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 60) || "document"
  );
}

export function deriveTitle(md, fallback) {
  const m = String(md).match(/^\s*#\s+(.+?)\s*$/m);
  return (m && m[1].trim()) || fallback || "Document";
}

function readInput({ inputPath, content }) {
  if (content != null) return String(content);
  if (inputPath) return readFileSync(path.resolve(inputPath), "utf8");
  throw new Error("engine: provide inputPath or content");
}

// STEP 1 — save the original, sanitize, guard against recursion.
export function prepare({ inputPath, content, name, cfg = resolveConfig() } = {}) {
  const raw = readInput({ inputPath, content });
  const dir = ensureDocsDir();
  assertSafeSource(raw, { inputPath, docsDir: dir });

  const docName = slugify(name || (inputPath && path.basename(inputPath)) || deriveTitle(raw));
  const originalPath = path.join(dir, `${docName}.original.md`);
  const sanitizedPath = path.join(dir, `${docName}.sanitized.md`);

  // Never clobber an existing original with different content silently.
  if (existsSync(originalPath) && readFileSync(originalPath, "utf8") !== raw) {
    writeFileSync(path.join(dir, `${docName}.original.prev.md`), readFileSync(originalPath, "utf8"), "utf8");
  }
  writeFileSync(originalPath, raw, "utf8");

  const { text: clean, count, kinds } = redact(raw);
  writeFileSync(sanitizedPath, clean, "utf8");

  return {
    name: docName,
    provider: cfg.provider,
    originalPath,
    sanitizedPath,
    redactions: { count, kinds },
    recursionOk: true,
  };
}

// STEP 2 — Gemini generation (subprocess). Claude provider is manual.
// Returns {provider, outPath, text} on success, or {fallback:true,...} only when
// the user EXPLICITLY configured a fallback. Never silently substitutes.
export async function generate({ inputPath, content, name, cfg = resolveConfig() } = {}) {
  const provider = cfg.provider;
  if (provider === "claude") {
    throw new ProviderError(
      CODES.MANUAL,
      "provider is 'claude': Claude writes the simplified Markdown itself. Skip generate; run render on the content Claude produced.",
      { provider: "claude" }
    );
  }
  const src = readInput({ inputPath, content });
  const docName = slugify(name || (inputPath && path.basename(inputPath)) || deriveTitle(src));
  const outPath = path.join(ensureDocsDir(), `${docName}.simplified.md`);
  const promptOpts = { style: cfg.style, language: cfg.language };

  try {
    const text = await getProvider(provider).generate(src, { cfg: cfg[provider] || {}, promptOpts });
    writeFileSync(outPath, text, "utf8");
    return { provider, outPath, text, name: docName };
  } catch (e) {
    const fb = cfg.fallback;
    if (fb && fb !== "none" && fb !== provider) {
      // Explicit, announced fallback — not silent. Caller must report it.
      return { fallback: true, from: provider, to: fb, error: e, name: docName, reason: e.code || "failed" };
    }
    throw e; // fail loudly
  }
}

// STEP 3 — render final formats. `simplified` is the (Claude-validated) markdown
// text or a path to it. Each output carries provider attribution + the marker.
export async function render({
  simplifiedPath,
  simplifiedText,
  originalPath,
  name,
  provider,
  imagesBaseDir,
  cfg = resolveConfig(),
} = {}) {
  const md = simplifiedText != null ? String(simplifiedText) : readFileSync(path.resolve(simplifiedPath), "utf8");
  const prov = provider || cfg.provider;
  const docName = slugify(name || (simplifiedPath && path.basename(simplifiedPath)) || deriveTitle(md));
  const dir = ensureDocsDir();
  const formats = cfg.formats;
  const lang = cfg.language;
  const title = deriveTitle(md, docName);
  const outputs = [];
  const notes = [];

  const banner = generatedBanner(prov, { lang: lang === "ar" ? "ar" : "en" });

  // Refuse to overwrite the original source.
  const guard = (p) => {
    if (originalPath && path.resolve(p) === path.resolve(originalPath)) {
      throw new Error(`refusing to overwrite the original source (${originalPath})`);
    }
    return p;
  };

  if (formats.includes("md")) {
    const p = guard(path.join(dir, `${docName}.doc.md`));
    const stamped = isGenerated(md) ? md : `${banner.comment}\n\n> ${banner.line}\n\n${md.trim()}\n`;
    writeFileSync(p, stamped, "utf8");
    outputs.push({ format: "md", path: p });
  }

  let html = null;
  if (formats.includes("html") || formats.includes("pdf")) {
    const imgBase = imagesBaseDir || (originalPath ? path.dirname(path.resolve(originalPath)) : dir);
    html = await renderHtml({ markdown: md, title, provider: prov, language: lang, imagesBaseDir: imgBase, cfg });
  }
  if (formats.includes("html")) {
    const p = guard(path.join(dir, `${docName}.doc.html`));
    writeFileSync(p, html, "utf8");
    outputs.push({ format: "html", path: p });
  }
  if (formats.includes("pdf")) {
    const p = guard(path.join(dir, `${docName}.doc.pdf`));
    try {
      await renderPdfFromHtml(html, p, { cfg });
      outputs.push({ format: "pdf", path: p });
    } catch (e) {
      // PDF is best-effort: keep going, make sure HTML exists, and tell the user.
      if (!formats.includes("html")) {
        const hp = guard(path.join(dir, `${docName}.doc.html`));
        writeFileSync(hp, html, "utf8");
        outputs.push({ format: "html", path: hp });
      }
      notes.push(
        e.code === "NO_RENDERER"
          ? "PDF skipped: no local PDF renderer found. Install Google Chrome/Chromium or wkhtmltopdf, then re-run. HTML was produced instead."
          : `PDF skipped: ${e.message}. HTML was produced instead.`
      );
    }
  }

  return { name: docName, provider: prov, title, outputs, notes };
}

// Convenience for the Claude path and for tests: prepare + (optional) validate
// signal + render in one call, given the already-simplified markdown.
export async function renderFromSimplified({ inputPath, content, simplifiedText, name, cfg = resolveConfig() } = {}) {
  const prep = prepare({ inputPath, content, name, cfg });
  const out = await render({
    simplifiedText,
    originalPath: prep.originalPath,
    name: prep.name,
    provider: cfg.provider,
    cfg,
  });
  return { ...out, originalPath: prep.originalPath, redactions: prep.redactions };
}

export { detectRenderer, DOCS_DIR };
