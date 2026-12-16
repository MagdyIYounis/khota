#!/usr/bin/env node
// khota (خطة) — Arabic/English plan and code review for Claude Code. Zero dependencies.
//
// Modes:
//   khota.mjs hook              PermissionRequest hook for ExitPlanMode (reads hook JSON on stdin)
//   khota.mjs context           PreToolUse hook for EnterPlanMode (tells Claude which language to plan in)
//   khota.mjs annotate <file>   Review any markdown file; prints the feedback to stdout
//   khota.mjs review [ref]      Review uncommitted changes (or everything since branching from <ref>); prints feedback
//
// Env:
//   KHOTA_PORT=<n>       port (default 19432; falls back to a random one if busy)
//   KHOTA_NO_OPEN=1      don't open a browser; the URL is printed to stderr
//   KHOTA_LANG=auto|ar|en  language Claude writes plans in (default auto: the language the user writes in)

import http from "node:http";
import { readFileSync, statSync, realpathSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as CFG from "../lib/config.mjs";
import * as ENGINE from "../lib/engine.mjs";
import { runDoctor, formatDoctor } from "../lib/doctor.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI_DIR = path.join(HERE, "..", "ui");
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_DIFF_BYTES = 8 * 1024 * 1024;

/* ================= io helpers ================= */
function readStdin() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve("");
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(data));
  });
}

function readMarkdownFile(p) {
  try {
    const st = statSync(p);
    if (!st.isFile() || st.size > MAX_BYTES) return "";
    return readFileSync(p, "utf8");
  } catch {
    return "";
  }
}

// Same rule plannotator uses: prefer the plan file when ExitPlanMode names one.
function resolvePlan(toolInput) {
  const inline = typeof toolInput?.plan === "string" ? toolInput.plan : "";
  const file = toolInput?.planFilePath;
  if (typeof file === "string" && path.isAbsolute(file) && /\.md$/i.test(file)) {
    return readMarkdownFile(file) || inline;
  }
  return inline;
}

function openBrowser(url) {
  if (process.env.KHOTA_NO_OPEN === "1") return;
  let cmd, args;
  if (process.platform === "win32") {
    cmd = "cmd";
    args = ["/c", "start", '""', url];
  } else if (process.platform === "darwin") {
    cmd = "open";
    args = [url];
  } else {
    cmd = "xdg-open";
    args = [url];
  }
  try {
    const child = spawn(cmd, args, { detached: true, stdio: "ignore", windowsVerbatimArguments: true });
    child.on("error", () => {});
    child.unref();
  } catch {
    /* the URL is also printed to stderr */
  }
}

/* ================= server ================= */
const STATIC = {
  "/common.css": ["common.css", "text/css; charset=utf-8"],
  "/common.js": ["common.js", "text/javascript; charset=utf-8"],
};

// Serves the review page and resolves with the user's decision.
function runReview(page, payload) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = req.url.split("?")[0];
      if (req.method === "GET" && url === "/") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(readFileSync(path.join(UI_DIR, page)));
      }
      if (req.method === "GET" && STATIC[url]) {
        const [file, type] = STATIC[url];
        res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
        return res.end(readFileSync(path.join(UI_DIR, file)));
      }
      if (req.method === "GET" && url === "/api/data") {
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        return res.end(JSON.stringify(payload));
      }
      if (req.method === "POST" && url === "/api/decision") {
        let body = "";
        req.setEncoding("utf8");
        req.on("data", (c) => {
          body += c;
          if (body.length > MAX_BYTES) req.destroy();
        });
        req.on("end", () => {
          let decision;
          try {
            decision = JSON.parse(body);
          } catch {
            res.writeHead(400);
            return res.end("bad json");
          }
          res.writeHead(200, { "content-type": "application/json" });
          res.end('{"ok":true}');
          setTimeout(() => server.close(), 200);
          resolve(decision);
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    // A stable port keeps the page's saved theme/font/language (localStorage is per origin).
    const wanted = Number(process.env.KHOTA_PORT) || 19432;
    const onListening = () => {
      const url = `http://127.0.0.1:${server.address().port}/`;
      process.stderr.write(`khota: ${url}\n`);
      openBrowser(url);
    };
    // One listener for both attempts: a callback passed to listen() stays registered after a failed bind.
    server.once("listening", onListening);
    server.once("error", (err) => {
      if (err.code !== "EADDRINUSE") return reject(err);
      server.once("error", reject);
      server.listen(0, "127.0.0.1");
    });
    server.listen(wanted, "127.0.0.1");
  });
}

