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
  /* Exact tokens matching dist/docs/site/assets/tokens.css */
  --bg: #202020;
  --topbar-bg: rgba(0, 0, 0, 0.56);
  --footer-bg: rgba(0, 0, 0, 0.64);
  --panel: rgba(0, 0, 0, 0.48);
  --bg-elev: rgba(0, 0, 0, 0.42);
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
  --ok: #6ad19e;
  --ok-soft: rgba(106, 209, 158, 0.14);
  --warn: #e2b866;
  --warn-soft: rgba(226, 184, 102, 0.14);
  --rose: #e07b8a;
  --rose-soft: rgba(224, 123, 138, 0.14);
  --line: #3d4854;
  --line-soft: rgba(61, 72, 84, 0.55);

  --font-body: "Segoe UI", "Roboto", system-ui, -apple-system, Arial, sans-serif;
  --font-sans: var(--font-body);
  --font-mono: Consolas, "Cascadia Mono", "Cousine", ui-monospace, SFMono-Regular, Menlo, monospace;
  --nav-text-size: 22px;
  --nav-text-size-mobile: 16px;
  --logo-height: 54px;
  --logo-height-mobile: 38px;
  --header-height: 82px;
  --footer-height: 54px;
  --wm-height: 30px;
  --wm-opacity: 0.45;

  --d-box: rgba(0, 0, 0, 0.44);
  --d-box-2: rgba(61, 72, 84, 0.38);
  --d-band: rgba(255, 255, 255, 0.04);
  --d-host: rgba(120, 208, 251, 0.1);
  --d-host-stroke: #78d0fb;
  --d-accent-fill: rgba(51, 182, 247, 0.16);
  --d-accent-stroke: #33b6f7;
  --d-ok-fill: rgba(106, 209, 158, 0.14);
  --d-ok-stroke: #6ad19e;
  --d-stroke: #3d4854;
  --d-line: #78d0fb;
  --d-text: #d6dde3;
  --d-muted: #aeb8c0;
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
  font-size: 15.5px;
  line-height: 1.58;
}

body {
  margin: 0;
  min-height: 100vh;
  background:
    linear-gradient(rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0.44)),
    url("assets/wn-background.jpg") center / cover fixed,
    var(--bg);
}

::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

::-webkit-scrollbar-track {
  background: #151515;
}

::-webkit-scrollbar-thumb {
  background: #2c333a;
}

::-webkit-scrollbar-thumb:hover {
  background: #4a5562;
}

/* Fixed frosted-glass top header (matching dist/docs/site/assets/layout.css) */
header.top_nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  min-height: var(--header-height);
  padding: 0.55rem 1.35rem;
  background: var(--topbar-bg);
  -webkit-backdrop-filter: blur(var(--bar-blur));
  backdrop-filter: blur(var(--bar-blur));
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

/* Fixed frosted-glass bottom footer bar (matching dist/docs/site/assets/layout.css) */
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

a {
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  color: var(--accent-light);
  text-decoration: underline;
  text-underline-offset: 2px;
}

code,
pre {
  font-family: var(--font-mono);
}

code {
  font-size: 0.88em;
  color: var(--accent-light);
  background: var(--code-bg);
  border: 1px solid var(--line-soft);
  padding: 0.08rem 0.35rem;
  overflow-wrap: anywhere;
}

pre {
  margin: 0.85rem 0;
  padding: 0.85rem 1rem;
  background: var(--code-bg);
  border: 1px solid var(--line);
  overflow-x: auto;
  font-size: 0.84rem;
  line-height: 1.5;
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
  scroll-margin-top: calc(var(--header-height) + 1rem);
}

.doc-panel {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 1.75rem 2rem;
  -webkit-backdrop-filter: blur(22px);
  backdrop-filter: blur(22px);
}

.doc-panel h1,
.doc-panel h2,
.doc-panel h3,
.doc-panel h4 {
  color: var(--text);
}

.doc-panel h2 {
  margin-top: 2rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--line);
}

.doc-panel blockquote {
  margin: 1rem 0;
  padding: 0.65rem 1rem;
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
}

.doc-panel hr {
  border: 0;
  border-top: 1px solid var(--line);
  margin: 1.5rem 0;
}

.doc-callout {
  margin: 0 0 1rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--warn);
  background: var(--warn-soft);
  color: var(--text);
}

.doc-callout strong {
  color: var(--warn);
}

.page {
  max-width: 1180px;
  margin: 0 auto;
  padding: calc(var(--header-height) + 1.5rem) 1.5rem calc(var(--footer-height) + 2.5rem);
}

.hero {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 2rem;
  margin-bottom: 2.25rem;
  -webkit-backdrop-filter: blur(24px);
  backdrop-filter: blur(24px);
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--accent);
}

h1 {
  margin: 0 0 0.9rem;
  font-size: 2rem;
  line-height: 1.2;
  color: var(--text);
  max-width: 28ch;
}

.lede {
  margin: 0 0 1.4rem;
  color: var(--body);
  max-width: 78ch;
  font-size: 1.02rem;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1.6rem;
}

.btn {
  display: inline-block;
  padding: 0.55rem 0.95rem;
  font-family: var(--font-mono);
  font-size: 0.84rem;
  color: var(--text);
  background: var(--bg-elev);
  border: 1px solid var(--line);
}

.btn:hover {
  border-color: var(--accent);
  color: var(--accent-light);
  text-decoration: none;
}

