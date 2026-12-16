// khota docs engine — environment diagnostics. Zero dependencies.

import { existsSync } from "node:fs";
import { resolve as resolveConfig, CONFIG_PATH, DOCS_DIR } from "./config.mjs";
import { geminiProvider } from "./providers/gemini.mjs";
import { detectRenderer } from "./render/pdf.mjs";

export async function runDoctor(cfg = resolveConfig()) {
  const gemini = await geminiProvider.detect(cfg.gemini);
  const renderer = detectRenderer(cfg.pdf?.renderer);

  const checks = {
    node: { value: process.version, ok: true },
    configFile: { value: CONFIG_PATH, ok: true, exists: existsSync(CONFIG_PATH) },
    docsDir: { value: DOCS_DIR, ok: true },
    provider: { value: cfg.provider, ok: true },
    language: { value: cfg.language },
    formats: { value: cfg.formats.join(", ") },
    autoGenerate: { value: cfg.autoGenerate },
    validate: { value: cfg.validate },
    fallback: { value: cfg.fallback },
    gemini: {
      value: gemini.installed ? gemini.detail : `not installed (command "${gemini.command}")`,
      ok: cfg.provider !== "gemini" || gemini.installed,
      installed: gemini.installed,
      command: gemini.command,
      resolved: gemini.resolved,
    },
    pdf: {
      value: renderer ? `${renderer.kind} (${renderer.bin})` : "no renderer found — PDF will be skipped, HTML produced instead",
      ok: true, // PDF is optional; never a hard failure
      renderer: renderer || null,
    },
  };

  // The only hard failure: provider is gemini but the CLI isn't installed.
  const ok = checks.gemini.ok;
  return { ok, checks, cfg };
}

export function formatDoctor({ ok, checks }) {
  const mark = (c) => (c.ok === false ? "✗" : c.ok === true ? "✓" : "·");
  const rows = Object.entries(checks).map(([k, c]) => `  ${mark(c)}  ${k.padEnd(13)} ${c.value}`);
  const head = ok ? "khota docs — environment OK" : "khota docs — needs attention";
  const tail =
    !checks.gemini.ok
      ? `\n\n! provider is "gemini" but the Gemini CLI was not found. Install it and sign in, or switch provider:\n    node bin/khota.mjs config set provider claude`
      : "";
  return `${head}\n${rows.join("\n")}${tail}\n`;
}
