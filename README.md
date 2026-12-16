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

### Documentation engine

khota can turn a finished plan or technical analysis into **simplified, well-organized documentation** — Markdown, self-contained HTML, and PDF, in English or Arabic (RTL). Claude keeps doing the analysis, requirements and architecture, and **validates** the result against the original so no business rule is lost; the configured **provider** only simplifies and formats.

- **Providers** — **Claude native** (default, no setup), the local **Gemini CLI**, or **Antigravity** (`agy`). The CLI providers run headless and sandboxed, use your existing CLI sign-in, and never make technical decisions or edit source.
- **Commands** — `/khota:setup` (configure), `/khota:settings` (view/change), `/khota:docs` (generate), `/khota:doctor` (diagnose).
- **Safe by design** — secrets are redacted before anything is sent to a provider, originals are never overwritten, generated HTML runs no scripts, it never silently falls back to another provider, and every document says which provider made it.
- **Formats** — PDF uses a local headless Chrome/Chromium (or wkhtmltopdf); if none is installed, HTML is produced instead.
- **Images & diagrams** — your own images (`![alt](path)`) are inlined into the HTML/PDF as base64, and ` ```mermaid ` diagrams are rendered to inline SVG via Chrome (falling back to a code block if unavailable).

Quick start:

```
/khota:setup      # pick provider, language, formats
/khota:doctor     # check Gemini CLI + PDF renderer
/khota:docs       # document the current plan/analysis
```

Settings live in `~/.khota/config.json` (and `KHOTA_DOCS_*` environment variables):

| Variable | Default | Meaning |
|----------|---------|---------|
| `KHOTA_DOCS_PROVIDER` | `claude` | `claude` or `gemini` |
| `KHOTA_DOCS_MODEL` | `gemini-2.5-flash` | Gemini model |
| `KHOTA_DOCS_LANG` | `auto` | `auto`, `ar`, or `en` |
| `KHOTA_DOCS_FORMATS` | `md,html` | any of `md`, `html`, `pdf` |
| `KHOTA_DOCS_AUTO` | `false` | generate docs automatically after approval |
| `KHOTA_DOCS_VALIDATE` | `true` | Claude validates against the original |
| `KHOTA_DOCS_FALLBACK` | `none` | explicit fallback provider; never silent |

Defaults keep Claude as the provider and auto-generation off, so existing installs are unaffected.

Running the tests (no dependencies, Node 18+):

```
node --test khota/tests
```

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

### محرك التوثيق

khota يقدر يحوّل الخطة أو التحليل التقني لـ **توثيق مبسّط ومنظّم** — Markdown و HTML و PDF، بالعربي أو الإنجليزي. Claude هو اللي بيعمل التحليل والمتطلبات والـ architecture، وكمان **بيراجع** الناتج على الأصل عشان ميضيعش أي قاعدة شغل؛ والـ **مزوّد** المختار بس بيبسّط وينسّق.

- **المزوّدين** — **Claude** (الافتراضي، من غير أي إعداد)، أو **Gemini CLI** المحلي، أو **Antigravity** (`agy`). الـ CLI providers بيشتغلوا headless وفي sandbox، بيستخدموا تسجيل دخولك الموجود، وعمرهم ما بياخدوا قرارات تقنية ولا بيعدّلوا الكود.
- **الأوامر** — `/khota:setup` للإعداد، و `/khota:settings` للعرض والتعديل، و `/khota:docs` للإنشاء، و `/khota:doctor` للفحص.
- **آمن من التصميم** — الأسرار بتتشال قبل ما أي حاجة تتبعت للمزوّد، والملف الأصلي عمره ما بيتكتب فوقه، والـ HTML المتولّد مبيشغّلش أي scripts، ومفيش تحويل صامت لمزوّد تاني، وكل مستند بيقول مين اللي عمله.
- **الصيغ** — الـ PDF بيستخدم Chrome/Chromium محلي (أو wkhtmltopdf)؛ لو مفيش، بيطلّع HTML بدلها.
- **الصور والمخططات** — صورك (`![alt](path)`) بتتدمج جوّه الـ HTML/PDF كـ base64، ومخططات ` ```mermaid ` بتتحوّل لصور SVG عن طريق Chrome (ولو مش متاح بترجع بلوك كود).

الإعدادات في `~/.khota/config.json` (ومتغيّرات البيئة `KHOTA_DOCS_*`). القيم الافتراضية بتخلّي Claude هو المزوّد والتوليد التلقائي مقفول، فالتثبيتات الحالية مش هتتأثر.

لتشغيل الاختبارات (من غير أي مكتبات، Node 18+):

```
node --test khota/tests
```

</div>

---

## License

[MIT](LICENSE) © Magdy Mazroa
