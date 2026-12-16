---
name: settings
description: khota documentation settings — view or change the engine configuration (provider, model, language, style, formats, autoGenerate, validate, fallback, timeouts). Use when the user runs /khota:settings or asks to see/change khota docs settings.
---

# khota — settings

View or change the documentation engine's configuration. Run from the repo with `node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" ...` (if unset, find `khota.mjs` under `~/.claude/plugins`).

## View
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config list        # full resolved config (env overrides applied)
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config get provider
```

## Change
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set <key> <value>
```
Keys: `provider` (claude|gemini|antigravity), `language` (auto|ar|en), `style` (simplified|technical|concise), `formats` (comma list of md,html,pdf), `autoGenerate` (true|false), `validate` (true|false), `fallback` (none|claude|gemini|antigravity), `gemini.model`, `gemini.timeoutMs`, `gemini.retries`, `antigravity.command`, `antigravity.model`, `antigravity.timeoutMs`, `pdf.renderer` (auto|path).

Values are validated and coerced; an unknown enum value falls back to the default rather than breaking. Config lives at `~/.khota/config.json`; `KHOTA_DOCS_*` env vars override it for a session.

After any change, show the user the resulting value and, if they changed provider to gemini, run `doctor` to confirm it's ready.