/* ================= feedback text ================= */
const TEXT = {
  ar: {
    planTitle: "# ملاحظات المستخدم على الخطة",
    reviewTitle: "# ملاحظات مراجعة الكود",
    comment: "تعليق",
    delete: "احذف هذا الجزء",
    general: "# ملاحظات عامة",
    planRevise: "عدّل الخطة بناءً على الملاحظات دي، وبعدين نادِ ExitPlanMode تاني بالخطة الجديدة.",
    planDenyDefault: "المستخدم طلب تعديلات على الخطة.",
    planApprovedNotes: "## ملاحظات المستخدم عند الموافقة (التزم بيها أثناء التنفيذ)",
    reviewRevise: "صلّح الكود بناءً على الملاحظات دي.",
    reviewApprovedNotes: "المستخدم وافق على التغييرات. الملاحظات دي اقتراحات اختيارية:",
    reviewApproved: "المستخدم راجع التغييرات ووافق عليها من غير ملاحظات.",
    reviewEmpty: "المستخدم طلب تعديلات من غير ملاحظات محددة.",
    fileApproved: "المستخدم وافق على الملف من غير ملاحظات.",
    none: "مفيش ملاحظات.",
  },
  en: {
    planTitle: "# User feedback on the plan",
    reviewTitle: "# Code review feedback",
    comment: "Comment",
    delete: "Remove this part",
    general: "# General notes",
    planRevise: "Revise the plan based on this feedback, then call ExitPlanMode again with the new plan.",
    planDenyDefault: "The user asked for changes to the plan.",
    planApprovedNotes: "## User notes given with the approval (follow them while implementing)",
    reviewRevise: "Fix the code based on this feedback.",
    reviewApprovedNotes: "The user approved the changes. These notes are optional suggestions:",
    reviewApproved: "The user reviewed the changes and approved them with no notes.",
    reviewEmpty: "The user asked for changes without specific notes.",
    fileApproved: "The user approved the file with no notes.",
    none: "No notes.",
  },
};
const textFor = (d) => TEXT[d?.lang === "en" ? "en" : "ar"];

// Plan / file notes: quoted text + comment.
function composePlanFeedback(decision) {
  const T = textFor(decision);
  const parts = [];
  const notes = Array.isArray(decision.annotations) ? decision.annotations : [];
  if (notes.length) {
    parts.push(T.planTitle + "\n");
    notes.forEach((n, i) => {
      const quote = String(n.quote || "").trim().replace(/\n/g, "\n> ");
      parts.push(`## ${i + 1}. ${n.type === "delete" ? T.delete : T.comment}\n> ${quote}\n`);
      if (n.comment && String(n.comment).trim()) parts.push(String(n.comment).trim() + "\n");
    });
  }
  if (decision.feedback && String(decision.feedback).trim()) parts.push(`${T.general}\n${String(decision.feedback).trim()}\n`);
  return parts.join("\n").trim();
}

// Code notes: file:line, the diff lines, then the comment.
function composeReviewFeedback(decision) {
  const T = textFor(decision);
  const parts = [];
  const notes = Array.isArray(decision.annotations) ? decision.annotations : [];
  if (notes.length) {
    parts.push(T.reviewTitle + "\n");
    notes.forEach((n, i) => {
      const lines = n.startLine === n.endLine ? `${n.startLine}` : `${n.startLine}-${n.endLine}`;
      const side = n.side === "old" ? " (old)" : "";
      parts.push(`## ${i + 1}. \`${n.file}:${lines}\`${side}\n\`\`\`diff\n${String(n.quote || "").replace(/```/g, "ˋˋˋ")}\n\`\`\`\n`);
      if (n.comment && String(n.comment).trim()) parts.push(String(n.comment).trim() + "\n");
    });
  }
  if (decision.feedback && String(decision.feedback).trim()) parts.push(`${T.general}\n${String(decision.feedback).trim()}\n`);
  return parts.join("\n").trim();
}

/* ================= git ================= */
function git(args, opts = {}) {
  return execFileSync("git", ["-c", "core.quotepath=off", ...args], {
    encoding: "utf8",
    maxBuffer: MAX_DIFF_BYTES * 2,
    stdio: ["ignore", "pipe", "ignore"],
    ...opts,
  });
}
// `git diff --no-index` exits 1 when files differ; that's success here.
function gitAllowDiff(args, opts) {
  try {
    return git(args, opts);
  } catch (e) {
    if (e.status === 1 && typeof e.stdout === "string") return e.stdout;
    throw e;
  }
}

