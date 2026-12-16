---
name: khota
description: خطة (khota) — plan and file review in a browser page that supports Arabic (RTL) and English. Use when writing a plan in plan mode (the plan opens for review automatically), or when the user asks to review/annotate a markdown file ("افتح في خطة", "راجع الملف ده", "khota"). For reviewing code changes use the khota:review skill instead.
---

# khota — plan & file review (Arabic / English)

The review page has an **ع / EN** switch; the user's feedback comes back in the language they picked.

## In plan mode

The plugin's hook opens the plan in the browser when you call `ExitPlanMode`.
The user approves it or sends feedback (comments on specific parts + a general note).

Write the plan in the language the user writes to you in. When it's Arabic:

- Keep code, file paths, commands, identifiers and technical terms in English inside `backticks` or code blocks.
- Start each heading, list item and paragraph with an Arabic word when possible — each line's direction is taken from its first letter:
  `- عدّل الملف \`UserService.java\`` reads right-to-left, while `` - `UserService.java`: عدّله `` may read left-to-right.
- In tables, give the first column an Arabic header.

After the review:

- **Denied** — read every note, revise the plan, call `ExitPlanMode` again with the new version.
- **Approved with notes** — the notes are appended to the end of the approved plan under a "notes given with the approval" heading; follow them while implementing.

## Reviewing any markdown file

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" annotate "<absolute-path-to-file.md>"
```

- Run it with `run_in_background: true` (it waits for the user), then end your turn; you're notified when it finishes.
- The output is the user's notes; apply them to the file.
- If `CLAUDE_PLUGIN_ROOT` is not set, find `khota.mjs` under `~/.claude/plugins`.

## Documentation (optional)

After a plan is **approved**, the documentation engine can turn it into simplified docs (Markdown / HTML / PDF, Arabic or English). This is **off by default**. Only act on it when the user's config has `autoGenerate` on, or when the user asks:

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config get autoGenerate
```

If it's `true` (or the user asks to document the plan), follow the **`docs` skill**: it saves the original, sanitizes it, has the configured provider simplify it, you validate the result against the original, then it renders the final formats and reports the paths. Never generate docs automatically when `autoGenerate` is `false`.

## Settings (environment variables)

- `KHOTA_LANG=auto|ar|en` — language Claude writes plans in (default `auto`: the user's language).
- `KHOTA_PORT=<n>` — port (default `19432`; a random one is used if it's busy).
- `KHOTA_NO_OPEN=1` — don't open the browser; the URL is printed to stderr.
