// @ts-check

import { insertTokenBreaks, renderPageFooter, renderPageTopbar } from "./pages-markdown.mjs";

/**
 * Generates Geometer's public `build.html` ("Build from Source & Package Demos") page.
 */
export function renderBuildAndDemosPage({ withWasmDemos, wasmDemoSizes }) {
  const hlrSize = formatSize(wasmDemoSizes.hlr);
  const illSize = formatSize(wasmDemoSizes.illustration);
  const planarSize = formatSize(wasmDemoSizes.planar);

  const hlrLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/hlr/index.html">Launch Demo &#8599;</a>'
    : '<span class="demo-tile-meta">Bundle live apps with <code>--with-wasm-demos</code></span>';
  const illLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/illustration/index.html">Launch Demo &#8599;</a>'
    : '<span class="demo-tile-meta">Bundle live apps with <code>--with-wasm-demos</code></span>';
  const planarLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/planar_ring_solver_demo.html">Launch Demo &#8599;</a>'
    : '<span class="demo-tile-meta">Bundle live apps with <code>--with-wasm-demos</code></span>';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Build Geometer from source on Windows, Linux, macOS, and Emscripten WebAssembly, build the Python wheel and Rust crates, and package standalone browser demos.">
  <title>Build &amp; Demos — Geometer</title>
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="build-docs">
${renderPageTopbar({ rootRel: "", subtitle: "Geometer · Build", activeNav: "build" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">C++17 &middot; CMake / Ninja &middot; OCCT &middot; Python &middot; Rust &middot; Emscripten</p>
      <h1>Build from Source &amp; Package Demos</h1>
      <p class="lede">
        Geometer builds on Windows x64, Linux x64/ARM64, macOS Apple Silicon, and browser WebAssembly from a single
        CMake/Ninja configuration and a SHA-256-pinned Open CASCADE dependency manifest
        (<code>dependencies/occt-lock.json</code>).
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#quick-matrix">Quick-Start Matrix</a>
        <a class="btn" href="#native-build">Native C++ Build</a>
        <a class="btn" href="#python-rust">Python &amp; Rust</a>
        <a class="btn" href="#wasm-demos">WASM &amp; Live Demos</a>
      </div>
    </section>

    <section id="quick-matrix" class="section" aria-labelledby="matrix-heading">
      <div class="section-head">
        <p class="section-kicker">All Targets</p>
        <h2 id="matrix-heading">Quick-Start Build Matrix</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>Command</th>
              <th>Primary Output</th>
              <th>Prerequisites</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Native C++17 &amp; CLI</strong></td>
              <td><code>cmake --preset default</code><br><code>cmake --build build --config Release</code></td>
              <td>${insertTokenBreaks("<code>dist/native/&lt;platform&gt;/geometer(.exe)</code>")}</td>
              <td>CMake 3.24+, Ninja, C++17 compiler (MSVC v143 on Windows), Python 3.10+</td>
            </tr>
            <tr>
              <td><strong>Static C ABI SDK</strong></td>
              <td>${insertTokenBreaks("<code>uv run python scripts/build_static_sdk.py</code>")}</td>
              <td>${insertTokenBreaks("<code>out/sdk-candidate/geometer-sdk-*.zip</code>")}</td>
              <td>Native C++17 toolchain (pass <code>--allow-dirty</code> if your git tree has uncommitted edits; uses the <code>static-sdk</code> <code>/MT</code> preset on Windows)</td>
            </tr>
            <tr>
              <td><strong>Python Wheel (<code class="nowrap">wn-geometer</code>)</strong></td>
              <td>${insertTokenBreaks("<code>uv run --frozen python -m build --installer uv --wheel --outdir out/wheelhouse</code>")}</td>
              <td>Platform wheel bundling the native <code>geometer</code> binary</td>
              <td>Built native binary + <code>uv sync --group dev</code></td>
            </tr>
            <tr>
              <td><strong>Rust (<code class="nowrap">geometer-client</code>)</strong></td>
              <td>${insertTokenBreaks("<code>cargo test --manifest-path src/rust/geometer-client/Cargo.toml</code>")}</td>
              <td>Async Tokio IPC client and optional <code>direct-static</code> FFI</td>
              <td>Rust 1.89+, built native binary (or <code>GEOMETER_SDK_DIR</code> for static FFI)</td>
            </tr>
            <tr>
              <td><strong>Browser WebAssembly</strong></td>
              <td>${insertTokenBreaks("<code>python scripts/build_wasm.py</code>")}</td>
              <td>${insertTokenBreaks("<code>dist/wasm/browser/</code>, <code>planar-browser/</code>, <code>node-test/</code>")}</td>
              <td>Native build tools + pinned Emscripten SDK under <code>.deps/emsdk/</code></td>
            </tr>
            <tr>
              <td><strong>Public Docs Site</strong></td>
              <td>${insertTokenBreaks("<code>node scripts/build-pages-site.mjs --out _site --with-wasm-demos --check</code>")}</td>
              <td>Static HTML documentation site and bundled single-HTML demos</td>
              <td>Node 24+ (zero npm runtime dependencies)</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="native-build" class="section" aria-labelledby="native-heading">
      <div class="section-head">
        <p class="section-kicker">Windows &middot; Linux &middot; macOS</p>
        <h2 id="native-heading">Native C++17 Build &amp; OCCT Cache</h2>
      </div>
      <div class="grid grid-3">
        <article class="card">
          <p class="card-kicker">Windows x64</p>
          <h3>Visual Studio MSVC v143</h3>
          <p>
            Run from a Visual Studio Developer PowerShell or Command Prompt so CMake picks up the MSVC v143 ABI matching
            the locked OCCT profile.
          </p>
          <pre><code>uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>

        <article class="card">
          <p class="card-kicker">Linux (Ubuntu / Debian)</p>
          <h3>System Toolchain + Ninja</h3>
          <p>Install the C++17 toolchain and Ninja, then run the same preset used on all platforms.</p>
          <pre><code>sudo apt update
sudo apt install -y \\
  build-essential git cmake \\
  ninja-build python3 python3-venv
uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>

        <article class="card">
          <p class="card-kicker">macOS Apple Silicon</p>
          <h3>Homebrew CMake &amp; Ninja</h3>
          <p>Release wheels target <code>MACOSX_DEPLOYMENT_TARGET=11.0</code> on ARM64.</p>
          <pre><code>brew install cmake ninja python
uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>
      </div>

      <div class="algo-note">
        <p class="algo-note-title">Prebuilt OCCT Restore vs. Compiling OCCT from Source</p>
        <p>
          On first configure, CMake looks for Open CASCADE under <code>.deps/native/&lt;platform&gt;/occt-install/</code>
          and runs <code>python scripts/build_occt.py</code>. By default (<code>GEOMETER_OCCT_BINARY=auto</code>), it
          downloads the exact SHA-256-verified archive pinned in <code>dependencies/occt-lock.json</code>. If the
          archive is missing or its checksum does not match, the build stops immediately rather than starting an
          unexpected multi-minute OCCT compile. To build OCCT from source explicitly, pass
          <code>python scripts/build_occt.py --binary-cache off</code> (or
          <code>python scripts/build_wasm.py --occt-binary-cache off</code> for WebAssembly). Keep <code>.deps/</code>
          intact across rebuilds to reuse cached OCCT and Emscripten toolchains.
        </p>
      </div>
    </section>

    <section id="python-rust" class="section" aria-labelledby="python-rust-heading">
      <div class="section-head">
        <p class="section-kicker">Packaging &amp; Verification</p>
        <h2 id="python-rust-heading">Native Tests, Python Wheel &amp; CLI</h2>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>Run Native &amp; Python Wheel Checks</h3>
          <p>
            Run CTest against the compiled binary, validate STEP-to-JSON/SVG/GLB fixtures, and verify the built
            <code>wn-geometer</code> wheel:
          </p>
          <pre><code>ctest --test-dir build -C Release \\
  --output-on-failure
uv run python scripts/validate_native.py
uv run python scripts/validate_python_package.py</code></pre>
        </article>

        <article class="card">
          <h3>Invoke the Built CLI</h3>
          <p>
            Run the compiled executable directly from <code>dist/native/&lt;platform&gt;/</code> or through
            <code>uv run geometer</code> inside your Python environment. See the
            <a href="cli.html">CLI &amp; IPC Reference</a> for every command and flag.
          </p>
          <pre><code>./dist/native/&lt;platform&gt;/geometer --version
./dist/native/&lt;platform&gt;/geometer \\
  model-to-glb part.step part.glb
./dist/native/&lt;platform&gt;/geometer \\
  model-project-svg part.step out.svg \\
  --mode detail --line-mode arcs</code></pre>
        </article>
      </div>
    </section>

    <section id="wasm-demos" class="section" aria-labelledby="wasm-heading">
      <div class="section-head">
        <p class="section-kicker">Browser WebAssembly Packaging</p>
        <h2 id="wasm-heading">WASM Builds &amp; Standalone Browser Demos</h2>
      </div>
      <p class="lede">
        Geometer packages three standalone single-HTML browser applications under <code>dist/wasm/demos/</code> that
        embed the compiled OCCT or Clipper2 WebAssembly binary and Web Worker directly in one file. See the
        <a href="wasm.html">WebAssembly Reference</a> for TypeScript integration and C exports.
      </p>
      <div class="demo-showcase">
        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${hlrSize}</p>
          <h3>HLR Lab</h3>
          <p>
            3D + 2D HLR workbench with local <code>.step</code> upload, Fast HLR crease/silhouette controls, arc and
            cubic B&eacute;zier fitting, and SVG export.
          </p>
          <div class="demo-tile-actions">
            ${hlrLaunchBtn}
            <a href="algorithms/fast-hlr.html">Algorithm &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${illSize}</p>
          <h3>STEP Illustration Lab</h3>
          <p>
            Technical illustration workbench with half-space clipping, toon/banded/Lambert shading, surface fusion, curve
            fitting, and SVG/Canvas export.
          </p>
          <div class="demo-tile-actions">
            ${illLaunchBtn}
            <a href="algorithms/toon-illustration.html">Algorithm &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Planar-Only WASM &middot; ${planarSize}</p>
          <h3>Planar Ring Solver</h3>
          <p>
            Compact OCCT-free browser demo backed by <code>dist/wasm/planar-browser/</code> for Clipper2 stroke
            offsetting, Boolean union/difference, and hole-aware rings.
          </p>
          <div class="demo-tile-actions">
            ${planarLaunchBtn}
            <a href="algorithms/planar-geometry.html">Algorithm &rarr;</a>
          </div>
        </article>
      </div>

      <div class="code-block">
        <pre><code># Build standalone browser demos (requires compiled WASM under dist/wasm/)
python scripts/build_hlr_site.py
python scripts/build_illustration_site.py
python scripts/build_self_contained_planar_ring_solver_demo.py

# Serve locally
python -m http.server 8123 --directory dist/wasm/demos</code></pre>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "", contextLabel: "Build & Demos" })}
</body>
</html>
`;
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "WASM";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}
