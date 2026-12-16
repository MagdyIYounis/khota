// Config: defaults, persistence, env-override precedence, backward compat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// Isolate the config tree before importing the module (CONFIG_DIR is read once).
process.env.KHOTA_HOME = path.join(mkdtempSync(path.join(os.tmpdir(), "khota-cfg-")), "home");
for (const k of Object.keys(process.env)) if (k.startsWith("KHOTA_DOCS_")) delete process.env[k];

const CFG = await import("../lib/config.mjs");

test("defaults keep Claude + auto-generation off (backward compatible)", () => {
  const c = CFG.resolve({});
  assert.equal(c.provider, "claude");
  assert.equal(c.autoGenerate, false);
  assert.equal(c.validate, true);
  assert.deepEqual(c.formats, ["md", "html"]);
  assert.equal(c.fallback, "none");
});

test("persistence round-trips via set/save/load", () => {
  const next = CFG.setKey(CFG.loadFile(), "gemini.model", "gemini-2.5-pro");
  CFG.save(next);
  const reread = CFG.loadFile();
  assert.equal(CFG.getKey(reread, "gemini.model"), "gemini-2.5-pro");
});

test("setKey coerces types to match defaults", () => {
  const c1 = CFG.setKey(CFG.DEFAULTS, "autoGenerate", "true");
  assert.equal(c1.autoGenerate, true);
  const c2 = CFG.setKey(CFG.DEFAULTS, "formats", "md,pdf,html");
  assert.deepEqual(c2.formats, ["md", "pdf", "html"]);
  const c3 = CFG.setKey(CFG.DEFAULTS, "gemini.timeoutMs", "5000");
  assert.equal(c3.gemini.timeoutMs, 5000);
});

test("env overrides win over file and defaults", () => {
  const c = CFG.resolve({
    KHOTA_DOCS_PROVIDER: "gemini",
    KHOTA_DOCS_LANG: "ar",
    KHOTA_DOCS_FORMATS: "pdf",
    KHOTA_DOCS_AUTO: "1",
    KHOTA_DOCS_MODEL: "gemini-x",
  });
  assert.equal(c.provider, "gemini");
  assert.equal(c.language, "ar");
  assert.deepEqual(c.formats, ["pdf"]);
  assert.equal(c.autoGenerate, true);
  assert.equal(c.gemini.model, "gemini-x");
});

test("normalize rejects bad enum values back to defaults", () => {
  const c = CFG.normalize({ provider: "bogus", language: "xx", formats: ["nope"], fallback: "weird" });
  assert.equal(c.provider, "claude");
  assert.equal(c.language, "auto");
  assert.deepEqual(c.formats, ["md", "html"]);
  assert.equal(c.fallback, "none");
});
