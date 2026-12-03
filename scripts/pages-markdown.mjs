// @ts-check

/**
 * Shared chrome (sticky topbar, document-end footer) and lightweight
 * styled-source renderer (e.g. MIT LICENSE) for Geometer's public site.
 */

export function renderPageTopbar({ rootRel, subtitle, activeNav }) {
  const nav = [
    { key: "home", href: `${rootRel}index.html`, label: "Home" },
    { key: "cli", href: `${rootRel}cli.html`, label: "CLI" },
    { key: "wasm", href: `${rootRel}wasm.html`, label: "WASM" },
    { key: "algorithms", href: `${rootRel}algorithms/index.html`, label: "Algorithms" },
    { key: "releases", href: `${rootRel}releases/index.html`, label: "Releases" },
    { key: "build", href: `${rootRel}build.html`, label: "Build" },
  ];
  const linksHtml = nav
    .map(
      (item) =>
        `<a class="nav-link" href="${escapeAttribute(item.href)}"${item.key === activeNav ? ' aria-current="page"' : ""}>${item.label}</a>`,
    )
    .join("");
  const subtitleText = subtitle || "Geometer";

  return `  <header id="top_nav" class="top_nav"><div class="top_nav_inner"><div class="logo-container"><a href="${escapeAttribute(`${rootRel}index.html`)}"><img class="logo" src="${escapeAttribute(`${rootRel}assets/logo.svg`)}" alt="Wavenumber logo"></a><span class="docs-subtitle">${escapeHtml(subtitleText)}</span></div><nav class="navigation-links" aria-label="Geometer documentation areas">${linksHtml}</nav></div></header>`;
}

export function renderPageFooter({ rootRel, contextLabel }) {
  const metaHtml = contextLabel
    ? `<span class="bottom-sep" aria-hidden="true">&middot;</span><span class="copyright-notice">${escapeHtml(contextLabel)}</span>`
    : "";
  return `  <footer id="bottom_nav" class="bottom_nav"><div class="bottom_nav_inner"><div class="bottom_text"><span class="copyright-notice">&copy; Wavenumber</span><span class="bottom-sep" aria-hidden="true">&middot;</span><a class="bottom-meta" href="${escapeAttribute(`${rootRel}sources/LICENSE.html`)}">MIT License</a><span class="bottom-sep" aria-hidden="true">&middot;</span><a class="bottom-meta" href="${escapeAttribute(`${rootRel}releases/index.html`)}">Releases</a><span class="bottom-sep" aria-hidden="true">&middot;</span><a class="bottom-meta" href="${escapeAttribute(`${rootRel}assets/fonts/Cousine/OFL.txt`)}">OFL Cousine</a>${metaHtml}</div><div class="wn-watermark" aria-hidden="true"><img src="${escapeAttribute(`${rootRel}assets/watermark.svg`)}" alt=""></div></div></footer>`;
}

export function renderStyledSourcePage({ repoRel, siteRel, sourceText, extraNote, eyebrow }) {
  const rootRel = prefixToRoot(siteRel);
  const normalized = sourceText.replace(/\r\n/gu, "\n");
  const lineCount = normalized.length === 0 ? 0 : normalized.split("\n").length;
  const noteHtml = extraNote ? `      <aside class="doc-callout">${extraNote}</aside>\n` : "";
  const resolvedEyebrow =
    eyebrow || (repoRel === "LICENSE" ? "Open-Source License" : "Repository File");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(repoRel)} — Geometer</title>
  <link rel="icon" type="image/svg+xml" href="${escapeAttribute(`${rootRel}assets/logo.svg`)}">
  <link rel="stylesheet" href="${escapeAttribute(`${rootRel}pages.css`)}">
</head>
<body data-page-kind="source-preview">
${renderPageTopbar({ rootRel, subtitle: "Geometer", activeNav: "" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">${escapeHtml(resolvedEyebrow)} &middot; ${lineCount} lines</p>
      <h1><code>${escapeHtml(repoRel)}</code></h1>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${escapeAttribute(`${rootRel}index.html`)}">Back to Home</a>
        <a class="btn" href="${escapeAttribute(`${rootRel}cli.html`)}">CLI &amp; IPC</a>
        <a class="btn" href="${escapeAttribute(`${rootRel}releases/index.html`)}">Releases</a>
        <a class="btn" href="${escapeAttribute(`${rootRel}build.html`)}">Build Guide</a>
      </div>
    </section>
    <section class="section">
${noteHtml}      <pre><code>${escapeHtml(normalized)}</code></pre>
    </section>
  </main>

${renderPageFooter({ rootRel, contextLabel: repoRel })}
</body>
</html>
`;
}

export function insertTokenBreaks(htmlFragment) {
  return htmlFragment
    .split(/(<[^>]+>)/gu)
    .map((part) => {
      if (part.startsWith("<")) return part;
      // Break after _ and /, and after dots in wire identifiers (never splitting decimals or file extensions).
      return part.replace(
        /(?:([_/])(?=[A-Za-z0-9])|\.(?=(?!js\b|mjs\b|wasm\b|html\b|json\b|step\b|glb\b|svg\b|bin\b|exe\b|zip\b|css\b|md\b|py\b)[A-Za-z]))/gu,
        "$&<wbr>",
      );
    })
    .join("");
}

function prefixToRoot(siteRel) {
  const depth = siteRel.split("/").length - 1;
  return depth === 0 ? "" : "../".repeat(depth);
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeAttribute(value) {
  return escapeHtml(value);
}
