// khota — shared shell, i18n and annotation plumbing for the plan and code review pages.
"use strict";

const I18N = {
  ar: {
    "brand.plan": "خطة · مراجعة خطة",
    "brand.annotate": "خطة · مراجعة ملف",
    "brand.review": "خطة · مراجعة كود",
    "title.plan": "مراجعة الخطة",
    "title.review": "مراجعة الكود",
    "tool.fontDown": "تصغير الخط",
    "tool.fontUp": "تكبير الخط",
    "tool.theme": "الوضع الفاتح / الغامق",
    "tool.lang": "English",
    "tool.notes": "الملاحظات",
    "notes": "الملاحظات",
    "general": "ملاحظة عامة",
    "general.ph": "أي حاجة عاوز Claude ياخد باله منها…",
    "empty.plan": "لسه مفيش ملاحظات.<br>حدّد أي نص، أو دوس <b>💬</b> اللي بيظهر جنب أي فقرة.",
    "empty.review": "لسه مفيش ملاحظات.<br>دوس على رقم أي سطر عشان تعلّق عليه، و<b>Shift</b> + دوسة لتحديد أكتر من سطر.",
    "summary.plan": "اقرا الخطة، وعلّق على أي جزء",
    "summary.review": "راجع التغييرات، وعلّق على أي سطر",
    "summary.count": "<b>{n}</b> {unit}",
    "summary.one": "ملاحظة",
    "summary.many": "ملاحظات",
    "summary.general": " + ملاحظة عامة",
    "btn.deny": "اطلب تعديلات",
    "btn.approve": "موافقة",
    "btn.approveNotes": "موافقة مع الملاحظات",
    "act.comment": "تعليق",
    "act.delete": "احذف ده",
    "pill.comment": "تعليق",
    "pill.delete": "حذف",
    "pop.ph": "اكتب تعليقك…",
    "pop.save": "حفظ",
    "pop.cancel": "إلغاء",
    "pop.hint": "للحفظ",
    "toast.added": "اتضاف التعليق",
    "toast.deleted": "اتعلّم للحذف",
    "toast.fail": "مقدرتش أوصل لـ Claude — اتأكد إن الجلسة لسه شغالة",
    "remove": "امسح",
    "block.add": "علّق على الجزء ده",
    "copy": "نسخ",
    "copied": "اتنسخ ✓",
    "toc": "محتوى الخطة",
    "meta.waiting": "مستنية موافقتك",
    "meta.file": "مراجعة ملف",
    "meta.read": "{n} دقيقة قراءة",
    "loading": "جاري التحميل…",
    "loadFail": "مقدرتش أحمّل البيانات.",
    "done.approved": "تمت الموافقة",
    "done.sent": "اتبعتت الملاحظات",
    "done.plan.ok": "Claude هيبدأ التنفيذ دلوقتي. تقدر تقفل الصفحة دي.",
    "done.plan.okNotes": "Claude هيبدأ التنفيذ وهياخد ملاحظاتك في اعتباره. تقدر تقفل الصفحة دي.",
    "done.plan.revise": "Claude هيعدّل الخطة ويبعتهالك تاني. تقدر تقفل الصفحة دي.",
    "done.review.ok": "Claude هيعرف إن التغييرات تمام. تقدر تقفل الصفحة دي.",
    "done.review.okNotes": "اتبعتت ملاحظاتك كاقتراحات. تقدر تقفل الصفحة دي.",
    "done.review.revise": "Claude هيصلّح الكود حسب ملاحظاتك. تقدر تقفل الصفحة دي.",
    "files": "الملفات",
    "noChanges": "مفيش تغييرات",
    "noChanges.sub": "مفيش أي تعديل مقارنة بـ {base}",
    "binary": "ملف binary — مش هيتعرض",
    "noContent": "اتنقل أو اتغيّرت صلاحياته من غير تعديل في المحتوى",
    "st.added": "جديد",
    "st.deleted": "اتمسح",
    "st.renamed": "اتنقل",
    "st.modified": "متعدّل",
    "collapse": "طيّ",
    "expand": "اعرض",
    "large": "تغييرات كبيرة ({n} سطر) — دوس عشان تعرضها",
    "meta.files": "{n} ملفات",
    "meta.base": "مقارنة بـ {base}",
    "line": "سطر {a}",
    "lines": "سطور {a}–{b}",
    "line.add": "علّق على السطر ده",
  },
  en: {
    "brand.plan": "Khota · Plan review",
    "brand.annotate": "Khota · File review",
    "brand.review": "Khota · Code review",
    "title.plan": "Plan review",
    "title.review": "Code review",
    "tool.fontDown": "Smaller text",
    "tool.fontUp": "Larger text",
    "tool.theme": "Light / dark",
    "tool.lang": "عربي",
    "tool.notes": "Notes",
    "notes": "Notes",
    "general": "General note",
    "general.ph": "Anything Claude should keep in mind…",
    "empty.plan": "No notes yet.<br>Select any text, or click <b>💬</b> next to any paragraph.",
    "empty.review": "No notes yet.<br>Click a line number to comment on it; <b>Shift</b>+click to select a range.",
    "summary.plan": "Read the plan and comment on any part",
    "summary.review": "Review the changes and comment on any line",
    "summary.count": "<b>{n}</b> {unit}",
    "summary.one": "note",
    "summary.many": "notes",
    "summary.general": " + general note",
    "btn.deny": "Request changes",
    "btn.approve": "Approve",
    "btn.approveNotes": "Approve with notes",
    "act.comment": "Comment",
    "act.delete": "Delete this",
    "pill.comment": "Comment",
    "pill.delete": "Delete",
    "pop.ph": "Write your comment…",
    "pop.save": "Save",
    "pop.cancel": "Cancel",
    "pop.hint": "to save",
    "toast.added": "Comment added",
    "toast.deleted": "Marked for deletion",
    "toast.fail": "Couldn't reach Claude — is the session still running?",
    "remove": "Remove",
    "block.add": "Comment on this",
    "copy": "Copy",
    "copied": "Copied ✓",
    "toc": "Contents",
    "meta.waiting": "Awaiting your approval",
    "meta.file": "File review",
    "meta.read": "{n} min read",
    "loading": "Loading…",
    "loadFail": "Couldn't load the data.",
    "done.approved": "Approved",
    "done.sent": "Feedback sent",
    "done.plan.ok": "Claude will start now. You can close this page.",
    "done.plan.okNotes": "Claude will start now and keep your notes in mind. You can close this page.",
    "done.plan.revise": "Claude will revise the plan and send it back. You can close this page.",
    "done.review.ok": "Claude will know the changes look good. You can close this page.",
    "done.review.okNotes": "Your notes were sent as suggestions. You can close this page.",
    "done.review.revise": "Claude will address your feedback. You can close this page.",
    "files": "Files",
    "noChanges": "No changes",
    "noChanges.sub": "Nothing changed compared to {base}",
    "binary": "Binary file — not shown",
    "noContent": "Moved or mode changed, no content changes",
    "st.added": "Added",
    "st.deleted": "Deleted",
    "st.renamed": "Renamed",
    "st.modified": "Modified",
    "collapse": "Collapse",
    "expand": "Expand",
    "large": "Large diff ({n} lines) — click to show",
    "meta.files": "{n} files",
    "meta.base": "against {base}",
    "line": "line {a}",
    "lines": "lines {a}–{b}",
    "line.add": "Comment on this line",
  },
};

