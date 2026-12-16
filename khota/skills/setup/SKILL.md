---
name: setup
description: khota first-time setup — configure the documentation engine (provider, Gemini model, language, writing style, output formats, automatic generation, validation, timeouts, fallback). Use when the user runs /khota:setup, asks to set up or configure khota docs, or when doctor shows the engine isn't ready.
---

# khota — setup

Walk the user through configuring the documentation engine, then persist their choices. Claude stays the default so nothing breaks for existing installs; Gemini is opt-in.

## 1. Show the environment
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" doctor
```
(If `CLAUDE_PLUGIN_ROOT` is unset, find `khota.mjs` under `~/.claude/plugins`.)

## 2. Ask (only what they care about; keep defaults otherwise)
- **Provider** — `claude` (default, no setup), `gemini` (Gemini CLI), or `antigravity` (Google's `agy` CLI). For a CLI provider, re-run doctor and confirm it's found; if not, tell them to install it first, and don't force it.
  - **Gemini auth:** the free OAuth "Code Assist for individuals" login is being retired by Google (it may reject sign-in and point to Antigravity). The reliable alternative is a **Gemini API key** from Google AI Studio (https://aistudio.google.com/apikey): set `GEMINI_API_KEY` in Claude Code's environment (e.g. the `env` block of `~/.claude/settings.json`). khota forwards `GEMINI_API_KEY` (and `GOOGLE_API_KEY`, Vertex vars) to the CLI; it never puts them in the document content.
  - **Antigravity (`agy`):** uses its own `agy login` session. khota runs it sandboxed, in headless print mode, without auto-approving tools — it only returns text, never edits code. Optional model via `antigravity.model` (see `agy models`); leave empty to use agy's default.
- **Gemini model** — e.g. `gemini-2.5-flash` (only if provider is gemini).
- **Language** — `auto` (match the user), `ar`, or `en`.
- **Style** — `simplified` (default), `technical`, or `concise`.
- **Formats** — any of `md`, `html`, `pdf` (PDF needs a local Chrome/Chromium or wkhtmltopdf; doctor reports this).
- **Automatic generation** — `true` to generate docs automatically after plan/code-review approval; default `false`.
- **Validation** — keep `true` (Claude checks generated docs against the original).
- **Fallback** — `none` (default; fail loudly) or an explicit provider; never silent.

## 3. Persist each choice
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set provider gemini
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set gemini.model gemini-2.5-flash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set language auto
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set formats md,html,pdf
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config set autoGenerate true
```
Config is stored at `~/.khota/config.json`. Environment variables (`KHOTA_DOCS_*`) override it per session.

## 4. Confirm
Run `doctor` once more and summarize the final settings. If provider is gemini, remind the user that generation uses their already-authenticated Gemini CLI and sends only sanitized content.
