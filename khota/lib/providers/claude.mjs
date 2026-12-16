// khota docs engine — Claude native provider. Zero dependencies.
//
// There is no API key and no subprocess here: Claude (the agent running khota)
// writes the simplified documentation itself. This provider therefore only
// supplies the prompt and signals "manual" — the `docs` skill drives Claude to
// produce the simplified Markdown, which then flows into the render step.

import { CODES, ProviderError, buildPrompt } from "./base.mjs";

export const claudeProvider = {
  name: "claude",

  // Always "available": Claude is the agent. No install or auth to check.
  async detect() {
    return { provider: "claude", installed: true, authenticated: true, manual: true, detail: "in-agent (no subprocess)" };
  },

  // Generation is in-agent. Returning MANUAL tells the engine/CLI to let Claude
  // write the content rather than spawning anything.
  async generate(_content, opts = {}) {
    throw new ProviderError(
      CODES.MANUAL,
      "Claude provider is manual: Claude writes the simplified Markdown itself, then the render step runs.",
      { provider: "claude" }
    );
  },

  // Exposed so the skill/CLI can show Claude exactly what instruction to follow.
  prompt(opts = {}) {
    return buildPrompt(opts);
  },
};
