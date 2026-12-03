// @ts-check

import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { renderAlgorithmPages } from "./pages-algorithms.mjs";
import { renderBuildAndDemosPage } from "./pages-build-docs.mjs";
import { renderCliReferencePage } from "./pages-cli-ref.mjs";
import { buildDemoModelsScript } from "./pages-glb-models.mjs";
import {
  escapeAttribute,
  escapeHtml,
  renderPageFooter,
  renderPageTopbar,
  renderStyledSourcePage,
} from "./pages-markdown.mjs";
import { renderReleasePages } from "./pages-releases.mjs";
import { renderPagesStylesheet } from "./pages-styles.mjs";
import { renderWasmReferencePage } from "./pages-wasm-ref.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const designDir = join(repositoryRoot, "docs", "design");
const pagesBrandAssetsDir = join(repositoryRoot, "assets", "pages");
const algoVizSourcePath = join(repositoryRoot, "scripts", "pages-algo-viz.js");
const algoLabsSourcePath = join(repositoryRoot, "scripts", "pages-algo-labs.js");

const HYGIENE_PATTERNS = [
  { label: "private Windows path (drive:/eli)", regex: /[A-Za-z]:[\\/]+eli/iu },
  { label: "private user home path (Users/)", regex: /\bUsers[\\/]/u },
  { label: "private Linux home path (/home/<user>)", regex: /\/home\/[a-z0-9._-]+/iu },
  { label: "private workspace identifier (wn-hw)", regex: /\bwn-hw\b/iu },
  { label: "internal corpus variable (WN_TEST_CORPUS)", regex: /WN_TEST_CORPUS/u },
];

const PUBLIC_PROSE_FORBIDDEN = [
  { label: "pilot_candidate", regex: /\bpilot_candidate\b/iu },
  { label: "pilot candidate", regex: /\bpilot candidate\b/iu },
  { label: "promotion manifest", regex: /\bpromotion manifest\b/iu },
  { label: "Berkeley Mono", regex: /Berkeley Mono/iu },
  { label: "Focused Checks", regex: /Focused Checks/iu },
  { label: "fail-closed", regex: /\bfail-closed\b/iu },
  { label: "fail closed", regex: /\bfail closed\b/iu },
  { label: "load-bearing", regex: /\bload-bearing\b/iu },
  { label: "unified Wavenumber dark theme", regex: /unified Wavenumber dark theme/iu },
  { label: "appz reference", regex: /\bappz\b/iu },
  { label: "ALX reference", regex: /\bALX\b/u },
  { label: "governed jargon", regex: /\bgoverned\b/iu },
  { label: "data_models internal reference", regex: /\bdata_models\b/iu },
  { label: "internal dev reference", regex: /\binternal dev\b/iu },
  { label: "internal board/project name (MATZ)", regex: /\bMATZ\b/u },
  { label: "internal board name (RT PWR4)", regex: /\bRT\s+PWR4\b/iu },
  { label: "internal board name (Yoshi)", regex: /\bYoshi\b/iu },
  { label: "internal app name (Alexandria)", regex: /\bAlexandria\b/iu },
  { label: "internal board name (Loz Old Man)", regex: /\bLoz\s+Old\s+Man\b/iu },
  { label: "internal board name (PiMX8)", regex: /\bPiMX8\b/iu },
  { label: "internal board name (Super C1)", regex: /\bSuper\s+C1\b/iu },
  { label: "internal board name (FRDM)", regex: /\bFRDM\b/u },
  { label: "internal pipeline name (ACR Toon)", regex: /\bACR\s+Toon\b/iu },
];

const RAW_LINK_FORBIDDEN_EXTENSIONS = new Set([
  ".md",
  ".cpp",
  ".rs",
  ".py",
  ".ts",
  ".mjs",
  ".toml",
  ".tsp",
  ".yml",
]);

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  process.stdout.write(
    "Usage: node scripts/build-pages-site.mjs [--out <dir>] [--check] [--with-wasm-demos]\n",
  );
  process.exit(0);
}

const outRoot = isAbsolute(args.out) ? args.out : resolve(process.cwd(), args.out);

await buildPagesSite(outRoot, { withWasmDemos: args.withWasmDemos });

if (args.check) {
  const summary = await verifyPagesSite(outRoot, { withWasmDemos: args.withWasmDemos });
  process.stdout.write(
    `Verified self-contained Geometer Pages site at ${outRoot} ` +
      `(${summary.htmlCount} HTML pages, ${summary.checkedLinks} local links, ` +
      `0 escaping links, 0 broken links, 0 hygiene/jargon leaks).\n`,
  );
} else {
  process.stdout.write(`Built Geometer Pages site at ${outRoot}.\n`);
}

