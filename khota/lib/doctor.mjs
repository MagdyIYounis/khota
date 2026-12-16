// khota docs engine — environment diagnostics. Zero dependencies.

import { existsSync } from "node:fs";
import { resolve as resolveConfig, CONFIG_PATH, DOCS_DIR } from "./config.mjs";
import { getProvider } from "./providers/index.mjs";
import { detectRenderer } from "./render/pdf.mjs";

export async function runDoctor(cfg = resolveConfig()) {
  const renderer = detectRenderer(cfg.pdf?.renderer);

  // Detect the active provider when it is a CLI-backed one (claude needs nothing).
  let providerCheck = { value: "claude (in-agent, no setup)", ok: true, installed: true };
  if (cfg.provider !== "claude") {
    const d = await getProvider(cfg.provider).detect(cfg[cfg.provider] || {});
    providerCheck = {
      value: d.installed ? d.detail : `not installed (command "${d.command}")`,
      ok: d.installed, // hard failure if the active CLI provider is missing
      installed: d.installed,
      command: d.command,
      resolved: d.resolved,
    };
  }

  const checks = {
    node: { value: process.version, ok: true },
    configFile: { value: CONFIG_PATH, ok: true, exists: existsSync(CONFIG_PATH) },
    docsDir: { value: DOCS_DIR, ok: true },
    provider: { value: cfg.provider, ok: true },
    providerCli: providerCheck,
    language: { value: cfg.language },
    formats: { value: cfg.formats.join(", ") },
    autoGenerate: { value: cfg.autoGenerate },
    validate: { value: cfg.validate },
    fallback: { value: cfg.fallback },
    pdf: {
      value: renderer ? `${renderer.kind} (${renderer.bin})` : "no renderer found — PDF will be skipped, HTML produced instead",
      ok: true, // PDF is optional; never a hard failure
      renderer: renderer || null,
    },
  };

  const ok = providerCheck.ok;
  return { ok, checks, cfg };
}

export function formatDoctor({ ok, checks, cfg }) {
  const mark = (c) => (c.ok === false ? "✗" : c.ok === true ? "✓" : "·");
  const rows = Object.entries(checks).map(([k, c]) => `  ${mark(c)}  ${k.padEnd(13)} ${c.value}`);
  const head = ok ? "khota docs — environment OK" : "khota docs — needs attention";
  const tail = !checks.providerCli.ok
    ? `\n\n! provider is "${cfg.provider}" but its CLI ("${checks.providerCli.command}") was not found.\n` +
      `  Install it (and sign in / set an API key), or switch provider:\n    node bin/khota.mjs config set provider claude`
    : "";
  return `${head}\n${rows.join("\n")}${tail}\n`;
}
