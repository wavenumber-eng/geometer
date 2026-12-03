// @ts-check

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { renderAlgorithmPages } from "./pages-algorithms.mjs";
import { renderBuildAndDemosPage } from "./pages-build-docs.mjs";
import { buildDemoModelsScript } from "./pages-glb-models.mjs";
import {
  insertTokenBreaks,
  renderPageFooter,
  renderPageTopbar,
  renderStyledLegacyHtmlPage,
  renderStyledMarkdownPage,
  renderStyledSourcePage,
} from "./pages-markdown.mjs";
import { renderPagesStylesheet } from "./pages-styles.mjs";
import { renderReferenceDarkStylesheet } from "./pages-styles-reference.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const generatedDocsRoot = join(repositoryRoot, "docs", "generated", "contracts");
const designDir = join(repositoryRoot, "docs", "design");
const pagesBrandAssetsDir = join(repositoryRoot, "assets", "pages");
const algoVizSourcePath = join(repositoryRoot, "scripts", "pages-algo-viz.js");
const algoLabsSourcePath = join(repositoryRoot, "scripts", "pages-algo-labs.js");
const catalogPath = join(
  repositoryRoot,
  "contracts",
  "geometer",
  "generated",
  "wn_geometer_contract_catalog.a0.json",
);
const schemaDir = join(repositoryRoot, "contracts", "geometer", "generated", "schema");
const vectorCasesDir = join(repositoryRoot, "tests", "contracts", "vectors", "cases");

const CURATED_EXAMPLE_PAYLOADS = [
  {
    file: "operation-model-bounds-identity-request.json",
    label: "Model bounds request (A0)",
  },
  {
    file: "operation-model-bounds-identity-result.json",
    label: "Model bounds result (A0)",
  },
  {
    file: "model-tessellation-default.json",
    label: "Model tessellation options (A0)",
  },
  {
    file: "hlr-options-fast-default.json",
    label: "Fast HLR options (A0)",
  },
  {
    file: "mesh-illustration-input-minimal-valid.json",
    label: "Mesh illustration input (A0)",
  },
  {
    file: "mesh-illustration-result-valid.json",
    label: "Mesh illustration result (A0)",
  },
];

const HYGIENE_PATTERNS = [
  { label: "private Windows path (drive:/eli)", regex: /[A-Za-z]:[\\/]+eli/iu },
  { label: "private user home path (Users/)", regex: /\bUsers[\\/]/u },
  { label: "private Linux home path (/home/<user>)", regex: /\/home\/[a-z0-9._-]+/iu },
  { label: "private workspace identifier (wn-hw)", regex: /\bwn-hw\b/iu },
  { label: "internal corpus variable (WN_TEST_CORPUS)", regex: /WN_TEST_CORPUS/u },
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
    "Usage: node scripts/build-pages-site.mjs [--out <dir>] [--check] [--regenerate] [--with-wasm-demos]\n",
  );
  process.exit(0);
}

const outRoot = isAbsolute(args.out) ? args.out : resolve(process.cwd(), args.out);

