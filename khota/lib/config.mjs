// khota docs engine — persistent, layered configuration. Zero dependencies.
//
// Precedence (highest first):  environment variables  >  ~/.khota/config.json  >  built-in defaults
//
// The defaults keep Claude as the provider and auto-generation off, so an existing
// khota install behaves exactly as before until the user opts in.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// KHOTA_HOME lets tests (and power users) relocate the whole config/output tree.
export const CONFIG_DIR = process.env.KHOTA_HOME || path.join(os.homedir(), ".khota");
export const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");
export const DOCS_DIR = path.join(CONFIG_DIR, "docs");

export const DEFAULTS = Object.freeze({
  provider: "claude",          // claude | gemini | antigravity
  language: "auto",            // auto | ar | en
  style: "simplified",         // simplified | technical | concise
  formats: ["md", "html"],     // any of: md, html, pdf
  autoGenerate: false,         // run docs automatically after plan/review approval
  validate: true,              // Claude validates generated content against the original
  fallback: "none",            // none | <provider>  (never silent; "none" = fail loudly)
  gemini: { command: "gemini", model: "gemini-2.5-flash", timeoutMs: 120000, retries: 1 },
  antigravity: { command: "agy", model: "", timeoutMs: 180000, retries: 0 },
  pdf: { renderer: "auto" },   // auto | <absolute path to a renderer binary>
});

export const PROVIDERS = ["claude", "gemini", "antigravity"];
export const LANGUAGES = ["auto", "ar", "en"];
export const STYLES = ["simplified", "technical", "concise"];
export const FORMATS = ["md", "html", "pdf"];
export const FALLBACKS = ["none", "claude", "gemini", "antigravity"];

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

// Recursive merge; `over` wins. Arrays are replaced wholesale, not concatenated.
function deepMerge(base, over) {
  const out = clone(base);
  for (const [k, v] of Object.entries(over || {})) {
    out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v) : clone(v);
  }
  return out;
}

const asBool = (v) => {
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(s)) return true;
  if (["0", "false", "no", "off"].includes(s)) return false;
  return undefined;
};

const asFormats = (v) =>
  (Array.isArray(v) ? v : String(v).split(","))
    .map((s) => String(s).trim().toLowerCase())
    .filter((s) => FORMATS.includes(s));

// Coerce/validate a merged config into something safe to use. Unknown enum values
// fall back to the default rather than throwing, so a hand-edited file never bricks the tool.
export function normalize(cfg) {
  const c = deepMerge(DEFAULTS, cfg || {});
  if (!PROVIDERS.includes(c.provider)) c.provider = DEFAULTS.provider;
  if (!LANGUAGES.includes(c.language)) c.language = DEFAULTS.language;
  if (!STYLES.includes(c.style)) c.style = DEFAULTS.style;
  if (!FALLBACKS.includes(c.fallback)) c.fallback = DEFAULTS.fallback;
  const fmts = asFormats(c.formats);
  c.formats = fmts.length ? [...new Set(fmts)] : clone(DEFAULTS.formats);
  c.autoGenerate = asBool(c.autoGenerate) ?? DEFAULTS.autoGenerate;
  c.validate = asBool(c.validate) ?? DEFAULTS.validate;
  c.gemini.timeoutMs = Math.max(1000, Number(c.gemini.timeoutMs) || DEFAULTS.gemini.timeoutMs);
  c.gemini.retries = Math.max(0, Math.min(5, Number(c.gemini.retries) ?? DEFAULTS.gemini.retries));
  c.gemini.command = String(c.gemini.command || DEFAULTS.gemini.command);
  c.gemini.model = String(c.gemini.model || DEFAULTS.gemini.model);
  c.antigravity.timeoutMs = Math.max(1000, Number(c.antigravity.timeoutMs) || DEFAULTS.antigravity.timeoutMs);
  c.antigravity.retries = Math.max(0, Math.min(5, Number(c.antigravity.retries) ?? DEFAULTS.antigravity.retries));
  c.antigravity.command = String(c.antigravity.command || DEFAULTS.antigravity.command);
  c.antigravity.model = String(c.antigravity.model ?? DEFAULTS.antigravity.model); // may be empty => use agy default
  return c;
}

