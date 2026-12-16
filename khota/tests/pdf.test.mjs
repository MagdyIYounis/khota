// PDF: renderer detection + graceful absence (never crashes the engine).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { detectRenderer, renderPdfFromHtml } from "../lib/render/pdf.mjs";

test("a configured but missing renderer resolves to null", () => {
  assert.equal(detectRenderer("/no/such/renderer/binary"), null);
});

test("auto detection returns null or a {kind,bin} object, never throws", () => {
  const r = detectRenderer("auto");
  if (r !== null) {
    assert.ok(["chrome", "wkhtmltopdf"].includes(r.kind));
    assert.ok(typeof r.bin === "string" && r.bin.length);
  }
});

test("no renderer => NO_RENDERER error (caller keeps HTML)", async () => {
  await assert.rejects(
    () => renderPdfFromHtml("<html><body>x</body></html>", path.join(os.tmpdir(), "x.pdf"), { cfg: { pdf: { renderer: "/no/such/bin" } } }),
    (e) => e.code === "NO_RENDERER"
  );
});

test("if a real renderer exists, it produces a PDF", async (t) => {
  const r = detectRenderer("auto");
  if (!r) return t.skip("no local PDF renderer");
  const out = path.join(mkdtempSync(path.join(os.tmpdir(), "khota-pdftest-")), "doc.pdf");
  const res = await renderPdfFromHtml("<!DOCTYPE html><html><body><h1>Hi</h1></body></html>", out, { renderer: r });
  assert.equal(res.ok, true);
  assert.ok(existsSync(out));
});
