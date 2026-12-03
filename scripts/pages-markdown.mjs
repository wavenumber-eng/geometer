// @ts-check

/**
 * Zero-dependency Wavenumber dark HTML renderers for:
 *   1. Markdown guides not emitted by contract-docs-guides.mjs (docs/build.md, examples/* /README.md, docs/releases/README.md, docs/research/*.md)
 *   2. Linked source/config/workflow/license files (.cpp, .rs, .py, .ts, .mjs, .toml, .tsp, .yml, LICENSE, .html demo sources)
 *   3. Legacy standalone HTML docs (docs/setup.html, docs/architecture.html, docs/test-strategy.html)
 */

export function renderPageTopbar({ rootRel, subtitle, activeNav }) {
  const nav = [
    { key: "home", href: `${rootRel}index.html`, label: "Home" },
    { key: "algorithms", href: `${rootRel}algorithms/index.html`, label: "Algorithms" },
    { key: "build", href: `${rootRel}build.html`, label: "Build &amp; Demos" },
    { key: "contracts", href: `${rootRel}reference/index.html`, label: "Contracts" },
    { key: "guides", href: `${rootRel}reference/guides.html`, label: "Guides" },
    { key: "coverage", href: `${rootRel}reference/coverage.html`, label: "Coverage" },
  ];
  const linksHtml = nav
    .map(
      (item) =>
        `<a class="nav-link" href="${escapeAttribute(item.href)}"${item.key === activeNav ? ' aria-current="page"' : ""}>${item.label}</a>`,
    )
    .join('<span class="nav-link-separator" aria-hidden="true">|</span>');
  const subtitleText = subtitle || "Geometer";

  return `  <header id="top_nav" class="top_nav"><div class="logo-container"><a href="${escapeAttribute(`${rootRel}index.html`)}"><img class="logo" src="${escapeAttribute(`${rootRel}assets/logo.svg`)}" alt="Wavenumber logo"></a><span class="docs-subtitle">${escapeHtml(subtitleText)}</span></div><div class="header-right"><nav class="navigation-links" aria-label="Geometer documentation areas">${linksHtml}</nav></div></header>`;
}

export function renderPageFooter({ rootRel, catalogDigest, contextLabel }) {
  const shortDigest = catalogDigest.slice(0, 12);
  const metaHtml = contextLabel
    ? `<span class="bottom-sep" aria-hidden="true">|</span><span class="copyright-notice">${escapeHtml(contextLabel)} &middot; <code>${escapeHtml(shortDigest)}</code></span>`
    : "";
  return `  <footer id="bottom_nav" class="bottom_nav"><div class="bottom_text"><span class="copyright-notice">&copy; Wavenumber</span><span class="bottom-sep" aria-hidden="true">|</span><a class="bottom-meta" href="${escapeAttribute(`${rootRel}sources/LICENSE.html`)}">MIT License</a><span class="bottom-sep" aria-hidden="true">|</span><a class="bottom-meta" href="${escapeAttribute(`${rootRel}assets/fonts/Cousine/OFL.txt`)}">OFL Cousine</a>${metaHtml}</div><div class="wn-watermark" aria-hidden="true"><img src="${escapeAttribute(`${rootRel}assets/watermark.svg`)}" alt=""></div></footer>`;
}

