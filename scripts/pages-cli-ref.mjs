// @ts-check

import { insertTokenBreaks, renderPageFooter, renderPageTopbar } from "./pages-markdown.mjs";

/**
 * Generates Geometer's public `cli.html` ("CLI & Persistent IPC Reference") page.
 */
export function renderCliReferencePage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Geometer CLI commands, projection and curve-fitting options, shell recipes, and persistent binary stdio IPC reference for Python, Rust, and Node.">
  <title>CLI &amp; IPC Reference — Geometer</title>
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="stylesheet" href="pages.css">
</head>
<body data-page-kind="cli-reference">
${renderPageTopbar({ rootRel: "", subtitle: "Geometer · CLI & IPC", activeNav: "cli" })}

  <main class="page">
    <section class="hero">
      <p class="eyebrow">Command Line &amp; Persistent Stdio IPC</p>
      <h1>CLI &amp; IPC Reference</h1>
      <p class="lede">
        Run one-off STEP conversions, Fast vector hidden-line projections, SVG exports, and 2D planar solves from the
        shell, or keep one native process alive over binary-framed <code>geometer serve --stdio</code> for Python,
        Rust, and Node applications.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#commands">Command Map</a>
        <a class="btn" href="#options">Options &amp; Flags</a>
        <a class="btn" href="#recipes">Shell Recipes</a>
        <a class="btn" href="#ipc">Persistent Stdio IPC</a>
        <a class="btn" href="#ipc-clients">Client Snippets</a>
      </div>
    </section>

    <section id="install" class="section" aria-labelledby="install-heading">
      <div class="section-head">
        <p class="section-kicker">Install &amp; Discovery</p>
        <h2 id="install-heading">Getting the <code>geometer</code> Binary</h2>
      </div>
      <p>
        The fastest way to install the native executable (<code>geometer</code> on Linux/macOS,
        <code>geometer.exe</code> on Windows) is the Python wheel, which bundles the platform binary and registers the
        <code>geometer</code> command in your active environment. Running <code>geometer</code> with no arguments (or
        <code>geometer --help</code>) prints the full usage summary:
      </p>
      <pre><code>pip install wn-geometer
