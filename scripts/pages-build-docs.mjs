// @ts-check

import { insertTokenBreaks, renderPageFooter, renderPageTopbar } from "./pages-markdown.mjs";

/**
 * Generates Geometer's flagship `build.html` ("Build, Setup & Web/WASM Demos") page.
 */
export function renderBuildAndDemosPage({ catalogDigest, withWasmDemos, wasmDemoSizes }) {
  const hlrMb = formatSize(wasmDemoSizes.hlr);
  const illMb = formatSize(wasmDemoSizes.illustration);
  const planarKb = formatSize(wasmDemoSizes.planar);

  const hlrLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/hlr/index.html">Launch Live HLR Lab &#8599;</a>'
    : '<span class="badge">Stage live app with <code>--with-wasm-demos</code></span>';
  const illLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/illustration/index.html">Launch Live Illustration Lab &#8599;</a>'
    : '<span class="badge">Stage live app with <code>--with-wasm-demos</code></span>';
  const planarLaunchBtn = withWasmDemos
    ? '<a class="btn btn-primary" href="demos/planar_ring_solver_demo.html">Launch Live Planar Solver &#8599;</a>'
    : '<span class="badge">Stage live app with <code>--with-wasm-demos</code></span>';

  return `<!doctype html>
<html lang="en" data-generator="wn.geometer.pages_site" data-generator-generation="a0">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer build, setup, locked OCCT dependency cache, native CLI, Rust/Python/WASM toolchains, and Web/WASM sample applications.">
  <meta name="wn-catalog-sha256" content="${catalogDigest}">
  <title>Build, Setup &amp; Web/WASM Demos — Geometer</title>
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="build-docs" data-source-catalog-sha256="${catalogDigest}">
${renderPageTopbar({ rootRel: "", subtitle: "Build, Setup & Web/WASM Demos", activeNav: "build" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">C++17 &middot; CMake / Ninja &middot; Locked OCCT &middot; Python &middot; Rust &middot; Emscripten WASM</p>
      <h1>Build from source, validate bindings, and launch Web/WASM sample apps.</h1>
      <p class="lede">
        Geometer builds on Windows x64, Linux x64/ARM64, macOS Apple Silicon, and browser
        WebAssembly from one CMake/Ninja configuration and a SHA-256-pinned OCCT dependency lock
        (<code>dependencies/occt-lock.json</code>). Every command below matches the repository scripts.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#quick-matrix">Quick-Start Matrix</a>
        <a class="btn" href="#wasm-demos">Web / WASM Sample Apps</a>
        <a class="btn" href="guides/docs/build.html">Full Build Spec (<code>docs/build.md</code>)</a>
        <a class="btn" href="reference/guides/docs/developer/README.html">Developer Guide</a>
      </div>
    </section>

    <section id="quick-matrix" class="section" aria-labelledby="matrix-heading">
      <div class="section-head">
        <h2 id="matrix-heading">Quick-Start Build Matrix</h2>
        <span class="badge">Verified against CMakePresets.json, pyproject.toml &amp; package.json</span>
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
              <td>${insertTokenBreaks("<code>dist/native/&lt;platform&gt;/geometer(.exe)</code>")} + build attestation</td>
              <td>CMake 3.24+, Ninja, C++17 compiler (MSVC v143 on Windows), Python 3.10+</td>
            </tr>
            <tr>
              <td><strong>Static C ABI SDK</strong></td>
              <td>${insertTokenBreaks("<code>uv run python scripts/build_static_sdk.py</code>")}</td>
              <td>${insertTokenBreaks("<code>out/sdk-candidate/geometer-sdk-*.zip</code>")} + checksum &amp; attestation sidecar</td>
              <td>Native toolchain, clean git tree (pass <code>--allow-dirty</code> locally), <code>static-sdk</code> <code>/MT</code> preset on Windows</td>
            </tr>
            <tr>
              <td><strong>Python Wheel (<code>wn-geometer</code>)</strong></td>
              <td>${insertTokenBreaks("<code>uv run --frozen python -m build --installer uv --wheel --outdir out/wheelhouse</code>")}</td>
              <td>Platform wheel bundling native <code>geometer</code> binary &amp; CLI entry point</td>
              <td>Built native executable + <code>uv sync --group dev</code></td>
            </tr>
            <tr>
              <td><strong>Rust (<code>geometer-client</code> / <code>geometer-sys</code>)</strong></td>
              <td>${insertTokenBreaks("<code>cargo test --manifest-path src/rust/geometer-client/Cargo.toml</code>")}</td>
              <td>Async Tokio IPC client, <code>direct-static</code> FFI &amp; <code>geometer-bundle</code></td>
              <td>Rust 1.89+, built native binary (or <code>GEOMETER_SDK_DIR</code> for static FFI)</td>
            </tr>
            <tr>
              <td><strong>TypeScript &amp; Browser WASM</strong></td>
              <td>${insertTokenBreaks("<code>python scripts/build_wasm.py</code>")}</td>
              <td>${insertTokenBreaks("<code>dist/wasm/browser/</code>, <code>node-test/</code>, <code>planar-browser/</code>")}</td>
              <td>Native build tools + pinned Emscripten SDK managed under <code>.deps/emsdk/</code></td>
            </tr>
            <tr>
              <td><strong>Contracts &amp; Pages Docs</strong></td>
              <td><code>npm ci &amp;&amp; npm run generate:contracts</code><br>${insertTokenBreaks("<code>node scripts/build-pages-site.mjs --out _site --check</code>")}</td>
              <td>Normalized catalog, JSON Schemas, 4 language codecs (C++, Rust, Python, TypeScript) &amp; standalone Pages site</td>
              <td>Node <code>24.22.1</code> + <code>npm@11.16.0</code> (<code>npm ci</code>) for TypeSpec; Node 24+ (zero deps) for Pages</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="prereqs" class="section" aria-labelledby="prereqs-heading">
      <div class="section-head">
        <h2 id="prereqs-heading">Prerequisites &amp; Locked OCCT Dependency Cache</h2>
        <span class="badge">Fail-closed dependencies/occt-lock.json</span>
      </div>
      <div class="grid">
        <article class="card">
          <p class="card-kicker">Windows x64</p>
          <h3>Visual Studio MSVC v143 Shell</h3>
          <p>
            Run from a Visual Studio Developer PowerShell or Developer Command Prompt. The locked
            <code>windows-x64</code> OCCT profile targets the MSVC v143 ABI; CMake rejects mismatched compiler families.
          </p>
          <pre><code>uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>

        <article class="card">
          <p class="card-kicker">Linux (Ubuntu / Debian / WSL2)</p>
          <h3>System Toolchain + Ninja</h3>
          <p>Install the native C++17 toolchain and Ninja, then configure and build with the exact same preset.</p>
          <pre><code>sudo apt update
sudo apt install -y build-essential git cmake ninja-build python3 python3-venv
uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>

        <article class="card">
          <p class="card-kicker">macOS Apple Silicon</p>
          <h3>Homebrew CMake &amp; Ninja</h3>
          <p>
            Release wheels pin <code>MACOSX_DEPLOYMENT_TARGET=11.0</code> (<code>py3-none-macosx_11_0_arm64</code>).
          </p>
          <pre><code>brew install cmake ninja python
uv sync --group dev
cmake --preset default
cmake --build build --config Release</code></pre>
        </article>
      </div>

      <div class="algo-step" style="margin-top: 1rem;">
        <h3>Fail-Closed OCCT Restore vs. Explicit Source Build</h3>
        <p>
          On first CMake configure, Geometer looks for OCCT under <code>.deps/native/&lt;platform&gt;/occt-install/</code>
          and automatically invokes <code>python scripts/build_occt.py</code>. Normal builds download the exact
          SHA-256-locked archive pinned in <code>dependencies/occt-lock.json</code> from
          <code>https://artifacts.wavenumber.net</code> (<code>GEOMETER_OCCT_BINARY=auto</code>). A missing or
          mismatched archive fails the build immediately instead of silently falling back to a multi-minute source compile. To opt into a
          source build explicitly, run <code>python scripts/build_occt.py --binary-cache off</code> (or set
          <code>GEOMETER_OCCT_BINARY=off</code>; for WASM builds, pass
          <code>python scripts/build_wasm.py --occt-binary-cache off</code>).
          Keep <code>.deps/</code> intact between builds so cached OCCT and emsdk state is reused.
        </p>
        <p class="card-links">
          <a href="reference/guides/docs/developer/dependency-cache.html">Locked OCCT contract</a>
          <a href="reference/guides/docs/developer/r2-dependency-cache.html">R2 dependency cache</a>
          <a href="reference/guides/docs/developer/occt-qualification.html">OCCT upgrade qualification</a>
        </p>
      </div>
    </section>

    <section id="native-cli" class="section" aria-labelledby="native-heading">
      <div class="section-head">
        <h2 id="native-heading">Native Validation &amp; CLI Quick Reference</h2>
        <span class="badge">scripts/validate_native.py &amp; geometer CLI</span>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>Validate Native Build &amp; Python Wheel</h3>
          <p>
            Runs the CMake build, projects the SOT-23 STEP fixture to JSON/SVG/GLB, checks the
            build attestation sidecar, and runs CTest and installed-wheel tests.
          </p>
          <pre><code>ctest --test-dir build -C Release --output-on-failure
uv run python scripts/validate_native.py
uv run python scripts/validate_python_package.py</code></pre>
          <p class="card-links">
            <a href="guides/docs/test-strategy.html">Test strategy</a>
            <a href="reference/guides/docs/developer/ci-strategy.html">CI &amp; local release checks</a>
          </p>
        </article>

        <article class="card">
          <h3>Core Native CLI Commands</h3>
          <p>
            Invoke the built binary at <code>./dist/native/&lt;platform&gt;/geometer(.exe)</code> (or
            <code>uv run geometer</code> inside a synced Python environment — a CMake build does not add
            <code>geometer</code> to system <code>PATH</code>). Every file-oriented operation also runs over
            persistent binary-safe framed stdio IPC (<code>serve --stdio</code>).
          </p>
          <pre><code>./dist/native/&lt;platform&gt;/geometer --version
./dist/native/&lt;platform&gt;/geometer step-to-glb input.step output.glb
./dist/native/&lt;platform&gt;/geometer step-project-hlr input.step output.json
./dist/native/&lt;platform&gt;/geometer step-project-svg input.step output.svg --mode outline --view top
./dist/native/&lt;platform&gt;/geometer serve --stdio</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/cli.html">CLI specification</a>
            <a href="reference/guides/docs/design/executable-ipc.html">Executable IPC guide</a>
          </p>
        </article>
      </div>
    </section>

    <section id="wasm-demos" class="section" aria-labelledby="wasm-heading">
      <div class="section-head">
        <h2 id="wasm-heading">Web / WASM Sample Applications</h2>
        <span class="badge">Committed single-HTML browser WASM apps in dist/wasm/demos/</span>
      </div>
      <p class="lede">
        Geometer includes self-contained browser WebAssembly apps compiled with Emscripten that run
        OCCT and Clipper2 locally in a dedicated Web Worker; uploaded <code>.step</code> / <code>.stp</code>
        files never leave the browser. Pass <code>--with-wasm-demos</code> to <code>build-pages-site.mjs</code> to
        bundle the single-HTML WASM demos into this site.
      </p>
      <div class="grid grid-2">
        <article class="card">
          <p class="card-kicker">Full OCCT Browser WASM &middot; ${escapeHtml(hlrMb)} Single-HTML</p>
          <h3>HLR Lab (<code>dist/wasm/demos/hlr/index.html</code>)</h3>
          <p>
            Interactive 3D + 2D HLR workbench embedding the full OCCT browser WASM runtime, blob-backed Web Worker,
            Three.js + TrackballControls viewport, local <code>.step</code>/<code>.stp</code> drag-and-drop upload,
            reusable panel docking, and SVG export via <code>geometry.model_hlr_projection.a0</code>.
          </p>
          <pre><code>python scripts/build_hlr_site.py
python -m http.server 8123 --bind 127.0.0.1 --directory dist/wasm/demos/hlr</code></pre>
          <div class="hero-actions" style="margin-bottom: 0.75rem;">${hlrLaunchBtn}</div>
          <p class="card-links">
            <a href="reference/guides/docs/developer/browser-demos.html">Browser demo packaging</a>
            <a href="sources/examples/wasm/embedded_model_viewer.html">Viewer source</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Full OCCT Browser WASM &middot; ${escapeHtml(illMb)} Single-HTML</p>
          <h3>STEP Illustration Lab (<code>dist/wasm/demos/illustration/index.html</code>)</h3>
          <p>
            Interactive technical illustration workbench powered by <code>@wavenumber/geometer/mesh-illustration</code>:
            Draft/Balanced/Fine/Extra-Fine STEP remeshing presets, toon/banded/Lambert/flat/unlit shading, coplanar
            surface fusion, HLR detail + shadow outline overlays, and live SVG/Canvas export.
          </p>
          <pre><code>python scripts/build_illustration_site.py
python -m http.server 8123 --bind 127.0.0.1 --directory dist/wasm/demos/illustration</code></pre>
          <div class="hero-actions" style="margin-bottom: 0.75rem;">${illLaunchBtn}</div>
          <p class="card-links">
            <a href="algorithms/toon-illustration.html">Toon &amp; Fusion deep dive</a>
            <a href="sources/examples/wasm/illustration_demo.html">Demo source</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Planar-Only Clipper2 WASM &middot; ${escapeHtml(planarKb)} Single-HTML</p>
          <h3>Planar Ring Solver (<code>dist/wasm/demos/planar_ring_solver_demo.html</code>)</h3>
          <p>
            Small browser demo backed by the OCCT-free <code>dist/wasm/planar-browser/</code> binary
            showing Clipper2 2D stroke offsetting, Boolean union/difference, and hole-aware polygon solving.
          </p>
          <pre><code>python scripts/build_self_contained_planar_ring_solver_demo.py
python -m http.server 8123 --bind 127.0.0.1 --directory dist/wasm/demos
# Open http://127.0.0.1:8123/planar_ring_solver_demo.html (or open directly via file://)</code></pre>
          <div class="hero-actions" style="margin-bottom: 0.75rem;">${planarLaunchBtn}</div>
          <p class="card-links">
            <a href="reference/guides/docs/design/planar-geometry.html">Planar geometry guide</a>
            <a href="sources/examples/wasm/planar_ring_solver_demo.html">Demo source</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Generated TypeScript Worker Client</p>
          <h3>Model Bounds Worker (<code>examples/wasm/model_bounds_demo.html</code>)</h3>
          <p>
            Minimal reference consumer using the generated ESM package <code>@wavenumber/geometer/worker</code> and
            <code>@wavenumber/geometer/worker-host</code> to invoke promoted <code>geometry.model_bounds.a0</code>
            over the Generic C ABI with zero manual WASM pointer handling.
          </p>
          <pre><code>python -m http.server 8123 --bind 127.0.0.1
# Open http://127.0.0.1:8123/examples/wasm/model_bounds_demo.html</code></pre>
          <p class="card-links">
            <a href="reference/guides/docs/design/typescript-client.html">TypeScript client guide</a>
            <a href="sources/examples/wasm/model_bounds_demo.html">Demo source</a>
            <a href="guides/examples/wasm/README.html">WASM examples README</a>
          </p>
        </article>
      </div>
    </section>

    <section id="dev-guides" class="section" aria-labelledby="guides-heading">
      <div class="section-head">
        <h2 id="guides-heading">Complete Build, Setup &amp; Developer Guides</h2>
        <span class="badge">Every linked page styled in unified Wavenumber dark theme</span>
      </div>
      <div class="grid grid-2">
        <article class="card">
          <h3>Build, Setup &amp; Architecture</h3>
          <ul class="link-list">
            <li><a href="guides/docs/build.html">Geometer Build Specification</a> (<code>docs/build.md</code>)</li>
            <li><a href="guides/docs/setup.html">Environment &amp; Toolchain Setup</a> (<code>docs/setup.html</code>)</li>
            <li><a href="guides/docs/architecture.html">Repository Architecture &amp; Boundaries</a> (<code>docs/architecture.html</code>)</li>
            <li><a href="guides/docs/test-strategy.html">Test Strategy &amp; Signoff</a> (<code>docs/test-strategy.html</code>)</li>
            <li><a href="reference/guides/docs/developer/README.html">Full Developer Handbook</a> (<code>docs/developer/README.md</code>)</li>
          </ul>
        </article>

        <article class="card">
          <h3>CI, Caching, Demos &amp; Maintenance</h3>
          <ul class="link-list">
            <li><a href="reference/guides/docs/developer/browser-demos.html">Browser Demo Packaging &amp; UI</a> (<code>docs/developer/browser-demos.md</code>)</li>
            <li><a href="reference/guides/docs/developer/ci-strategy.html">Build Automation &amp; CI Strategy</a> (<code>docs/developer/ci-strategy.md</code>)</li>
            <li><a href="reference/guides/docs/developer/dependency-cache.html">Locked OCCT Dependency Contract</a> (<code>docs/developer/dependency-cache.md</code>)</li>
            <li><a href="reference/guides/docs/developer/r2-dependency-cache.html">R2 Dependency Cache Operations</a> (<code>docs/developer/r2-dependency-cache.md</code>)</li>
            <li><a href="reference/guides/docs/developer/occt-qualification.html">OCCT Kernel Upgrade Qualification</a> (<code>docs/developer/occt-qualification.md</code>)</li>
            <li><a href="reference/guides/docs/developer/documentation.html">Documentation Maintenance</a> (<code>docs/developer/documentation.md</code>)</li>
          </ul>
        </article>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "", catalogDigest, contextLabel: "Build, Setup & Web/WASM Demos" })}
</body>
</html>
`;
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "built locally";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
