// Markdown rendering: structure, script-stripping, per-block RTL direction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown, firstStrongDir, inline, escapeHtml } from "../lib/render/markdown.mjs";

test("headings, lists, tables, code render to HTML", () => {
  const html = renderMarkdown("# Title\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```js\nx=1\n```");
  assert.match(html, /<h1[^>]*>Title<\/h1>/);
  assert.match(html, /<ul[^>]*><li>one<\/li><li>two<\/li><\/ul>/);
  assert.match(html, /<table[^>]*><thead>.*<th>a<\/th>/s);
  assert.match(html, /<pre dir="ltr"><code>x=1<\/code><\/pre>/);
});

test("raw HTML and <script> become inert text (escaped)", () => {
  const html = renderMarkdown("Hello <script>alert(1)</script> and <b>x</b>");
  assert.ok(!/<script>/.test(html), "no real <script> tag");
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test("code fences never allow HTML through", () => {
  const html = renderMarkdown("```\n<script>bad</script>\n```");
  assert.ok(!/<script>/.test(html));
  assert.match(html, /&lt;script&gt;bad&lt;\/script&gt;/);
});

test("direction: Arabic -> rtl, English -> ltr, code -> ltr", () => {
  assert.equal(firstStrongDir("مرحبا"), "rtl");
  assert.equal(firstStrongDir("Hello"), "ltr");
  const html = renderMarkdown("مرحبا بالعالم\n\nHello world\n\n```\nconst x = 1\n```");
  assert.match(html, /<p dir="rtl">مرحبا/);
  assert.match(html, /<p dir="ltr">Hello/);
  assert.match(html, /<pre dir="ltr">/);
});

test("inline formatting and safe links", () => {
  assert.match(inline("**bold** and *em* and `code`"), /<strong>bold<\/strong>.*<em>em<\/em>.*<code>code<\/code>/);
  assert.match(inline("[ok](https://example.com)"), /<a href="https:\/\/example.com">ok<\/a>/);
  // javascript: URLs are dropped (link text kept, no href)
  const bad = inline("[x](javascript:alert(1))");
  assert.ok(!/href/.test(bad));
});

test("escapeHtml covers the dangerous characters", () => {
  assert.equal(escapeHtml(`<>&"'`), "&lt;&gt;&amp;&quot;&#39;");
});

test("images: remote allowed by default, local dropped without a resolver", () => {
  assert.match(renderMarkdown("![logo](https://x.test/y.png)"), /<img alt="logo" src="https:\/\/x\.test\/y\.png"/);
  // default resolver drops local paths -> only alt text remains
  const local = renderMarkdown("![diagram](pic.png)");
  assert.ok(!/<img/.test(local));
  assert.match(local, /diagram/);
});

test("image resolver can inline/replace a src", () => {
  const html = renderMarkdown("![x](a.png)", { resolveImage: () => "data:image/png;base64,ZZ" });
  assert.match(html, /<img alt="x" src="data:image\/png;base64,ZZ"/);
});

test("mermaid fences are collected and placeholdered", () => {
  const diagrams = [];
  const html = renderMarkdown("# T\n\n```mermaid\nflowchart TD\n A-->B\n```", { diagrams });
  assert.equal(diagrams.length, 1);
  assert.match(diagrams[0], /flowchart TD/);
  assert.match(html, /<div class="khota-diagram" data-diagram="0">/);
});

test("a normal code fence is not treated as a diagram", () => {
  const diagrams = [];
  const html = renderMarkdown("```js\nconst x=1\n```", { diagrams });
  assert.equal(diagrams.length, 0);
  assert.match(html, /<pre dir="ltr"><code>const x=1<\/code><\/pre>/);
});