geometer --version
geometer --help</code></pre>
      <p>
        <strong>Binary discovery:</strong> Python (<code>wn-geometer</code>) checks an explicit caller-supplied path
        first, then <code>GEOMETER_EXE</code> &rarr; the executable bundled inside the installed
        <code>wn-geometer</code> wheel &rarr; <code>dist/native/&lt;platform&gt;/geometer(.exe)</code> &rarr;
        <code>PATH</code>. Rust (<code>GeometerClient::discover_and_spawn</code>) checks
        <code>GEOMETER_EXECUTABLE</code> &rarr; a binary alongside the current executable &rarr;
        <code>dist/native/&lt;platform&gt;/geometer(.exe)</code>. See the <a href="build.html">Build Guide</a> for
        CMake presets and source builds.
      </p>
    </section>

    <section id="commands" class="section" aria-labelledby="commands-heading">
      <div class="section-head">
        <p class="section-kicker">Usage: geometer &lt;command&gt; [options]</p>
        <h2 id="commands-heading">Command Map</h2>
      </div>
      <p>
        Commands are grouped by workflow below. Source-model commands accept STEP files
        (<code>--format step</code>); legacy <code>step-*</code> aliases remain supported for compatibility.
      </p>

      <h3>STEP &amp; 3D Solid Conversion</h3>
      <div class="table-wrap">
        <table class="cli-commands-table">
          <thead>
            <tr>
              <th>Command</th>
              <th>Usage</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code class="nowrap">model-bounds</code></td>
              <td><code>geometer model-bounds &lt;input.step&gt; &lt;output.json&gt;</code></td>
              <td>Compute exact axis-aligned 3D bounding box metadata in millimeters.</td>
            </tr>
            <tr>
              <td><code class="nowrap">model-to-glb</code><br><span class="demo-tile-meta">alias: <code class="nowrap">step-to-glb</code></span></td>
              <td><code>geometer model-to-glb &lt;input.step&gt; &lt;output.glb&gt;</code></td>
              <td>Tessellate a STEP/XCAF assembly into a colored binary glTF (<code>.glb</code>) mesh.</td>
            </tr>
            <tr>
              <td><code class="nowrap">planar-step</code></td>
              <td><code>geometer planar-step &lt;request.json&gt; &lt;output.step&gt;</code></td>
              <td>Extrude 2D line/arc outer contours, holes, and cutouts into a named, colored STEP AP214/AP242 solid.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Vector HLR &amp; SVG Projection</h3>
      <div class="table-wrap">
        <table class="cli-commands-table">
          <thead>
            <tr>
              <th>Command</th>
              <th>Usage</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code class="nowrap">model-project-hlr</code><br><span class="demo-tile-meta">alias: <code class="nowrap">step-project-hlr</code></span></td>
              <td><code>geometer model-project-hlr &lt;input.step&gt; &lt;output.json&gt;</code></td>
              <td>Run Fast vector hidden-line removal and write projected 2D linework, arcs, and silhouettes to JSON.</td>
            </tr>
            <tr>
              <td><code class="nowrap">model-project-svg</code><br><span class="demo-tile-meta">alias: <code class="nowrap">step-project-svg</code></span></td>
              <td><code>geometer model-project-svg &lt;input.step&gt; &lt;output.svg&gt;</code></td>
              <td>Project a STEP model directly into a 2D SVG drawing (outline, detail, or bounding box).</td>
            </tr>
            <tr>
              <td><code class="nowrap">mesh-project-hlr</code></td>
              <td><code>geometer mesh-project-hlr &lt;input.mesh&gt; &lt;output.json&gt;</code></td>
              <td>Run Fast vector HLR on a binary indexed-triangle mesh without invoking OCCT.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Batch, Planar &amp; Server Commands</h3>
      <div class="table-wrap">
        <table class="cli-commands-table">
          <thead>
            <tr>
              <th>Command</th>
              <th>Usage</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code class="nowrap">init-request</code></td>
              <td><code>geometer init-request &lt;request.json&gt; --step &lt;path&gt;</code></td>
              <td>Write a starter multi-job batch JSON request pre-populated with default view and tolerance fields.</td>
            </tr>
            <tr>
              <td><code class="nowrap">run</code></td>
              <td><code>geometer run &lt;request.json&gt; &lt;response.json&gt;</code></td>
              <td>Execute a batch JSON request array in one process and write per-job status and timings.</td>
            </tr>
            <tr>
              <td><code class="nowrap">planar-batch-solve</code></td>
              <td><code>geometer planar-batch-solve &lt;request.bin&gt; &lt;response.bin&gt;</code></td>
              <td>Solve packed 2D Clipper2 offsetting, union, difference, and clip batches (with optional timing metrics).</td>
            </tr>
            <tr>
              <td><code class="nowrap">serve --stdio</code></td>
              <td><code>geometer serve --stdio</code></td>
              <td>Start the persistent binary-framed stdio IPC endpoint for Python, Rust, and Node clients.</td>
            </tr>
            <tr>
              <td><code class="nowrap">--version</code></td>
              <td><code>geometer --version</code></td>
              <td>Print the installed Geometer version string and C ABI version number.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="options" class="section" aria-labelledby="options-heading">
      <div class="section-head">
        <p class="section-kicker">Flags &amp; Defaults</p>
        <h2 id="options-heading">Options &amp; Flags</h2>
      </div>

      <h3>Projection, SVG &amp; Curve-Fitting Options</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Flag</th>
              <th>Applies To</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>--view &lt;id&gt;</code></td>
              <td><code>model-project-svg</code></td>
              <td><code>top</code></td>
              <td>Named orthographic view for SVG export (<code>top</code>, <code>bottom</code>, <code>front</code>, <code>back</code>, <code>left</code>, <code>right</code>).</td>
            </tr>
            <tr>
              <td><code>--mode &lt;outline|detail|bbox&gt;</code></td>
              <td><code>model-project-svg</code></td>
              <td><code>outline</code></td>
              <td>Layer mode for projected SVG output.</td>
            </tr>
            <tr>
              <td><code>--line-mode &lt;lines|arcs|curves&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>lines</code> (CLI)<br><code>arcs</code> (Illustration)</td>
              <td>Chained linework mode: straight polylines (<code>lines</code>), minor circular arcs (<code>arcs</code>), or arcs plus <em>G</em><sup>1</sup> cubic B&eacute;ziers (<code>curves</code>). CLI projection commands default to <code>lines</code>; curve-capable illustration operations default to <code>arcs</code>.</td>
            </tr>
            <tr>
              <td><code>--arc-tolerance &lt;mm&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>0.005</code></td>
              <td>Maximum radial deviation tolerance in millimeters (5&nbsp;&mu;m default) when fitting circular arcs and cubic B&eacute;ziers.</td>
            </tr>
            <tr>
              <td><code>--round-digits &lt;count&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>3</code></td>
              <td>Decimal rounding precision applied to projected coordinates.</td>
            </tr>
            <tr>
              <td><code>--projection-algorithm fast</code></td>
              <td><code>model-project-*</code></td>
              <td><code>fast</code></td>
              <td>Selects Geometer&rsquo;s indexed-mesh Fast Vector HLR solver.</td>
            </tr>
            <tr>
              <td><code>--outline-algorithm &lt;name&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>fast-mesh-shadow</code></td>
              <td>Silhouette outline backend: <code>fast-mesh-shadow</code> (per-face cancellation + Clipper2) or <code>mesh-shadow</code>.</td>
            </tr>
            <tr>
              <td><code>--format &lt;step&gt;</code></td>
              <td><code>model-*</code></td>
              <td><code>step</code></td>
              <td>Source model input format selector (currently <code>step</code>; distinct from <code>planar-batch-solve --format</code>).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Tessellation &amp; GLB Options</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Flag</th>
              <th>Applies To</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>--deflection &lt;value&gt;</code></td>
              <td><code>model-to-glb</code>, <code>model-project-*</code></td>
              <td><code>0.1</code></td>
              <td>Absolute linear tessellation deflection in millimeters (forces <code>absolute</code> deflection mode).</td>
            </tr>
            <tr>
              <td><code>--deflection-mode &lt;mode&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>bbox-relative</code></td>
              <td>Mesh chordal deflection policy: <code>bbox-relative</code> or <code>absolute</code>.</td>
            </tr>
            <tr>
              <td><code>--deflection-coefficient &lt;value&gt;</code></td>
              <td><code>model-project-*</code></td>
              <td><code>0.004</code></td>
              <td>Multiplier applied to model bounding-box size when <code>bbox-relative</code> mode is active.</td>
            </tr>
            <tr>
              <td><code>--angular &lt;value&gt;</code></td>
              <td><code>model-to-glb</code>, <code>model-project-*</code></td>
              <td><code>0.5</code></td>
              <td>Angular deflection limit in radians for curved B-Rep faces.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Batch &amp; Planar Solve Options</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Flag</th>
              <th>Applies To</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>--options &lt;path&gt;</code></td>
              <td><code>mesh-project-hlr</code></td>
              <td><code>{}</code></td>
              <td>JSON options file controlling Fast HLR tolerances, edge categories, and limits.</td>
            </tr>
            <tr>
              <td><code>--operation &lt;name&gt;</code></td>
              <td><code>init-request</code></td>
              <td><code>step_hlr_projection_json</code></td>
              <td>Starter batch job operation: <code>model_bounds_json</code>, <code>model_hlr_projection_json</code>, <code>model_hlr_projection_svg</code>, <code>model_to_glb</code>, <code>mesh_hlr_projection_json</code>, <code>planar_step</code>, or legacy <code>step_*</code> aliases.</td>
            </tr>
            <tr>
              <td><code>--output &lt;path&gt;</code></td>
              <td><code>init-request</code></td>
              <td><em>derived</em></td>
              <td>Output path written into the starter batch request file.</td>
            </tr>
            <tr>
              <td><code>--repeat &lt;count&gt;</code></td>
              <td><code>planar-batch-solve</code></td>
              <td><code>1</code></td>
              <td>Measured solve repetitions for benchmarking.</td>
            </tr>
            <tr>
              <td><code>--warmup &lt;count&gt;</code></td>
              <td><code>planar-batch-solve</code></td>
              <td><code>0</code></td>
              <td>Unmeasured warmup iterations run before timing.</td>
            </tr>
            <tr>
              <td><code>--metrics &lt;path&gt;</code></td>
              <td><code>planar-batch-solve</code></td>
              <td><em>stdout</em></td>
              <td>Write timing and byte-size JSON metrics to a file.</td>
            </tr>
            <tr>
              <td><code>--format &lt;binary|json&gt;</code></td>
              <td><code>planar-batch-solve</code></td>
              <td><code>binary</code></td>
              <td>Output encoding: packed binary response or fused ring JSON (distinct from <code>model-* --format step</code>).</td>
            </tr>
            <tr>
              <td><code>--return-rings &lt;true|false&gt;</code></td>
              <td><code>planar-batch-solve</code></td>
              <td><code>false</code></td>
              <td>Compatibility alias for <code>--format json</code> when set to <code>true</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="recipes" class="section" aria-labelledby="recipes-heading">
      <div class="section-head">
        <p class="section-kicker">Copy-Paste Examples</p>
        <h2 id="recipes-heading">Common CLI Recipes</h2>
      </div>
      <pre><code># Print installed version and ABI
