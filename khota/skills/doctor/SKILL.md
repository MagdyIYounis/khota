---
name: doctor
description: khota diagnostics — check the documentation engine's environment (Node, config, provider, Gemini CLI install/auth, PDF renderer). Use when the user runs /khota:doctor, asks whether khota docs is set up correctly, or when a docs command fails and you need to find out why.
---

# khota — doctor

Report the documentation engine's environment so problems are obvious before generating anything.

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" doctor          # human-readable
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" doctor --json    # machine-readable
```
(If `CLAUDE_PLUGIN_ROOT` is unset, find `khota.mjs` under `~/.claude/plugins`.)

It checks: Node version, config file path, output dir, the resolved settings, whether the **active provider's CLI** is installed (for `gemini` or `antigravity` — the command it resolves to), and which **PDF renderer** is available (Chrome/Chromium/Edge/Brave or wkhtmltopdf).

Interpreting it:
- The only **hard failure** (exit 1) is an active CLI provider (`gemini`/`antigravity`) whose CLI isn't found. Fix: install/authenticate that CLI, or `config set provider claude`.
- **No PDF renderer** is not a failure — PDF is skipped and HTML is produced instead. To enable PDF, install Google Chrome/Chromium or wkhtmltopdf.
- Gemini authentication can't be proven without a live call; if generation later returns an `auth` error, the user needs to authenticate the Gemini CLI. The free OAuth "Code Assist for individuals" login is being retired by Google — the reliable path is a **Gemini API key** from https://aistudio.google.com/apikey set as `GEMINI_API_KEY` in Claude Code's environment (khota forwards it to the CLI).

Summarize the result for the user and suggest the exact fix for anything marked ✗.
