// khota docs engine — minimal, safe Markdown → HTML. Zero dependencies.
//
// A deliberately small Markdown subset (enough for generated docs): headings,
// paragraphs, lists, tables, fenced code, blockquotes, horizontal rules, and
// inline code / bold / italic / links.
//
// Security: ALL text is HTML-escaped, so raw HTML and <script> in the source
// become inert text — generated content can never inject executable markup.
// Direction: each top-level block gets dir="rtl|ltr" from its first strong
// character (the same rule khota's review UI uses), so mixed Arabic/English/code
// lays out correctly; code is always LTR.

const RTL_RE = /[֐-׿؀-ۿݐ-ݿࢠ-ࣿיִ-﷿ﹰ-﻿]/;
const LTR_RE = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;

export function firstStrongDir(text) {
  for (const ch of String(text)) {
    if (RTL_RE.test(ch)) return "rtl";
    if (LTR_RE.test(ch)) return "ltr";
  }
  return null;
}

const RTL_RE_G = new RegExp(RTL_RE.source, "g");
export function isMostlyArabic(text) {
  const prose = String(text).replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  const rtl = (prose.match(RTL_RE_G) || []).length;
  const ltr = (prose.match(/[A-Za-z]/g) || []).length;
  return rtl > 0 && rtl >= ltr * 0.3;
}

export const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Only allow safe URL schemes; everything else (javascript:, data:, …) is dropped.
function safeUrl(u) {
  const url = String(u).trim();
  return /^(https?:\/\/|mailto:|tel:|\/|\.\.?\/|#)/i.test(url) ? escapeHtml(url) : null;
}

const dirAttr = (text, fallback) => ` dir="${firstStrongDir(text) || fallback || "auto"}"`;

// Inline formatting on a single line of already-block-parsed text.
export function inline(raw) {
  const codes = [];
  // Pull out `code spans` first so formatting/escaping never touches their contents.
  let s = String(raw).replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = escapeHtml(s);
  // Links: [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const url = safeUrl(u);
    return url ? `<a href="${url}">${t}</a>` : t;
  });
  // Bold then italic (bold first so ** isn't eaten by the * rule).
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/__([^_]+)__/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>").replace(/(^|[^_])_([^_\s][^_]*?)_/g, "$1<em>$2</em>");
  // Restore code spans (escaped).
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[+i])}</code>`);
  return s;
}

function renderTable(rows, fallback) {
  const cells = (line) =>
    line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
  const head = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  const dir = dirAttr(rows[0], fallback);
  const thead = `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`;
  const tbody = body.length
    ? `<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`
    : "";
  return `<table${dir}>${thead}${tbody}</table>`;
}

const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);

// Render Markdown to an HTML fragment (no <html>/<body> wrapper).
export function renderMarkdown(md, { fallbackDir } = {}) {
  const fallback = fallbackDir || (isMostlyArabic(md) ? "rtl" : "ltr");
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;

  const flushList = (ordered, items) => {
    if (!items.length) return;
    const tag = ordered ? "ol" : "ul";
    const dir = dirAttr(items[0], fallback);
    out.push(`<${tag}${dir}>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</${tag}>`);
  };

  while (i < lines.length) {
    const line = lines[i];

    // blank
    if (!line.trim()) { i++; continue; }

    // fenced code
    const fence = line.match(/^(\s*)(```+|~~~+)(.*)$/);
    if (fence) {
      const marker = fence[2];
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) buf.push(lines[i++]);
      i++; // closing fence
      out.push(`<pre dir="ltr"><code>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level}${dirAttr(h[2], fallback)}>${inline(h[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // horizontal rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("<hr>"); i++; continue; }

    // table (header + separator + rows)
    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const rows = [line, lines[i + 1]];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(lines[i++]);
      out.push(renderTable(rows, fallback));
      continue;
    }

    // blockquote
    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push(`<blockquote${dirAttr(buf.join(" "), fallback)}>${inline(buf.join("\n")).replace(/\n/g, "<br>")}</blockquote>`);
      continue;
    }

    // unordered / ordered list
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      const ordered = !!ol;
      const items = [];
      while (i < lines.length) {
        const m = ordered ? lines[i].match(/^\s*\d+[.)]\s+(.*)$/) : lines[i].match(/^\s*[-*+]\s+(.*)$/);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      flushList(ordered, items);
      continue;
    }

    // paragraph (gather consecutive non-blank, non-structural lines)
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*>|\s*[-*+]\s|\s*\d+[.)]\s|```|~~~)/.test(lines[i]) && !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i])) {
      buf.push(lines[i++]);
    }
    if (buf.length) {
      const text = buf.join("\n");
      out.push(`<p${dirAttr(text, fallback)}>${inline(text).replace(/\n/g, "<br>")}</p>`);
    } else {
      i++;
    }
  }

  return out.join("\n");
}