function collectDiff(ref) {
  try {
    git(["rev-parse", "--is-inside-work-tree"]);
  } catch {
    return { error: "not-a-repo" };
  }
  const top = git(["rev-parse", "--show-toplevel"]).trim();
  const repo = path.basename(top);
  let hasHead = true;
  try {
    git(["rev-parse", "--verify", "HEAD"]);
  } catch {
    hasHead = false;
  }

  let base, diff;
  const common = ["diff", "--no-color", "--no-ext-diff", "-M"];
  if (ref) {
    const mb = git(["merge-base", ref, "HEAD"], { cwd: top }).trim();
    base = ref;
    diff = git([...common, mb], { cwd: top });
  } else if (hasHead) {
    base = "HEAD";
    diff = git([...common, "HEAD"], { cwd: top });
  } else {
    base = "(no commits)";
    diff = git([...common, "--cached"], { cwd: top });
  }

  // New files git doesn't track yet.
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"], { cwd: top }).split("\0").filter(Boolean);
  for (const f of untracked.slice(0, 300)) {
    if (diff.length > MAX_DIFF_BYTES) break;
    try {
      const st = statSync(path.join(top, f));
      if (!st.isFile() || st.size > MAX_BYTES) continue;
      diff += gitAllowDiff(["diff", "--no-color", "--no-index", "--", "/dev/null", f], { cwd: top });
    } catch {
      /* unreadable file: skip */
    }
  }
  if (diff.length > MAX_DIFF_BYTES) diff = diff.slice(0, MAX_DIFF_BYTES);
  return { repo, base, diff };
}

/* ================= modes ================= */
async function hookMode() {
  const raw = await readStdin();
  let event = {};
  try {
    event = JSON.parse(raw || "{}");
  } catch {
    /* fall through with an empty event */
  }
  const toolInput = event.tool_input || {};
  const plan = resolvePlan(toolInput);
  if (!plan.trim()) process.exit(0); // nothing to review: Claude Code shows its normal dialog

  const decision = await runReview("plan.html", { mode: "plan", markdown: plan });
  const T = textFor(decision);
  const feedback = composePlanFeedback(decision);

  let out;
  if (decision.approved) {
    // An allow decision carries no message, so notes ride along at the end of the approved plan.
    const approvedPlan = feedback ? `${plan.trimEnd()}\n\n---\n\n${T.planApprovedNotes}\n\n${feedback}\n` : plan;
    out = {
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        // Claude Code drops an allow for ExitPlanMode without updatedInput.
        decision: { behavior: "allow", updatedInput: { ...toolInput, plan: approvedPlan } },
      },
    };
  } else {
    out = {
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: { behavior: "deny", message: `${feedback || T.planDenyDefault}\n\n${T.planRevise}` },
      },
    };
  }
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

function contextMode() {
  const lang = (process.env.KHOTA_LANG || "auto").toLowerCase();
  const rtlRules =
    "When writing in Arabic, keep code, file paths, commands, identifiers and technical terms in English inside `backticks` or code blocks, " +
    "and start each heading, list item and paragraph with an Arabic word when possible so its direction is detected correctly.";
  const which =
    lang === "ar" ? "Write the plan in Arabic. " :
    lang === "en" ? "Write the plan in English. " :
    "Write the plan in the language the user writes to you in (Arabic or English). ";
  const out = {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      additionalContext: `khota: The user reviews plans in a viewer that supports Arabic (RTL) and English. ${which}${lang === "en" ? "" : rtlRules}`,
    },
  };
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

async function annotateMode(file) {
  if (!file) {
    process.stderr.write("usage: khota.mjs annotate <file.md>\n");
    process.exit(2);
  }
  const abs = path.resolve(file);
  const markdown = readMarkdownFile(abs);
  if (!markdown) {
    process.stderr.write(`khota: can't read ${abs}\n`);
    process.exit(1);
  }
  const decision = await runReview("plan.html", { mode: "annotate", markdown, title: path.basename(abs) });
  const T = textFor(decision);
  const feedback = composePlanFeedback(decision);
  process.stdout.write((decision.approved && !feedback ? T.fileApproved : feedback || T.none) + "\n");
  process.exit(0);
}

async function reviewMode(ref) {
  let info;
  try {
    info = collectDiff(ref);
  } catch (e) {
    process.stderr.write(`khota: git failed${ref ? ` (is "${ref}" a valid ref?)` : ""}\n`);
    process.exit(1);
  }
  if (info.error === "not-a-repo") {
    process.stderr.write("khota: not inside a git repository\n");
    process.exit(1);
  }
  const decision = await runReview("review.html", { mode: "review", ...info });
  const T = textFor(decision);
  const feedback = composeReviewFeedback(decision);
  let text;
  if (decision.approved) text = feedback ? `${T.reviewApprovedNotes}\n\n${feedback}` : T.reviewApproved;
  else text = `${feedback || T.reviewEmpty}\n\n${T.reviewRevise}`;
  process.stdout.write(text + "\n");
  process.exit(0);
}

