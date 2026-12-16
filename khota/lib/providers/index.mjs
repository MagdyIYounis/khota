// khota docs engine — provider registry & selection. Zero dependencies.

import { claudeProvider } from "./claude.mjs";
import { geminiProvider } from "./gemini.mjs";
import { antigravityProvider } from "./antigravity.mjs";
import { CODES, ProviderError } from "./base.mjs";

export { CODES, ProviderError } from "./base.mjs";

const REGISTRY = {
  claude: claudeProvider,
  gemini: geminiProvider,
  antigravity: antigravityProvider,
};

export function listProviders() {
  return Object.keys(REGISTRY);
}

// Returns the provider or throws — we never silently substitute a different one.
export function getProvider(name) {
  const p = REGISTRY[String(name || "").toLowerCase()];
  if (!p) {
    throw new ProviderError(
      CODES.FAILED,
      `unknown provider "${name}". Known providers: ${listProviders().join(", ")}.`,
      { provider: name }
    );
  }
  return p;
}
