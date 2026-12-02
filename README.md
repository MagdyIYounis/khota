<div align="center">

# خطة · khota

**Review Claude Code's plans and your code changes in a clean browser page — in Arabic (RTL) or English.**

**راجع خطط Claude Code وتغييرات الكود في صفحة واضحة في المتصفح — بالعربي أو بالإنجليزي.**

[English](#english) · [العربية](#العربية)

![Plan review in Arabic](docs/plan-ar.jpg)

</div>

---

## English

khota is a [Claude Code](https://claude.com/claude-code) plugin with two review pages:

- **Plan review** — when Claude finishes a plan in plan mode, it opens in your browser. Approve it, or comment on any part and send it back for changes.
- **Code review** — run `/khota:review` to see your uncommitted changes as a diff. Click any line number to comment on it, then send your notes to Claude to fix.

It was built for Arabic first: every paragraph, list item and table takes its direction from its own text, so Arabic reads right-to-left, English left-to-right, and code always left-to-right, even when they're mixed on one page. Switch the whole interface between **ع** and **EN** with one click.

![Code review in English](docs/review-en.jpg)

### Features

- **Comment anywhere** — hover a paragraph and click 💬, or select any text and choose *Comment* or *Delete this*. In code review, click a line number (Shift+click for a range).
- **Feedback Claude can act on** — your notes go back as clear markdown: the quoted text or `file:line` with the diff lines, then your comment. It's written in the language you picked.
- **Approve with notes** — approve a plan and still leave notes; Claude follows them while implementing.
- **Arabic & English UI** — mirrored layout, picked automatically from the plan's language and remembered after you switch.
- **Light & dark mode**, adjustable text size, contents sidebar, file list with per-file note counts, and a phone layout.
- **No dependencies** — one Node.js script and static pages. Everything runs on `127.0.0.1`; nothing is uploaded anywhere.

### Install

Requirements: [Node.js](https://nodejs.org) 18+ and git (for code review).

Inside Claude Code:

```
/plugin marketplace add MagdyIYounis/khota
/plugin install khota@khota
```

Then restart Claude Code.

> **Using Plannotator?** Both plugins open on the same plan-mode event, so you'd get two review pages. Turn one off: `claude plugin disable plannotator@plannotator`.

### Usage

| What | How |
|------|-----|
| Review a plan | Use plan mode as usual. When Claude calls `ExitPlanMode`, the plan opens in your browser. |
| Review code changes | `/khota:review` — uncommitted changes vs `HEAD`, including new files |
| Review a whole branch | `/khota:review main` — everything since the branch left `main` |
| Review any markdown file | Ask Claude: "open `docs/spec.md` in khota" |

Shortcuts: `Ctrl+Enter` approves (or saves a comment while typing one), `Esc` closes popups.

### Settings

Set these as environment variables (for example in the `env` block of `~/.claude/settings.json`):

| Variable | Default | Meaning |
|----------|---------|---------|
| `KHOTA_LANG` | `auto` | Language Claude writes plans in: `auto` (the language you write in), `ar`, or `en` |
| `KHOTA_PORT` | `19432` | Port for the review page; a random one is used if it's busy |
| `KHOTA_NO_OPEN` | — | Set to `1` to not open the browser; the URL is printed instead |

### How it works

- `hooks/hooks.json` registers two hooks: on `EnterPlanMode` it tells Claude which language to plan in, and on the `ExitPlanMode` permission request it starts a small local server, opens the plan, and waits for your decision. *Approve* lets the plan through. *Request changes* sends your notes back so Claude revises the plan.
- `/khota:review` runs `git diff` (plus untracked files), serves the review page the same way, and returns your notes to Claude.
- The page loads the IBM Plex Sans Arabic font from Google Fonts; without internet it falls back to your system fonts.

---

<div dir="rtl" align="right">

## العربية

khota (خطة) هو plugin لـ [Claude Code](https://claude.com/claude-code) فيه صفحتين للمراجعة:

- **مراجعة الخطة** — لما Claude يخلص الخطة في plan mode، بتتفتح في المتصفح. توافق عليها، أو تعلّق على أي جزء وترجّعها تتعدّل.
- **مراجعة الكود** — اكتب `/khota:review` عشان تشوف التغييرات اللي لسه متعملهاش commit. دوس على رقم أي سطر عشان تعلّق عليه، وابعت ملاحظاتك لـ Claude يصلّحها.

اتعمل للعربي من الأول: كل فقرة وكل بند في قائمة وكل جدول بياخد اتجاهه من الكلام اللي فيه. العربي من اليمين، والإنجليزي من الشمال، والكود دايمًا من الشمال، حتى لو متلخبطين في نفس الصفحة. وتقدر تقلب الواجهة كلها بين **ع** و **EN** بدوسة.

### المميزات

- **علّق على أي حاجة** — اقف على أي فقرة ودوس 💬، أو حدّد أي نص واختار «تعليق» أو «احذف ده». في مراجعة الكود دوس على رقم السطر، و Shift + دوسة لتحديد أكتر من سطر.
- **ملاحظات Claude يقدر ينفّذها** — ملاحظاتك بتوصله واضحة: الجزء اللي علّقت عليه أو `الملف:السطر` مع السطور نفسها، وبعدها تعليقك، وبنفس اللغة اللي اخترتها.
- **موافقة مع ملاحظات** — توافق على الخطة وتسيب ملاحظات، وClaude يلتزم بيها وهو بينفّذ.
- **واجهة عربي وإنجليزي** — بتتقلب بالكامل، وبتختار اللغة لوحدها حسب الخطة، وبتفتكر اختيارك.
- **وضع فاتح وغامق**، وتكبير وتصغير للخط، وفهرس للخطة، وقايمة ملفات فيها عدد الملاحظات على كل ملف، وشكل مظبوط على الموبايل.
- **من غير أي مكتبات** — سكريبت Node.js واحد وصفحات ثابتة. كل حاجة بتشتغل على جهازك (`127.0.0.1`)، ومفيش حاجة بتترفع على أي مكان.

### التثبيت

المطلوب: [Node.js](https://nodejs.org) نسخة 18 أو أحدث، و git (لمراجعة الكود).

جوه Claude Code:

```
/plugin marketplace add MagdyIYounis/khota
/plugin install khota@khota
```

وبعدها اعمل restart لـ Claude Code.

> **بتستخدم Plannotator؟** الاتنين بيشتغلوا في نفس اللحظة في plan mode، فهتلاقي صفحتين مراجعة. اقفل واحد فيهم: `claude plugin disable plannotator@plannotator`

### الاستخدام

| عاوز إيه | تعمل إيه |
|------|-----|
| تراجع خطة | استخدم plan mode عادي. لما Claude ينادي `ExitPlanMode` الخطة بتتفتح في المتصفح |
| تراجع تغييرات الكود | `/khota:review` — التغييرات اللي لسه متعملهاش commit مقارنة بـ `HEAD`، ومعاها الملفات الجديدة |
| تراجع branch كامل | `/khota:review main` — كل اللي اتغيّر من ساعة ما الـbranch اتفرّع من `main` |
| تراجع أي ملف markdown | اطلب من Claude: «افتح `docs/spec.md` في خطة» |

اختصارات: `Ctrl+Enter` للموافقة (أو لحفظ التعليق وإنت بتكتبه)، و `Esc` يقفل النوافذ الصغيرة.

### الإعدادات

| المتغيّر | الافتراضي | معناه |
|----------|---------|---------|
| `KHOTA_LANG` | `auto` | لغة الخطة: `auto` (نفس اللغة اللي بتكلم بيها Claude)، أو `ar`، أو `en` |
| `KHOTA_PORT` | `19432` | البورت بتاع صفحة المراجعة. لو مشغول بياخد بورت تاني |
| `KHOTA_NO_OPEN` | — | خليه `1` عشان المتصفح ميفتحش لوحده، والرابط بيتطبع بدل كده |

</div>

---

## License

[MIT](LICENSE) © Magdy Mazroa