export function renderStyledMarkdownPage({
  repoRel,
  siteRel,
  markdown,
  catalogDigest,
  resolveLink,
}) {
  const rootRel = prefixToRoot(siteRel);
  const cleaned = markdown.replace(/\r\n/gu, "\n").replace(/^\+\+\+\n[\s\S]*?\n\+\+\+\n+/u, "");
  const titleMatch = /^#\s+(.+)$/mu.exec(cleaned);
  const title = titleMatch ? titleMatch[1].trim() : repoRel;
  const bodyHtml = renderMarkdownToHtml(cleaned, { resolveLink });

  return `<!doctype html>
<html lang="en" data-generator="wn.geometer.pages_site" data-generator-generation="a0">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="wn-catalog-sha256" content="${catalogDigest}">
  <title>${escapeHtml(title)} — Geometer</title>
  <link rel="stylesheet" href="${escapeAttribute(`${rootRel}pages.css`)}">
</head>
<body data-page-kind="markdown-guide" data-source-catalog-sha256="${catalogDigest}">
${renderPageTopbar({ rootRel, subtitle: "Documentation Guide", activeNav: repoRel === "docs/build.md" ? "build" : "guides" })}

  <main class="page">
    <div class="doc-panel">
      <p class="eyebrow">Authored Markdown &middot; <code>${escapeHtml(repoRel)}</code></p>
${bodyHtml}
    </div>
  </main>

${renderPageFooter({ rootRel, catalogDigest, contextLabel: `Source: ${repoRel}` })}
</body>
</html>
`;
}

export function renderStyledSourcePage({ repoRel, siteRel, sourceText, catalogDigest, extraNote }) {
  const rootRel = prefixToRoot(siteRel);
  const normalized = sourceText.replace(/\r\n/gu, "\n");
  const lineCount = normalized.length === 0 ? 0 : normalized.split("\n").length;
  const noteHtml = extraNote ? `      <aside class="doc-callout">${extraNote}</aside>\n` : "";

  return `<!doctype html>
<html lang="en" data-generator="wn.geometer.pages_site" data-generator-generation="a0">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="wn-catalog-sha256" content="${catalogDigest}">
  <title>${escapeHtml(repoRel)} — Geometer Source</title>
  <link rel="stylesheet" href="${escapeAttribute(`${rootRel}pages.css`)}">
</head>
<body data-page-kind="source-preview" data-source-catalog-sha256="${catalogDigest}">
${renderPageTopbar({ rootRel, subtitle: "Source Listing", activeNav: "guides" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">Repository Source &middot; ${lineCount} lines</p>
      <h1><code>${escapeHtml(repoRel)}</code></h1>
      <p class="lede">Styled offline source listing packaged inside Geometer's standalone GitHub Pages site.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${escapeAttribute(`${rootRel}build.html`)}">Build &amp; Demos</a>
        <a class="btn" href="${escapeAttribute(`${rootRel}reference/index.html`)}">Contract Reference</a>
        <a class="btn" href="${escapeAttribute(`${rootRel}reference/guides/examples/README.html`)}">Examples Guide</a>
      </div>
    </section>
    <div class="doc-panel">
${noteHtml}      <pre><code>${escapeHtml(normalized)}</code></pre>
    </div>
  </main>

${renderPageFooter({ rootRel, catalogDigest, contextLabel: `Source: ${repoRel}` })}
</body>
</html>
`;
}

export function renderStyledLegacyHtmlPage({
  repoRel,
  siteRel,
  rawHtml,
  catalogDigest,
  resolveLink,
}) {
  const rootRel = prefixToRoot(siteRel);
  const titleMatch = /<title>([^<]+)<\/title>/iu.exec(rawHtml);
  const title = titleMatch ? titleMatch[1].trim() : repoRel;
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/iu.exec(rawHtml);
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/iu.exec(rawHtml);
  let inner = (mainMatch ? mainMatch[1] : bodyMatch ? bodyMatch[1] : rawHtml).trim();
  inner = inner.replace(/\b(href|src)="([^"]+)"/gu, (match, attr, target) => {
    if (/^(?:https?:|mailto:|data:|#)/iu.test(target)) return match;
    const rewritten = resolveLink(target);
    return `${attr}="${escapeAttribute(rewritten)}"`;
  });

  return `<!doctype html>
<html lang="en" data-generator="wn.geometer.pages_site" data-generator-generation="a0">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="wn-catalog-sha256" content="${catalogDigest}">
  <title>${escapeHtml(title)} — Geometer</title>
  <link rel="stylesheet" href="${escapeAttribute(`${rootRel}pages.css`)}">
</head>
<body data-page-kind="legacy-doc" data-source-catalog-sha256="${catalogDigest}">
${renderPageTopbar({ rootRel, subtitle: "Developer Guide", activeNav: "build" })}

  <main class="page">
    <div class="doc-panel">
      <p class="eyebrow">Repository Document &middot; <code>${escapeHtml(repoRel)}</code></p>
${inner}
    </div>
  </main>

${renderPageFooter({ rootRel, catalogDigest, contextLabel: `Source: ${repoRel}` })}
</body>
</html>
`;
}

