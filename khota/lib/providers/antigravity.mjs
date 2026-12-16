// khota docs engine — Antigravity CLI (`agy`) provider. Zero dependencies.
//
// Antigravity is a full agentic CLI (it can edit files and run a terminal), so it
// is driven carefully in headless "print" mode:
//   - the instruction AND the content go in the -p prompt (agy's print mode does
//     not read content from stdin),
//   - --sandbox restricts the terminal,
//   - we NEVER pass --dangerously-skip-permissions, so in non-interactive mode any
//     tool call that would need approval is denied — it can only return text,
//   - it runs in an isolated empty cwd with an allowlisted environment.

import { buildPrompt } from "./base.mjs";
import { which, runSubprocess, withRetry } from "./subprocess.mjs";

export const antigravityProvider = {
  name: "antigravity",

  async detect(cfg = {}) {
    const command = cfg.command || "agy";
    const resolved = await which(command);
    return {
      provider: "antigravity",
      installed: !!resolved,
      authenticated: null, // provable only by a live call
      command,
      resolved,
      detail: resolved ? `found at ${resolved}` : `"${command}" not found on PATH`,
    };
  },

  async generate(content, { cfg = {}, promptOpts = {} } = {}) {
    const command = cfg.command || "agy";
    const timeoutMs = cfg.timeoutMs || 120000;
    const instruction = buildPrompt({ ...promptOpts, delivery: "inline" });
    const fullPrompt = `${instruction}\n\nTECHNICAL CONTENT:\n\n${String(content ?? "")}`;
    const args = ["-p", fullPrompt, "--output-format", "text", "--sandbox"];
    if (cfg.model) args.push("--model", String(cfg.model));
    return withRetry(
      () => runSubprocess({ command, args, input: null, timeoutMs, provider: "antigravity" }),
      Number(cfg.retries) || 0
    );
  },
};