// Read the on-disk config (partial is fine) merged onto defaults. Missing/invalid file -> defaults.
export function loadFile() {
  try {
    if (!existsSync(CONFIG_PATH)) return clone(DEFAULTS);
    const raw = readFileSync(CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return deepMerge(DEFAULTS, isObj(parsed) ? parsed : {});
  } catch {
    return clone(DEFAULTS);
  }
}

// Apply environment-variable overrides on top of a config object.
export function applyEnv(cfg, env = process.env) {
  const c = clone(cfg);
  const set = (cond, fn) => {
    if (cond !== undefined && cond !== "") fn(cond);
  };
  set(env.KHOTA_DOCS_PROVIDER, (v) => (c.provider = String(v).toLowerCase()));
  set(env.KHOTA_DOCS_LANG, (v) => (c.language = String(v).toLowerCase()));
  set(env.KHOTA_DOCS_STYLE, (v) => (c.style = String(v).toLowerCase()));
  set(env.KHOTA_DOCS_FORMATS, (v) => (c.formats = asFormats(v)));
  set(env.KHOTA_DOCS_AUTO, (v) => (c.autoGenerate = asBool(v)));
  set(env.KHOTA_DOCS_VALIDATE, (v) => (c.validate = asBool(v)));
  set(env.KHOTA_DOCS_FALLBACK, (v) => (c.fallback = String(v).toLowerCase()));
  set(env.KHOTA_DOCS_MODEL, (v) => (c.gemini.model = String(v)));
  set(env.KHOTA_DOCS_GEMINI_CMD, (v) => (c.gemini.command = String(v)));
  set(env.KHOTA_DOCS_AGY_CMD, (v) => (c.antigravity.command = String(v)));
  set(env.KHOTA_DOCS_AGY_MODEL, (v) => (c.antigravity.model = String(v)));
  set(env.KHOTA_DOCS_TIMEOUT, (v) => (c.gemini.timeoutMs = Number(v)));
  set(env.KHOTA_DOCS_PDF_RENDERER, (v) => (c.pdf.renderer = String(v)));
  return c;
}

// The fully resolved, validated config the rest of the engine uses.
export function resolve(env = process.env) {
  return normalize(applyEnv(loadFile(), env));
}

// ---- dot-path access for the `config get|set` CLI -------------------------

export function getKey(cfg, dotted) {
  return dotted.split(".").reduce((o, k) => (o == null ? undefined : o[k]), cfg);
}

// Returns a new config with `dotted` set; coerces the value to match the default's type.
export function setKey(cfg, dotted, value) {
  const c = clone(cfg);
  const keys = dotted.split(".");
  const last = keys.pop();
  let node = c;
  let defNode = DEFAULTS;
  for (const k of keys) {
    if (!isObj(node[k])) node[k] = {};
    node = node[k];
    defNode = isObj(defNode) ? defNode[k] : undefined;
  }
  const def = isObj(defNode) ? defNode[last] : undefined;
  node[last] = coerceLike(def, value);
  return c;
}

function coerceLike(def, value) {
  if (typeof def === "boolean") return asBool(value) ?? def;
  if (typeof def === "number") return Number(value);
  if (Array.isArray(def)) return Array.isArray(value) ? value : String(value).split(",").map((s) => s.trim()).filter(Boolean);
  return value;
}

// Persist a (partial or full) config object, merged onto whatever is already on disk.
export function save(partial) {
  mkdirSync(CONFIG_DIR, { recursive: true });
  const merged = deepMerge(loadFile(), partial || {});
  writeFileSync(CONFIG_PATH, JSON.stringify(normalize(merged), null, 2) + "\n", "utf8");
  return normalize(merged);
}

export function ensureDocsDir() {
  mkdirSync(DOCS_DIR, { recursive: true });
  return DOCS_DIR;
}