.btn-primary {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-light);
  font-weight: 700;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line-soft);
}

.metrics div {
  background: var(--bg-elev);
  border: 1px solid var(--line-soft);
  padding: 0.65rem 0.85rem;
}

.metrics dt {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.metrics dd {
  margin: 0.2rem 0 0;
  font-family: var(--font-mono);
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text);
}

.section {
  margin-bottom: 2.5rem;
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--line);
}

.section-head h2 {
  margin: 0;
  font-size: 1.3rem;
  color: var(--text);
}

.badge {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--muted);
  border: 1px solid var(--line-soft);
  background: var(--bg-elev);
  padding: 0.2rem 0.55rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(310px, 100%), 1fr));
  gap: 1rem;
}

.grid-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.card {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
}

.card-kicker {
  margin: 0 0 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}

.card h3 {
  margin: 0 0 0.6rem;
  font-size: 1.05rem;
  color: var(--text);
}

.card p {
  margin: 0 0 0.85rem;
  color: var(--body);
}

.card-links {
  margin-top: auto;
  margin-bottom: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem 0.8rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--line-soft);
}

.diagram {
  margin: 0;
  padding: 1rem;
  background: var(--card);
  border: 1px solid var(--line);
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

.subnav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.subnav-link {
  display: inline-block;
  padding: 0.42rem 0.85rem;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--body);
  background: var(--card);
  border: 1px solid var(--line);
}

.subnav-link:hover {
  border-color: var(--accent);
  color: var(--accent-light);
  text-decoration: none;
}

.subnav-link.is-active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-light);
  font-weight: 700;
}

.algo-step {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: 1.35rem 1.5rem;
  margin-bottom: 1.25rem;
  min-width: 0;
  max-width: 100%;
  overflow-x: hidden;
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
}

.algo-step pre,
.algo-note pre {
  max-width: 100%;
  overflow-x: auto;
}

.algo-step h3 {
  margin: 0 0 0.7rem;
  font-size: 1.1rem;
  color: var(--accent-light);
}

.algo-step p,
.algo-step li {
  color: var(--body);
}

.algo-step .diagram {
  margin-top: 1rem;
  background: var(--bg-elev);
}

.algo-note {
  margin: 0.9rem 0;
  padding: 0.9rem 1.15rem;
  background: var(--bg-elev);
  border-left: 3px solid var(--accent);
  border-top: 1px solid var(--line-soft);
  border-right: 1px solid var(--line-soft);
  border-bottom: 1px solid var(--line-soft);
}

.algo-note-title {
  margin: 0 0 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--accent-light);
}

.algo-note p:last-child,
.algo-note ul:last-child {
  margin-bottom: 0;
}

.demo-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem 1.25rem;
  margin-top: 1rem;
  padding: 0.9rem 1.15rem;
  background: var(--accent-soft);
  border: 1px solid var(--accent);
}

.demo-strip p {
  margin: 0;
  color: var(--text);
  font-size: 0.92rem;
  max-width: 68ch;
}

.ref-list {
  margin: 0;
  padding-left: 1.45rem;
  display: grid;
  gap: 0.85rem;
}

.ref-list li {
  background: var(--panel);
  border: 1px solid var(--line-soft);
  padding: 0.85rem 1.1rem;
  color: var(--body);
}

.ref-cite {
  display: block;
  color: var(--text);
  font-size: 0.94rem;
  line-height: 1.45;
}

.ref-note {
  margin: 0.35rem 0 0;
  color: var(--muted);
  font-size: 0.88rem;
  line-height: 1.5;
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

.pager {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
}

.viz-shell {
  background: var(--panel);
  border: 1px solid var(--line);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
}

.viz-toolbar,
.viz-controls,
.viz-statusbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 0.75rem 1rem;
  background: var(--bg-elev);
}

.viz-toolbar {
  border-bottom: 1px solid var(--line);
}

.viz-controls {
  border-top: 1px solid var(--line);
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
  padding: 0.36rem 0.72rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--body);
  background: var(--card);
  border: 1px solid var(--line);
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
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--line);
  padding: 0.3rem 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  max-width: 100%;
}

@media (max-width: 780px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }

  .page {
    padding: calc(var(--header-height) + 1rem) 0.85rem calc(var(--footer-height) + 2rem);
  }

  .hero,
  .algo-step {
    padding: 1.15rem 1rem;
  }

  .viz-select {
    max-width: 100%;
    flex-wrap: wrap;
  }
}

.viz-range input[type="range"] {
  accent-color: var(--accent);
  width: 112px;
}

.viz-stage {
  position: relative;
  width: 100%;
  height: 390px;
  background: #14181d;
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

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  background: var(--card);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}

th,
td {
  padding: 0.75rem 0.9rem;
  border-bottom: 1px solid var(--line-soft);
  text-align: left;
  vertical-align: top;
}

th {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--text);
  background: var(--bg-elev);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}

td,
td code {
  overflow-wrap: normal;
  word-break: normal;
}

td code {
  display: inline;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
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

  .page {
    padding: calc(var(--header-height) + 1rem) 0.9rem calc(var(--footer-height) + 2rem);
  }

  .hero {
    padding: 1.25rem;
  }

  h1 {
    font-size: 1.45rem;
  }

  .grid,
  .grid-2 {
    grid-template-columns: 1fr;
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
    --bg-elev: #f5f5f2;
    --topbar-bg: #ffffff;
    --panel: #ffffff;
    --card: #ffffff;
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
