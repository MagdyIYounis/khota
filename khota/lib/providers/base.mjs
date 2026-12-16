// khota docs engine — provider contract & shared helpers. Zero dependencies.

// A single error type with a machine-readable `code`, so callers can react
// (and so we can test classification) without string-matching messages.
export const CODES = Object.freeze({
  NOT_INSTALLED: "not-installed",
  NO_AUTH: "auth",
  QUOTA: "quota",
  TIMEOUT: "timeout",
  INVALID_OUTPUT: "invalid-output",
  FAILED: "failed",
  MANUAL: "manual", // the Claude provider generates in-agent, not via subprocess
});

export class ProviderError extends Error {
  constructor(code, message, { provider, cause } = {}) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.provider = provider;
    if (cause) this.cause = cause;
  }
}

// The one instruction every provider shares. It pins the separation of concerns:
// the provider only simplifies/organizes/visualizes and must preserve every rule.
// `delivery` controls the last line: "stdin" (content piped) or "inline" (content
// appended to the prompt by the caller).
export function buildPrompt({ style = "simplified", language = "auto", delivery = "stdin" } = {}) {
  const lang =
    language === "ar"
      ? "Write the documentation in Arabic. Keep code, file paths, commands and identifiers in English inside backticks."
      : language === "en"
      ? "Write the documentation in English."
      : "Write the documentation in the same language as the source content (Arabic or English). For Arabic, keep code/paths/identifiers in English inside backticks and start each line with an Arabic word so RTL is detected.";

  const styleLine =
    style === "technical"
      ? "Keep technical depth; improve structure and readability only."
      : style === "concise"
      ? "Be brief: short sections, tight sentences, only the essentials."
      : "Use plain, natural language. Explain technical terms. Cover what / why / how. Add step-by-step explanations, practical examples, tables, and diagrams. For diagrams, emit fenced ```mermaid code blocks (flowchart, sequence, etc.) — khota renders them to images. Reference images with standard Markdown ![alt](path) when relevant.";

  return [
    "You are a documentation writer. You are given technical content that was already analyzed and decided by someone else.",
    "Your ONLY job is to rewrite it as clear, well-organized documentation in Markdown.",
    "",
    "STRICT RULES:",
    "- Do NOT make architectural or technical decisions. Do NOT invent requirements.",
    "- Do NOT modify, suggest changes to, or execute any source code.",
    "- Preserve EVERY business rule, requirement, constraint, number and edge case from the source. Losing one is a failure.",
    "- Output Markdown only. No preamble, no sign-off, no commentary about the task.",
    "- Do not include <script> tags or raw HTML.",
    "",
    styleLine,
    lang,
    "",
    delivery === "inline" ? "Rewrite the technical content given below." : "The technical content follows on standard input.",
  ].join("\n");
}

// Minimal shape check on provider output so we never pass junk downstream.
export function assertUsableOutput(text, provider) {
  const t = String(text ?? "").trim();
  if (!t) throw new ProviderError(CODES.INVALID_OUTPUT, `${provider}: empty output`, { provider });
  return t;
}
