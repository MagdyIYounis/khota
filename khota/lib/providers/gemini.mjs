// khota docs engine — Gemini CLI provider (headless). Zero dependencies.
//
// Runs the locally installed, already-authenticated Gemini CLI non-interactively:
// the instruction goes via -p and the technical content is piped on stdin. All
// the subprocess safety (arg array, allowlisted env, isolated cwd, timeout, error
// classification) lives in ./subprocess.mjs.

import { buildPrompt } from "./base.mjs";
import { which, runSubprocess, withRetry } from "./subprocess.mjs";

export const geminiProvider = {
  name: "gemini",

  async detect(cfg = {}) {
    const command = cfg.command || "gemini";
    const resolved = await which(command);
    return {
      provider: "gemini",
      installed: !!resolved,
      authenticated: null, // provable only by a live call
      command,
      resolved,
      detail: resolved ? `found at ${resolved}` : `"${command}" not found on PATH`,
    };
  },

  async generate(content, { cfg = {}, promptOpts = {} } = {}) {
    const command = cfg.command || "gemini";
    const model = cfg.model || "gemini-2.5-flash";
    const timeoutMs = cfg.timeoutMs || 120000;
    const prompt = buildPrompt({ ...promptOpts, delivery: "stdin" });
    const args = ["-m", model, "-p", prompt]; // no --yolo / auto-approval
    return withRetry(
      () => runSubprocess({ command, args, input: content, timeoutMs, provider: "gemini" }),
      Number(cfg.retries) || 0
    );
  },
};