/* ================= docs engine modes ================= */
// Tiny flag parser: --key value, or --flag (boolean). Non-flags go in _.
function parseFlags(argv) {
  const f = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) f[key] = true;
      else { f[key] = next; i++; }
    } else f._.push(a);
  }
  return f;
}

const printJson = (obj) => process.stdout.write(JSON.stringify(obj, null, 2) + "\n");

async function doctorMode(args) {
  const f = parseFlags(args);
  const res = await runDoctor();
  if (f.json) printJson(res);
  else process.stdout.write(formatDoctor(res));
  process.exit(res.ok ? 0 : 1);
}

function configMode(args) {
  const [sub, key, ...rest] = args;
  if (!sub || sub === "list") { printJson(CFG.resolve()); return process.exit(0); }
  if (sub === "get") {
    if (!key) { process.stderr.write("usage: khota.mjs config get <key>\n"); return process.exit(2); }
    const v = CFG.getKey(CFG.resolve(), key);
    process.stdout.write((v && typeof v === "object" ? JSON.stringify(v) : String(v)) + "\n");
    return process.exit(0);
  }
  if (sub === "set") {
    if (!key || rest.length === 0) { process.stderr.write("usage: khota.mjs config set <key> <value>\n"); return process.exit(2); }
    const next = CFG.setKey(CFG.loadFile(), key, rest.join(" "));
    const saved = CFG.save(next);
    printJson({ set: key, value: CFG.getKey(saved, key), file: CFG.CONFIG_PATH });
    return process.exit(0);
  }
  process.stderr.write("usage: khota.mjs config get|set|list [key] [value]\n");
  process.exit(2);
}

// Build a config view with per-run --formats/--lang/--provider overrides.
function cfgWith(f) {
  const cfg = CFG.resolve();
  if (f.formats) cfg.formats = String(f.formats).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (f.lang) cfg.language = String(f.lang).toLowerCase();
  if (f.provider) cfg.provider = String(f.provider).toLowerCase();
  return CFG.normalize(cfg);
}

async function docsMode(args) {
  const [sub, ...rest] = args;
  const f = parseFlags(rest);
  try {
    if (sub === "prepare") {
      const cfg = cfgWith(f);
      printJson(ENGINE.prepare({ inputPath: f.input, name: f.name, cfg }));
      return process.exit(0);
    }
    if (sub === "generate") {
      const cfg = cfgWith(f);
      const r = await ENGINE.generate({ inputPath: f.input, name: f.name, cfg });
      if (r.fallback) {
        printJson({ ok: false, fallback: true, from: r.from, to: r.to, reason: r.reason, message: r.error?.message });
        return process.exit(3); // explicit, announced fallback — caller decides
      }
      printJson({ ok: true, provider: r.provider, out: r.outPath, name: r.name });
      return process.exit(0);
    }
    if (sub === "render") {
      const cfg = cfgWith(f);
      const r = await ENGINE.render({
        simplifiedPath: f.simplified, simplifiedText: typeof f.text === "string" ? f.text : undefined,
        originalPath: f.original, name: f.name, provider: f.provider || cfg.provider,
        imagesBaseDir: typeof f["images-dir"] === "string" ? f["images-dir"] : undefined, cfg,
      });
      printJson({ ok: true, ...r });
      return process.exit(0);
    }
    process.stderr.write("usage: khota.mjs docs prepare|generate|render [flags]\n");
    process.exit(2);
  } catch (e) {
    printJson({ ok: false, error: { code: e.code || "error", message: e.message } });
    process.exit(1);
  }
}

/* ================= dispatch ================= */
export async function main(argv = process.argv.slice(2)) {
  const [mode, ...rest] = argv;
  const arg = rest[0];
  if (mode === "hook") return hookMode();
  if (mode === "context") return contextMode();
  if (mode === "annotate") return annotateMode(arg);
  if (mode === "review") return reviewMode(arg);
  if (mode === "doctor") return doctorMode(rest);
  if (mode === "config") return configMode(rest);
  if (mode === "docs") return docsMode(rest);
  process.stderr.write(
    "usage: khota.mjs hook | context | annotate <file.md> | review [ref] | doctor | config <get|set|list> | docs <prepare|generate|render>\n"
  );
  process.exit(2);
}

// Portable "run only when executed directly" (works on Node 18+; import.meta.main
// is too new to rely on). Importing this file for tests has no side effects.
const isMain = (() => {
  try {
    return process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) main();

/* ================= exports (for tests / reuse) ================= */
export { resolvePlan, composePlanFeedback, composeReviewFeedback, collectDiff, textFor, TEXT };