geometer --version

# Inspect 3D bounding box of a STEP assembly
geometer model-bounds connector.step connector.bounds.json --format step

# Convert STEP to colored binary glTF (.glb) with fine tessellation
geometer model-to-glb connector.step connector.glb --deflection 0.05 --angular 0.35

# Project top-view technical outline SVG with circular arc recovery (5 um tolerance)
geometer model-project-svg connector.step connector.svg \\
  --view top --mode detail \\
  --line-mode arcs --arc-tolerance 0.005

# Export full Fast HLR JSON with circular arcs and G1 cubic Beziers
geometer model-project-hlr connector.step connector.hlr.json \\
  --line-mode curves --arc-tolerance 0.005

# Extrude a 2.5D planar contour request into a colored STEP solid
geometer planar-step layer-request.json layer.step

# Generate and execute a multi-job batch file in one process
geometer init-request batch.json --step connector.step \\
  --operation model_hlr_projection_svg --output out.svg
geometer run batch.json batch-response.json</code></pre>

      <h3>Batch JSON Request Format (<code>geometer run</code>)</h3>
      <p>
        Share common options across jobs at the top level and override per-job fields as needed:
      </p>
      <pre><code>{
  "options": {
    "round_digits": 3,
    "line_mode": "arcs",
    "arc_tolerance_mm": 0.005
  },
  "jobs": [
    {
      "id": "bounds",
      "operation": "model_bounds_json",
      "model_path": "connector.step",
      "output_path": "bounds.json"
    },
    {
      "id": "top-svg",
      "operation": "model_hlr_projection_svg",
      "model_path": "connector.step",
      "output_path": "top.svg",
      "options": { "view": "top", "mode": "detail" }
    }
  ]
}</code></pre>
    </section>

    <section id="ipc" class="section" aria-labelledby="ipc-heading">
      <div class="section-head">
        <p class="section-kicker">geometer serve --stdio</p>
        <h2 id="ipc-heading">Persistent Stdio IPC</h2>
      </div>
      <p>
        When an application runs many STEP projections, tessellations, or illustrations, spawning a fresh subprocess
        and writing temporary files for each call wastes time. <code>geometer serve --stdio</code> keeps one native
        process running and serves typed requests over standard pipes:
      </p>
      <ul class="bullet-list">
        <li><strong>Binary framing over <code>stdin</code> / <code>stdout</code>:</strong> Length-prefixed <code>GMIPCA01</code> binary frames keep wire traffic unambiguous while diagnostics and logs stay isolated on <code>stderr</code>.</li>
        <li><strong>Capability handshake:</strong> On startup, <code>hello</code> / <code>welcome</code> negotiates supported operations, catalog digest, and effective frame/attachment size limits.</li>
        <li><strong>Raw binary attachments:</strong> STEP files, indexed meshes, and SVG outputs cross directly as named byte attachments with zero base64 inflation.</li>
        <li><strong>Graceful shutdown:</strong> Sending a shutdown frame allows the active operation to complete, rejects queued work cleanly, and flushes the acknowledgement before process exit.</li>
      </ul>

      <h3 id="ipc-ops">Callable IPC Operations</h3>
      <p>
        Use the recommended wire operation identifiers below when invoking low-level <code>execute()</code> calls (the
        high-level Python, Rust, and TypeScript clients wrap these behind typed methods):
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Wire Operation ID</th>
              <th>Primary Input Attachment</th>
              <th>Output</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.model_bounds.a0</code>")}</td>
              <td><code>model</code> (<code>model/step</code>)</td>
              <td>Axis-aligned 3D bounding box min/max/size in millimeters.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.model_tessellation.a0</code>")}</td>
              <td><code>model</code> (<code>model/step</code>)</td>
              <td>Colored millimeter triangle mesh collection with per-face materials and normals.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.model_hlr_projection.c0</code>")}</td>
              <td><code>model</code> (<code>model/step</code>)</td>
              <td>Fast Vector HLR projection JSON with chained polylines, circular arcs, and cubic B&eacute;ziers.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.mesh_hlr_projection.c0</code>")}</td>
              <td>Colored <code>mesh_collection</code></td>
              <td>Fast Vector HLR on caller-supplied triangles with optional 3D half-space clipping and curve fitting.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.model_illustration.c0</code>")}</td>
              <td><code>model</code> (<code>model/step</code>) or inline analytic 2.5D</td>
              <td>One-pass shaded technical illustration SVG attachment with half-space clipping and curve fitting.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.model_illustration_geometry.c0</code>")}</td>
              <td><code>model</code> (<code>model/step</code>) or inline analytic 2.5D</td>
              <td>Renderer-neutral vector fill regions and curve-fitted linework geometry JSON attachment.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.mesh_illustration.c0</code>")}</td>
              <td>Colored <code>mesh_collection</code></td>
              <td>Technical illustration SVG attachment from a pre-tessellated colored mesh collection.</td>
            </tr>
            <tr>
              <td>${insertTokenBreaks("<code>geometry.mesh_illustration_geometry.c0</code>")}</td>
              <td>Colored <code>mesh_collection</code></td>
              <td>Renderer-neutral vector fill regions and linework geometry from a mesh collection.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Older operation revisions remain temporarily supported for compatibility but are deprecated and scheduled for
        removal in a future release; see <a href="releases/index.html">Releases</a> for migration notes.
      </p>
    </section>

    <section id="ipc-clients" class="section" aria-labelledby="ipc-clients-heading">
      <div class="section-head">
        <p class="section-kicker">Language Quick Starts</p>
        <h2 id="ipc-clients-heading">Python, Rust &amp; Node IPC Clients</h2>
      </div>

      <h3>Python (<code>wn-geometer</code>)</h3>
      <pre><code>from pathlib import Path