function parseArgs(argv) {
  const parsed = {
    out: "_site",
    check: false,
    withWasmDemos: false,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--check") {
      parsed.check = true;
    } else if (token === "--regenerate") {
      // Accepted for CLI compatibility; public pages build directly from repo scripts.
    } else if (token === "--with-wasm-demos") {
      parsed.withWasmDemos = true;
    } else if (token === "--help" || token === "-h") {
      parsed.help = true;
    } else if (token === "--out") {
      const value = argv[index + 1];
      if (!value || value.startsWith("-")) {
        throw new Error("Option --out requires a directory path.");
      }
      parsed.out = value;
      index += 1;
    } else if (token.startsWith("--out=")) {
      const value = token.slice("--out=".length);
      if (!value) throw new Error("Option --out requires a non-empty directory path.");
      parsed.out = value;
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  return parsed;
}

async function buildPagesSite(targetRoot, { withWasmDemos = false } = {}) {
  await rm(targetRoot, { recursive: true, force: true });
  await mkdir(targetRoot, { recursive: true });

  // 1. Copy vendored OFL Cousine fonts + Wavenumber Pages brand assets.
  await copyVendoredAssets(targetRoot);

  // 2. Render MIT LICENSE as a styled source page for footer links.
  const licensePath = join(repositoryRoot, "LICENSE");
  if (existsSync(licensePath)) {
    const licenseText = await readFile(licensePath, "utf8");
    await writeCanonical(
      join(targetRoot, "sources", "LICENSE.html"),
      renderStyledSourcePage({
        repoRel: "LICENSE",
        siteRel: "sources/LICENSE.html",
        sourceText: licenseText,
        extraNote: "",
      }),
    );
  }

  // 3. Optional --with-wasm-demos staging of committed single-HTML WASM apps.
  const wasmDemoSources = {
    hlr: join(repositoryRoot, "dist", "wasm", "demos", "hlr", "index.html"),
    illustration: join(repositoryRoot, "dist", "wasm", "demos", "illustration", "index.html"),
    planar: join(repositoryRoot, "dist", "wasm", "demos", "planar_ring_solver_demo.html"),
  };
  const wasmDemoSizes = {
    hlr: existsSync(wasmDemoSources.hlr) ? (await stat(wasmDemoSources.hlr)).size : 0,
    illustration: existsSync(wasmDemoSources.illustration)
      ? (await stat(wasmDemoSources.illustration)).size
      : 0,
    planar: existsSync(wasmDemoSources.planar) ? (await stat(wasmDemoSources.planar)).size : 0,
  };
  if (withWasmDemos) {
    const demoCopies = [
      [wasmDemoSources.hlr, join(targetRoot, "demos", "hlr", "index.html")],
      [wasmDemoSources.illustration, join(targetRoot, "demos", "illustration", "index.html")],
      [wasmDemoSources.planar, join(targetRoot, "demos", "planar_ring_solver_demo.html")],
    ];
    for (const [src, dst] of demoCopies) {
      if (!existsSync(src)) {
        throw new Error(`--with-wasm-demos requested, but missing committed artifact: ${src}`);
      }
      await mkdir(dirname(dst), { recursive: true });
      await copyFile(src, dst);
    }
  }

  // 4. Emit Core Algorithms walkthrough pages + bundled GLB demo models + offline visualizers.
  const algorithmPages = renderAlgorithmPages({ withWasmDemos, wasmDemoSizes });
  for (const page of algorithmPages) {
    await writeCanonical(join(targetRoot, page.path), page.html);
  }
  await mkdir(join(targetRoot, "algorithms"), { recursive: true });
  const demoModels = await buildDemoModelsScript(repositoryRoot);
  await writeCanonical(
    join(targetRoot, "algorithms", "geometer-demo-models.js"),
    demoModels.script,
  );
  await copyFile(algoVizSourcePath, join(targetRoot, "algorithms", "geometer-algo-viz.js"));
  await copyFile(algoLabsSourcePath, join(targetRoot, "algorithms", "geometer-algo-labs.js"));

  // 5. Emit Releases index + per-release detail pages from docs/releases/*.md.
  const releasePages = await renderReleasePages(repositoryRoot);
  for (const page of releasePages) {
    await writeCanonical(join(targetRoot, page.path), page.html);
  }

  // 6. Emit public CLI, WebAssembly, Build, Landing pages, stylesheet, favicon.ico, and .nojekyll.
  await writeCanonical(join(targetRoot, "cli.html"), renderCliReferencePage());
  await writeCanonical(
    join(targetRoot, "wasm.html"),
    renderWasmReferencePage({ withWasmDemos, wasmDemoSizes }),
  );
  await writeCanonical(
    join(targetRoot, "build.html"),
    renderBuildAndDemosPage({ withWasmDemos, wasmDemoSizes }),
  );
  await writeCanonical(join(targetRoot, "pages.css"), renderPagesStylesheet());
  await writeCanonical(
    join(targetRoot, "index.html"),
    renderLandingPage({ withWasmDemos, wasmDemoSizes }),
  );
  await writeFile(join(targetRoot, "favicon.ico"), buildFaviconIco());
  await writeFile(join(targetRoot, ".nojekyll"), "", "utf8");
}

async function copyVendoredAssets(targetRoot) {
  const assets = [
    ["fonts", "Cousine", "Cousine-Regular.ttf"],
    ["fonts", "Cousine", "Cousine-Bold.ttf"],
    ["fonts", "Cousine", "OFL.txt"],
  ];
  for (const segments of assets) {
    const source = join(designDir, "assets", ...segments);
    if (!existsSync(source)) {
      throw new Error(`Missing required vendored asset: ${source}`);
    }
    const destination = join(targetRoot, "assets", ...segments);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
  }
  for (const fileName of ["wn-background.jpg", "logo.svg", "watermark.svg"]) {
    const source = join(pagesBrandAssetsDir, fileName);
    if (!existsSync(source)) {
      throw new Error(`Missing required Wavenumber Pages asset: ${source}`);
    }
    const destination = join(targetRoot, "assets", fileName);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
  }
}

function renderLandingPage({
  withWasmDemos = false,
  wasmDemoSizes = { hlr: 0, illustration: 0, planar: 0 },
}) {
  const fmtSize = (bytes) => {
    if (!bytes || bytes <= 0) return "WASM";
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.round(bytes / 1024)} KB`;
  };
  const hlrDemoHref = withWasmDemos ? "demos/hlr/index.html" : "build.html#wasm-demos";
  const illDemoHref = withWasmDemos ? "demos/illustration/index.html" : "build.html#wasm-demos";
  const planarDemoHref = withWasmDemos
    ? "demos/planar_ring_solver_demo.html"
    : "build.html#wasm-demos";
  const launchLabel = withWasmDemos ? "Launch Demo &#8599;" : "Run Guide &rarr;";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer — MIT-licensed C++17 CAD geometry toolkit powered by Open CASCADE and Clipper2 for STEP tessellation, Fast vector HLR, technical illustration, curve fitting, and 2D planar operations.">
  <title>Geometer — Open-Source 3D STEP, Vector HLR, Illustration &amp; Planar Geometry</title>
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="landing">
${renderPageTopbar({ rootRel: "", subtitle: "Geometer", activeNav: "home" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">MIT-Licensed C++17 &middot; Open CASCADE &middot; Clipper2 &middot; Native &amp; WebAssembly</p>
      <h1>Fast 3D STEP, vector HLR, technical illustration &amp; 2D planar geometry.</h1>
      <p class="lede">
        <strong>Geometer</strong> is an open-source C++17 geometry toolkit for CAD and engineering software. It reads
        STEP assemblies, computes Fast vector hidden-line removal and shaded technical illustrations with arc/B&eacute;zier
        curve fitting, and runs Clipper2 2D Booleans, offsetting, and Constrained Delaunay triangulation &mdash; via
        CLI, persistent stdio IPC, Python, Rust, C ABI, or client-side WebAssembly.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#demos">Try Live Browser Demos</a>
        <a class="btn" href="algorithms/index.html">Core Algorithms &amp; 3D Lab</a>
        <a class="btn" href="cli.html">CLI &amp; IPC Reference</a>
        <a class="btn" href="wasm.html">WebAssembly Guide</a>
      </div>
    </section>

    <section id="demos" class="section" aria-labelledby="demos-heading">
      <div class="section-head">
        <p class="section-kicker">Client-Side WebAssembly &middot; Files Stay in Your Browser</p>
        <h2 id="demos-heading">Interactive Browser Demos</h2>
      </div>
      <div class="demo-showcase">
        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.hlr))}</p>
          <h3>HLR Lab</h3>
          <p>
            Open local <code>.step</code> models in a 3D viewport, tune Fast HLR creases and arc/curve fitting, and
            export clean 2D SVGs.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${hlrDemoHref}">${launchLabel}</a>
            <a href="algorithms/fast-hlr.html">How it works &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.illustration))}</p>
          <h3>STEP Illustration Lab</h3>
          <p>
            Configure 3D half-space section cuts, toon/banded/Lambert shading, surface fusion, and curve fitting with
            SVG or Canvas export.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${illDemoHref}">${launchLabel}</a>
            <a href="algorithms/toon-illustration.html">How it works &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Planar-Only WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.planar))}</p>
          <h3>Planar Ring Solver</h3>
          <p>
            Compact OCCT-free workbench for 2D stroke offsetting, Boolean union/difference, and hole-aware polygon
            solving.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${planarDemoHref}">${launchLabel}</a>
            <a href="algorithms/planar-geometry.html">How it works &rarr;</a>
          </div>
        </article>
      </div>
    </section>

    <section id="capabilities" class="section" aria-label="Core capabilities">
      <!-- Row 1: Text Left / Visual Right -->
      <div class="editorial-row">
        <div class="editorial-copy">
          <p class="section-kicker">01 &middot; STEP &amp; Hidden-Line Removal</p>
          <h2>STEP Solids &amp; Fast Vector HLR</h2>
          <p>
            Read AP214/AP203 STEP assemblies through Open CASCADE XCAF with per-face material colors, bounding-box
            inspection, and colored binary glTF (<code>.glb</code>) export. Instead of waiting seconds on analytic B-Rep
            HLR, Geometer&rsquo;s <strong>Fast Vector HLR</strong> welds mesh vertices in a 27-cell spatial grid,
            classifies boundary, crease, and silhouette edges, and resolves occlusion analytically with 1D interval
            algebra.
          </p>
          <p>
            Paired with <strong>Fast Mesh Shadow Outline</strong>, per-face directed-edge cancellation strips internal
            triangulation diagonals before Clipper2 unions the projected silhouette &mdash; preserving clean exterior
            contours and interior through-holes.
          </p>
          <div class="editorial-links">
            <a href="algorithms/fast-hlr.html">Fast HLR Deep Dive &rarr;</a>
            <a href="algorithms/mesh-shadow-outline.html">Shadow Outline &rarr;</a>
            <a href="${hlrDemoHref}">HLR Lab &rarr;</a>
          </div>
        </div>
        <div class="editorial-visual">
          <figure class="diagram">
            <svg viewBox="0 0 460 240" role="img" aria-label="STEP solid tessellated into indexed triangles and projected to visible and dashed hidden HLR vector lines">
              <defs>
                <marker id="ed1-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
                </marker>
              </defs>
              <rect x="14" y="16" width="124" height="208" class="d-box" />
              <text x="76" y="40" text-anchor="middle" class="d-label-accent">STEP / XCAF</text>
              <polygon points="40,148 76,170 114,148 114,100 76,78 40,100" class="d-host" />
              <line x1="76" y1="122" x2="76" y2="170" class="d-line" />
              <line x1="40" y1="100" x2="76" y2="122" class="d-line" />
              <line x1="114" y1="100" x2="76" y2="122" class="d-line" />
              <text x="76" y="198" text-anchor="middle" class="d-sub">B-Rep &rarr; GLB</text>
              <text x="76" y="213" text-anchor="middle" class="d-sub">Bounds &amp; Mesh</text>

              <line x1="142" y1="120" x2="168" y2="120" class="d-line" marker-end="url(#ed1-arr)" />

              <rect x="172" y="16" width="124" height="208" class="d-box" />
              <text x="234" y="40" text-anchor="middle" class="d-label-ok">INDEXED MESH</text>
              <polygon points="196,154 234,174 272,154 272,96 234,76 196,96" class="d-box-2" />
              <line x1="196" y1="96" x2="272" y2="154" class="d-divider" />
              <line x1="234" y1="76" x2="234" y2="174" class="d-divider" />
              <line x1="196" y1="154" x2="272" y2="96" class="d-divider" />
              <text x="234" y="198" text-anchor="middle" class="d-sub">27-Cell Weld</text>
              <text x="234" y="213" text-anchor="middle" class="d-sub">CSR Adjacency</text>

              <line x1="300" y1="120" x2="326" y2="120" class="d-line" marker-end="url(#ed1-arr)" />

              <rect x="330" y="16" width="116" height="208" class="d-ok-box" />
              <text x="388" y="40" text-anchor="middle" class="d-label-accent">FAST HLR</text>
              <polygon points="354,148 388,168 422,148 422,102 388,82 354,102" fill="none" class="d-ok-stroke" stroke-width="2.2" />
              <line x1="388" y1="124" x2="388" y2="168" class="d-ok-stroke" stroke-width="2" />
              <line x1="354" y1="102" x2="388" y2="124" class="d-ok-stroke" stroke-width="2" />
              <line x1="422" y1="102" x2="388" y2="124" class="d-ok-stroke" stroke-width="2" />
              <line x1="354" y1="148" x2="388" y2="128" class="d-rose-stroke" stroke-width="1.4" stroke-dasharray="4 3" />
              <line x1="422" y1="148" x2="388" y2="128" class="d-rose-stroke" stroke-width="1.4" stroke-dasharray="4 3" />
              <text x="388" y="198" text-anchor="middle" class="d-sub">1D Depth Roots</text>
              <text x="388" y="213" text-anchor="middle" class="d-sub">Clean 2D SVG</text>
            </svg>
          </figure>
        </div>
      </div>

      <!-- Row 2: Visual Left / Text Right (flipped) -->
      <div class="editorial-row editorial-row--flip">
        <div class="editorial-copy">
          <p class="section-kicker">02 &middot; Illustration &amp; Curve Recovery</p>
          <h2>Technical Illustration, Clipping &amp; Curve Fitting</h2>
          <p>
            Generate publication-ready vector technical drawings from STEP models or analytic 2.5D primitives in one
            pass. Slice assemblies with ordered 3D half-space planes, cull occluded triangles conservatively, compute
            exact Kosaraju SCC painter ordering, apply linear-sRGB toon or Lambert shading, and fuse adjacent coplanar
            triangles into compact vector paths.
          </p>
          <p>
            Before snapping output coordinates, Geometer chains raw chord soup into degree-2 polylines, recovers exact
            minor circular arcs via 1-DOF Gauss-Newton with closed-form Hausdorff bulge checks, and fits
            <em>G</em><sup>1</sup> cubic B&eacute;ziers to oblique ellipses and smooth silhouettes.
          </p>
          <div class="editorial-links">
            <a href="algorithms/toon-illustration.html">Toon &amp; Fusion &rarr;</a>
            <a href="algorithms/curve-fitting.html">Arc &amp; B&eacute;zier Fitting &rarr;</a>
            <a href="${illDemoHref}">Illustration Lab &rarr;</a>
          </div>
        </div>
        <div class="editorial-visual">
          <figure class="diagram">
            <svg viewBox="0 0 460 240" role="img" aria-label="Half-space clipping, toon shaded fused surface, and fitted circular arcs with cubic Bezier handles">
              <rect x="14" y="16" width="206" height="208" class="d-box" />
              <text x="117" y="40" text-anchor="middle" class="d-label-warn">CLIP + TOON + FUSION</text>
              <polygon points="44,174 117,196 190,174 190,112 117,90 44,112" class="d-ok-box" />
              <polygon points="44,112 117,90 190,112 117,134" class="d-accent-box" />
              <line x1="30" y1="112" x2="204" y2="112" class="d-rose-stroke" stroke-width="2" stroke-dasharray="5 3" />
              <text x="117" y="76" text-anchor="middle" class="d-label-rose">Half-Space Section Cut</text>
              <text x="117" y="212" text-anchor="middle" class="d-sub">Linear sRGB &middot; Fused Fills</text>

              <rect x="240" y="16" width="206" height="208" class="d-box" />
              <text x="343" y="40" text-anchor="middle" class="d-label-accent">ARCS &amp; G&sup1; B&Eacute;ZIERS</text>
              <path d="M 272 162 L 272 108 A 34 34 0 0 1 306 74 L 380 74 C 406 74 416 96 416 124 C 416 152 396 168 364 168 L 272 162" fill="none" class="d-ok-stroke" stroke-width="2.4" />
              <line x1="380" y1="74" x2="406" y2="74" class="d-warn-stroke" stroke-width="1.6" />
              <line x1="416" y1="124" x2="416" y2="96" class="d-warn-stroke" stroke-width="1.6" />
              <circle cx="306" cy="108" r="3.5" class="d-accent-dot" />
              <line x1="306" y1="108" x2="272" y2="108" class="d-divider" />
              <line x1="306" y1="108" x2="306" y2="74" class="d-divider" />
              <circle cx="272" cy="108" r="3.5" class="d-ok-dot" />
              <circle cx="306" cy="74" r="3.5" class="d-ok-dot" />
              <circle cx="380" cy="74" r="3.5" class="d-bez-dot" />
              <circle cx="416" cy="124" r="3.5" class="d-bez-dot" />
              <circle cx="406" cy="74" r="3" class="d-warn-dot" />
              <circle cx="416" cy="96" r="3" class="d-warn-dot" />
              <text x="343" y="196" text-anchor="middle" class="d-sub">1-DOF Arcs &middot; Schneider Cubics</text>
              <text x="343" y="212" text-anchor="middle" class="d-sub">lines | arcs | curves</text>
            </svg>
          </figure>
        </div>
      </div>

      <!-- Row 3: Text Left / Visual Right -->
      <div class="editorial-row">
        <div class="editorial-copy">
          <p class="section-kicker">03 &middot; 2D Computational Geometry</p>
          <h2>2D Planar Booleans, Offsetting &amp; Triangulation</h2>
          <p>
            Work cleanly in the Euclidean plane with zero OCCT overhead. Extract nested outer and hole contours from
            crossing line segments via a half-edge arrangement, inflate open strokes with miter, round, square, or bevel
            joins, and run batch Clipper2 union, morphological slit closing, difference, and clip solves.
          </p>
          <p>
            Turn holed regions directly into zero-Steiner <strong>Constrained Delaunay</strong> triangle indices for GPU
            shaders, or extrude mixed line-and-arc contours into colored 2.5D STEP AP214/AP242 solids with automatic
            cutout overshoot.
          </p>
          <div class="editorial-links">
            <a href="algorithms/planar-geometry.html">Planar Geometry Deep Dive &rarr;</a>
            <a href="${planarDemoHref}">Planar Ring Solver &rarr;</a>
          </div>
        </div>
        <div class="editorial-visual">
          <figure class="diagram">
            <svg viewBox="0 0 460 240" role="img" aria-label="Holed 2D flange region with CCW outer boundary, CW hole, and Constrained Delaunay triangulation">
              <rect x="14" y="16" width="432" height="208" class="d-box" />
              <text x="32" y="40" class="d-label-ok">HOLED REGION &rarr; CONSTRAINED DELAUNAY</text>
              <!-- Left: Offset + Boolean polygon -->
              <path d="M 46 72 L 182 72 L 182 182 L 46 182 Z" class="d-host" />
              <circle cx="114" cy="127" r="24" class="d-box" />
              <circle cx="114" cy="127" r="24" fill="none" class="d-rose-stroke" stroke-width="2" />
              <text x="114" y="64" text-anchor="middle" class="d-label-accent">CCW outer</text>
              <text x="114" y="131" text-anchor="middle" class="d-label-rose">CW hole</text>
              <text x="114" y="206" text-anchor="middle" class="d-sub">Offset &middot; Union &middot; Diff</text>

              <!-- Arrow -->
              <line x1="202" y1="127" x2="236" y2="127" class="d-line" marker-end="url(#ed1-arr)" />

              <!-- Right: Triangulated holed polygon -->
              <polygon points="262,72 412,72 412,182 262,182" fill="none" class="d-ok-stroke" stroke-width="2" />
              <polygon points="318,104 356,104 356,150 318,150" class="d-box" />
              <polygon points="318,104 356,104 356,150 318,150" fill="none" class="d-rose-stroke" stroke-width="2" />
              <!-- CDT diagonals -->
              <line x1="262" y1="72" x2="318" y2="104" class="d-line" />
              <line x1="412" y1="72" x2="356" y2="104" class="d-line" />
              <line x1="412" y1="72" x2="318" y2="104" class="d-line" />
              <line x1="262" y1="72" x2="318" y2="150" class="d-line" />
              <line x1="262" y1="182" x2="318" y2="150" class="d-line" />
              <line x1="262" y1="182" x2="356" y2="150" class="d-line" />
              <line x1="412" y1="182" x2="356" y2="150" class="d-line" />
              <line x1="412" y1="182" x2="356" y2="104" class="d-line" />
              <text x="337" y="206" text-anchor="middle" class="d-sub">Zero-Steiner CDT + Lawson Flips</text>
            </svg>
          </figure>
        </div>
      </div>

      <!-- Row 4: Visual Left / Text Right (flipped) -->
      <div class="editorial-row editorial-row--flip">
        <div class="editorial-copy">
          <p class="section-kicker">04 &middot; One Kernel, Every Runtime</p>
          <h2>CLI, Persistent IPC, Python, Rust &amp; WebAssembly</h2>
          <p>
            Integrate Geometer however your stack works best. Install the Python wheel (<code>pip install wn-geometer</code>)
            for an immediate CLI and Python API, drive a persistent <code>geometer serve --stdio</code> worker from
            Python, Rust (<code>geometer-client</code>), or Node with zero temporary files, link the static C ABI SDK
            directly into native binaries, or load the Emscripten WebAssembly module inside a browser Web Worker.
          </p>
          <p>
            Geometer stays strictly CAD-agnostic: domain rules, layer semantics, and UI styling belong to callers while
            Geometer focuses on fast, deterministic geometry.
          </p>
          <div class="editorial-links">
            <a href="cli.html">CLI &amp; IPC Reference &rarr;</a>
            <a href="wasm.html">WebAssembly Guide &rarr;</a>
            <a href="build.html">Build from Source &rarr;</a>
          </div>
        </div>
        <div class="editorial-visual">
          <figure class="diagram">
            <svg viewBox="0 0 460 240" role="img" aria-label="Python, Rust, TypeScript WASM, and CLI or C ABI clients connecting to the C++17 OCCT and Clipper2 Geometer kernel">
              <rect x="14" y="16" width="432" height="54" class="d-band" />
              <text x="26" y="34" class="d-label-muted">CALLERS &amp; LANGUAGE BINDINGS</text>
              <rect x="26" y="40" width="94" height="22" class="d-host" />
              <text x="73" y="55" text-anchor="middle" class="d-sub">Python</text>
              <rect x="130" y="40" width="94" height="22" class="d-host" />
              <text x="177" y="55" text-anchor="middle" class="d-sub">Rust</text>
              <rect x="234" y="40" width="104" height="22" class="d-host" />
              <text x="286" y="55" text-anchor="middle" class="d-sub">TS / WASM</text>
              <rect x="348" y="40" width="86" height="22" class="d-host" />
              <text x="391" y="55" text-anchor="middle" class="d-sub">CLI / C ABI</text>

              <line x1="120" y1="70" x2="120" y2="96" class="d-line" marker-end="url(#ed1-arr)" />
              <line x1="230" y1="70" x2="230" y2="96" class="d-line" marker-end="url(#ed1-arr)" />
              <line x1="340" y1="70" x2="340" y2="96" class="d-line" marker-end="url(#ed1-arr)" />

              <rect x="14" y="98" width="432" height="42" class="d-accent-box" />
              <text x="230" y="117" text-anchor="middle" class="d-text">Typed Binary Transport</text>
              <text x="230" y="132" text-anchor="middle" class="d-sub">Framed Stdio IPC &middot; Generic C ABI &middot; Web Worker Transfer</text>

              <line x1="230" y1="140" x2="230" y2="164" class="d-line" marker-end="url(#ed1-arr)" />

              <rect x="14" y="166" width="432" height="58" class="d-box" />
              <text x="26" y="185" class="d-label-ok">GEOMETER C++17 KERNEL (OCCT + CLIPPER2)</text>
              <text x="230" y="209" text-anchor="middle" class="d-sub">STEP/XCAF &middot; Fast HLR &middot; Illustration &amp; Curves &middot; Planar 2D</text>
            </svg>
          </figure>
        </div>
      </div>
    </section>

    <section id="quickstart" class="section" aria-labelledby="quickstart-heading">
      <div class="section-head">
        <p class="section-kicker">Install in Seconds</p>
        <h2 id="quickstart-heading">Quick Start</h2>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>CLI &amp; Python (<code>wn-geometer</code>)</h3>
          <p>Platform wheels bundle the native executable with zero external runtime dependencies.</p>
          <pre><code>pip install wn-geometer
geometer --version
geometer model-project-svg part.step out.svg \\
  --view top --mode detail --line-mode arcs</code></pre>
          <p class="card-links">
            <a href="cli.html">CLI &amp; IPC Reference &rarr;</a>
            <a href="releases/index.html">Releases &rarr;</a>
          </p>
        </article>

        <article class="card">
          <h3>Explore the Code &amp; Algorithms</h3>
          <p>Read five C++17 implementation chapters with interactive offline Canvas labs, or build from source.</p>
          <pre><code>cmake --preset default
cmake --build build --config Release
ctest --test-dir build -C Release \\
  --output-on-failure</code></pre>
          <p class="card-links">
            <a href="algorithms/index.html">Core Algorithms &rarr;</a>
            <a href="wasm.html">WebAssembly Reference &rarr;</a>
            <a href="build.html">Build Guide &rarr;</a>
          </p>
        </article>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "", contextLabel: "Open-Source CAD Geometry Toolkit" })}
</body>
</html>
`;
}

async function verifyPagesSite(targetRoot, { withWasmDemos = false } = {}) {
  const requiredPaths = [
    ".nojekyll",
    "favicon.ico",
    "index.html",
    "cli.html",
    "wasm.html",
    "build.html",
    "pages.css",
    "releases/index.html",
    "algorithms/index.html",
    "algorithms/mesh-shadow-outline.html",
    "algorithms/fast-hlr.html",
    "algorithms/toon-illustration.html",
    "algorithms/curve-fitting.html",
    "algorithms/planar-geometry.html",
    "algorithms/geometer-demo-models.js",
    "algorithms/geometer-algo-viz.js",
    "algorithms/geometer-algo-labs.js",
    "sources/LICENSE.html",
    "assets/fonts/Cousine/Cousine-Regular.ttf",
    "assets/fonts/Cousine/Cousine-Bold.ttf",
    "assets/fonts/Cousine/OFL.txt",
    "assets/wn-background.jpg",
    "assets/logo.svg",
    "assets/watermark.svg",
  ];
  if (withWasmDemos) {
    requiredPaths.push(
      "demos/hlr/index.html",
      "demos/illustration/index.html",
      "demos/planar_ring_solver_demo.html",
    );
  }

  const errors = [];
  for (const rel of requiredPaths) {
    if (!existsSync(join(targetRoot, rel))) {
      errors.push(`Missing required output file: ${rel}`);
    }
  }

  for (const forbidden of ["reference", "reference/index.html", "reference/coverage.html"]) {
    if (existsSync(join(targetRoot, forbidden))) {
      errors.push(`Forbidden internal reference artifact present in public site: ${forbidden}`);
    }
  }

  // Verify CSS stays local, uses OFL Cousine, and excludes Berkeley Mono.
  const cssPath = join(targetRoot, "pages.css");
  if (existsSync(cssPath)) {
    const cssText = await readFile(cssPath, "utf8");
    if (!cssText.includes('font-family: "Cousine"')) {
      errors.push("pages.css: missing OFL Cousine @font-face declaration");
    }
    if (cssText.includes("Berkeley Mono")) {
      errors.push("pages.css: forbidden Berkeley Mono reference");
    }
    if (/https?:\/\//iu.test(cssText)) {
      errors.push("pages.css: must not load external HTTP(S) resources");
    }
    for (const match of cssText.matchAll(/url\(["']?([^"')]+)["']?\)/gu)) {
      const assetPath = resolve(dirname(cssPath), match[1]);
      if (!isContained(targetRoot, assetPath) || !existsSync(assetPath)) {
        errors.push(`pages.css: broken or escaping CSS asset url(${match[1]})`);
      }
    }
  }

  const allFiles = await listFiles(targetRoot);
  const htmlFiles = allFiles.filter((file) => file.endsWith(".html") && !file.startsWith("demos/"));
  const htmlCache = new Map();
  let checkedLinks = 0;

  for (const relPath of htmlFiles) {
    const fullPath = join(targetRoot, relPath);
    const html = await readFile(fullPath, "utf8");
    htmlCache.set(relPath, html);

    if (!html.includes("pages.css")) {
      errors.push(`${relPath}: missing pages.css stylesheet link`);
    }
    if (!html.includes('rel="icon"')) {
      errors.push(`${relPath}: missing favicon link`);
    }
    if (!html.includes('id="top_nav"')) {
      errors.push(`${relPath}: missing top header (#top_nav)`);
    }
    if (!html.includes('id="bottom_nav"')) {
      errors.push(`${relPath}: missing footer (#bottom_nav)`);
    }
    if (!html.includes('class="wn-watermark"')) {
      errors.push(`${relPath}: missing watermark (.wn-watermark)`);
    }
    if (/\b(?:href|src)=["']file:/iu.test(html)) {
      errors.push(`${relPath}: contains forbidden file:// URL attribute`);
    }
    if (/\bsrc=["'](?:https?:|\/\/)/iu.test(html)) {
      errors.push(`${relPath}: contains external src URL`);
    }
    for (const { label, regex } of HYGIENE_PATTERNS) {
      if (regex.test(html)) {
        errors.push(`${relPath}: private path hygiene leak (${label})`);
      }
    }
    for (const { label, regex } of PUBLIC_PROSE_FORBIDDEN) {
      if (regex.test(html)) {
        errors.push(`${relPath}: forbidden internal/jargon phrase (${label})`);
      }
    }

    for (const match of html.matchAll(/\b(href|src)="([^"]+)"/gu)) {
      const attribute = match[1];
      const ref = match[2];
      if (/^(?:https?:|mailto:|data:)/iu.test(ref)) {
        if (attribute === "src") {
          errors.push(`${relPath}: external src reference ${ref}`);
        }
        continue;
      }
      if (ref.startsWith("/")) {
        errors.push(`${relPath}: root-relative URL breaks subpath GitHub Pages hosting (${ref})`);
        continue;
      }

      checkedLinks += 1;
      const hashIndex = ref.indexOf("#");
      const targetPart = hashIndex === -1 ? ref : ref.slice(0, hashIndex);
      const fragment = hashIndex === -1 ? "" : ref.slice(hashIndex + 1);

      const resolvedTarget = targetPart
        ? resolve(dirname(fullPath), decodeURIComponent(targetPart))
        : fullPath;

      if (!isContained(targetRoot, resolvedTarget)) {
        errors.push(`${relPath}: escaping link outside site root (${ref})`);
        continue;
      }
      if (!existsSync(resolvedTarget)) {
        errors.push(`${relPath}: broken local link (${ref})`);
        continue;
      }

      if (attribute === "href" && targetPart) {
        const targetExt = extname(resolvedTarget).toLowerCase();
        if (RAW_LINK_FORBIDDEN_EXTENSIONS.has(targetExt)) {
          errors.push(`${relPath}: link targets unstyled raw source/markdown file (${ref})`);
        }
      }

      if (fragment && resolvedTarget.endsWith(".html")) {
        const targetRel = toPosix(relative(targetRoot, resolvedTarget));
        if (!targetRel.startsWith("demos/")) {
          let targetHtml = htmlCache.get(targetRel);
          if (targetHtml === undefined) {
            targetHtml = await readFile(resolvedTarget, "utf8");
            htmlCache.set(targetRel, targetHtml);
          }
          const decodedFragment = decodeURIComponent(fragment);
          if (!targetHtml.includes(`id="${escapeAttribute(decodedFragment)}"`)) {
            errors.push(`${relPath}: broken anchor #${decodedFragment} in ${ref}`);
          }
        }
      }
    }
  }

  for (const relPath of allFiles) {
    if (
      relPath.startsWith("demos/") ||
      relPath.endsWith(".html") ||
      relPath.endsWith(".ttf") ||
      relPath.endsWith(".woff2") ||
      relPath.endsWith(".svg") ||
      relPath.endsWith(".jpg") ||
      relPath.endsWith(".png") ||
      relPath.endsWith(".ico")
    ) {
      continue;
    }
    const text = await readFile(join(targetRoot, relPath), "utf8");
    for (const { label, regex } of HYGIENE_PATTERNS) {
      if (regex.test(text)) {
        errors.push(`${relPath}: private path hygiene leak (${label})`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Geometer Pages site verification failed (${errors.length} issue(s)):\n${errors
        .slice(0, 40)
        .map((item) => `  - ${item}`)
        .join("\n")}`,
    );
  }

  return {
    htmlCount: htmlFiles.length,
    checkedLinks,
  };
}

async function listFiles(root) {
  if (!existsSync(root)) return [];
  const output = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute);
      else if (entry.isFile()) output.push(toPosix(relative(root, absolute)));
    }
  }
  await visit(root);
  return output.sort();
}

async function writeCanonical(destination, content) {
  const normalized = content.replace(/\r\n/gu, "\n");
  const finalContent = normalized.endsWith("\n") ? normalized : `${normalized}\n`;
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, finalContent, "utf8");
}

function isContained(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function toPosix(value) {
  return value.split(sep).join("/");
}

/**
 * Builds a minimal 16x16 4-bit BMP ICO file (318 bytes) with Geometer's dark
 * background (#0d1116) and sky-blue (#38bdf8 / #7dd3fc) geometric diamond mark
 * so direct GET /favicon.ico requests return HTTP 200.
 */
function buildFaviconIco() {
  const dibSize = 40 + 64 + 128 + 64;
  const buf = Buffer.alloc(22 + dibSize);
  // ICONDIR header (6 bytes)
  buf.writeUInt16LE(0, 0);
  buf.writeUInt16LE(1, 2);
  buf.writeUInt16LE(1, 4);
  // ICONDIRENTRY (16 bytes)
  buf[6] = 16;
  buf[7] = 16;
  buf[8] = 16;
  buf[9] = 0;
  buf.writeUInt16LE(1, 10);
  buf.writeUInt16LE(4, 12);
  buf.writeUInt32LE(dibSize, 14);
  buf.writeUInt32LE(22, 18);
  // BITMAPINFOHEADER (40 bytes at offset 22)
  buf.writeUInt32LE(40, 22);
  buf.writeInt32LE(16, 26);
  buf.writeInt32LE(32, 30);
  buf.writeUInt16LE(1, 34);
  buf.writeUInt16LE(4, 36);
  buf.writeUInt32LE(0, 38);
  buf.writeUInt32LE(192, 42);
  // Palette (16 x 4 BGRA bytes at offset 62)
  const palette = [
    [0x16, 0x11, 0x0d, 0x00], // 0: #0d1116 background
    [0xf8, 0xbd, 0x38, 0x00], // 1: #38bdf8 accent
    [0xfc, 0xd3, 0x7d, 0x00], // 2: #7dd3fc highlight
  ];
  for (let i = 0; i < palette.length; i += 1) {
    const base = 62 + i * 4;
    buf[base] = palette[i][0];
    buf[base + 1] = palette[i][1];
    buf[base + 2] = palette[i][2];
    buf[base + 3] = palette[i][3];
  }
  // 16x16 pixel grid (top-to-bottom), written bottom-to-top into XOR mask at offset 126
  const rows = [
    "0000000000000000",
    "0000000220000000",
    "0000002112000000",
    "0000021001200000",
    "0000210000120000",
    "0002100220012000",
    "0021002112001200",
    "0210021001200120",
    "0210021001200120",
    "0021002112001200",
    "0002100220012000",
    "0000210000120000",
    "0000021001200000",
    "0000002112000000",
    "0000000220000000",
    "0000000000000000",
  ];
  for (let y = 0; y < 16; y += 1) {
    const src = rows[15 - y];
    const rowOffset = 126 + y * 8;
    for (let x = 0; x < 16; x += 2) {
      const hi = Number(src[x]);
      const lo = Number(src[x + 1]);
      buf[rowOffset + x / 2] = (hi << 4) | lo;
    }
  }
  // AND mask (64 bytes at offset 254) stays all 0x00 (fully opaque).
  return buf;
}
