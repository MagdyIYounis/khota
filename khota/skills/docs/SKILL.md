---
name: docs
description: khota documentation engine — turn technical analysis or a plan into simplified, well-organized documentation (Markdown, HTML, PDF; English or Arabic/RTL). Use when the user asks to document/explain/simplify a plan, analysis, spec or technical write-up ("اعمل توثيق", "بسّط الكلام ده", "document this", "/khota:docs"), or automatically after plan/code review when auto-generation is on. Claude does the analysis and validates the result; the configured provider (Claude native or the local Gemini CLI) does the simplifying and formatting.
---

# khota — documentation engine

You (Claude) remain responsible for analysis, requirements, architecture and **validation**. The documentation **provider** only simplifies, organizes and formats. The provider never makes technical decisions and never edits source code.

Run every CLI step from the repo with `node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" ...` (if `CLAUDE_PLUGIN_ROOT` is unset, find `khota.mjs` under `~/.claude/plugins`).

## 0. Know the config
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config list
```
Note `provider` (`claude` | `gemini` | `antigravity`), `language`, `style`, `formats`, `validate`, `fallback`. If the provider is a CLI one (`gemini` or `antigravity`), first confirm it's ready:
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" doctor
```
If doctor reports the provider's CLI not installed / not authenticated, **stop and tell the user** — do not silently use Claude instead. Offer to switch provider explicitly (`config set provider claude`) only with their OK.

## 1. Prepare (save original + sanitize)
Write the technical content to a markdown file (the plan, the analysis, the approved spec), then:
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" docs prepare --input <technical>.md
```
This saves the **original untouched**, writes a **sanitized** copy (secrets redacted), and refuses to run on already-generated docs (recursion guard). Report the redaction count to the user if any secrets were removed.

## 2. Simplify (provider-specific)
**If provider is `claude`:** *you* write the simplified Markdown yourself to `<name>.simplified.md` in the output dir (path shown by prepare). Follow the default style: plain language, explain terms, cover what/why/how, step-by-step, examples, tables and Mermaid diagrams where helpful, match the user's language (Arabic → keep code/paths in English backticks, start lines with an Arabic word for RTL). **Preserve every business rule, requirement, number and edge case.** Do not add new decisions.

**If provider is a CLI one (`gemini` or `antigravity`):**
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" docs generate --input <name>.sanitized.md --name <name>
```
(`antigravity` runs the `agy` CLI in sandboxed headless print mode — it only returns text; it does not edit code.)
- Exit 0 → `out` is the simplified Markdown path.
- Non-zero with `error.code` (`auth`, `quota`, `timeout`, `invalid-output`, `not-installed`, `failed`) → **report it to the user and stop.** Do not fall back on your own.
- Exit 3 with `fallback:true` → the user configured an explicit fallback; tell them it's being used, then produce the content with the fallback provider (if `to` is `claude`, you write it).

## 3. Validate (you, always, unless `validate` is false)
Read the **original** and the **simplified** side by side. Enumerate every business rule, requirement, constraint, number and edge case in the original. Confirm each one is present and accurate in the simplified version. Fix any omission or distortion by editing the simplified Markdown file directly. This step is why Claude stays in the loop — never skip it when `validate` is true.

## 4. Render final formats
```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" docs render --simplified <name>.simplified.md --original <technical>.md --formats md,html,pdf --lang auto --provider <provider>
```
Pass the real provider so the output is correctly attributed. `--formats`/`--lang` are optional overrides of the config. If PDF is skipped (no renderer), the JSON `notes` explains why and HTML is produced instead — pass that note to the user.

## 5. Report
Give the user the output **paths** and say **which provider generated** them. Never claim a provider made something it didn't.
