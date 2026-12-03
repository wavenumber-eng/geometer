// @ts-check

import { insertTokenBreaks, renderPageFooter, renderPageTopbar } from "./pages-markdown.mjs";

/**
 * Generates Geometer's public `wasm.html` ("WebAssembly & TypeScript Reference") page.
 */
export function renderWasmReferencePage({
  withWasmDemos = false,
  wasmDemoSizes = { hlr: 0, illustration: 0, planar: 0 },
} = {}) {
  const hlrHref = withWasmDemos ? "demos/hlr/index.html" : "build.html#wasm-demos";
  const illHref = withWasmDemos ? "demos/illustration/index.html" : "build.html#wasm-demos";
  const planarHref = withWasmDemos ? "demos/planar_ring_solver_demo.html" : "build.html#wasm-demos";
  const launchLabel = withWasmDemos ? "Launch Demo &#8599;" : "Build &amp; Run Guide &rarr;";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer WebAssembly artifacts, @wavenumber/geometer TypeScript package exports, Web Worker quick start, C/WASM exports, and live browser demos.">
  <title>WebAssembly Reference — Geometer</title>
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="wasm-reference">
${renderPageTopbar({ rootRel: "", subtitle: "Geometer · WebAssembly", activeNav: "wasm" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">Emscripten WebAssembly &amp; TypeScript ESM</p>
      <h1>WebAssembly Reference</h1>
      <p class="lede">
        Run Open CASCADE STEP tessellation, Fast vector HLR, technical illustration, and Clipper2 planar solving
        directly in the browser inside a dedicated Web Worker &mdash; CAD files stay on the user&rsquo;s device with
        zero server round trips.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#artifacts">WASM Artifacts</a>
        <a class="btn" href="#exports">TS Package Exports</a>
        <a class="btn" href="#quickstart">Worker Quick Start</a>
        <a class="btn" href="#c-exports">C / WASM Exports</a>
        <a class="btn" href="#demos">Live Demos</a>
      </div>
    </section>

    <section id="artifacts" class="section" aria-labelledby="artifacts-heading">
      <div class="section-head">
        <p class="section-kicker">Compiled Outputs</p>
        <h2 id="artifacts-heading">WASM Artifact Map</h2>
      </div>
      <p>
        <code>python scripts/build_wasm.py</code> compiles two browser WebAssembly modules under
        <code>dist/wasm/</code>. Pick the full target for STEP/OCCT workflows, or the compact planar-only target when
        you only need 2D Clipper2 offsetting, Booleans, and triangulation:
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>Files</th>
              <th>Factory</th>
              <th>Capabilities</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Full Browser / Worker</strong></td>
              <td>${insertTokenBreaks("<code>dist/wasm/browser/geometer.js</code>")}<br>${insertTokenBreaks("<code>dist/wasm/browser/geometer.wasm</code>")}</td>
              <td><code class="nowrap">createGeometerModule</code></td>
              <td>Full OCCT STEP bounds, GLB tessellation, Fast Vector HLR, technical illustration, generic operation ABI, and all Clipper2 planar APIs.</td>
            </tr>
            <tr>
              <td><strong>Planar-Only Browser / Worker</strong></td>
              <td>${insertTokenBreaks("<code>dist/wasm/planar-browser/geometer-planar-browser.js</code>")}<br>${insertTokenBreaks("<code>dist/wasm/planar-browser/geometer-planar-browser.wasm</code>")}</td>
              <td><code class="nowrap">createGeometerPlanarModule</code></td>
              <td>Compact OCCT-free module for 2D stroke offsetting, batch Boolean solving, and Constrained Delaunay triangulation.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        An additional Node filesystem CLI parity target is built under <code>dist/wasm/node-test/</code> for local
        diagnostics and automated testing (not intended for browser applications).
      </p>
    </section>

    <section id="exports" class="section" aria-labelledby="exports-heading">
      <div class="section-head">
        <p class="section-kicker">ESM TypeScript Client</p>
        <h2 id="exports-heading">JavaScript / TypeScript Package Exports (<code>@wavenumber/geometer</code>)</h2>
      </div>
      <p>
        The ESM package built under <code>dist/wasm/npm/geometer/</code> (compiled from <code>src/ts/geometer/</code>
        and packaged alongside the WASM release artifacts) manages Emscripten heap allocation, pointer marshalling,
        UTF-8 encoding, and Worker message transfer so application code never touches raw WASM pointers.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Export Specifier</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer</code></td>
              <td>Typed request/response DTOs and high-level client entry point.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/wasm</code></td>
              <td>Direct browser or Web Worker WASM client (<code>createGeometerWasmClient</code>).</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/worker</code></td>
              <td>Main-thread client (<code>createGeometerWorkerClient</code>) that transfers <code>ArrayBuffer</code>s to a dedicated Worker.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/worker-host</code></td>
              <td>Worker-side host (<code>startGeometerWorkerHost</code>) wrapping the direct WASM client.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/mesh-illustration</code></td>
              <td>One-shot and reusable SVG / Canvas 2D technical illustration renderer with surface fusion.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/illustrated-hlr</code></td>
              <td>Fast Vector HLR plus shaded mesh-illustration composition utilities.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/contracts</code></td>
              <td>Strict typed codecs, DTO interfaces, and operation metadata.</td>
            </tr>
            <tr>
              <td><code class="nowrap">@wavenumber/geometer/node-process-a0</code></td>
              <td>Node child-process supervision for persistent <code>geometer serve --stdio</code> IPC.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="quickstart" class="section" aria-labelledby="quickstart-heading">
      <div class="section-head">
        <p class="section-kicker">Keeping OCCT Off the UI Thread</p>
        <h2 id="quickstart-heading">Browser &amp; Web Worker Quick Start</h2>
      </div>

      <h3>1. Direct Worker-Side Client</h3>
      <p>
        Load the Emscripten glue script (<code>importScripts("/dist/wasm/browser/geometer.js")</code> in a classic
        Worker, or a <code>&lt;script src=&quot;/dist/wasm/browser/geometer.js&quot;&gt;&lt;/script&gt;</code> tag) to expose
        <code>createGeometerModule</code>, then dynamically import <code>@wavenumber/geometer/wasm</code> and pass the
        factory and pre-fetched <code>.wasm</code> binary to <code>createGeometerWasmClient</code>:
      </p>
      <pre><code>// Classic dedicated Worker
importScripts("/dist/wasm/browser/geometer.js");

(async () =&gt; {
  const { createGeometerWasmClient } = await import("@wavenumber/geometer/wasm");
  const wasmBinary = await fetch("/dist/wasm/browser/geometer.wasm")
    .then((r) =&gt; r.arrayBuffer());
  const client = await createGeometerWasmClient(createGeometerModule, { wasmBinary });

  const bounds = await client.modelBounds({ model: stepBytes });
  const hlr = await client.modelHlrProjection({ model: stepBytes });
  console.log("Bounds (mm):", bounds.bounds.size, "Views:", hlr.views.length);
})();</code></pre>

      <h3>2. Main-Thread Dedicated Web Worker Client</h3>
      <p>
        For interactive browser apps, keep synchronous OCCT computation off the window event loop by pairing
        <code>createGeometerWorkerClient</code> on the main thread with <code>startGeometerWorkerHost</code> in a
        dedicated Worker. Input buffers are copied and transferred as raw <code>ArrayBuffer</code>s with zero base64
        overhead:
      </p>
      <pre><code>// main.ts (window thread)
import { createGeometerWorkerClient } from "@wavenumber/geometer/worker";

const worker = new Worker("./geometer-worker.js");
const wasmBinary = await fetch("/dist/wasm/browser/geometer.wasm").then((r) =&gt; r.arrayBuffer());
const client = await createGeometerWorkerClient(worker, { wasmBinary });

const result = await client.modelBounds({ model: stepBytes });
console.log("Model size (mm):", result.bounds.size);
await client.close();</code></pre>
      <pre><code>// geometer-worker.js (classic dedicated Worker)
importScripts("/dist/wasm/browser/geometer.js");

import("@wavenumber/geometer/worker-host").then(({ startGeometerWorkerHost }) =&gt; {
  startGeometerWorkerHost(createGeometerModule, self);
});</code></pre>

      <h3>3. Compact Planar-Only Module (No OCCT)</h3>
      <p>
        When you only need 2D Clipper2 offsetting, Booleans, or Constrained Delaunay triangulation, load the
        OCCT-free planar module with <code>createGeometerPlanarModule</code>:
      </p>
      <pre><code>// Load dist/wasm/planar-browser/geometer-planar-browser.js via &lt;script&gt; or importScripts()
const wasmBinary = await fetch("/dist/wasm/planar-browser/geometer-planar-browser.wasm")
  .then((r) =&gt; r.arrayBuffer());
const mod = await createGeometerPlanarModule({ wasmBinary });

const versionPtr = mod._geometer_version_string();
console.log("Geometer Planar WASM:", mod.UTF8ToString(versionPtr));
// Allocate packed request bytes via mod._malloc(), call mod.ccall(
// "geometer_planar_batch_solve_json_bytes", ...), and free with mod._free() / mod._geometer_free_string().</code></pre>
    </section>

    <section id="api" class="section" aria-labelledby="api-heading">
      <div class="section-head">
        <p class="section-kicker">Client Methods</p>
        <h2 id="api-heading">High-Level Operations</h2>
      </div>
      <p>
        Both <code>GeometerWasmClient</code> and <code>GeometerWorkerClient</code> expose
        <code>client.capabilities</code> (reporting the release version, C ABI generation, generic ABI version, and
        supported operation IDs) alongside the typed methods below:
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Method</th>
              <th>Returns / Output</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>client.modelBounds({ model, options })</code></td>
              <td><code>ModelBoundsResultA0</code></td>
              <td>Compute axis-aligned 3D bounding box of a STEP file in millimeters.</td>
            </tr>
            <tr>
              <td><code>client.modelHlrProjection({ model, options })</code></td>
              <td><code>HlrProjectionResultA0</code></td>
              <td>Run Fast Vector HLR and Fast Mesh Shadow outline extraction from STEP bytes.</td>
            </tr>
            <tr>
              <td><code>client.meshHlrProjection({ meshCollection, request })</code></td>
              <td><code>HlrProjectionResultB0</code></td>
              <td>Run Fast Vector HLR with optional 3D half-space clipping over a colored mesh collection.</td>
            </tr>
            <tr>
              <td><code>client.execute(operationId, requestJson, attachments)</code></td>
              <td><code>GeometerOperationResponse</code> (sync) / <code>Promise&lt;GeometerOperationResponse&gt;</code> (Worker)</td>
              <td>Invoke any catalog operation (such as ${insertTokenBreaks("<code>geometry.model_illustration.c0</code>")} or ${insertTokenBreaks("<code>geometry.model_hlr_projection.c0</code>")}; see <a href="cli.html#ipc-ops">Callable IPC Operations</a>). Synchronous on <code>GeometerWasmClient</code> and returns a <code>Promise</code> on <code>GeometerWorkerClient</code>. Pass <code>requestJson</code> as a JSON-encoded string (<code>JSON.stringify(...)</code>) and <code>attachments</code> as an array of <code>{ name, mediaType, data }</code>.</td>
            </tr>
            <tr>
              <td><code>client.capabilities</code></td>
              <td><code>GeometerWasmCapabilityCatalog</code></td>
              <td>Frozen metadata reporting the loaded WASM module&rsquo;s release version, C ABI generation, generic ABI version, and supported operation IDs.</td>
            </tr>
            <tr>
              <td><code>client.close()</code> / <code>client.terminate()</code> <span class="demo-tile-meta">(Worker client only)</span></td>
              <td><code>Promise&lt;void&gt;</code> / <code>void</code></td>
              <td>Available on <code>GeometerWorkerClient</code> to gracefully drain queued Worker requests before closing, or terminate immediately.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="c-exports" class="section" aria-labelledby="c-exports-heading">
      <div class="section-head">
        <p class="section-kicker">Low-Level Emscripten Surface</p>
        <h2 id="c-exports-heading">C / WASM Exports</h2>
      </div>
      <p>
        Applications using <code>@wavenumber/geometer/wasm</code> or <code>/worker</code> do not need to call these
        directly. For custom integrations or planar-only Workers, the compiled modules export the following C symbols:
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Group</th>
              <th>Targets</th>
              <th>Exported Symbols</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Generic Operation ABI</strong></td>
              <td>Full browser</td>
              <td>${insertTokenBreaks("<code>_geometer_operation_catalog_json</code>, <code>_geometer_operation_execute</code>, <code>_geometer_operation_result_json_data</code>, <code>_geometer_operation_result_json_size</code>, <code>_geometer_operation_result_attachment_count</code>, <code>_geometer_operation_result_attachment_name</code>, <code>_geometer_operation_result_attachment_media_type</code>, <code>_geometer_operation_result_attachment_data</code>, <code>_geometer_operation_result_free</code>")}</td>
            </tr>
            <tr>
              <td><strong>STEP, GLB &amp; HLR Helpers</strong></td>
              <td>Full browser</td>
              <td>${insertTokenBreaks("<code>_geometer_step_hlr_projection_json</code>, <code>_geometer_step_hlr_projection_json_bytes</code>, <code>_geometer_step_to_glb</code>, <code>_geometer_step_to_glb_bytes</code>")}</td>
            </tr>
            <tr>
              <td><strong>Planar Clipper2 &amp; Triangulation</strong></td>
              <td>Full + Planar-only</td>
              <td>${insertTokenBreaks("<code>_geometer_planar_batch_solve</code>, <code>_geometer_planar_batch_solve_bytes</code>, <code>_geometer_planar_batch_solve_json</code>, <code>_geometer_planar_batch_solve_json_bytes</code>, <code>_geometer_planar_triangulate</code>, <code>_geometer_planar_triangulate_bytes</code>, <code>_geometer_clipper2_boolean</code>, <code>_geometer_clipper2_boolean_bytes</code>, <code>_geometer_clipper2_inflate_open</code>, <code>_geometer_clipper2_inflate_open_bytes</code>")}</td>
            </tr>
            <tr>
              <td><strong>Version, Memory &amp; Runtime</strong></td>
              <td>Full + Planar-only</td>
              <td>${insertTokenBreaks("<code>_malloc</code>, <code>_free</code>, <code>_geometer_free_string</code>, <code>_geometer_free_bytes</code>, <code>_geometer_version_string</code>, <code>_geometer_version_major</code>, <code>_geometer_version_minor</code>, <code>_geometer_version_patch</code>, <code>_geometer_abi_version</code>")} &middot; Runtime helpers: <code>ccall</code>, <code>cwrap</code>, <code>UTF8ToString</code>, <code>stringToUTF8</code>, <code>lengthBytesUTF8</code>, <code>getValue</code></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="demos" class="section" aria-labelledby="demos-heading">
      <div class="section-head">
        <p class="section-kicker">Run in Your Browser</p>
        <h2 id="demos-heading">Live WebAssembly Demos</h2>
      </div>
      <div class="demo-showcase">
        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${formatSize(wasmDemoSizes.hlr)}</p>
          <h3>HLR Lab</h3>
          <p>
            Drop local <code>.step</code> files into a Three.js viewport, inspect Fast HLR creases and fitted arcs/curves,
            and download 2D SVGs.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${hlrHref}">${launchLabel}</a>
            <a href="algorithms/fast-hlr.html">Algorithm &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Full OCCT WASM &middot; ${formatSize(wasmDemoSizes.illustration)}</p>
          <h3>STEP Illustration Lab</h3>
          <p>
            Tune toon, banded, and Lambert shading, 3D half-space clipping, surface fusion, and curve fitting with
            direct SVG/Canvas export.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${illHref}">${launchLabel}</a>
            <a href="algorithms/toon-illustration.html">Algorithm &rarr;</a>
          </div>
        </article>

        <article class="demo-tile">
          <p class="card-kicker">Planar-Only WASM &middot; ${formatSize(wasmDemoSizes.planar)}</p>
          <h3>Planar Ring Solver</h3>
          <p>
            Compact OCCT-free workbench for Clipper2 stroke offsetting, Boolean union/difference, and hole-aware
            polygon solving.
          </p>
          <div class="demo-tile-actions">
            <a class="btn btn-primary" href="${planarHref}">${launchLabel}</a>
            <a href="algorithms/planar-geometry.html">Algorithm &rarr;</a>
          </div>
        </article>
      </div>
    </section>
  </main>

${renderPageFooter({ rootRel: "", contextLabel: "WebAssembly Reference" })}
</body>
</html>
`;
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "WASM";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}
