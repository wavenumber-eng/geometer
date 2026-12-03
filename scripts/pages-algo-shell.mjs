// @ts-check

import {
  escapeAttribute,
  escapeHtml,
  renderPageFooter,
  renderPageTopbar,
} from "./pages-markdown.mjs";

export function pageShell({ title, description, activeSlug, content }) {
  const navItems = [
    { slug: "index", href: "index.html", label: "Pipeline Lab" },
    { slug: "shadow", href: "mesh-shadow-outline.html", label: "1. Mesh Shadow Outline" },
    { slug: "hlr", href: "fast-hlr.html", label: "2. Fast Vector HLR" },
    { slug: "toon", href: "toon-illustration.html", label: "3. Toon & Fusion" },
    { slug: "curves", href: "curve-fitting.html", label: "4. Arc & Bézier Fitting" },
    { slug: "planar", href: "planar-geometry.html", label: "5. Planar & Triangulation" },
  ];
  const subnavHtml = navItems
    .map(
      (item) =>
        `<a class="subnav-link${item.slug === activeSlug ? " is-active" : ""}" href="${item.href}">${item.label}</a>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeAttribute(description)}">
  <title>${escapeHtml(title)} — Geometer Algorithms</title>
  <link rel="icon" type="image/svg+xml" href="../assets/logo.svg">
  <link rel="stylesheet" href="../pages.css">
</head>
<body data-page-kind="algorithm-deep-dive">
${renderPageTopbar({ rootRel: "../", subtitle: "Geometer · Algorithms", activeNav: "algorithms" })}

  <main class="page">
    <nav class="subnav" aria-label="Algorithm deep-dive sections">${subnavHtml}</nav>
${content}
  </main>

${renderPageFooter({ rootRel: "../", contextLabel: "Core Algorithms" })}
  <script src="geometer-demo-models.js" defer></script>
  <script src="geometer-algo-viz.js" defer></script>
  <script src="geometer-algo-labs.js" defer></script>
</body>
</html>
`;
}

export function modelOptions(selectedKey) {
  const options = [
    ["ftsh", "Samtec FTSH-105 Header (Real STEP/GLB)"],
    ["cap", "SMT Aluminum Capacitor (Real STEP/GLB)"],
    ["msop8", "MSOP-8 Gull-Wing IC (Real STEP/GLB)"],
    ["sot23", "SOT-23 Package Fixture (Real STEP/GLB)"],
    ["bracket", "Stepped L-Bracket w/ Bore (Analytic)"],
  ];
  return options
    .map(
      ([value, label]) =>
        `<option value="${value}"${value === selectedKey ? " selected" : ""}>${label}</option>`,
    )
    .join("\n                ");
}

export { escapeAttribute, escapeHtml };