import geometer

# One-shot STEP-to-GLB helper
Path("connector.glb").write_bytes(geometer.model_to_glb(Path("connector.step")))

# Persistent stdio IPC for repeated tessellation, curve-fitted HLR, and illustration
step_bytes = Path("connector.step").read_bytes()
with geometer.GeometerClient() as client:
    tessellated = client.model_tessellation(step_bytes)
    hlr = client.model_hlr_projection_c0(step_bytes)
    print(f"Meshes: {len(tessellated.mesh_collection.meshes)}, Views: {len(hlr.views)}")</code></pre>

      <h3>Rust (<code>geometer-client</code>)</h3>
      <pre><code>use geometer_client::{GeometerClient, ModelBoundsRequest};

#[tokio::main]
async fn main() -&gt; Result&lt;(), Box&lt;dyn std::error::Error&gt;&gt; {
    let step_bytes = std::fs::read("connector.step")?;
    let client = GeometerClient::discover_and_spawn("my-tool", "1.0").await?;
    let bounds = client.model_bounds(ModelBoundsRequest::step(step_bytes)).await?;
    println!("Size (mm): {:?}", bounds.bounds.size);
    client.close().await?;
    Ok(())
}</code></pre>

      <h3>Node / TypeScript</h3>
      <pre><code>import { readFile } from "node:fs/promises";
import { GeometerNodeProcessA0 } from "@wavenumber/geometer/node-process-a0";

const model = new Uint8Array(await readFile("connector.step"));
const proc = await GeometerNodeProcessA0.spawn("./dist/native/linux-x64/geometer", {
  clientName: "my-tool",
  clientVersion: "1.0",
});
try {
  const res = await proc.client.execute("geometry.model_bounds.a0", {}, [
    { data: model, mediaType: "model/step", name: "model" },
  ]);
  console.log(res.outcome);
} finally {
  await proc.close("done");
}</code></pre>
    </section>
  </main>

${renderPageFooter({ rootRel: "", contextLabel: "CLI & IPC Reference" })}
</body>
</html>
`;
}
