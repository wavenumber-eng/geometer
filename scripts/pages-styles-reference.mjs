// @ts-check

export function renderReferenceDarkStylesheet() {
  return `/*
 * Wavenumber dark overlay for Geometer's generated contract reference and authored guides.
 * Matches dist/docs/site/assets/tokens.css + layout.css (header.top_nav, footer.bottom_nav,
 * fonts, glass panels, logos, watermarks) and falls back cleanly to light print.
 */
@media screen {
  :root {
    color-scheme: dark;
    --bg: #202020;
    --topbar-bg: rgba(0, 0, 0, 0.56);
    --footer-bg: rgba(0, 0, 0, 0.64);
    --panel: rgba(0, 0, 0, 0.48);
    --card: rgba(0, 0, 0, 0.36);
    --code-bg: rgba(16, 16, 16, 0.62);
    --th-bg: rgba(255, 255, 255, 0.055);
    --glass-blur: 36px;
    --bar-blur: 24px;
    --text: #d6dde3;
    --body: #c4ccd2;
    --muted: #98a4ae;
    --nav-link: #cbcbcb;
    --nav-sep: #5d5d5d;
    --accent: #33b6f7;
    --accent-light: #78d0fb;
    --accent-soft: rgba(51, 182, 247, 0.12);
    --line: #3d4854;
    --line-soft: rgba(61, 72, 84, 0.55);
    --font-body: "Segoe UI", "Roboto", system-ui, -apple-system, Arial, sans-serif;
    --font-mono: Consolas, "Cascadia Mono", "Cousine", ui-monospace, SFMono-Regular, Menlo, monospace;
    --nav-text-size: 22px;
    --nav-text-size-mobile: 16px;
    --logo-height: 54px;
    --logo-height-mobile: 38px;
    --header-height: 82px;
    --footer-height: 54px;
    --wm-height: 30px;
    --wm-opacity: 0.45;
  }

  html {
    color-scheme: dark;
    --wn-bg: #202020;
    --wn-bg-alt: rgba(0, 0, 0, 0.34);
    --wn-paper: rgba(0, 0, 0, 0.48);
    --wn-fg: #d6dde3;
    --wn-fg-muted: #98a4ae;
    --wn-line: #3d4854;
    --wn-line-light: rgba(61, 72, 84, 0.55);
    --wn-accent: #33b6f7;
    --wn-accent-bg: rgba(51, 182, 247, 0.12);
    --wn-warn: #e2b866;
    --wn-warn-bg: rgba(226, 184, 102, 0.14);
    --wn-code-bg: rgba(16, 16, 16, 0.62);
    --wn-generated-summary-bg: rgba(18, 24, 32, 0.82);
    --wn-generated-summary-fg: #d6dde3;
    --wn-font: var(--font-mono);
    font-family: var(--font-body);
    font-size: 15.5px;
    line-height: 1.58;
    background: #202020;
    color: var(--text);
  }

  body {
    min-height: 100vh;
    background:
      linear-gradient(rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0.44)),
      url("assets/wn-background.jpg") center / cover fixed,
      #202020;
    padding: calc(var(--header-height) + 1.25rem) 1.35rem calc(var(--footer-height) + 2rem);
  }

  /* Replace light-paper watermark with Wavenumber footer watermark. */
  body[data-wn-watermark="true"]::after {
    display: none;
  }

  /* Fixed frosted-glass top header matching dist/docs/site */
  header.top_nav {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 40;
    margin: 0;
    min-height: var(--header-height);
    padding: 0.55rem 1.35rem;
    background: var(--topbar-bg);
    -webkit-backdrop-filter: blur(var(--bar-blur));
    backdrop-filter: blur(var(--bar-blur));
    border: 0;
    border-bottom: 1px solid var(--line-soft);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1.5rem;
  }

  .logo-container {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
    user-select: none;
  }

  .logo-container a {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    text-decoration: none;
  }

  .logo-container img.logo {
    height: var(--logo-height);
    width: auto;
    display: block;
  }

  .docs-subtitle {
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    padding-left: 0.7rem;
    border-left: 1px solid var(--line);
  }

  .header-right {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.55rem 1.25rem;
    margin-left: auto;
  }

  nav.navigation-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem 0.55rem;
  }

  nav.navigation-links a.nav-link {
    color: var(--nav-link);
    font-size: var(--nav-text-size);
    font-weight: 300;
    text-decoration: none;
    padding: 0.1rem 0.15rem;
    border-bottom: 2px solid transparent;
    transition: color 0.2s linear, border-color 0.2s linear;
  }

  nav.navigation-links a.nav-link:hover,
  nav.navigation-links a.nav-link[aria-current="page"] {
    color: var(--accent);
    border-bottom-color: var(--accent);
    text-decoration: none;
  }

  .nav-link-separator {
    color: var(--nav-sep);
    font-size: calc(var(--nav-text-size) * 0.85);
    font-weight: 200;
    user-select: none;
  }

  main {
    background: var(--panel);
    border: 1px solid var(--line-soft);
    -webkit-backdrop-filter: blur(var(--glass-blur));
    backdrop-filter: blur(var(--glass-blur));
    padding: 2rem 2.2rem 2.5rem;
  }

  main [id],
  .page [id],
  h1[id],
  h2[id],
  h3[id],
  h4[id] {
    scroll-margin-top: calc(var(--header-height) + 1rem);
  }

  body[data-page-kind="coverage"] main {
    max-width: min(94vw, 88rem);
  }

  main > header {
    background: rgba(0, 0, 0, 0.36);
    border: 1px solid var(--line);
    color: var(--text);
  }

  h1,
  h2,
  h3,
  h4 {
    font-weight: 300;
    color: var(--text);
  }

  h2 {
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid var(--line);
    color: var(--text);
    font-weight: 400;
  }

  p,
  li,
  dd,
  td {
    color: var(--body);
  }

  a {
    color: var(--accent);
    text-decoration: none;
  }

  a:hover {
    color: var(--accent-light);
    text-decoration: underline;
  }

  main > header a,
  main > header .lede,
  main > header .status,
  .page-type {
    color: var(--accent-light);
  }

  code,
  pre {
    font-family: var(--font-mono);
  }

  code {
    color: var(--accent-light);
    border-color: var(--line);
    background: var(--code-bg);
  }

  pre {
    background: var(--code-bg);
    border-color: var(--line);
    color: var(--body);
  }

  .table-wrap {
    overflow-x: auto;
    max-width: 100%;
    margin: 16px 0 24px;
    border: 1px solid var(--line);
  }

  .table-wrap > table,
  body[data-page-kind="coverage"] table {
    table-layout: auto;
    width: 100%;
    margin: 0;
    background: transparent;
  }

  th {
    background: var(--th-bg);
    color: var(--text);
    white-space: nowrap;
  }

  tbody tr:nth-child(even) td {
    background: rgba(255, 255, 255, 0.018);
  }

  body[data-page-kind="coverage"] th,
  body[data-page-kind="coverage"] td,
  td,
  td code,
  .generated-model-doc td code,
  .panel h3 code {
    overflow-wrap: normal;
    word-break: normal;
  }

  td code {
    display: inline;
    padding: 0.05rem 0.25rem;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .nav a {
    border-color: var(--line);
    background: var(--card);
    color: var(--text);
  }

  .nav a:hover {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-light);
  }

  .panel {
    min-width: 0;
    background: var(--card);
    border-color: var(--line);
  }

  .panel h3:first-child {
    background: rgba(255, 255, 255, 0.055);
    border-bottom: 1px solid var(--line);
    color: var(--text);
  }

  .tag {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent-light);
  }

  .callout {
    border-color: #e2b866;
    background: rgba(226, 184, 102, 0.14);
    color: var(--text);
  }

  .callout strong {
    color: #e2b866;
  }

  /* Fixed frosted-glass bottom footer bar matching dist/docs/site */
  footer.bottom_nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 40;
    min-height: var(--footer-height);
    padding: 0.5rem 1.35rem;
    background: var(--footer-bg);
    -webkit-backdrop-filter: blur(var(--bar-blur));
    backdrop-filter: blur(var(--bar-blur));
    border-top: 1px solid var(--line-soft);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem 1.2rem;
  }

  .bottom_text {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem 0.65rem;
  }

  .bottom-sep {
    color: var(--nav-sep);
    font-weight: 200;
    user-select: none;
  }

  .copyright-notice {
    font-size: 0.74rem;
    font-weight: 300;
    color: var(--muted);
  }

  .bottom-meta {
    font-size: 0.74rem;
    font-weight: 300;
    color: var(--nav-link);
    text-decoration: none;
  }

  .bottom-meta:hover {
    color: var(--accent);
    text-decoration: none;
  }

  .wn-watermark {
    display: inline-flex;
    align-items: center;
    opacity: var(--wm-opacity);
    pointer-events: none;
  }

  .wn-watermark img {
    height: var(--wm-height);
    width: auto;
    display: block;
  }
}

@media (max-width: 860px) {
  header.top_nav {
    padding: 0.45rem 0.85rem;
  }

  .logo-container img.logo {
    height: var(--logo-height-mobile);
  }

  nav.navigation-links a.nav-link {
    font-size: var(--nav-text-size-mobile);
  }

  body {
    padding: calc(var(--header-height) + 1rem) 0.75rem calc(var(--footer-height) + 1.5rem);
  }
}

@media print {
  header.top_nav,
  footer.bottom_nav,
  .wn-watermark {
    display: none;
  }

  body {
    padding: 0;
  }
}
`;
}
