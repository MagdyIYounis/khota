// Provider selection: registry, claude is manual, unknown throws (no silent sub).
import { test } from "node:test";
import assert from "node:assert/strict";
import { getProvider, listProviders, CODES, ProviderError } from "../lib/providers/index.mjs";
import { buildPrompt } from "../lib/providers/base.mjs";

test("registry lists claude, gemini and antigravity", () => {
  assert.deepEqual(listProviders().sort(), ["antigravity", "claude", "gemini"]);
});

test("unknown provider throws rather than falling back", () => {
  assert.throws(() => getProvider("openai"), (e) => e instanceof ProviderError && /unknown provider/.test(e.message));
});

test("claude provider is manual (detect ok, generate signals MANUAL)", async () => {
  const p = getProvider("claude");
  const d = await p.detect();
  assert.equal(d.installed, true);
  assert.equal(d.manual, true);
  await assert.rejects(() => p.generate("x"), (e) => e.code === CODES.MANUAL);
});

test("prompt pins separation of concerns", () => {
  const prompt = buildPrompt({ style: "simplified", language: "ar" });
  assert.match(prompt, /Do NOT make architectural/i);
  assert.match(prompt, /Preserve EVERY business rule/i);
  assert.match(prompt, /Arabic/);
});
