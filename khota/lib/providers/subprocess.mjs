// khota docs engine — shared subprocess machinery for CLI-backed providers.
// Zero dependencies. Used by the Gemini and Antigravity providers.
//
// Safety: spawn with an argument ARRAY (never a shell string); a minimal,
// allowlisted environment; an isolated empty temp cwd; a hard timeout that kills
// the process; and classified errors so nothing is swallowed.

import { spawn, execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { CODES, ProviderError, assertUsableOutput } from "./base.mjs";

const QUOTA_RE = /quota|rate.?limit|resource exhausted|too many requests|\b429\b|exhausted/i;
const AUTH_RE = /unauthenticated|not (?:logged|signed) in|login required|credential|api[_ ]?key|permission denied|\b401\b|\b403\b|oauth|no longer supported/i;

// Auth-related environment a CLI may need, forwarded explicitly (allowlist only).
// OAuth creds usually live under HOME; API-key users set one of these.
export const AUTH_ENV = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_GENAI_USE_VERTEXAI",
  "GOOGLE_CLOUD_PROJECT",
  "GOOGLE_CLOUD_LOCATION",
  "GOOGLE_APPLICATION_CREDENTIALS",
];

export function buildChildEnv(env = process.env) {
  const out = { PATH: env.PATH, HOME: env.HOME, USERPROFILE: env.USERPROFILE, LANG: env.LANG };
  for (const k of AUTH_ENV) if (env[k]) out[k] = env[k];
  return out;
}

export function classify(code, stderr, stdout, timedOut) {
  if (timedOut) return CODES.TIMEOUT;
  const blob = `${stderr || ""}\n${stdout || ""}`;
  if (QUOTA_RE.test(blob)) return CODES.QUOTA;
  if (AUTH_RE.test(blob)) return CODES.NO_AUTH;
  return CODES.FAILED;
}

// Resolve a command to confirm the CLI is installed (absolute paths trusted as-is).
export function which(command) {
  return new Promise((resolve) => {
    if (command.includes("/")) return resolve(command);
    const finder = process.platform === "win32" ? "where" : "which";
    execFile(finder, [command], (err, stdout) => {
      if (err) return resolve(null);
      resolve(String(stdout).split(/\r?\n/).find(Boolean) || null);
    });
  });
}

// Run a CLI once. `input` is written to stdin (or null to send none). Resolves
// with trimmed stdout on success; rejects with a classified ProviderError.
export function runSubprocess({ command, args, input = null, timeoutMs = 120000, provider = "provider" }) {
  const workdir = mkdtempSync(path.join(os.tmpdir(), "khota-prov-"));
  const childEnv = buildChildEnv();
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, { cwd: workdir, stdio: ["pipe", "pipe", "pipe"], env: childEnv });
    } catch (e) {
      rmSync(workdir, { recursive: true, force: true });
      return reject(new ProviderError(CODES.FAILED, `${provider}: could not start (${e.message})`, { provider, cause: e }));
    }

    let out = "", err = "", timedOut = false, settled = false;
    const done = (fn, arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      rmSync(workdir, { recursive: true, force: true });
      fn(arg);
    };
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, timeoutMs);

    child.on("error", (e) => {
      const code = e.code === "ENOENT" ? CODES.NOT_INSTALLED : CODES.FAILED;
      const msg = code === CODES.NOT_INSTALLED ? `${provider}: CLI not found (command "${command}")` : `${provider}: ${e.message}`;
      done(reject, new ProviderError(code, msg, { provider, cause: e }));
    });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      if (code === 0 && !timedOut) {
        try { return done(resolve, assertUsableOutput(out, provider)); }
        catch (e) { return done(reject, e); }
      }
      const kind = classify(code, err, out, timedOut);
      const detail = timedOut ? `timed out after ${timeoutMs}ms` : (err.trim() || out.trim() || `exit ${code}`).slice(0, 500);
      done(reject, new ProviderError(kind, `${provider}: ${kind} — ${detail}`, { provider }));
    });

    child.stdin.on("error", () => {});
    if (input == null) child.stdin.end();
    else child.stdin.end(String(input));
  });
}

// Retry only transient failures (timeout / generic). Never retries quota/auth.
export async function withRetry(fn, retries = 0) {
  let last;
  for (let attempt = 0; attempt <= Math.max(0, retries); attempt++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      const transient = e.code === CODES.TIMEOUT || e.code === CODES.FAILED;
      if (!transient || attempt === Math.max(0, retries)) break;
    }
  }
  throw last;
}
