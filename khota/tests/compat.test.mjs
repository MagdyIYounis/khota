// Backward compatibility: the original plan/review helpers still behave the same,
// and importing the CLI has no side effects (it must not start a server or dispatch).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "khota.mjs");
const K = await import("../bin/khota.mjs"); // must not run main()

test("CLI module exports the existing helpers", () => {
  for (const name of ["resolvePlan", "composePlanFeedback", "composeReviewFeedback", "collectDiff", "textFor", "main"]) {
    assert.equal(typeof K[name], "function", `missing export: ${name}`);
  }
});

test("resolvePlan returns an inline plan unchanged", () => {
  assert.equal(K.resolvePlan({ plan: "# Plan\n- step" }), "# Plan\n- step");
});

test("plan feedback composition is unchanged (ar default + en)", () => {
  const ar = K.composePlanFeedback({ annotations: [{ type: "comment", quote: "خطوة", comment: "عدّلها" }], feedback: "ملاحظة" });
  assert.match(ar, /ملاحظات المستخدم على الخطة/);
  assert.match(ar, /عدّلها/);
  const en = K.composePlanFeedback({ lang: "en", annotations: [{ type: "delete", quote: "x", comment: "drop" }] });
  assert.match(en, /User feedback on the plan/);
  assert.match(en, /Remove this part/);
});

test("review feedback composition keeps file:line + diff block", () => {
  const out = K.composeReviewFeedback({
    lang: "en",
    annotations: [{ file: "a.js", startLine: 3, endLine: 5, side: "new", quote: "+ added", comment: "why?" }],
  });
  assert.match(out, /`a\.js:3-5`/);
  assert.match(out, /```diff[\s\S]*\+ added[\s\S]*```/);
  assert.match(out, /why\?/);
});

test("collectDiff reports not-a-repo outside git, and a diff inside one", () => {
  const nonRepo = mkdtempSync(path.join(os.tmpdir(), "khota-norepo-"));
  const cwd0 = process.cwd();
  try {
    process.chdir(nonRepo);
    assert.deepEqual(K.collectDiff(), { error: "not-a-repo" });

    const repo = mkdtempSync(path.join(os.tmpdir(), "khota-repo-"));
    const g = (args) => execFileSync("git", args, { cwd: repo, stdio: ["ignore", "pipe", "ignore"] });
    g(["init", "-q"]);
    g(["config", "user.email", "t@t.t"]);
    g(["config", "user.name", "t"]);
    writeFileSync(path.join(repo, "f.txt"), "one\n");
    g(["add", "."]);
    g(["commit", "-qm", "init"]);
    writeFileSync(path.join(repo, "f.txt"), "one\ntwo\n");
    process.chdir(repo);
    const info = K.collectDiff();
    assert.equal(info.base, "HEAD");
    assert.match(info.diff, /\+two/);
  } finally {
    process.chdir(cwd0);
  }
});
