---
name: review
description: khota code review — opens the current git changes in a browser review page (Arabic RTL or English) where the user comments on specific lines, then returns their feedback. Use when the user asks to review the code/changes/diff with khota, says "راجع الكود" / "مراجعة كود" / "افتح التغييرات في خطة", or runs /khota:review. Optional argument: a branch or ref to compare against (e.g. main).
---

# khota — code review

Opens the working-tree changes in a review page. The user comments on lines (click a line number; Shift+click for a range), adds a general note, then picks **Approve** or **Request changes**.

## Run it

From the repository the user is working in:

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" review            # uncommitted changes vs HEAD (+ new untracked files)
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" review main       # everything since this branch left main (+ uncommitted)
```

- Pass the user's argument (a branch/ref) through when they give one.
- Run it with `run_in_background: true`: it waits until the user submits. Tell the user the review page is open (the URL is printed to stderr, default `http://127.0.0.1:19432/`), then end your turn; you are notified when it finishes.
- If `CLAUDE_PLUGIN_ROOT` is not set, find `khota.mjs` under `~/.claude/plugins`.

## When it finishes

The output is the user's feedback, in the language they chose on the page (Arabic or English):

- **Request changes** — each note names `file:line`, shows the diff lines, then the comment. Fix every note, then tell the user briefly what you changed per note. Offer to open the review again.
- **Approve with notes** — the notes are optional suggestions; mention which you'd apply and ask before changing code.
- **Approve, no notes** — the changes are accepted; just confirm.

Reply to the user in the same language as the feedback.

## Documentation (optional)

After changes are **approved**, the documentation engine can produce a simplified write-up of what changed (Markdown / HTML / PDF, Arabic or English). This is **off by default**. Act on it only when `autoGenerate` is on or the user asks:

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/khota.mjs" config get autoGenerate
```

When enabled or requested, follow the **`docs` skill** (save original → sanitize → provider simplifies → you validate against the original → render formats → report paths). Never generate docs automatically when `autoGenerate` is `false`.
