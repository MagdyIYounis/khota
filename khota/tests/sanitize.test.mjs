// Sanitization: secret redaction, recursion guard, output-path refusal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { redact, assertSafeSource, isGenerated, generatedBanner, GENERATED_MARKER } from "../lib/sanitize.mjs";

test("redacts several secret shapes, keeps the key name", () => {
  const src = [
    "API_KEY=sk-ant-abcdef1234567890xyz",
    "aws = AKIAIOSFODNN7EXAMPLE",
    "token: ghp_0123456789abcdef0123456789abcdef0123",
    "Authorization: Bearer abcdefghij0123456789",
    "-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----",
  ].join("\n");
  const { text, count } = redact(src);
  assert.ok(count >= 5, `expected >=5 redactions, got ${count}`);
  assert.ok(!/sk-ant-abcdef/.test(text));
  assert.ok(!/AKIAIOSFODNN7EXAMPLE/.test(text));
  assert.ok(!/ghp_0123/.test(text));
  assert.ok(!/MIIabc/.test(text));
  assert.ok(/API_KEY=/.test(text), "key name should survive for context");
  assert.ok(text.includes("«redacted»"));
});

test("clean content is left untouched", () => {
  const src = "# Title\n\nThis service charges a 2.5% fee. `retryLimit` = 3.";
  assert.equal(redact(src).count, 0);
  assert.equal(redact(src).text, src);
});

test("recursion guard refuses generated content", () => {
  const banner = generatedBanner("gemini");
  assert.ok(isGenerated(banner.comment));
  assert.throws(() => assertSafeSource(`${banner.comment}\n# hi`), /recursion guard/);
});

test("recursion guard refuses inputs inside the output dir", () => {
  const docsDir = mkdtempSync(path.join(os.tmpdir(), "khota-docs-"));
  const inside = path.join(docsDir, "x.original.md");
  assert.throws(() => assertSafeSource("plain", { inputPath: inside, docsDir }), /inside the khota output dir/);
  assert.doesNotThrow(() => assertSafeSource("plain", { inputPath: "/some/other/place.md", docsDir }));
});

test("generated banner carries the marker and provider", () => {
  const b = generatedBanner("claude");
  assert.ok(b.comment.includes(GENERATED_MARKER));
  assert.ok(b.comment.includes("provider=claude"));
});
