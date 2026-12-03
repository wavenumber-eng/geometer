// @ts-check

export function renderPagesStylesheet() {
  return `@font-face {
  font-family: "Cousine";
  src: url("assets/fonts/Cousine/Cousine-Regular.ttf") format("truetype");
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}

@font-face {
  font-family: "Cousine";
  src: url("assets/fonts/Cousine/Cousine-Bold.ttf") format("truetype");
  font-style: normal;
  font-weight: 700;
  font-display: swap;
}

:root {
  color-scheme: dark;
  --bg: #0d1116;
  --topbar-bg: rgba(11, 14, 18, 0.86);
  --footer-bg: rgba(11, 14, 18, 0.72);
  --surface: rgba(18, 23, 30, 0.74);
  --surface-subtle: rgba(255, 255, 255, 0.025);
  --surface-elev: rgba(14, 18, 24, 0.84);
  --code-bg: rgba(10, 13, 18, 0.82);
  --th-bg: rgba(255, 255, 255, 0.04);

  --text: #e4eaf0;
  --body: #bcc6d0;
  --muted: #8a97a6;
  --nav-link: #c5cfd9;
  --nav-sep: #4a5562;

  --accent: #38bdf8;
  --accent-light: #7dd3fc;
  --accent-soft: rgba(56, 189, 248, 0.12);
  --ok: #6ad19e;
  --ok-soft: rgba(106, 209, 158, 0.14);
  --warn: #e2b866;
  --warn-soft: rgba(226, 184, 102, 0.14);
  --rose: #e07b8a;
  --rose-soft: rgba(224, 123, 138, 0.14);
  --line: rgba(148, 163, 184, 0.24);
  --line-soft: rgba(148, 163, 184, 0.14);

  --font-body: "Segoe UI", "Roboto", system-ui, -apple-system, Arial, sans-serif;
  --font-sans: var(--font-body);
  --font-mono: Consolas, "Cascadia Mono", "Cousine", ui-monospace, SFMono-Regular, Menlo, monospace;
  --nav-text-size: 15px;
  --nav-text-size-mobile: 14px;
  --logo-height: 34px;
  --logo-height-mobile: 28px;
  --header-height: 58px;
  --wm-height: 26px;
  --wm-opacity: 0.42;

  --d-box: rgba(12, 16, 22, 0.76);
  --d-box-2: rgba(34, 43, 54, 0.62);
  --d-band: rgba(255, 255, 255, 0.035);
  --d-host: rgba(125, 211, 252, 0.1);
  --d-host-stroke: #7dd3fc;
  --d-accent-fill: rgba(56, 189, 248, 0.15);
  --d-accent-stroke: #38bdf8;
  --d-ok-fill: rgba(106, 209, 158, 0.14);
  --d-ok-stroke: #6ad19e;
  --d-stroke: #3d4854;
  --d-line: #7dd3fc;
  --d-text: #e2e8f0;
  --d-muted: #9aa8b6;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.65;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(rgba(11, 14, 18, 0.8), rgba(11, 14, 18, 0.88)),
    url("assets/wn-background.jpg") center / cover fixed,
    var(--bg);
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #10141a;
}

::-webkit-scrollbar-thumb {
  background: #2c3540;
}

::-webkit-scrollbar-thumb:hover {
  background: #475569;
}

/* Compact sticky top navigation bar */
header.top_nav {
  position: sticky;
  top: 0;
  z-index: 40;
  min-height: var(--header-height);
  background: var(--topbar-bg);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--line-soft);
}

.top_nav_inner {
  max-width: 1140px;
  margin: 0 auto;
  min-height: var(--header-height);
  padding: 0.45rem 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
}

.logo-container {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  user-select: none;
}

.logo-container a {
  display: inline-flex;
  align-items: center;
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
  letter-spacing: 0.13em;
  text-transform: uppercase;
  padding-left: 0.7rem;
  border-left: 1px solid var(--line);
}

nav.navigation-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.35rem;
}

nav.navigation-links a.nav-link {
  color: var(--nav-link);
  font-size: var(--nav-text-size);
  font-weight: 400;
  text-decoration: none;
  padding: 0.35rem 0;
  border-bottom: 2px solid transparent;
  transition: color 0.16s ease, border-color 0.16s ease;
}

nav.navigation-links a.nav-link:hover,
nav.navigation-links a.nav-link[aria-current="page"] {
  color: var(--accent-light);
  border-bottom-color: var(--accent);
  text-decoration: none;
}

/* Normal document-end footer */
footer.bottom_nav {
  margin-top: auto;
  background: var(--footer-bg);
  border-top: 1px solid var(--line-soft);
}

.bottom_nav_inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 1.35rem 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1.25rem;
}

.bottom_text {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.6rem;
}

.bottom-sep {
  color: var(--nav-sep);
  user-select: none;
}

.copyright-notice {
  font-size: 0.82rem;
  color: var(--muted);
}

.bottom-meta {
  font-size: 0.82rem;
  color: var(--nav-link);
  text-decoration: none;
}

.bottom-meta:hover {
  color: var(--accent-light);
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

a {
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  color: var(--accent-light);
  text-decoration: underline;
  text-underline-offset: 3px;
}

code,
pre {
  font-family: var(--font-mono);
}

code {
  font-size: 0.87em;
  color: var(--accent-light);
  background: rgba(56, 189, 248, 0.08);
  padding: 0.1rem 0.32rem;
  border-radius: 3px;
  overflow-wrap: anywhere;
}

pre {
  margin: 1rem 0 1.25rem;
  padding: 1rem 1.15rem;
  background: var(--code-bg);
  border: 1px solid var(--line);
  border-radius: 4px;
  overflow-x: auto;
  font-size: 0.84rem;
  line-height: 1.55;
}

pre code {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--text);
  overflow-wrap: normal;
}

main [id],
.page [id],
h1[id],
h2[id],
h3[id],
h4[id] {
  scroll-margin-top: calc(var(--header-height) + 1.25rem);
}

/* Main content container */
.page {
  width: 100%;
  max-width: 1140px;
  margin: 0 auto;
  padding: 2.5rem 1.5rem 4rem;
  flex: 1 0 auto;
}

/* Open editorial hero — no enclosing box */
.hero {
  padding: 0.5rem 0 2.5rem;
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--line-soft);
}

.eyebrow,
.section-kicker,
.card-kicker {
  margin: 0 0 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--accent);
}

/* Clean, unboxed typography */
h1 {
  margin: 0 0 1rem;
  font-size: clamp(2.1rem, 3.8vw, 2.9rem);
  line-height: 1.14;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text);
  max-width: 24ch;
}

h2 {
  margin: 2.75rem 0 1.15rem;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid var(--line-soft);
  background: transparent;
  font-size: clamp(1.35rem, 2.2vw, 1.65rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--text);
}

.section-head {
  margin: 0 0 1.35rem;
}

.section-head h2 {
  margin: 0;
  padding-bottom: 0;
  border-bottom: 0;
}

.section-head .section-kicker {
  margin-bottom: 0.35rem;
}

h3 {
  margin: 0 0 0.55rem;
  font-size: 1.12rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text);
}

p {
  margin: 0 0 1rem;
  color: var(--body);
}

ul,
ol {
  color: var(--body);
}

.lede {
  margin: 0 0 1.5rem;
  color: var(--body);
  max-width: 68ch;
  font-size: 1.08rem;
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.25rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.56rem 1.05rem;
  font-family: var(--font-mono);
  font-size: 0.84rem;
  color: var(--text);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  border-radius: 4px;
  transition: border-color 0.16s ease, color 0.16s ease, background 0.16s ease;
}

.btn:hover {
  border-color: var(--accent);
  color: var(--accent-light);
  background: var(--accent-soft);
  text-decoration: none;
}

.btn-primary {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-light);
  font-weight: 700;
}

.btn-primary:hover {
  background: rgba(56, 189, 248, 0.22);
}

.section {
  margin-bottom: 3.25rem;
}

/* Direct 3-Demo Showcase right below the hero */
.demo-showcase {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}

.demo-tile {
  display: flex;
  flex-direction: column;
  padding: 1.35rem 1.4rem;
  background: var(--surface);
  border-top: 2px solid var(--accent);
  border-right: 1px solid var(--line-soft);
  border-bottom: 1px solid var(--line-soft);
  border-left: 1px solid var(--line-soft);
  border-radius: 0 0 4px 4px;
}

.demo-tile h3 {
  font-size: 1.15rem;
  margin: 0 0 0.5rem;
}

.demo-tile p {
  margin: 0 0 1.1rem;
  font-size: 0.95rem;
  color: var(--body);
}

.demo-tile-actions {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem 1rem;
}

.demo-tile-meta {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--muted);
}

/* Alternating Left / Right Editorial Sections */
.editorial-row {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 2rem 3rem;
  align-items: center;
  padding: 2.5rem 0;
  border-top: 1px solid var(--line-soft);
}

.editorial-row:first-of-type {
  border-top: 0;
  padding-top: 0.75rem;
}

.editorial-row--flip .editorial-visual {
  order: -1;
}

.editorial-copy h2 {
  margin: 0 0 0.85rem;
  padding-bottom: 0;
  border-bottom: 0;
}

.editorial-copy p {
  max-width: 56ch;
}

.editorial-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  margin-top: 1.1rem;
  font-family: var(--font-mono);
  font-size: 0.84rem;
}

.editorial-visual {
  min-width: 0;
}

.editorial-visual figure {
  margin: 0;
}

.editorial-visual svg {
  display: block;
  width: 100%;
  height: auto;
}

/* Open editorial multi-column lists (no stacked outline boxes) */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 1.75rem 2.25rem;
}

.grid-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.grid-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.card {
  padding: 1.15rem 0 0.35rem;
  border-top: 1px solid var(--line-soft);
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.card p {
  margin: 0 0 0.85rem;
  color: var(--body);
}

.card pre,
.demo-tile pre,
.code-block pre {
  max-width: 100%;
  overflow-x: auto;
  white-space: pre;
}

.card-links {
  margin-top: auto;
  margin-bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.85rem;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  padding-top: 0.45rem;
}

/* Clean callout strip for algorithm chapters & demos */
.demo-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem 1.25rem;
  margin-top: 1.25rem;
  padding: 0.9rem 1.15rem;
  background: var(--accent-soft);
  border-left: 3px solid var(--accent);
  border-radius: 0 4px 4px 0;
}

.demo-strip p {
  margin: 0;
  color: var(--text);
  font-size: 0.94rem;
  max-width: 66ch;
}

.doc-callout {
  margin: 0 0 1.25rem;
  padding: 0.85rem 1.1rem;
  border-left: 3px solid var(--warn);
  background: var(--warn-soft);
  color: var(--text);
}

.doc-callout strong {
  color: var(--warn);
}

/* Inline SVG Diagrams */
.diagram {
  margin: 1.35rem 0 0.5rem;
  padding: 1rem;
  background: var(--surface);
  border: 1px solid var(--line-soft);
  border-radius: 4px;
}

.diagram svg {
  display: block;
  width: 100%;
  height: auto;
}

.diagram figcaption {
  margin-top: 0.75rem;
  font-size: 0.88rem;
  color: var(--muted);
}

.d-band {
  fill: var(--d-band);
  stroke: var(--d-stroke);
  stroke-width: 1;
}

.d-box {
  fill: var(--d-box);
  stroke: var(--d-stroke);
  stroke-width: 1.2;
}

.d-box-2 {
  fill: var(--d-box-2);
  stroke: var(--d-stroke);
  stroke-width: 1;
}

.d-host {
  fill: var(--d-host);
  stroke: var(--d-host-stroke);
  stroke-width: 1;
}

.d-accent-box {
  fill: var(--d-accent-fill);
  stroke: var(--d-accent-stroke);
  stroke-width: 1.4;
}

.d-ok-box {
  fill: var(--d-ok-fill);
  stroke: var(--d-ok-stroke);
  stroke-width: 1.3;
}

.d-divider {
  stroke: var(--d-stroke);
  stroke-width: 1.2;
  stroke-dasharray: 5 5;
}

.d-line {
  stroke: var(--d-line);
  stroke-width: 1.5;
}

.d-arrow {
  fill: var(--d-line);
}

.d-title {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  fill: var(--d-text);
}

.d-text {
  font-family: var(--font-mono);
  font-size: 12px;
  fill: var(--d-text);
}

.d-sub {
  font-family: var(--font-mono);
  font-size: 11px;
  fill: var(--d-muted);
}

.d-label-muted {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  fill: var(--d-muted);
}

.d-label-accent {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  fill: var(--accent-light);
}

.d-label-ok {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  fill: var(--ok);
}

.d-label-warn {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  fill: var(--warn);
}

.d-label-rose {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  fill: var(--rose);
}

.d-warn-box {
  fill: var(--warn-soft);
  stroke: var(--warn);
  stroke-width: 1.3;
}

.d-warn-stroke {
  stroke: var(--warn);
}

.d-rose-stroke {
  stroke: var(--rose);
}

.d-ok-stroke {
  stroke: var(--ok);
}

.d-stroke-only {
  stroke: var(--d-stroke);
}

.d-accent-dot {
  fill: var(--accent);
}

.d-ok-dot {
  fill: var(--ok);
}

.d-warn-dot {
  fill: var(--warn);
}

.d-rose-dot {
  fill: var(--rose);
}

.legend-bez {
  color: #c084fc;
  font-weight: 700;
}

.d-bez-stroke {
  stroke: #c084fc;
  fill: none;
}

.d-bez-dot {
  fill: #c084fc;
}

.d-label-bez {
  fill: #c084fc;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
}

/* Algorithm sub-navigation (clean borderless chapter tab strip) */
.subnav {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  gap: 0.25rem 1.35rem;
  border-bottom: 1px solid var(--line-soft);
  margin-bottom: 1.75rem;
}

.subnav::-webkit-scrollbar {
  display: none;
}

.subnav-link {
  display: inline-block;
  white-space: nowrap;
  padding: 0.45rem 0;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--muted);
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  transition: color 0.16s ease, border-color 0.16s ease;
}

.subnav-link:hover {
  color: var(--accent-light);
  border-bottom-color: var(--line);
  text-decoration: none;
}

.subnav-link.is-active {
  background: transparent;
  color: var(--accent-light);
  border-bottom-color: var(--accent);
  font-weight: 700;
}

/* Open editorial algorithm walkthrough steps (hairline divider, no boxes) */
.algo-step {
  padding: 1.75rem 0 0.5rem;
  margin-top: 1.25rem;
  border-top: 1px solid var(--line-soft);
  min-width: 0;
  max-width: 100%;
}

.algo-step:first-of-type {
  border-top: 0;
  padding-top: 0.25rem;
  margin-top: 0;
}

.algo-step pre,
.algo-note pre {
  max-width: 100%;
  overflow-x: auto;
}

.algo-step h3 {
  margin: 0 0 0.75rem;
  font-size: 1.18rem;
  color: var(--accent-light);
}

.algo-step p,
.algo-step li {
  color: var(--body);
}

.algo-note {
  margin: 1.15rem 0;
  padding: 0.4rem 0 0.4rem 1.2rem;
  border-left: 2px solid var(--accent);
}

.algo-note-title {
  margin: 0 0 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--accent-light);
}

.algo-note p:last-child,
.algo-note ul:last-child {
  margin-bottom: 0;
}

/* Open editorial reference list */
.ref-list {
  margin: 0;
  padding-left: 1.4rem;
  display: grid;
  gap: 0;
}

.ref-list li {
  padding: 0.95rem 0;
  border-top: 1px solid var(--line-soft);
  color: var(--body);
}

.ref-list li:first-child {
  border-top: 0;
  padding-top: 0.25rem;
}

.ref-cite {
  display: block;
  color: var(--text);
  font-size: 0.95rem;
  line-height: 1.48;
}

.ref-note {
  margin: 0.35rem 0 0;
  color: var(--muted);
  font-size: 0.89rem;
  line-height: 1.55;
}

.pager {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--line-soft);
}

/* Interactive algorithm lab shells (subtle border reserved for interactive widgets) */
.viz-shell {
  background: var(--surface-elev);
  border: 1px solid var(--line);
  border-radius: 4px;
  overflow: hidden;
}

.viz-toolbar,
.viz-controls,
.viz-statusbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 0.7rem 1rem;
  background: rgba(10, 13, 18, 0.7);
}

.viz-toolbar {
  border-bottom: 1px solid var(--line-soft);
}

.viz-controls {
  border-top: 1px solid var(--line-soft);
  justify-content: flex-start;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--body);
}

.viz-statusbar {
  border-top: 1px solid var(--line-soft);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--accent-light);
}

.viz-hint {
  color: var(--muted);
}

.viz-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.viz-btn {
  appearance: none;
  cursor: pointer;
  padding: 0.34rem 0.7rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--body);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  border-radius: 3px;
}

.viz-btn:hover {
  border-color: var(--accent);
  color: var(--accent-light);
}

.viz-btn.is-active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-light);
  font-weight: 700;
}

.viz-select,
.viz-range,
.viz-check {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--body);
}

.viz-select select {
  background: #131820;
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: 3px;
  padding: 0.28rem 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  max-width: 100%;
}

.viz-range input[type="range"] {
  accent-color: var(--accent);
  width: 112px;
}

.viz-stage {
  position: relative;
  width: 100%;
  height: 390px;
  background: #11161d;
}

.viz-stage canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.viz-stage canvas:active {
  cursor: grabbing;
}

.legend-sil {
  color: var(--accent);
  font-weight: 700;
}

.legend-cr {
  color: var(--ok);
  font-weight: 700;
}

.legend-bnd {
  color: var(--rose);
  font-weight: 700;
}

/* Tables (subtle border reserved for structured reference tables) */
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--surface);
  margin: 1rem 0 1.5rem;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}

th,
td {
  padding: 0.72rem 0.9rem;
  border-bottom: 1px solid var(--line-soft);
  text-align: left;
  vertical-align: top;
}

th {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--text);
  background: var(--th-bg);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}

td,
td code {
  overflow-wrap: normal;
  word-break: normal;
}

td code,
h1 code,
h2 code,
h3 code {
  background: transparent;
  padding: 0;
  border-radius: 0;
}

td code {
  display: inline;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

.nowrap {
  white-space: nowrap;
}

.cli-commands-table {
  table-layout: fixed;
  min-width: 720px;
}

.cli-commands-table th:nth-child(1),
.cli-commands-table td:nth-child(1) {
  width: 22%;
}

.cli-commands-table th:nth-child(2),
.cli-commands-table td:nth-child(2) {
  width: 36%;
}

.cli-commands-table th:nth-child(3),
.cli-commands-table td:nth-child(3) {
  width: 42%;
}

/* Releases index & detail prose */
.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}

.badge {
  display: inline-block;
  padding: 0.14rem 0.48rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 3px;
  border: 1px solid var(--line);
  color: var(--body);
  background: rgba(255, 255, 255, 0.04);
  white-space: nowrap;
}

.badge-latest {
  color: var(--ok);
  background: var(--ok-soft);
  border-color: rgba(106, 209, 158, 0.45);
}

.badge-breaking {
  color: var(--rose);
  background: var(--rose-soft);
  border-color: rgba(224, 123, 138, 0.45);
}

.badge-deprecated {
  color: var(--warn);
  background: var(--warn-soft);
  border-color: rgba(226, 184, 102, 0.45);
}

.badge-yanked {
  color: var(--rose);
  background: rgba(224, 123, 138, 0.08);
  border-color: rgba(224, 123, 138, 0.35);
}

.badge-release {
  color: var(--accent-light);
  background: var(--accent-soft);
  border-color: rgba(56, 189, 248, 0.4);
}

.badge-added {
  color: var(--ok);
  background: var(--ok-soft);
  border-color: rgba(106, 209, 158, 0.4);
}

.release-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.85rem;
  margin: 0 0 1rem;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--muted);
}

.release-prose h2 {
  margin-top: 2rem;
  padding-bottom: 0;
  border-bottom: 0;
}

.release-prose h3 {
  margin-top: 1.35rem;
  color: var(--accent-light);
}

.release-prose ul {
  margin: 0.4rem 0 1.1rem;
  padding-left: 1.3rem;
}

.release-prose li {
  margin-bottom: 0.45rem;
}

tbody tr:last-child td {
  border-bottom: 0;
}

.link-list {
  margin: 0;
  padding-left: 1.2rem;
}

.link-list li {
  margin-bottom: 0.45rem;
  color: var(--body);
}

.bullet-list {
  margin: 0.5rem 0 1.25rem;
  padding-left: 1.25rem;
}

.bullet-list li {
  margin-bottom: 0.55rem;
  color: var(--body);
}

@media (max-width: 900px) {
  .demo-showcase,
  .grid-3 {
    grid-template-columns: 1fr;
  }

  .editorial-row {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }

  .editorial-row--flip .editorial-visual {
    order: 0;
  }
}

@media (max-width: 780px) {
  .top_nav_inner {
    padding: 0.45rem 1rem;
  }

  .logo-container img.logo {
    height: var(--logo-height-mobile);
  }

  nav.navigation-links {
    gap: 0.25rem 0.9rem;
  }

  nav.navigation-links a.nav-link {
    font-size: var(--nav-text-size-mobile);
  }

  .page {
    padding: 1.75rem 1rem 3rem;
  }

  .grid,
  .grid-2 {
    grid-template-columns: 1fr;
  }

  .viz-select {
    max-width: 100%;
    flex-wrap: wrap;
  }
}

@media (max-width: 640px) {
  .top_nav_inner {
    gap: 0.4rem 0.75rem;
  }

  nav.navigation-links {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    max-width: 100%;
    gap: 0.2rem 0.85rem;
  }

  nav.navigation-links::-webkit-scrollbar {
    display: none;
  }

  nav.navigation-links a.nav-link {
    white-space: nowrap;
    font-size: 13.5px;
  }

  .releases-table-wrap {
    overflow-x: visible;
    border: 0;
    background: transparent;
  }

  .releases-table,
  .releases-table tbody {
    display: block;
    width: 100%;
  }

  .releases-table thead {
    display: none;
  }

  .releases-table tbody tr {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem 0.65rem;
    padding: 0.9rem 1rem;
    margin-bottom: 0.75rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 4px;
  }

  .releases-table tbody td {
    display: block;
    padding: 0;
    border: 0;
  }

  .releases-table tbody td.release-col-version {
    font-weight: 700;
  }

  .releases-table tbody td.release-col-date {
    color: var(--muted);
    font-size: 0.82rem;
  }

  .releases-table tbody td.release-col-status {
    flex: 1 1 100%;
  }

  .releases-table tbody td.release-col-summary {
    flex: 1 1 100%;
    margin-top: 0.15rem;
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--body);
  }
}

@media print {
  header.top_nav,
  footer.bottom_nav,
  .wn-watermark {
    display: none;
  }

  .page {
    padding: 0;
  }

  :root {
    color-scheme: light;
    --bg: #ffffff;
    --surface: #ffffff;
    --surface-elev: #f5f5f2;
    --code-bg: #f4f4f0;
    --text: #141414;
    --body: #242424;
    --muted: #555555;
    --accent: #005b8f;
    --accent-light: #005b8f;
    --accent-soft: #e8f4fb;
    --ok: #0a6c42;
    --ok-soft: #eaf7f0;
    --warn: #8a5a00;
    --warn-soft: #fff6dc;
    --rose: #9b1c31;
    --rose-soft: #fdecef;
    --line: #999999;
    --line-soft: #cccccc;

    --d-box: #ffffff;
    --d-box-2: #f4f4f2;
    --d-band: #fafafa;
    --d-host: #edf6fc;
    --d-host-stroke: #005b8f;
    --d-accent-fill: #e8f4fb;
    --d-accent-stroke: #005b8f;
    --d-ok-fill: #eaf7f0;
    --d-ok-stroke: #0a6c42;
    --d-stroke: #666666;
    --d-line: #005b8f;
    --d-text: #141414;
    --d-muted: #444444;
  }

  body {
    background: #ffffff;
  }
}
`;
}
