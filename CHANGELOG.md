# Changelog

All notable changes to khota are documented here. This project adheres to
[Semantic Versioning](https://semver.org/).

## [1.2.0] — 2026-12-16

### Added — Multi-provider documentation engine

A production documentation engine that turns technical analysis and plans into
simplified, well-organized docs. Claude stays responsible for analysis,
requirements, architecture and **validation**; the configured provider only
simplifies, organizes and formats.

- **Providers** — an extensible provider abstraction (`khota/lib/providers/`):
  - **Claude native** (default): Claude writes the simplified Markdown itself —
    no API key, no subprocess.
  - **Gemini CLI**: runs the locally installed, already-authenticated Gemini CLI
    in headless mode via a safe `spawn` (argument array, content on stdin, no
    shell, isolated temp workdir, **no tool auto-approval**). No separate API key
    required when CLI auth is configured. Authentication works via the Gemini
    CLI's own OAuth creds (under `$HOME`) or a `GEMINI_API_KEY` — khota forwards
    an allowlist of auth vars (`GEMINI_API_KEY`, `GOOGLE_API_KEY`, Vertex vars)
    to the CLI and nothing else.
  - **Antigravity (`agy`)**: Google's agentic CLI, driven in sandboxed headless
    print mode (`--sandbox`, no `--dangerously-skip-permissions`, isolated cwd) so
    it only returns text and never edits code. Uses its own `agy login` session.
    Shared subprocess machinery (`lib/providers/subprocess.mjs`) backs both CLI
    providers.
- **New skills / commands** — `/khota:docs`, `/khota:setup`, `/khota:settings`,
  `/khota:doctor` (added as skills, consistent with `/khota:review`).
- **Persistent configuration** at `~/.khota/config.json`, overridable per session
  by `KHOTA_DOCS_*` environment variables: provider, Gemini model, language,
  writing style, output formats, automatic generation, validation, timeout/retry,
  and fallback behavior.
- **Output formats** — original technical Markdown (saved untouched), simplified
  Markdown, responsive **self-contained HTML** (khota design tokens, light/dark,
  per-block RTL), and **PDF** via a detected local renderer (headless
  Chrome/Chromium/Edge/Brave or wkhtmltopdf); when none is found, PDF is skipped
  and HTML is produced instead.
- **Images & diagrams** — Markdown `![alt](path)` images are supported; local
  files are inlined as base64 so the HTML/PDF stay self-contained. Fenced
  ```mermaid blocks are rendered to **inline SVG** server-side via the detected
  headless Chrome (no script in the output); if Chrome/Mermaid is unavailable the
  diagram gracefully falls back to a code block. Optional `ui/vendor/mermaid.min.js`
  makes diagram rendering fully offline.
- **Arabic & RTL** throughout: each block takes its direction from its own text,
  so Arabic is RTL, English LTR and code LTR, even when mixed.
- **Workflow integration** — after plan approval or code review, docs can be
  generated automatically when `autoGenerate` is enabled (off by default).
- **Automated tests** — 48 tests on Node's built-in runner (`node --test
  khota/tests`), including a mocked Gemini CLI, RTL rendering, content
  preservation, security/sanitization, provider failures and existing-workflow
  compatibility. Zero runtime dependencies.

### Security & reliability

- Secrets (API keys, AWS keys, tokens, JWTs, private keys, `SECRET=`/`TOKEN=`
  assignments) are **redacted before any content leaves Claude** for a provider.
- **Never silently falls back** to another provider: provider failures
  (quota, timeout, auth, invalid output, not-installed) are classified and
  reported; any fallback is explicit and announced.
- **Never overwrites** the original document (distinct output paths; render
  refuses to clobber the source).
- **Recursion guard**: generated files carry a `khota:generated` marker and the
  engine refuses to document generated output or files inside its output dir.
- Generated **HTML never executes untrusted scripts**: the Markdown renderer
  escapes all content and strips raw HTML/`<script>`.
- Every generated document **reports which provider produced it**.

### Changed

- `khota/bin/khota.mjs` gained `doctor`, `config` and `docs` modes. The existing
  `hook`, `context`, `annotate` and `review` modes are unchanged. Internal
  helpers are now exported for tests; the CLI only dispatches when run directly.
- **Backward compatible**: defaults keep Claude as the provider and
  auto-generation off, so existing installs behave exactly as before.

## [1.1.0]

- Plan review (on `ExitPlanMode`) and code review (`/khota:review`) in a local
  browser page, Arabic (RTL) or English.