export function renderMarkdownToHtml(markdown, { resolveLink }) {
  const lines = markdown.replace(/\r\n/gu, "\n").split("\n");
  const out = [];
  const headingIds = new Map();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === "") {
      index += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = /^```([^\s`]*)\s*$/u.exec(line.trim());
    if (fenceMatch) {
      const lang = fenceMatch[1];
      const codeLines = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/u.test(lines[index].trim())) {
        codeLines.push(lines[index]);
        index += 1;
      }
      index += 1;
      const classAttr = lang ? ` class="language-${escapeAttribute(lang)}"` : "";
      out.push(`<pre><code${classAttr}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // ATX heading (# to ####)
    const headingMatch = /^(#{1,6})\s+(.+?)\s*#*$/u.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawHeading = headingMatch[2];
      const plainLabel = rawHeading
        .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
        .replace(/`([^`]+)`/gu, "$1");
      const base = plainLabel
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replaceAll(" ", "-");
      const count = headingIds.get(base) ?? 0;
      headingIds.set(base, count + 1);
      const id = count ? `${base}-${count}` : base;
      out.push(
        `<h${level} id="${escapeAttribute(id)}">${renderInline(rawHeading, resolveLink)}</h${level}>`,
      );
      index += 1;
      continue;
    }

    // Horizontal rule
    if (/^(?:---+|\*\*\*+|___+)\s*$/u.test(line.trim())) {
      out.push("<hr>");
      index += 1;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith(">")) {
      const quoteLines = [];
      while (index < lines.length && lines[index].trimStart().startsWith(">")) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/u, ""));
        index += 1;
      }
      out.push(
        `<blockquote>${renderMarkdownToHtml(quoteLines.join("\n"), { resolveLink })}</blockquote>`,
      );
      continue;
    }

    // Pipe table (header + separator + rows)
    if (
      line.includes("|") &&
      index + 1 < lines.length &&
      /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/u.test(lines[index + 1])
    ) {
      const headerCells = splitTableRow(line);
      index += 2;
      const bodyRows = [];
      while (index < lines.length && lines[index].includes("|") && lines[index].trim() !== "") {
        bodyRows.push(splitTableRow(lines[index]));
        index += 1;
      }
      const headHtml = headerCells
        .map((cell) => `<th>${renderInline(cell, resolveLink)}</th>`)
        .join("");
      const bodyHtml = bodyRows
        .map(
          (cells) =>
            `<tr>${cells.map((cell) => `<td>${insertTokenBreaks(renderInline(cell, resolveLink))}</td>`).join("")}</tr>`,
        )
        .join("\n");
      out.push(
        `<div class="table-wrap"><table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/u.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*[-*+]\s+/u.test(lines[index])) {
        const parts = [lines[index].replace(/^\s*[-*+]\s+/u, "")];
        index += 1;
        while (
          index < lines.length &&
          lines[index].trim() !== "" &&
          !/^\s*[-*+]\s+/u.test(lines[index]) &&
          !/^\s*\d+\.\s+/u.test(lines[index]) &&
          !/^#{1,6}\s+/u.test(lines[index]) &&
          !/^```/u.test(lines[index].trim())
        ) {
          parts.push(lines[index].trim());
          index += 1;
        }
        items.push(`<li>${renderInline(parts.join(" "), resolveLink)}</li>`);
      }
      out.push(`<ul>\n${items.join("\n")}\n</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/u.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*\d+\.\s+/u.test(lines[index])) {
        const parts = [lines[index].replace(/^\s*\d+\.\s+/u, "")];
        index += 1;
        while (
          index < lines.length &&
          lines[index].trim() !== "" &&
          !/^\s*\d+\.\s+/u.test(lines[index]) &&
          !/^\s*[-*+]\s+/u.test(lines[index]) &&
          !/^#{1,6}\s+/u.test(lines[index]) &&
          !/^```/u.test(lines[index].trim())
        ) {
          parts.push(lines[index].trim());
          index += 1;
        }
        items.push(`<li>${renderInline(parts.join(" "), resolveLink)}</li>`);
      }
      out.push(`<ol>\n${items.join("\n")}\n</ol>`);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      index < lines.length &&
      lines[index].trim() !== "" &&
      !/^#{1,6}\s+/u.test(lines[index]) &&
      !/^```/u.test(lines[index].trim()) &&
      !/^\s*[-*+]\s+/u.test(lines[index]) &&
      !/^\s*\d+\.\s+/u.test(lines[index]) &&
      !lines[index].trimStart().startsWith(">") &&
      !/^(?:---+|\*\*\*+|___+)\s*$/u.test(lines[index].trim())
    ) {
      paraLines.push(lines[index]);
      index += 1;
    }
    out.push(`<p>${renderInline(paraLines.join(" "), resolveLink)}</p>`);
  }

  return out.join("\n");
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/u, "").replace(/\|$/u, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function renderInline(text, resolveLink) {
  // 1. Protect inline code spans with private-use sentinel placeholders.
  const codeSpans = [];
  const withoutCode = text.replace(/`([^`]+)`/gu, (_match, code) => {
    const token = `\uE000CODE_${codeSpans.length}\uE001`;
    codeSpans.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  // 2. Extract Markdown links into placeholders so emphasis (**...**) can wrap links
  //    without ever matching inside href attributes.
  const links = [];
  const withoutLinks = withoutCode.replace(
    /\[([^\]]+)\]\(([^\s)]+)(?:\s+"[^"]*")?\)/gu,
    (_match, label, rawHref) => {
      const token = `\uE000LINK_${links.length}\uE001`;
      const href = /^(?:https?:|mailto:|#)/iu.test(rawHref) ? rawHref : resolveLink(rawHref);
      const labelHtml = formatEmphasis(escapeHtml(label));
      links.push(`<a href="${escapeAttribute(href)}">${labelHtml}</a>`);
      return token;
    },
  );

  // 3. Apply bold/italic emphasis to remaining escaped text, then restore links & code spans.
  return formatEmphasis(escapeHtml(withoutLinks))
    .replace(/\uE000LINK_(\d+)\uE001/gu, (_match, idx) => links[Number(idx)])
    .replace(/\uE000CODE_(\d+)\uE001/gu, (_match, idx) => codeSpans[Number(idx)]);
}

function formatEmphasis(escaped) {
  return escaped
    .replace(/\*\*([^*]+)\*\*/gu, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/gu, "<em>$1</em>");
}

export function insertTokenBreaks(htmlFragment) {
  return htmlFragment
    .split(/(<[^>]+>)/gu)
    .map((part) => {
      if (part.startsWith("<")) return part;
      // Break after _ / and non-decimal dots (never splitting decimal numbers like 11.661 or 0.5).
      return part.replace(
        /(?:([_/])(?=[A-Za-z0-9])|(?<!\d)\.(?=[A-Za-z0-9])|\.(?=[A-Za-z]))/gu,
        "$&<wbr>",
      );
    })
    .join("");
}

function prefixToRoot(siteRel) {
  const depth = siteRel.split("/").length - 1;
  return depth === 0 ? "" : "../".repeat(depth);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
