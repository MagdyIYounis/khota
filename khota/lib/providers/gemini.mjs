// khota docs engine — Gemini CLI provider (headless). Zero dependencies.
//
// Runs the locally installed, already-authenticated Gemini CLI non-interactively.
// Safety:
//   - execFile/spawn with an argument ARRAY (never a shell string) → no injection.
//   - the technical content is piped on stdin, never interpolated into argv.
//   - runs in an isolated empty temp cwd, tool auto-approval is NEVER enabled.
//   - a hard timeout kills the process; errors are classified, never swallowed.

import { spawn, execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { CODES, ProviderError, buildPrompt, assertUsableOutput } from "./base.mjs";

// Auth-related environment the CLI needs, forwarded explicitly (allowlist only).
// OAuth creds live under HOME (~/.gemini); API-key users set one of these.
const AUTH_ENV = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_GENAI_USE_VERTEXAI",
  "GOOGLE_CLOUD_PROJECT",
  "GOOGLE_CLOUD_LOCATION",
  "GOOGLE_APPLICATION_CREDENTIALS",
];

const QUOTA_RE = /quota|rate.?limit|resource exhausted|too many requests|\b429\b|exhausted/i;
const AUTH_RE = /unauthenticated|not (?:logged|signed) in|login required|credential|api[_ ]?key|permission denied|\b401\b|\b403\b|oauth/i;

function classify(code, stderr, stdout, timedOut) {
  if (timedOut) return CODES.TIMEOUT;
  const blob = `${stderr || ""}\n${stdout || ""}`;
  if (QUOTA_RE.test(blob)) return CODES.QUOTA;
  if (AUTH_RE.test(blob)) return CODES.NO_AUTH;
  return CODES.FAILED;
}

// Resolve the configured command to confirm the CLI is installed.
function which(command) {
  return new Promise((resolve) => {
    // If an absolute/relative path was configured, trust it as-is.
    if (command.includes("/")) return resolve(command);
    const finder = process.platform === "win32" ? "where" : "which";
    execFile(finder, [command], (err, stdout) => {
      if (err) return resolve(null);
      resolve(String(stdout).split(/\r?\n/).find(Boolean) || null);
    });
  });
}

export const geminiProvider = {
  name: "gemini",

  async detect(cfg = {}) {
    const command = cfg.command || "gemini";
    const resolved = await which(command);
    return {
      provider: "gemini",
      installed: !!resolved,
      // Auth can't be proved without a live call; it's reported by generate() if it fails.
      authenticated: null,
      command,
      resolved,
      detail: resolved ? `found at ${resolved}` : `"${command}" not found on PATH`,
    };
  },

  // One attempt. The content is written to stdin; the instruction goes via -p.
  async runOnce(content, { cfg = {}, promptOpts = {} } = {}) {
    const command = cfg.command || "gemini";
    const model = cfg.model || "gemini-2.5-flash";
    const timeoutMs = cfg.timeoutMs || 120000;
    const prompt = buildPrompt(promptOpts);
    // Headless: pick a model and pass the instruction. No --yolo / auto-approval.
    const args = ["-m", model, "-p", prompt];

    const workdir = mkdtempSync(path.join(os.tmpdir(), "khota-gemini-"));
    // A clean, minimal environment: PATH/HOME/… to run and find OAuth creds, plus
    // only the allowlisted auth variables that are actually set (e.g. GEMINI_API_KEY).
    const childEnv = { PATH: process.env.PATH, HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE, LANG: process.env.LANG };
    for (const k of AUTH_ENV) if (process.env[k]) childEnv[k] = process.env[k];
    return new Promise((resolve, reject) => {
      let child;
      try {
        child = spawn(command, args, {
          cwd: workdir,
          stdio: ["pipe", "pipe", "pipe"],
          env: childEnv,
        });
      } catch (e) {
        rmSync(workdir, { recursive: true, force: true });
        return reject(new ProviderError(CODES.FAILED, `gemini: could not start (${e.message})`, { provider: "gemini", cause: e }));
      }

      let out = "", err = "", timedOut = false, settled = false;
      const done = (fn, arg) => { if (!settled) { settled = true; clearTimeout(timer); rmSync(workdir, { recursive: true, force: true }); fn(arg); } };

      const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, timeoutMs);

      child.on("error", (e) => {
        const code = e.code === "ENOENT" ? CODES.NOT_INSTALLED : CODES.FAILED;
        const msg = code === CODES.NOT_INSTALLED ? `gemini: CLI not found (command "${command}")` : `gemini: ${e.message}`;
        done(reject, new ProviderError(code, msg, { provider: "gemini", cause: e }));
      });
      child.stdout.on("data", (d) => (out += d));
      child.stderr.on("data", (d) => (err += d));
      child.on("close", (code) => {
        if (code === 0 && !timedOut) {
          try {
            return done(resolve, assertUsableOutput(out, "gemini"));
          } catch (e) {
            return done(reject, e);
          }
        }
        const kind = classify(code, err, out, timedOut);
        const detail = timedOut ? `timed out after ${timeoutMs}ms` : (err.trim() || out.trim() || `exit ${code}`).slice(0, 500);
        done(reject, new ProviderError(kind, `gemini: ${kind} — ${detail}`, { provider: "gemini" }));
      });

      // Feed the content, then close stdin.
      child.stdin.on("error", () => {});
      child.stdin.end(String(content ?? ""));
    });
  },

  // Full generation with retry on transient failures only (timeout / generic).
  async generate(content, { cfg = {}, promptOpts = {} } = {}) {
    const retries = Math.max(0, Number(cfg.retries) || 0);
    let last;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await this.runOnce(content, { cfg, promptOpts });
      } catch (e) {
        last = e;
        const transient = e.code === CODES.TIMEOUT || e.code === CODES.FAILED;
        if (!transient || attempt === retries) break;
      }
    }
    throw last;
  },
};
