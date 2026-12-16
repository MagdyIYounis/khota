// Antigravity (agy) provider via a mock CLI: content travels in the prompt (not
// stdin), success + failure classes, no silent fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { antigravityProvider } from "../lib/providers/antigravity.mjs";
import { CODES } from "../lib/providers/base.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FAKE = path.join(HERE, "fixtures", "fake-agy.mjs");
chmodSync(FAKE, 0o755);

const run = (mode, { timeoutMs = 5000, retries = 0 } = {}) =>
  antigravityProvider.generate("RULE: fee is 2.5% and max is 10000", {
    cfg: { command: FAKE, model: mode, timeoutMs, retries },
    promptOpts: { style: "simplified", language: "en" },
  });

test("detect finds the configured agy command", async () => {
  const d = await antigravityProvider.detect({ command: FAKE });
  assert.equal(d.provider, "antigravity");
  assert.equal(d.installed, true);
  assert.equal(d.resolved, FAKE);
});

test("success: content is delivered via the prompt and preserved", async () => {
  const out = await run("success");
  assert.match(out, /# Simplified/);
  assert.match(out, /fee is 2\.5% and max is 10000/); // proves content reached agy in -p
});

test("auth / quota / empty / fail / timeout are classified", async () => {
  await assert.rejects(() => run("auth"), (e) => e.code === CODES.NO_AUTH);
  await assert.rejects(() => run("quota", { retries: 2 }), (e) => e.code === CODES.QUOTA);
  await assert.rejects(() => run("empty"), (e) => e.code === CODES.INVALID_OUTPUT);
  await assert.rejects(() => run("fail"), (e) => e.code === CODES.FAILED);
  await assert.rejects(() => run("timeout", { timeoutMs: 300 }), (e) => e.code === CODES.TIMEOUT);
});

test("missing agy => not-installed", async () => {
  await assert.rejects(
    () => antigravityProvider.generate("x", { cfg: { command: "definitely-not-a-real-cli-xyz", timeoutMs: 2000 } }),
    (e) => e.code === CODES.NOT_INSTALLED
  );
});