if (args.regenerate) {
  execFileSync(process.execPath, [join(repositoryRoot, "scripts", "generate-contract-docs.mjs")], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
}

if (!existsSync(join(generatedDocsRoot, "site-manifest.a0.json"))) {
  throw new Error(
    `Missing generated contract docs at ${generatedDocsRoot}. Run npm run generate:docs or pass --regenerate.`,
  );
}

await buildPagesSite(outRoot, { withWasmDemos: args.withWasmDemos });

if (args.check) {
  const summary = await verifyPagesSite(outRoot, { withWasmDemos: args.withWasmDemos });
  process.stdout.write(
    `Verified self-contained Geometer Pages site at ${outRoot} ` +
      `(${summary.htmlCount} HTML pages, ${summary.checkedLinks} local links, ` +
      `${summary.schemaCount} schemas, 0 escaping links, 0 broken links, ` +
      `0 unstyled pages/links, 0 hygiene leaks).\n`,
  );
} else {
  process.stdout.write(`Built Geometer Pages site at ${outRoot}.\n`);
}

function parseArgs(argv) {
  const parsed = {
    out: "_site",
    check: false,
    regenerate: false,
    withWasmDemos: false,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--check") {
      parsed.check = true;
    } else if (token === "--regenerate") {
      parsed.regenerate = true;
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
  const catalogBytes = await readFile(catalogPath);
  const catalog = JSON.parse(catalogBytes.toString("utf8"));
  const catalogDigest = sha256(catalogBytes);
  const siteManifest = JSON.parse(
    await readFile(join(generatedDocsRoot, "site-manifest.a0.json"), "utf8"),
  );

  const guideBySourceRepoRel = new Map();
  for (const guideRel of siteManifest.guides) {
    if (guideRel.startsWith("guides/") && guideRel.endsWith(".html")) {
      const sourceRel = `${guideRel.slice("guides/".length, -".html".length)}.md`;
      guideBySourceRepoRel.set(sourceRel, `reference/${guideRel}`);
    }
  }

  await rm(targetRoot, { recursive: true, force: true });
  await mkdir(targetRoot, { recursive: true });

  // 1. Copy vendored stylesheet and OFL Cousine fonts + logo + Wavenumber Pages branding.
  const stylesSource = join(designDir, "styles.css");
  const stylesText = await readFile(stylesSource, "utf8");
  if (!stylesText.includes('font-family: "Cousine"') || stylesText.includes("Berkeley Mono")) {
    throw new Error("Vendored stylesheet must use OFL Cousine and exclude Berkeley Mono.");
  }
  await copyFile(stylesSource, join(targetRoot, "styles.css"));
  await copyVendoredAssets(targetRoot);

  // 2. Copy all JSON schemas and normalized contract catalog into schemas/.
  const outSchemasDir = join(targetRoot, "schemas");
  await mkdir(outSchemasDir, { recursive: true });
  await copyFile(catalogPath, join(outSchemasDir, "wn_geometer_contract_catalog.a0.json"));
  const schemaEntries = (await readdir(schemaDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of schemaEntries) {
    await copyFile(join(schemaDir, entry.name), join(outSchemasDir, entry.name));
  }

  // 3. Copy curated valid JSON example payloads into examples/.
  const copiedExamples = [];
  if (existsSync(vectorCasesDir)) {
    const outExamplesDir = join(targetRoot, "examples");
    await mkdir(outExamplesDir, { recursive: true });
    for (const item of CURATED_EXAMPLE_PAYLOADS) {
      const sourceFile = join(vectorCasesDir, item.file);
      if (existsSync(sourceFile)) {
        await copyFile(sourceFile, join(outExamplesDir, item.file));
        copiedExamples.push(item);
      }
    }
  }

  // 4. Copy and rewrite the entire generated contract-docs + guides tree under reference/.
  const referencedItems = new Map();
  const enqueueRepoFile = (repoRel) =>
    registerRepoAsset({ repoRel, guideBySourceRepoRel, referencedItems });

  // Always include build, setup, architecture, test-strategy, and LICENSE as styled pages.
  for (const alwaysInclude of [
    "docs/build.md",
    "docs/setup.html",
    "docs/architecture.html",
    "docs/test-strategy.html",
    "examples/wasm/README.md",
    "examples/wasm/embedded_model_viewer.html",
    "examples/wasm/illustration_demo.html",
    "examples/wasm/planar_ring_solver_demo.html",
    "examples/wasm/model_bounds_demo.html",
    "LICENSE",
  ]) {
    if (existsSync(join(repositoryRoot, alwaysInclude))) {
      enqueueRepoFile(alwaysInclude);
    }
  }

  const generatedFiles = await listFiles(generatedDocsRoot);
  for (const relPath of generatedFiles) {
    const sourceFile = join(generatedDocsRoot, relPath);
    const destSiteRel = `reference/${relPath}`;
    const destFile = join(targetRoot, destSiteRel);
    await mkdir(dirname(destFile), { recursive: true });

    if (!relPath.endsWith(".html")) {
      await copyFile(sourceFile, destFile);
      continue;
    }

    let html = await readFile(sourceFile, "utf8");
    html = rewriteHtmlReferences({
      html,
      sourceFile,
      destSiteRel,
      guideBySourceRepoRel,
      referencedItems,
    });
    html = injectReferenceDarkTheme(destSiteRel, html, catalogDigest);
    html = injectHomeNavLink(relPath, html);
    await writeCanonical(destFile, html);
  }

  // 5. Materialize ALL referenced non-guide Markdown, legacy HTML, and source files as styled dark HTML pages.
  const processed = new Set();
  while (true) {
    const pending = [...referencedItems.entries()]
      .filter(([repoRel]) => !processed.has(repoRel))
      .sort((a, b) => a[0].localeCompare(b[0]));
    if (pending.length === 0) break;

    for (const [repoRel, descriptor] of pending) {
      processed.add(repoRel);
      const destFile = join(targetRoot, descriptor.siteRel);
      await mkdir(dirname(destFile), { recursive: true });

      const resolveFromHere = (rawTarget) => {
        const hashIndex = rawTarget.indexOf("#");
        const targetPathPart = hashIndex === -1 ? rawTarget : rawTarget.slice(0, hashIndex);
        const fragmentPart = hashIndex === -1 ? "" : rawTarget.slice(hashIndex);
        if (!targetPathPart) return rawTarget;
        const resolvedAbs = resolve(
          dirname(descriptor.sourcePath),
          decodeURIComponent(targetPathPart),
        );
        if (!existsSync(resolvedAbs)) {
          throw new Error(`Broken relative link in ${repoRel}: ${rawTarget}`);
        }
        const relToGenerated = toPosix(relative(generatedDocsRoot, resolvedAbs));
        let targetSiteRel;
        if (!relToGenerated.startsWith("..") && !isAbsolute(relToGenerated)) {
          targetSiteRel = `reference/${relToGenerated}`;
        } else {
          const linkedRepoRel = toPosix(relative(repositoryRoot, resolvedAbs));
          if (linkedRepoRel.startsWith("..") || isAbsolute(linkedRepoRel)) {
            throw new Error(`Escaping relative link in ${repoRel}: ${rawTarget}`);
          }
          targetSiteRel = enqueueRepoFile(linkedRepoRel);
        }
        return relativePosix(dirnamePosix(descriptor.siteRel), targetSiteRel) + fragmentPart;
      };

      if (descriptor.kind === "markdown-page") {
        const markdown = await readFile(descriptor.sourcePath, "utf8");
        const html = renderStyledMarkdownPage({
          repoRel,
          siteRel: descriptor.siteRel,
          markdown,
          catalogDigest,
          resolveLink: resolveFromHere,
        });
        await writeCanonical(destFile, html);
      } else if (descriptor.kind === "legacy-html-page") {
        const rawHtml = await readFile(descriptor.sourcePath, "utf8");
        const html = renderStyledLegacyHtmlPage({
          repoRel,
          siteRel: descriptor.siteRel,
          rawHtml,
          catalogDigest,
          resolveLink: resolveFromHere,
        });
        await writeCanonical(destFile, html);
      } else if (descriptor.kind === "source-page") {
        const rawSource = await readFile(descriptor.sourcePath, "utf8");
        const extraNote = descriptor.isWasmDemoHtml
          ? "<strong>Interactive browser demo source.</strong> Browser WASM demos run compiled WebAssembly from a local HTTP server or packaged single-HTML demo bundle (<code>build_hlr_site.py</code> / <code>build_illustration_site.py</code>). This static view displays the source HTML without external runtime dependencies."
          : "";
        const html = renderStyledSourcePage({
          repoRel,
          siteRel: descriptor.siteRel,
          sourceText: rawSource,
          catalogDigest,
          extraNote,
        });
        await writeCanonical(destFile, html);
      } else {
        await copyFile(descriptor.sourcePath, destFile);
      }
    }
  }

  // 6. Optional --with-wasm-demos staging of committed single-HTML WASM apps.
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

  // 7. Emit Core Algorithms walkthrough pages + real GLB demo models + offline visualizers.
  const algorithmPages = renderAlgorithmPages({ catalogDigest, withWasmDemos, wasmDemoSizes });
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

  // 8. Emit Build, Setup & Web/WASM Demos page, landing page, stylesheets, and .nojekyll.
  await writeCanonical(
    join(targetRoot, "build.html"),
    renderBuildAndDemosPage({ catalogDigest, withWasmDemos, wasmDemoSizes }),
  );
  await writeCanonical(join(targetRoot, "pages.css"), renderPagesStylesheet());
  await writeCanonical(join(targetRoot, "reference-dark.css"), renderReferenceDarkStylesheet());
  await writeCanonical(
    join(targetRoot, "index.html"),
    renderLandingPage({
      catalog,
      catalogDigest,
      siteManifest,
      schemaCount: schemaEntries.length,
      examples: copiedExamples,
      withWasmDemos,
      wasmDemoSizes,
    }),
  );
  await writeFile(join(targetRoot, ".nojekyll"), "", "utf8");
}

async function copyVendoredAssets(targetRoot) {
  const assets = [
    ["fonts", "Cousine", "Cousine-Regular.ttf"],
    ["fonts", "Cousine", "Cousine-Bold.ttf"],
    ["fonts", "Cousine", "OFL.txt"],
    ["wn_logo_w_text__for_light.svg"],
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

function registerRepoAsset({ repoRel, guideBySourceRepoRel, referencedItems }) {
  if (repoRel === "docs/design/styles.css") {
    return "styles.css";
  }
  if (guideBySourceRepoRel.has(repoRel)) {
    return guideBySourceRepoRel.get(repoRel);
  }
  if (repoRel === "contracts/geometer/generated/wn_geometer_contract_catalog.a0.json") {
    return "schemas/wn_geometer_contract_catalog.a0.json";
  }
  if (repoRel.startsWith("contracts/geometer/generated/schema/") && repoRel.endsWith(".json")) {
    const schemaName = repoRel.slice("contracts/geometer/generated/schema/".length);
    return `schemas/${schemaName}`;
  }

  const existing = referencedItems.get(repoRel);
  if (existing) {
    return existing.siteRel;
  }

  const sourcePath = join(repositoryRoot, repoRel);
  const ext = extname(repoRel).toLowerCase();

  if (ext === ".md") {
    const siteRel = `guides/${repoRel.slice(0, -".md".length)}.html`;
    referencedItems.set(repoRel, { sourcePath, siteRel, kind: "markdown-page" });
    return siteRel;
  }
  if (
    repoRel === "docs/setup.html" ||
    repoRel === "docs/architecture.html" ||
    repoRel === "docs/test-strategy.html"
  ) {
    const siteRel = `guides/${repoRel}`;
    referencedItems.set(repoRel, { sourcePath, siteRel, kind: "legacy-html-page" });
    return siteRel;
  }
  if (ext === ".json") {
    const siteRel = `sources/${repoRel}`;
    referencedItems.set(repoRel, { sourcePath, siteRel, kind: "raw" });
    return siteRel;
  }
  const isWasmDemoHtml = ext === ".html" || ext === ".htm";
  const siteRel = isWasmDemoHtml ? `sources/${repoRel}` : `sources/${repoRel}.html`;
  referencedItems.set(repoRel, {
    sourcePath,
    siteRel,
    kind: "source-page",
    isWasmDemoHtml,
  });
  return siteRel;
}

function rewriteHtmlReferences({
  html,
  sourceFile,
  destSiteRel,
  guideBySourceRepoRel,
  referencedItems,
}) {
  return html.replace(/\b(href|src)="([^"]+)"/gu, (match, attribute, rawTarget) => {
    if (/^(?:https?:|mailto:|data:|#)/iu.test(rawTarget)) {
      return match;
    }
    const hashIndex = rawTarget.indexOf("#");
    const targetPathPart = hashIndex === -1 ? rawTarget : rawTarget.slice(0, hashIndex);
    const fragmentPart = hashIndex === -1 ? "" : rawTarget.slice(hashIndex);
    if (!targetPathPart) {
      return match;
    }

    const decodedPathPart = decodeURIComponent(targetPathPart);
    const resolvedAbsolute = resolve(dirname(sourceFile), decodedPathPart);
    if (!existsSync(resolvedAbsolute)) {
      throw new Error(
        `Broken source reference in ${toPosix(relative(repositoryRoot, sourceFile))}: ${rawTarget}`,
      );
    }

    const relToGenerated = toPosix(relative(generatedDocsRoot, resolvedAbsolute));
    let targetSiteRel;

    if (!relToGenerated.startsWith("..") && !isAbsolute(relToGenerated)) {
      targetSiteRel = `reference/${relToGenerated}`;
    } else {
      const repoRel = toPosix(relative(repositoryRoot, resolvedAbsolute));
      if (repoRel.startsWith("..") || isAbsolute(repoRel)) {
        throw new Error(
          `Reference escapes Geometer repository root in ${toPosix(relative(repositoryRoot, sourceFile))}: ${rawTarget}`,
        );
      }
      targetSiteRel = registerRepoAsset({ repoRel, guideBySourceRepoRel, referencedItems });
    }

    const rewritten = relativePosix(dirnamePosix(destSiteRel), targetSiteRel) + fragmentPart;
    return `${attribute}="${escapeAttribute(rewritten)}"`;
  });
}

function injectReferenceDarkTheme(destSiteRel, html, catalogDigest) {
  const dir = dirnamePosix(destSiteRel);
  const depth = destSiteRel.split("/").length - 1;
  const rootRel = depth === 0 ? "" : "../".repeat(depth);
  const darkCssHref = relativePosix(dir, "reference-dark.css");
  const activeNav = destSiteRel.endsWith("coverage.html")
    ? "coverage"
    : destSiteRel.includes("/guides")
      ? "guides"
      : "contracts";
  const subtitle =
    activeNav === "coverage"
      ? "Geometer · Coverage"
      : activeNav === "guides"
        ? "Geometer · Guides"
        : "Geometer · Contracts";
  const topbar = renderPageTopbar({ rootRel, subtitle, activeNav });
  const footer = renderPageFooter({ rootRel, catalogDigest, contextLabel: subtitle });

  let updated = html.replace(
    "</head>",
    `  <link rel="stylesheet" href="${escapeAttribute(darkCssHref)}">\n</head>`,
  );
  updated = updated.replace(/(<body\b[^>]*>)/u, `$1\n${topbar}`);
  // Wrap tables for clean horizontal scrolling on narrow viewports and insert token break points (<wbr>) after . _ /
  updated = updated.replace(/<table\b[\s\S]*?<\/table>/gu, (tableHtml) => {
    const brokenTable = tableHtml.replace(
      /<td\b([^>]*)>([\s\S]*?)<\/td>/gu,
      (_m, attrs, inner) => `<td${attrs}>${insertTokenBreaks(inner)}</td>`,
    );
    return `<div class="table-wrap">${brokenTable}</div>`;
  });
  // Also insert token break opportunities inside panel h3 identifiers (e.g., contract root cards on reference/index.html)
  updated = updated.replace(
    /<h3\b([^>]*)>([\s\S]*?)<\/h3>/gu,
    (_m, attrs, inner) => `<h3${attrs}>${insertTokenBreaks(inner)}</h3>`,
  );
  updated = updated.replace("</body>", `${footer}\n</body>`);
  return updated;
}

function injectHomeNavLink(relPath, html) {
  if (relPath !== "index.html" && relPath !== "guides.html" && relPath !== "coverage.html") {
    return html;
  }
  return html.replace(
    /(<nav class="nav"[^>]*>)/u,
    '$1<a href="../index.html">Geometer Home</a><a href="../algorithms/index.html">Algorithms</a><a href="../build.html">Build &amp; Demos</a>',
  );
}

function renderLandingPage({
  catalog,
  catalogDigest,
  siteManifest,
  schemaCount,
  examples,
  withWasmDemos = false,
  wasmDemoSizes = { hlr: 0, illustration: 0, planar: 0 },
}) {
  const contractCount = catalog.roots.length;
  const operationCount = catalog.operations.length;
  const guideCount = siteManifest.guides.length;
  const shortDigest = catalogDigest.slice(0, 12);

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
  const demoVerb = withWasmDemos ? "Launch Live App &#8599;" : "Build &amp; Launch Guide &rarr;";

  const exampleLinksHtml = examples
    .map(
      (item) =>
        `<li><a href="examples/${escapeAttribute(item.file)}"><code>${escapeHtml(item.file)}</code></a> — ${escapeHtml(item.label)}</li>`,
    )
    .join("\n        ");

  return `<!doctype html>
<html lang="en" data-generator="wn.geometer.pages_site" data-generator-generation="a0">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer — MIT-licensed C++17 and Open CASCADE (OCCT) 3D geometry service for STEP tessellation, Fast vector HLR, technical illustration, analytic 2.5D lowering, and planar Clipper2 operations.">
  <meta name="wn-catalog-sha256" content="${catalogDigest}">
  <title>Geometer — Generic 3D STEP, HLR, Illustration &amp; Planar Geometry Kernel</title>
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="landing" data-source-catalog-sha256="${catalogDigest}">
${renderPageTopbar({ rootRel: "", subtitle: "Geometer", activeNav: "home" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">MIT-Licensed C++17 &middot; Open CASCADE (OCCT) &middot; Clipper2 &middot; TypeSpec A0/B0/C0</p>
      <h1>CAD-agnostic 3D solid, HLR, illustration &amp; planar geometry behind typed contracts.</h1>
      <p class="lede">
        <strong>Geometer</strong> wraps Open CASCADE (OCCT) solid modeling, STEP/XCAF tessellation,
        fast vector hidden-line removal, technical illustration, analytic 2.5D primitives, and Clipper2
        planar operations behind typed TypeSpec contracts for Rust, Python, TypeScript/WASM,
        C ABI, and stdio IPC callers.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="algorithms/index.html">Core Algorithms &amp; 3D Lab</a>
        <a class="btn" href="build.html">Build, Setup &amp; Web/WASM Demos</a>
        <a class="btn" href="reference/index.html">Contract Reference (${contractCount})</a>
        <a class="btn" href="reference/guides.html">Documentation Guides (${guideCount})</a>
        <a class="btn" href="reference/coverage.html">Operation Coverage (${operationCount})</a>
      </div>
      <dl class="metrics" aria-label="Contract catalog metrics">
        <div><dt>Contract Roots</dt><dd>${contractCount}</dd></div>
        <div><dt>Operations</dt><dd>${operationCount}</dd></div>
        <div><dt>JSON Schemas</dt><dd>${schemaCount}</dd></div>
        <div><dt>Authored Guides</dt><dd>${guideCount}</dd></div>
        <div><dt>Catalog SHA-256</dt><dd><code>${escapeHtml(shortDigest)}</code></dd></div>
      </dl>
    </section>

    <section class="section" aria-labelledby="deepdive-heading">
      <div class="section-head">
        <h2 id="deepdive-heading">Core Geometry Algorithms</h2>
        <span class="badge">Five C++17 deep-dive chapters + offline interactive labs</span>
      </div>
      <div class="grid">
        <article class="card">
          <p class="card-kicker">Chapter 01 &middot; fast_mesh_shadow_outline.cpp</p>
          <h3>Fast Mesh Shadow Outline</h3>
          <p>
            Gram-Schmidt projection, discrete Green&rsquo;s-theorem edge cancellation (<code>patch_paths</code>), an
            <em>O(N log N)</em> sweep-line + dual Fenwick tree budget guard (<code>charge_union_pairs</code>), and
            Vatti / <code>Clipper2</code> NonZero union extracting outer contours and interior through-holes.
          </p>
          <p class="card-links">
            <a href="algorithms/mesh-shadow-outline.html">Read Chapter 1 &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Chapter 02 &middot; fast_hlr*.cpp</p>
          <h3>Fast Vector HLR</h3>
          <p>
            Hash-order-independent 27-cell vertex welding, CSR incidence, boundary/crease/silhouette sign-flip
            classification, 2D Cyrus-Beck triangle clipping with exact 1D linear depth-crossing roots, 3-probe coplanar
            seam suppression, and Disjoint-Set collinear reconstruction.
          </p>
          <p class="card-links">
            <a href="algorithms/fast-hlr.html">Read Chapter 2 &rarr;</a>
            <a href="${hlrDemoHref}">HLR Lab &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Chapter 03 &middot; mesh_illustration_*.cpp</p>
          <h3>Toon Shading, Half-Space Clipping &amp; Fusion</h3>
          <p>
            Ordered 3D half-space clipping (B0/C0) with dual SHA-256 digests, conservative 512-cell occlusion pre-culling,
            Kosaraju SCC + Kahn painter ordering, linear-sRGB toon + rim shading, and mobility-constrained coplanar
            surface fusion.
          </p>
          <p class="card-links">
            <a href="algorithms/toon-illustration.html">Read Chapter 3 &rarr;</a>
            <a href="${illDemoHref}">Illustration Lab &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Chapter 04 &middot; illustration_curves.cpp</p>
          <h3>Arc Recovery &amp; Cubic B&eacute;zier Fitting</h3>
          <p>
            Degree-2 polyline chaining, exact-span collinear simplification (avoiding quadratic arc drift), 1-DOF
            endpoint-constrained Gauss-Newton arc recovery with exact Hausdorff chord bulge, face-pair provenance
            separation, and Philip Schneider&rsquo;s <em>G</em><sup>1</sup> cubic B&eacute;zier solver.
          </p>
          <p class="card-links">
            <a href="algorithms/curve-fitting.html">Read Chapter 4 &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Chapter 05 &middot; planar_*.cpp</p>
          <h3>Planar Arrangements, Offsetting, Booleans &amp; Triangulation</h3>
          <p>
            Half-edge planar arrangements from crossing segments, Minkowski stroke offsetting with miter/round/bevel
            joins, Vatti / <code>Clipper2</code> batch union-difference-clip solving, constrained Delaunay triangulation
            with Lawson edge flips, and 2.5D STEP solid synthesis.
          </p>
          <p class="card-links">
            <a href="algorithms/planar-geometry.html">Read Chapter 5 &rarr;</a>
            <a href="${planarDemoHref}">Planar Solver &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Interactive Labs &middot; Browser WASM</p>
          <h3>3D Pipeline Lab &amp; Live WASM Demos</h3>
          <p>
            Orbit real STEP/GLB components through every pipeline stage offline, or drop your own <code>.step</code>
            models directly into Geometer&rsquo;s client-side OCCT &amp; Clipper2 WebAssembly apps &mdash; files never
            leave your browser.
          </p>
          <p class="card-links">
            <a href="algorithms/index.html">3D Pipeline Lab &rarr;</a>
            <a href="${hlrDemoHref}">HLR WASM (${escapeHtml(fmtSize(wasmDemoSizes.hlr))})</a>
            <a href="${illDemoHref}">Toon WASM (${escapeHtml(fmtSize(wasmDemoSizes.illustration))})</a>
            <a href="${planarDemoHref}">Planar WASM (${escapeHtml(fmtSize(wasmDemoSizes.planar))})</a>
          </p>
        </article>
      </div>
    </section>

    <section id="live-demos" class="section" aria-labelledby="live-demos-heading">
      <div class="section-head">
        <h2 id="live-demos-heading">Interactive Browser WASM Applications</h2>
        <span class="badge">100% client-side OCCT &amp; Clipper2 in a Web Worker</span>
      </div>
      <div class="grid">
        <article class="card">
          <p class="card-kicker">Full OCCT Browser WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.hlr))}</p>
          <h3>HLR Lab</h3>
          <p>
            Drag-and-drop any local <code>.step</code> / <code>.stp</code> assembly into a Three.js viewport, tune
            Fast Vector HLR crease angles and view presets, and export crisp 2D hidden-line SVGs.
          </p>
          <p class="card-links">
            <a href="${hlrDemoHref}">${demoVerb}</a>
            <a href="algorithms/fast-hlr.html">How Fast HLR works &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">Full OCCT Browser WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.illustration))}</p>
          <h3>STEP Illustration Lab</h3>
          <p>
            Remesh STEP solids live, switch between toon, banded, Lambert, flat, and unlit shading, toggle mobility-safe
            surface fusion and HLR overlays, and export vector SVG or Canvas renders.
          </p>
          <p class="card-links">
            <a href="${illDemoHref}">${demoVerb}</a>
            <a href="algorithms/toon-illustration.html">How Toon &amp; Fusion work &rarr;</a>
          </p>
        </article>
        <article class="card">
          <p class="card-kicker">OCCT-Free Clipper2 WASM &middot; ${escapeHtml(fmtSize(wasmDemoSizes.planar))}</p>
          <h3>Planar Ring Solver</h3>
          <p>
            Compact browser workbench running Geometer&rsquo;s Clipper2 planar solver for stroke offsetting, Boolean
            union/difference, and hole-aware outline/hole polygon extraction.
          </p>
          <p class="card-links">
            <a href="${planarDemoHref}">${demoVerb}</a>
            <a href="algorithms/planar-geometry.html">How Planar Solving works &rarr;</a>
          </p>
        </article>
      </div>
    </section>

    <section class="section" aria-labelledby="architecture-heading">
      <div class="section-head">
        <h2 id="architecture-heading">System Architecture &amp; Isolation Boundary</h2>
        <span class="badge">Zero EDA / PCB policy inside kernel</span>
      </div>
      <figure class="diagram">
        <svg viewBox="0 0 960 330" role="img" aria-label="Geometer transport boundary, C++ kernel engines, and orthogonal separation from data_models geom">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
            </marker>
          </defs>

          <!-- Callers row -->
          <rect x="20" y="18" width="660" height="72" class="d-band" />
          <text x="34" y="37" class="d-label-muted">HOST APPLICATIONS &amp; LANGUAGE CLIENTS</text>
          <rect x="34" y="46" width="145" height="34" class="d-host" />
          <text x="106" y="67" text-anchor="middle" class="d-text">Rust geometer-client</text>
          <rect x="193" y="46" width="145" height="34" class="d-host" />
          <text x="265" y="67" text-anchor="middle" class="d-text">Python wn-geometer</text>
          <rect x="352" y="46" width="160" height="34" class="d-host" />
          <text x="432" y="67" text-anchor="middle" class="d-text">TypeScript / WASM</text>
          <rect x="526" y="46" width="140" height="34" class="d-host" />
          <text x="596" y="67" text-anchor="middle" class="d-text">C ABI / CLI</text>

          <!-- Arrows down to transport -->
          <line x1="106" y1="80" x2="106" y2="116" class="d-line" marker-end="url(#arrow)" />
          <line x1="265" y1="80" x2="265" y2="116" class="d-line" marker-end="url(#arrow)" />
          <line x1="432" y1="80" x2="432" y2="116" class="d-line" marker-end="url(#arrow)" />
          <line x1="596" y1="80" x2="596" y2="116" class="d-line" marker-end="url(#arrow)" />

          <!-- Transport band -->
          <rect x="20" y="118" width="660" height="58" class="d-accent-box" />
          <text x="350" y="141" text-anchor="middle" class="d-title">TYPED TYPESPEC A0 / B0 / C0 OPERATION TRANSPORT</text>
          <text x="350" y="162" text-anchor="middle" class="d-sub">Framed stdio IPC A0 &middot; Generic C ABI &middot; WASM Worker &middot; Named Binary Attachments &middot; geometer-bundle</text>

          <!-- Arrows down to kernel -->
          <line x1="180" y1="176" x2="180" y2="206" class="d-line" marker-end="url(#arrow)" />
          <line x1="350" y1="176" x2="350" y2="206" class="d-line" marker-end="url(#arrow)" />
          <line x1="520" y1="176" x2="520" y2="206" class="d-line" marker-end="url(#arrow)" />

          <!-- Geometer Kernel -->
          <rect x="20" y="208" width="660" height="104" class="d-box" />
          <text x="34" y="229" class="d-label-accent">GEOMETER C++17 KERNEL (ISOLATED EXECUTABLE / STATIC SDK / WASM)</text>
          <rect x="34" y="242" width="148" height="56" class="d-box-2" />
          <text x="108" y="264" text-anchor="middle" class="d-text">STEP / XCAF</text>
          <text x="108" y="282" text-anchor="middle" class="d-sub">Bounds, GLB, Mesh</text>

          <rect x="196" y="242" width="152" height="56" class="d-box-2" />
          <text x="272" y="264" text-anchor="middle" class="d-text">Fast HLR &amp; Clip</text>
          <text x="272" y="282" text-anchor="middle" class="d-sub">Curves, Fusion, SVG</text>

          <rect x="362" y="242" width="148" height="56" class="d-box-2" />
          <text x="436" y="264" text-anchor="middle" class="d-text">Analytic 2.5D</text>
          <text x="436" y="282" text-anchor="middle" class="d-sub">Extrude, Cyl, Sphere</text>

          <rect x="524" y="242" width="142" height="56" class="d-box-2" />
          <text x="595" y="264" text-anchor="middle" class="d-text">Planar Clipper2</text>
          <text x="595" y="282" text-anchor="middle" class="d-sub">Boolean, Offset, Tri</text>

          <!-- Orthogonal peer: data_models geom -->
          <line x1="700" y1="18" x2="700" y2="312" class="d-divider" />
          <rect x="720" y="18" width="220" height="294" class="d-ok-box" />
          <text x="830" y="44" text-anchor="middle" class="d-label-ok">ORTHOGONAL PEER</text>
          <text x="830" y="68" text-anchor="middle" class="d-title">data_models :: geom</text>
          <text x="830" y="98" text-anchor="middle" class="d-sub">Pure-Rust 2D Analytic Kernel</text>
          <text x="830" y="128" text-anchor="middle" class="d-text">Exact int64 nm (+Y-up)</text>
          <text x="830" y="152" text-anchor="middle" class="d-text">Analytic arcs &amp; sweeps</text>
          <text x="830" y="176" text-anchor="middle" class="d-text">Zero OCCT / Zero IPC</text>
          <text x="830" y="200" text-anchor="middle" class="d-text">In-process PCB / IR_2D</text>
          <rect x="738" y="226" width="184" height="68" class="d-box" />
          <text x="830" y="249" text-anchor="middle" class="d-label-muted">CLEAN SEPARATION</text>
          <text x="830" y="268" text-anchor="middle" class="d-sub">geom owns 2D exact CAD.</text>
          <text x="830" y="284" text-anchor="middle" class="d-sub">geometer owns 3D / OCCT.</text>
        </svg>
        <figcaption>
          Raw STEP bytes and large buffers cross as named binary attachments; JSON carries only validated TypeSpec request and result envelopes.
        </figcaption>
      </figure>
    </section>

    <section id="pillars" class="section" aria-labelledby="pillars-heading">
      <div class="section-head">
        <h2 id="pillars-heading">Core Subsystems</h2>
        <span class="badge">Direct links to design docs and generated contracts</span>
      </div>
      <div class="grid">
        <article class="card">
          <p class="card-kicker">01 &middot; STEP &amp; XCAF</p>
          <h3>STEP Solid &amp; XCAF Tessellation</h3>
          <p>
            Reads AP214/AP203 STEP assemblies via OCCT/XCAF with normalized root placement, per-face material extraction,
            partial-tessellation recovery, and a size-capped native LRU cache. Exposes
            <code>geometry.model_bounds.a0</code>, <code>step_to_glb</code>, and <code>geometry.model_tessellation.a0</code>.
          </p>
          <p class="card-links">
            <a href="reference/operations/geometry-model-bounds-a0.html">model_bounds</a>
            <a href="reference/operations/geometry-model-tessellation-a0.html">model_tessellation</a>
            <a href="reference/guides/docs/design/step-geometry.html">STEP guide</a>
            <a href="reference/guides/docs/design/model-tessellation-a0.html">Tessellation A0</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">02 &middot; Vector HLR &amp; Illustration</p>
          <h3>Fast Vector HLR &amp; Technical Illustration</h3>
          <p>
            One-pass model and composed-mesh illustration combining Fast vector hidden-line removal,
            ordered 3D half-space clipping (up to 16 planes with fragment digests), pre-quantization
            polyline chaining with circular-arc and cubic B&eacute;zier fitting (C0), technical shading,
            and surface fusion into SVG or renderer-neutral drawing geometry.
          </p>
          <p class="card-links">
            <a href="reference/operations/geometry-model-illustration-c0.html">model_illustration.c0</a>
            <a href="reference/guides/docs/design/illustration-clipping-b0.html">Clipping B0</a>
            <a href="reference/guides/docs/design/technical-illustration-algorithms.html">Algorithms</a>
            <a href="reference/guides/docs/design/mesh-illustration-geometry.html">Drawing geometry</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">03 &middot; Analytic Primitives</p>
          <h3>Analytic 2.5D Extrusion, Cylinder &amp; Sphere Lowering</h3>
          <p>
            Attachment-free <code>kind: "analytic"</code> sources declare reusable 2.5D extrusions, vertical
            cylinders, and spheres placed with column-major affine occurrence transforms, lowered directly
            into the same clipping, Fast HLR, and shading pipeline as STEP assemblies.
          </p>
          <p class="card-links">
            <a href="reference/guides/docs/design/model-illustration-a0.html">Model &amp; analytic guide</a>
            <a href="reference/operations/geometry-model-illustration-geometry-c0.html">model_illustration_geometry.c0</a>
            <a href="sources/examples/python/model_illustration_analytic.py.html">Python analytic example</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">04 &middot; Planar Clipper2</p>
          <h3>Planar Clipper2 Geometry &amp; Triangulation</h3>
          <p>
            Generic 2D polygonized geometry powered by vendored Clipper2: contour extraction from projected
            line segments, batch stroke offsetting, polygon Boolean union/difference/clip solving, and
            outline/hole region triangulation with zero domain policy.
          </p>
          <p class="card-links">
            <a href="reference/guides/docs/design/planar-geometry.html">Planar geometry guide</a>
            <a href="reference/guides/docs/design/binary-formats.html">Binary packets</a>
            <a href="sources/examples/wasm/planar_ring_solver_demo.html">Planar demo source</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">05 &middot; Cross-Language Contracts</p>
          <h3>TypeSpec Operation Transport</h3>
          <p>
            One normalized TypeSpec catalog generates strict JSON Schemas and typed codecs across C++,
            Rust (<code>geometer-client</code>, <code>geometer-sys</code>, <code>geometer-bundle</code>),
            Python (<code>wn-geometer</code>), and TypeScript/WASM (<code>@wavenumber/geometer</code>) over
            Generic C ABI, framed <code>stdio</code> IPC A0, and Web Workers.
          </p>
          <p class="card-links">
            <a href="reference/guides/docs/design/generic-operation-c-abi.html">Generic C ABI</a>
            <a href="reference/guides/docs/design/executable-ipc-a0.html">IPC A0</a>
            <a href="reference/guides/docs/design/rust-client.html">Rust client</a>
            <a href="reference/guides/docs/design/typescript-client.html">TS / WASM</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">06 &middot; Architectural Boundary</p>
          <h3>Orthogonal to <code>data_models</code> <code>geom</code></h3>
          <p>
            <code>data_models</code> <code>geom</code> is Wavenumber's pure-Rust exact integer-nanometer 2D analytic
            geometry kernel for schematics, PCBs, and retained 2D IR. Geometer handles the 3D/OCCT and
            polygonized-planar side, keeping PCB/EDA rules out of the solid-modeling kernel.
          </p>
          <p class="card-links">
            <a href="#boundary">Compare boundaries</a>
            <a href="reference/guides/docs/design/interface-policy.html">Interface policy</a>
            <a href="reference/guides/docs/contracts/README.html">Contracts overview</a>
          </p>
        </article>
      </div>
    </section>

    <section id="boundary" class="section" aria-labelledby="boundary-heading">
      <div class="section-head">
        <h2 id="boundary-heading">Boundary: Geometer vs. <code>data_models</code> <code>geom</code></h2>
        <span class="badge">Explicit division of ownership</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Dimension</th>
              <th><code>geometer</code> (This Repository)</th>
              <th><code>data_models</code> <code>geom</code> (Pure-Rust 2D Kernel)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Primary domain</strong></td>
              <td>3D STEP solids/XCAF assemblies, GLB/mesh tessellation, Fast vector HLR, half-space clipping, curve fitting (C0), technical illustration, analytic 2.5D lowering, Clipper2 polygonized planar solves.</td>
              <td>Exact 2D analytic geometry for schematics, PCB copper/keepouts/profiles, footprints, padstacks, and retained 2D graphics IR (<code>ir_2d</code>).</td>
            </tr>
            <tr>
              <td><strong>Implementation &amp; kernel</strong></td>
              <td>C++17 with Open CASCADE (OCCT) and vendored Clipper2; isolated as a native executable, static C ABI SDK, or browser WASM module.</td>
              <td>Pure Rust library compiled directly in-process with zero OCCT linkage and zero IPC overhead.</td>
            </tr>
            <tr>
              <td><strong>Coordinate &amp; precision model</strong></td>
              <td>Double-precision millimeters (3D/2D), curved B-Rep solids, and polygonized meshes/contours with explicit tolerances.</td>
              <td>Exact <code>int64</code> nanometer <code>+Y</code>-up grid with analytic circles, circular arcs, rings, path graphs, and profiled sweeps.</td>
            </tr>
            <tr>
              <td><strong>Deployment &amp; startup cost</strong></td>
              <td>Lazy helper materialization via <code>geometer-bundle</code> or persistent <code>geometer serve --stdio</code> worker, so 2D workflows pay no OCCT startup cost.</td>
              <td>Always-linked in-process library used on every import, DRC, and 2D render step.</td>
            </tr>
            <tr>
              <td><strong>Domain policy</strong></td>
              <td>CAD-agnostic; board placement, layer semantics, and rendering policy stay in callers.</td>
              <td>Domain-neutral 2D math foundation consumed directly by <code>pcb</code>, <code>sch</code>, <code>annotation</code>, <code>ir_2d</code>, and <code>SVE</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="clients" class="section" aria-labelledby="clients-heading">
      <div class="section-head">
        <h2 id="clients-heading">Cross-Language Clients &amp; Entry Points</h2>
        <span class="badge">Consistent TypeSpec DTOs across every binding</span>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>Python — <code>wn-geometer</code></h3>
          <p>Executable-backed PyPI wheel (import name <code>geometer</code>) bundling the native binary with zero external runtime dependencies.</p>
          <pre><code>python -m pip install wn-geometer
geometer --version</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/python-package.html">Python package guide</a>
            <a href="reference/guides/docs/design/mesh-illustration-native.html">STEP-to-SVG guide</a>
            <a href="sources/examples/python/step_hlr_svg.py.html">step_hlr_svg.py</a>
          </p>
        </article>

        <article class="card">
          <h3>Rust — <code>geometer-client</code> &amp; <code>geometer-bundle</code></h3>
          <p>Async Tokio IPC client over persistent <code>geometer serve --stdio</code>, optional <code>direct-static</code> C ABI mode via <code>geometer-sys</code>, and digest-verified archive materialization via <code>geometer-bundle</code>.</p>
          <pre><code>// Persistent stdio IPC or direct-static C ABI
// Validated Serde DTOs with deny_unknown_fields</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/rust-client.html">Rust client guide</a>
            <a href="reference/guides/docs/design/static-native-sdk.html">Static native SDK</a>
            <a href="sources/src/rust/geometer-client/examples/direct_static_illustration.rs.html">direct_static_illustration.rs</a>
          </p>
        </article>

        <article class="card">
          <h3>TypeScript &amp; Browser WASM — <code>@wavenumber/geometer</code></h3>
          <p>Generated ESM package with dedicated Web Worker host/client keeping OCCT execution off the main UI thread.</p>
          <pre><code>// @wavenumber/geometer/worker
// @wavenumber/geometer/worker-host</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/typescript-client.html">TypeScript client guide</a>
            <a href="reference/guides/docs/design/wasm.html">WASM guide</a>
            <a href="sources/examples/wasm/model_bounds_demo.html">model_bounds_demo.html</a>
          </p>
        </article>

        <article class="card">
          <h3>C ABI, C++ &amp; CLI</h3>
          <p>Additive generic operation C ABI (<code>geometer/c_api.h</code>) with explicit buffer ownership plus standalone CLI commands for batch conversion and scripting.</p>
          <pre><code>geometer step-to-glb input.step output.glb
geometer step-project-svg input.step out.svg --view top</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/c-abi.html">C ABI</a>
            <a href="reference/guides/docs/design/generic-operation-c-abi.html">Generic C ABI</a>
            <a href="reference/guides/docs/design/cli.html">CLI commands</a>
          </p>
        </article>
      </div>
    </section>

    <section id="contracts" class="section" aria-labelledby="contracts-heading">
      <div class="section-head">
        <h2 id="contracts-heading">Machine Contracts, Schemas &amp; Example Payloads</h2>
        <span class="badge">Self-contained downloads</span>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>Reference &amp; JSON Schemas</h3>
          <ul class="link-list">
            <li><a href="reference/index.html">Full Contract &amp; Operation Reference</a> (${contractCount} roots, ${operationCount} operations)</li>
            <li><a href="reference/coverage.html">Operation &amp; Lifecycle Coverage Matrix</a></li>
            <li><a href="schemas/wn_geometer_contract_catalog.a0.json"><code>wn_geometer_contract_catalog.a0.json</code></a> — Normalized catalog</li>
            <li><a href="schemas/ModelBoundsResultA0.json"><code>ModelBoundsResultA0.json</code></a> — Promoted STEP bounds result</li>
            <li><a href="schemas/ModelTessellationRequestA0.json"><code>ModelTessellationRequestA0.json</code></a> — Colored XCAF tessellation request</li>
            <li><a href="schemas/ModelIllustrationRequestC0.json"><code>ModelIllustrationRequestC0.json</code></a> — One-pass illustration, clipping &amp; curve fitting (C0)</li>
            <li><a href="schemas/HlrProjectionOptionsA0.json"><code>HlrProjectionOptionsA0.json</code></a> — HLR projection options</li>
            <li><a href="schemas/IpcRequestC0.json"><code>IpcRequestC0.json</code></a> — Framed stdio IPC C0 request envelope</li>
          </ul>
        </article>

        <article class="card">
          <h3>Example Payloads &amp; Guides</h3>
          <ul class="link-list">
        ${exampleLinksHtml}
            <li><a href="build.html">Build, Setup &amp; Web/WASM Sample Apps</a> (HLR Lab, Illustration Lab, Planar Solver)</li>
            <li><a href="guides/docs/build.html">Geometer Build Specification</a> (<code>docs/build.md</code>)</li>
            <li><a href="reference/guides/README.html">Repository README (HTML)</a></li>
            <li><a href="reference/guides/docs/design/README.html">Interface Specifications Index</a></li>
            <li><a href="reference/guides/docs/contracts/typespec-toolchain.html">TypeSpec Toolchain &amp; Freshness</a></li>
            <li><a href="reference/guides/examples/README.html">Examples Directory Index</a></li>
          </ul>
        </article>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "", catalogDigest, contextLabel: `${catalog.catalog_identity}:${catalog.generation}` })}
</body>
</html>
`;
}

async function verifyPagesSite(targetRoot, { withWasmDemos = false } = {}) {
  const requiredPaths = [
    ".nojekyll",
    "index.html",
    "build.html",
    "pages.css",
    "reference-dark.css",
    "styles.css",
    "algorithms/index.html",
    "algorithms/mesh-shadow-outline.html",
    "algorithms/fast-hlr.html",
    "algorithms/toon-illustration.html",
    "algorithms/curve-fitting.html",
    "algorithms/planar-geometry.html",
    "algorithms/geometer-demo-models.js",
    "algorithms/geometer-algo-viz.js",
    "algorithms/geometer-algo-labs.js",
    "guides/docs/build.html",
    "guides/docs/setup.html",
    "guides/docs/architecture.html",
    "guides/docs/test-strategy.html",
    "sources/LICENSE.html",
    "assets/fonts/Cousine/Cousine-Regular.ttf",
    "assets/fonts/Cousine/Cousine-Bold.ttf",
    "assets/fonts/Cousine/OFL.txt",
    "assets/wn_logo_w_text__for_light.svg",
    "assets/wn-background.jpg",
    "assets/logo.svg",
    "assets/watermark.svg",
    "reference/index.html",
    "reference/guides.html",
    "reference/coverage.html",
    "reference/site-manifest.a0.json",
    "schemas/wn_geometer_contract_catalog.a0.json",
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

  // Verify CSS files stay local, use OFL Cousine, and exclude Berkeley Mono.
  for (const cssFile of ["styles.css", "pages.css", "reference-dark.css"]) {
    const cssPath = join(targetRoot, cssFile);
    if (!existsSync(cssPath)) continue;
    const cssText = await readFile(cssPath, "utf8");
    if (cssFile !== "reference-dark.css" && !cssText.includes('font-family: "Cousine"')) {
      errors.push(`${cssFile}: missing OFL Cousine @font-face declaration`);
    }
    if (cssText.includes("Berkeley Mono")) {
      errors.push(`${cssFile}: forbidden Berkeley Mono reference`);
    }
    if (/https?:\/\//iu.test(cssText)) {
      errors.push(`${cssFile}: must not load external HTTP(S) resources`);
    }
    for (const match of cssText.matchAll(/url\(["']?([^"')]+)["']?\)/gu)) {
      const assetPath = resolve(dirname(cssPath), match[1]);
      if (!isContained(targetRoot, assetPath) || !existsSync(assetPath)) {
        errors.push(`${cssFile}: broken or escaping CSS asset url(${match[1]})`);
      }
    }
  }

  const allFiles = await listFiles(targetRoot);
  const htmlFiles = allFiles.filter((file) => file.endsWith(".html") && !file.startsWith("demos/"));
  const schemaFiles = allFiles.filter(
    (file) => file.startsWith("schemas/") && file.endsWith(".json"),
  );
  const htmlCache = new Map();
  let checkedLinks = 0;

  for (const relPath of htmlFiles) {
    const fullPath = join(targetRoot, relPath);
    const html = await readFile(fullPath, "utf8");
    htmlCache.set(relPath, html);

    if (!html.includes("pages.css") && !html.includes("reference-dark.css")) {
      errors.push(
        `${relPath}: missing unified Wavenumber dark stylesheet (pages.css or reference-dark.css)`,
      );
    }
    if (!html.includes('id="top_nav"')) {
      errors.push(`${relPath}: missing Wavenumber frosted top header (#top_nav)`);
    }
    if (!html.includes('id="bottom_nav"')) {
      errors.push(`${relPath}: missing Wavenumber frosted bottom footer (#bottom_nav)`);
    }
    if (!html.includes('class="wn-watermark"')) {
      errors.push(`${relPath}: missing Wavenumber watermark (.wn-watermark)`);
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

  // Also scan copied text/source/json files for private path hygiene leaks.
  for (const relPath of allFiles) {
    if (
      relPath.startsWith("demos/") ||
      relPath.endsWith(".html") ||
      relPath.endsWith(".ttf") ||
      relPath.endsWith(".woff2") ||
      relPath.endsWith(".svg") ||
      relPath.endsWith(".jpg") ||
      relPath.endsWith(".png")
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
    schemaCount: schemaFiles.length,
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

function dirnamePosix(posixPath) {
  const idx = posixPath.lastIndexOf("/");
  return idx === -1 ? "" : posixPath.slice(0, idx);
}

function relativePosix(fromDir, toPath) {
  const fromParts = fromDir ? fromDir.split("/").filter(Boolean) : [];
  const toParts = toPath.split("/").filter(Boolean);
  let shared = 0;
  while (
    shared < fromParts.length &&
    shared < toParts.length &&
    fromParts[shared] === toParts[shared]
  ) {
    shared += 1;
  }
  const ups = Array(fromParts.length - shared).fill("..");
  const downs = toParts.slice(shared);
  return [...ups, ...downs].join("/") || ".";
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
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