const ICONS = `<svg width="0" height="0" style="position:absolute">
  <symbol id="i-comment" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></symbol>
  <symbol id="i-trash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></symbol>
  <symbol id="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></symbol>
  <symbol id="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/></symbol>
  <symbol id="i-notes" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h8M4 6h.01M4 12h.01M4 18h.01"/></symbol>
  <symbol id="i-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-file" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/></symbol>
</svg>`;

/* ================= direction helpers ================= */
const RTL_RE = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const LTR_RE = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;
function firstStrongDir(text) {
  for (const ch of text) {
    if (RTL_RE.test(ch)) return "rtl";
    if (LTR_RE.test(ch)) return "ltr";
  }
  return null;
}
function isMostlyArabic(text) {
  const prose = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  const rtl = (prose.match(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g) || []).length;
  const ltr = (prose.match(/[A-Za-z]/g) || []).length;
  return rtl >= ltr * 0.3 && rtl > 0;
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ================= the shell ================= */
const Khota = {
  mode: "plan",
  lang: "ar",
  annotations: [],
  nextId: 1,
  hooks: { describe: null, onRemove: null, focus: null, onLang: null },
  $: (id) => document.getElementById(id),

  store: {
    get(k, d) { try { return localStorage.getItem("khota." + k) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("khota." + k, v); } catch { /* private mode */ } },
  },

  t(key, vars = {}) {
    const s = (I18N[this.lang] && I18N[this.lang][key]) ?? I18N.ar[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
  },

  // Builds the parts both pages share; the page fills #side-start and #main.
  mount(mode) {
    this.mode = mode;
    document.body.insertAdjacentHTML("afterbegin", `${ICONS}
<header class="topbar">
  <div class="brand">
    <div class="logo">خ</div>
    <div class="brand-text">
      <div class="name" id="brand-name"></div>
      <div class="title" id="title"></div>
    </div>
  </div>
  <span class="spacer"></span>
  <div class="tools">
    <button class="icon-btn lang" id="lang"></button>
    <span class="sep"></span>
    <button class="icon-btn" id="font-down">A-</button>
    <button class="icon-btn" id="font-up">A+</button>
    <button class="icon-btn" id="theme"></button>
    <button class="icon-btn notes-toggle" id="notes-toggle"><svg><use href="#i-notes"/></svg><span class="badge zero" id="count-m">0</span></button>
  </div>
</header>`);
    document.body.insertAdjacentHTML("beforeend", `
<div class="scrim" id="scrim"></div>
<div class="actionbar">
  <span class="summary" id="summary"></span>
  <button class="btn revise" id="btn-deny" disabled><svg><use href="#i-edit"/></svg><span data-i18n="btn.deny"></span></button>
  <button class="btn primary" id="btn-approve"><svg><use href="#i-check"/></svg><span id="approve-label"></span> <span class="kbd">Ctrl ↵</span></button>
</div>
<div class="floating" id="toolbar">
  <button data-act="comment"><svg><use href="#i-comment"/></svg><span data-i18n="act.comment"></span></button>
  <button data-act="delete"><svg><use href="#i-trash"/></svg><span data-i18n="act.delete"></span></button>
</div>
<div class="floating" id="pop">
  <div class="loc" id="pop-loc" hidden></div>
  <div class="q" id="pop-q"></div>
  <textarea id="pop-text" rows="3" data-i18n-ph="pop.ph"></textarea>
  <div class="row">
    <span class="hint"><span class="kbd">Ctrl ↵</span> <span data-i18n="pop.hint"></span></span>
    <button class="btn ghost" id="pop-cancel" data-i18n="pop.cancel"></button>
    <button class="btn primary" id="pop-save" data-i18n="pop.save"></button>
  </div>
</div>
<div class="toast" id="toast"></div>
<div id="done"><div>
  <div class="circle"><svg><use href="#i-check" id="done-icon"/></svg></div>
  <h2 id="done-title"></h2>
  <p id="done-sub"></p>
</div></div>`);

    const panel = this.$("panel");
    panel.innerHTML = `
<section class="card notes-card">
  <div class="card-head"><h2 data-i18n="notes"></h2><span class="badge zero" id="count">0</span></div>
  <div id="notes-list"></div>
</section>
<section class="card">
  <div class="card-head"><h2 data-i18n="general"></h2></div>
  <textarea id="feedback" data-i18n-ph="general.ph"></textarea>
</section>`;

    this.initTools();
    this.initPop();
    this.$("feedback").addEventListener("input", () => this.updateBar());
    this.$("btn-approve").onclick = () => this.send(true);
    this.$("btn-deny").onclick = () => this.send(false);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && document.activeElement !== this.$("pop-text")) { e.preventDefault(); this.send(true); }
      if (e.key === "Escape") { this.hideFloating(); this.$("scrim").click(); }
    });
  },

  initTools() {
    const root = document.documentElement;
    const applyTheme = (t) => {
      root.dataset.theme = t;
      this.$("theme").innerHTML = `<svg><use href="#i-${t === "dark" ? "sun" : "moon"}"/></svg>`;
    };
    applyTheme(this.store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    this.$("theme").onclick = () => {
      const t = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(t); this.store.set("theme", t);
    };
    let fs = +this.store.get("fs", 17);
    const applyFs = () => root.style.setProperty("--fs", fs + "px");
    applyFs();
    this.$("font-up").onclick = () => { fs = Math.min(24, fs + 1); applyFs(); this.store.set("fs", fs); };
    this.$("font-down").onclick = () => { fs = Math.max(12, fs - 1); applyFs(); this.store.set("fs", fs); };
    this.$("lang").onclick = () => { this.setLang(this.lang === "ar" ? "en" : "ar"); this.store.set("lang", this.lang); };
    const panel = this.$("panel"), scrim = this.$("scrim");
    this.$("notes-toggle").onclick = () => { panel.classList.add("open"); scrim.classList.add("open"); };
    scrim.onclick = () => { panel.classList.remove("open"); scrim.classList.remove("open"); };
  },

  // The UI language; content keeps its own direction per block.
  setLang(lang) {
    this.lang = lang === "en" ? "en" : "ar";
    const root = document.documentElement;
    root.lang = this.lang;
    root.dir = this.lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.innerHTML = this.t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = this.t(el.dataset.i18nPh)));
    document.querySelectorAll("[data-i18n-title]").forEach((el) => (el.title = this.t(el.dataset.i18nTitle)));
    this.$("lang").textContent = this.lang === "ar" ? "EN" : "ع";
    this.$("lang").title = this.t("tool.lang");
    this.$("font-down").title = this.t("tool.fontDown");
    this.$("font-up").title = this.t("tool.fontUp");
    this.$("theme").title = this.t("tool.theme");
    this.$("notes-toggle").title = this.t("tool.notes");
    this.$("brand-name").textContent = this.t("brand." + this.mode);
    this.renderNotes();
    this.hooks.onLang?.();
  },

  /* ---------- floating UI ---------- */
  toast(msg) {
    const t = this.$("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(this._toast);
    this._toast = setTimeout(() => t.classList.remove("show"), 1600);
  },
  placeNear(el, rect, prefer = "below") {
    el.style.display = el.id === "toolbar" ? "flex" : "block";
    const w = el.offsetWidth, h = el.offsetHeight;
    const vw = document.documentElement.clientWidth;
    let left = rect.left + rect.width / 2 - w / 2;
    left = Math.max(12, Math.min(left, vw - w - 12));
    let top = prefer === "below" ? rect.bottom + 10 : rect.top - h - 10;
    if (prefer !== "below" && top < 72) top = rect.bottom + 10;
    if (top + h > window.innerHeight - 90) top = Math.max(72, rect.top - h - 10);
    el.style.left = left + window.scrollX + "px";
    el.style.top = top + window.scrollY + "px";
  },
  hideFloating() {
    this.$("toolbar").style.display = "none";
    this.$("pop").style.display = "none";
    this._popSave = null;
    this.hooks.onPopClose?.();
  },

  // Opens the comment box. onSave(text) is called with the comment.
  openPop({ rect, quote, code = false, loc = "", onSave }) {
    const q = this.$("pop-q");
    q.textContent = code ? quote.split("\n").slice(0, 4).join("\n") : quote.slice(0, 220);
    q.classList.toggle("code", code);
    const l = this.$("pop-loc");
    l.hidden = !loc;
    l.textContent = loc;
    const ta = this.$("pop-text");
    ta.value = "";
    this._popSave = onSave;
    this.placeNear(this.$("pop"), rect, "below");
    ta.focus({ preventScroll: true });
  },
  updatePop({ quote, loc, code }) {
    const q = this.$("pop-q");
    q.textContent = code ? quote.split("\n").slice(0, 4).join("\n") : quote.slice(0, 220);
    this.$("pop-loc").textContent = loc || "";
  },
  initPop() {
    const ta = this.$("pop-text");
    const save = () => {
      if (!this._popSave) return;
      if (!ta.value.trim()) { ta.focus(); return; }
      const fn = this._popSave;
      this._popSave = null;
      fn(ta.value);
    };
    this.$("pop-save").onclick = save;
    this.$("pop-cancel").onclick = () => { this.hideFloating(); window.getSelection()?.removeAllRanges(); };
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
      if (e.key === "Escape") this.$("pop-cancel").click();
    });
  },

  /* ---------- annotations ---------- */
  add(a) {
    a.id = this.nextId++;
    this.annotations.push(a);
    this.hideFloating();
    this.renderNotes();
    this.toast(this.t(a.type === "delete" ? "toast.deleted" : "toast.added"));
    return a;
  },
  remove(id) {
    const i = this.annotations.findIndex((a) => a.id === id);
    if (i < 0) return;
    const [a] = this.annotations.splice(i, 1);
    this.hooks.onRemove?.(a);
    this.renderNotes();
  },
  renderNotes() {
    const list = this.$("notes-list");
    if (!list) return;
    const n = this.annotations.length;
    for (const el of [this.$("count"), this.$("count-m")]) { el.textContent = n; el.classList.toggle("zero", n === 0); }
    if (!n) {
      list.innerHTML = `<div class="empty"><div class="ill"><svg><use href="#i-comment"/></svg></div>${this.t(this.mode === "review" ? "empty.review" : "empty.plan")}</div>`;
    } else {
      list.innerHTML = "";
      this.annotations.forEach((a, i) => {
        const d = this.hooks.describe ? this.hooks.describe(a) : { quote: a.quote };
        const el = document.createElement("div");
        el.className = "note" + (a.type === "delete" ? " del" : "");
        el.dataset.id = a.id;
        el.innerHTML = `<div class="top"><span class="num">#${i + 1}</span>
          <span class="pill ${a.type === "delete" ? "del" : ""}">${this.t(a.type === "delete" ? "pill.delete" : "pill.comment")}</span>
          ${d.loc ? `<span class="loc" title="${esc(d.loc)}">${esc(d.loc)}</span>` : ""}
          <button class="x" title="${this.t("remove")}"><svg width="14" height="14"><use href="#i-x"/></svg></button></div>
          <div class="q${d.code ? " code" : ""}"></div>${a.comment ? '<div class="c"></div>' : ""}`;
        el.querySelector(".q").textContent = d.code ? d.quote.split("\n").slice(0, 2).join("\n") : d.quote;
        if (a.comment) el.querySelector(".c").textContent = a.comment;
        el.querySelector(".x").onclick = (e) => { e.stopPropagation(); this.remove(a.id); };
        el.onclick = () => {
          this.$("panel").classList.remove("open");
          this.$("scrim").classList.remove("open");
          this.hooks.focus?.(a);
        };
        list.appendChild(el);
      });
    }
    this.updateBar();
  },
  flashNote(id) {
    const card = this.$("notes-list").querySelector(`.note[data-id="${id}"]`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
  },
  updateBar() {
    const n = this.annotations.length;
    const hasGeneral = this.$("feedback")?.value.trim().length > 0;
    const has = n > 0 || hasGeneral;
    this.$("btn-deny").disabled = !has;
    this.$("approve-label").textContent = this.t(has ? "btn.approveNotes" : "btn.approve");
    this.$("summary").innerHTML = has
      ? (n ? this.t("summary.count", { n, unit: this.t(n === 1 ? "summary.one" : "summary.many") }) : "") + (hasGeneral ? this.t("summary.general") : "")
      : this.t(this.mode === "review" ? "summary.review" : "summary.plan");
  },

  /* ---------- submit ---------- */
  async send(approved) {
    if (this._sent) return;
    this._sent = true;
    const payload = {
      approved,
      lang: this.lang,
      annotations: this.annotations.map(({ id, ...rest }) => rest),
      feedback: this.$("feedback").value,
    };
    try {
      await fetch("/api/decision", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const done = this.$("done");
      const kind = this.mode === "review" ? "review" : "plan";
      const hasNotes = this.annotations.length || this.$("feedback").value.trim();
      if (!approved) {
        done.classList.add("revise");
        this.$("done-icon").setAttribute("href", "#i-edit");
        this.$("done-title").textContent = this.t("done.sent");
        this.$("done-sub").textContent = this.t(`done.${kind}.revise`);
      } else {
        this.$("done-title").textContent = this.t("done.approved");
        this.$("done-sub").textContent = this.t(`done.${kind}.${hasNotes ? "okNotes" : "ok"}`);
      }
      done.classList.add("show");
    } catch {
      this._sent = false;
      this.toast(this.t("toast.fail"));
    }
  },

  async load() {
    const r = await fetch("/api/data");
    return r.json();
  },

  // Saved choice wins; otherwise follow the content.
  pickLang(contentIsArabic) {
    const saved = this.store.get("lang", null);
    return saved || (contentIsArabic ? "ar" : "en");
  },
};
