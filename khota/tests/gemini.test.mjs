// Gemini integration via a mock CLI: success + every failure class, no silent fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { geminiProvider } from "../lib/providers/gemini.mjs";
import { CODES } from "../lib/providers/base.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FAKE = path.join(HERE, "fixtures", "fake-gemini.mjs");
chmodSync(FAKE, 0o755); // ensure the shebang script is executable

// The mock selects behavior via the model flag (-m <mode>).
const run = (mode, { timeoutMs = 5000, retries = 0 } = {}) =>
  geminiProvider.generate("RULE: fee is 2.5%", { cfg: { command: FAKE, model: mode, timeoutMs, retries }, promptOpts: {} });

test("detect finds the configured command path", async () => {
  const d = await geminiProvider.detect({ command: FAKE });
  assert.equal(d.installed, true);
  assert.equal(d.resolved, FAKE);
});

test("detect reports a missing command", async () => {
  const d = await geminiProvider.detect({ command: "definitely-not-a-real-cli-xyz" });
  assert.equal(d.installed, false);
});

test("success returns the simplified text (content preserved)", async () => {
  const out = await run("success");
  assert.match(out, /# Simplified/);
  assert.match(out, /fee is 2\.5%/);
});

test("quota is classified, not retried-forever, not swallowed", async () => {
  await assert.rejects(() => run("quota", { retries: 2 }), (e) => e.code === CODES.QUOTA);
});

test("auth failure is classified", async () => {
  await assert.rejects(() => run("auth"), (e) => e.code === CODES.NO_AUTH);
});

test("empty output is invalid-output", async () => {
  await assert.rejects(() => run("empty"), (e) => e.code === CODES.INVALID_OUTPUT);
});

test("generic failure is classified as failed", async () => {
  await assert.rejects(() => run("fail"), (e) => e.code === CODES.FAILED);
});

test("timeout kills the process and is classified", async () => {
  await assert.rejects(() => run("timeout", { timeoutMs: 300 }), (e) => e.code === CODES.TIMEOUT);
});

test("forwards GEMINI_API_KEY to the CLI (API-key auth path)", async () => {
  process.env.GEMINI_API_KEY = "test-key-123";
  try {
    const out = await run("env");
    assert.match(out, /GEMINI_API_KEY=present/);
  } finally {
    delete process.env.GEMINI_API_KEY;
  }
});

test("does NOT forward unrelated env to the CLI", async () => {
  process.env.SOME_SECRET_XYZ = "nope";
  try {
    // 'env' mode only reports GEMINI_API_KEY; absence here confirms the allowlist.
    const out = await run("env");
    assert.match(out, /GEMINI_API_KEY=absent/);
  } finally {
    delete process.env.SOME_SECRET_XYZ;
  }
});

test("missing CLI => not-installed", async () => {
  await assert.rejects(
    () => geminiProvider.generate("x", { cfg: { command: "definitely-not-a-real-cli-xyz", timeoutMs: 2000 } }),
    (e) => e.code === CODES.NOT_INSTALLED
  );
});
