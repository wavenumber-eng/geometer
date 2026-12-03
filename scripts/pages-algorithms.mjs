// @ts-check

import {
  renderFastHlrPage,
  renderShadowOutlinePage,
  renderToonIllustrationPage,
} from "./pages-algo-ch1-3.mjs";
import { renderCurveFittingPage } from "./pages-algo-ch4.mjs";
import { renderPlanarGeometryPage } from "./pages-algo-ch5.mjs";
import { modelOptions, pageShell } from "./pages-algo-shell.mjs";

/**
 * Generates Geometer's Core Algorithms technical walkthrough pages covering:
 *   1. algorithms/index.html                — Core Algorithms Hub & Full Interactive Pipeline Lab
 *   2. algorithms/mesh-shadow-outline.html  — Fast Mesh Shadow Outline (fast_mesh_shadow_outline.cpp)
 *   3. algorithms/fast-hlr.html             — Fast Vector HLR (fast_hlr.cpp, fast_hlr_seams.cpp, fast_hlr_reconstruct.cpp)
 *   4. algorithms/toon-illustration.html    — Toon Shading, Clipping B0, Painter Order & Surface Fusion
 *   5. algorithms/curve-fitting.html        — Polyline Chaining, Circular Arc Recovery & Cubic Bézier Fitting
 *   6. algorithms/planar-geometry.html      — Planar Arrangements, Offsetting, Boolean Solving & Triangulation
 */

export function renderAlgorithmPages({
  catalogDigest,
  withWasmDemos = false,
  wasmDemoSizes = { hlr: 0, illustration: 0, planar: 0 },
}) {
  const demos = {
    withWasmDemos,
    wasmDemoSizes,
    hlrHref: withWasmDemos ? "../demos/hlr/index.html" : "../build.html#wasm-demos",
    illustrationHref: withWasmDemos
      ? "../demos/illustration/index.html"
      : "../build.html#wasm-demos",
    planarHref: withWasmDemos
      ? "../demos/planar_ring_solver_demo.html"
      : "../build.html#wasm-demos",
  };
  return [
    { path: "algorithms/index.html", html: renderAlgorithmsHub(catalogDigest, demos) },
    {
      path: "algorithms/mesh-shadow-outline.html",
      html: renderShadowOutlinePage(catalogDigest),
    },
    { path: "algorithms/fast-hlr.html", html: renderFastHlrPage(catalogDigest, demos) },
    {
      path: "algorithms/toon-illustration.html",
      html: renderToonIllustrationPage(catalogDigest, demos),
    },
    {
      path: "algorithms/curve-fitting.html",
      html: renderCurveFittingPage(catalogDigest),
    },
    {
      path: "algorithms/planar-geometry.html",
      html: renderPlanarGeometryPage(catalogDigest, demos),
    },
  ];
}

function renderAlgorithmsHub(catalogDigest, demos) {
  return pageShell({
    title: "Core Algorithms & Interactive 3D-to-2D Lab",
    description:
      "Interactive technical deep dive into Geometer's Mesh Shadow Outline, Fast Vector HLR, Toon Technical Illustration + Surface Fusion, Arc & Cubic Bézier Curve Fitting, and Planar Offsetting, Booleans & Triangulation C++ algorithms.",
    activeSlug: "index",
    catalogDigest,
    content: `    <section class="hero">
      <p class="eyebrow">C++17 Computational Geometry Walkthrough</p>
      <h1>How Geometer turns 3D STEP &amp; analytic solids into crisp 2D technical illustrations &amp; planar meshes.</h1>
      <p class="lede">
        Inside <code>geometry.model_illustration.c0</code>, four C++ geometry stages run in one pass
        over a shared indexed mesh: <strong>Fast Mesh Shadow Outline</strong> extracts the bold exterior and
        through-hole silhouette, <strong>Fast Vector HLR</strong> resolves occlusion-split creases and silhouettes
        without invoking OCCT HLR, <strong>Toon Shading &amp; Surface Fusion</strong> computes clipped, painter-ordered
        vector fills, and <strong>Polyline Chaining, Arc Recovery &amp; Cubic B&eacute;zier Fitting</strong> turns
        raw chord soup into compact analytic curves and nested outer/hole regions. Alongside them, Geometer&rsquo;s
        <strong>Planar Geometry Engine</strong> handles half-edge arrangements, stroke offsetting, Clipper2 Booleans,
        constrained Delaunay triangulation, and 2.5D STEP solid synthesis.
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="mesh-shadow-outline.html">1. Mesh Shadow Outline</a>
        <a class="btn" href="fast-hlr.html">2. Fast Vector HLR</a>
        <a class="btn" href="toon-illustration.html">3. Toon Shading &amp; Fusion</a>
        <a class="btn" href="curve-fitting.html">4. Arc &amp; B&eacute;zier Fitting</a>
        <a class="btn" href="planar-geometry.html">5. Planar &amp; Triangulation</a>
        <a class="btn" href="${demos.hlrHref}">${demos.withWasmDemos ? "Live HLR WASM &#8599;" : "WASM Demos"}</a>
        <a class="btn" href="${demos.illustrationHref}">${demos.withWasmDemos ? "Live Toon WASM &#8599;" : "Build Guide"}</a>
      </div>
    </section>

    <section class="section" aria-labelledby="lab-heading">
      <div class="section-head">
        <h2 id="lab-heading">Interactive 3D &rarr; 2D Pipeline Lab</h2>
        <span class="badge">Drag to orbit &middot; 100% offline Canvas 2D</span>
      </div>
      <div class="viz-shell" data-geometer-viz data-viz-preset="full" data-viz-model="ftsh">
        <div class="viz-toolbar">
          <div class="viz-group" role="group" aria-label="Pipeline stage">
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="wireframe">0. Raw Mesh</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="shadow">1. Shadow Outline</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="hlr">2. Fast HLR</button>
            <button type="button" class="viz-btn" data-ctrl="stage" data-value="toon">3. Toon + Fusion</button>
            <button type="button" class="viz-btn is-active" data-ctrl="stage" data-value="illustration">4. Full Illustration</button>
          </div>
          <div class="viz-group">
            <label class="viz-select">Model
              <select data-ctrl="model">
                ${modelOptions("ftsh")}
              </select>
            </label>
            <button type="button" class="viz-btn is-active" data-ctrl="play">Pause</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="iso">Iso</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="top">Top</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="front">Front</button>
            <button type="button" class="viz-btn" data-ctrl="view" data-value="side">Side</button>
          </div>
        </div>
        <div class="viz-stage">
          <canvas aria-label="Interactive 3D to 2D Geometer algorithm pipeline demonstration"></canvas>
        </div>
        <div class="viz-controls">
          <label class="viz-check"><input type="checkbox" data-ctrl="clip-toggle"> B0 Half-Space Clip</label>
          <label class="viz-range">Clip Z <input type="range" min="-0.75" max="0.90" step="0.05" value="0.25" data-ctrl="clip-z"> <span data-readout="clip">0.25 mm</span></label>
          <label class="viz-range">Crease <input type="range" min="10" max="80" step="2" value="28" data-ctrl="crease"> <span data-readout="crease">28°</span></label>
          <label class="viz-check"><input type="checkbox" data-ctrl="hidden"> Hidden dashed</label>
          <label class="viz-check"><input type="checkbox" data-ctrl="fusion"> Highlight fused loops</label>
          <label class="viz-select">Shading
            <select data-ctrl="shading">
              <option value="toon">toon</option>
              <option value="banded">banded</option>
              <option value="lambert">lambert</option>
              <option value="flat">flat</option>
              <option value="unlit">unlit</option>
            </select>
          </label>
        </div>
        <div class="viz-statusbar">
          <span data-role="stats">Initializing geometry pipeline…</span>
          <span class="viz-hint">Drag viewport to orbit &middot; Toggle B0 Clip to inspect section boundaries</span>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="flow-heading">
      <div class="section-head">
        <h2 id="flow-heading">End-to-End One-Pass Composition Pipeline</h2>
        <span class="badge">Shared fragment digest guarantees fill &amp; linework alignment</span>
      </div>
      <figure class="diagram">
        <svg viewBox="0 0 960 250" role="img" aria-label="One-pass Geometer illustration pipeline from STEP or Analytic source through B0 clipping into Shadow Outline, Fast HLR, Toon Surface Fusion, and Curves &amp; C0 Output">
          <defs>
            <marker id="hub-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" class="d-arrow" />
            </marker>
          </defs>
          <rect x="16" y="76" width="142" height="92" class="d-host" />
          <text x="87" y="102" text-anchor="middle" class="d-title">Input Source</text>
          <text x="87" y="122" text-anchor="middle" class="d-sub">STEP / XCAF LRU</text>
          <text x="87" y="139" text-anchor="middle" class="d-sub">or Analytic 2.5D</text>
          <text x="87" y="156" text-anchor="middle" class="d-sub">+ Affine Transform</text>

          <line x1="158" y1="122" x2="188" y2="122" class="d-line" marker-end="url(#hub-arrow)" />

          <rect x="190" y="76" width="154" height="92" class="d-warn-box" />
          <text x="267" y="101" text-anchor="middle" class="d-title">Clipping B0</text>
          <text x="267" y="121" text-anchor="middle" class="d-sub">1–16 half-spaces</text>
          <text x="267" y="138" text-anchor="middle" class="d-sub">cap_policy = none</text>
          <text x="267" y="155" text-anchor="middle" class="d-sub">SHA-256 fragment</text>

          <!-- Fork into 3 parallel algorithm lanes -->
          <line x1="344" y1="122" x2="378" y2="122" class="d-line" />
          <line x1="378" y1="42" x2="378" y2="202" class="d-line" />
          <line x1="378" y1="42" x2="404" y2="42" class="d-line" marker-end="url(#hub-arrow)" />
          <line x1="378" y1="122" x2="404" y2="122" class="d-line" marker-end="url(#hub-arrow)" />
          <line x1="378" y1="202" x2="404" y2="202" class="d-line" marker-end="url(#hub-arrow)" />

          <rect x="406" y="14" width="290" height="56" class="d-accent-box" />
          <text x="551" y="36" text-anchor="middle" class="d-title">1. Fast Mesh Shadow Outline</text>
          <text x="551" y="55" text-anchor="middle" class="d-sub">patch_paths &rarr; Fenwick guard &rarr; Clipper2 Union</text>

          <rect x="406" y="94" width="290" height="56" class="d-ok-box" />
          <text x="551" y="116" text-anchor="middle" class="d-title">2. Fast Vector HLR</text>
          <text x="551" y="135" text-anchor="middle" class="d-sub">Weld &rarr; Grid &rarr; Cyrus-Beck &rarr; Seams &rarr; Join</text>

          <rect x="406" y="174" width="290" height="56" class="d-box-2" />
          <text x="551" y="196" text-anchor="middle" class="d-title">3. Toon Shading &amp; Surface Fusion</text>
          <text x="551" y="215" text-anchor="middle" class="d-sub">512-cell cull &rarr; Kosaraju SCC &rarr; Linear sRGB &rarr; Fuse</text>

          <!-- Merge into compositor -->
          <line x1="696" y1="42" x2="730" y2="42" class="d-line" />
          <line x1="696" y1="122" x2="730" y2="122" class="d-line" />
          <line x1="696" y1="202" x2="730" y2="202" class="d-line" />
          <line x1="730" y1="42" x2="730" y2="202" class="d-line" />
          <line x1="730" y1="122" x2="758" y2="122" class="d-line" marker-end="url(#hub-arrow)" />

          <rect x="760" y="68" width="184" height="108" class="d-box" />
          <text x="852" y="92" text-anchor="middle" class="d-label-accent">4. CURVES &amp; C0 OUTPUT</text>
          <text x="852" y="113" text-anchor="middle" class="d-text">Nested CCW/CW Fills</text>
          <text x="852" y="132" text-anchor="middle" class="d-text">1-DOF Arcs &amp; G&sup1; Cubics</text>
          <text x="852" y="151" text-anchor="middle" class="d-text">lines | arcs | curves</text>
        </svg>
        <figcaption>
          All four stages read the same clipped 3D fragment and enforce explicit runtime work limits, failing with a resource-limit error instead of silently switching algorithms.
        </figcaption>
      </figure>
    </section>

    <section class="section" aria-labelledby="chapters-heading">
      <div class="section-head">
        <h2 id="chapters-heading">Read Each Algorithm Deep Dive</h2>
        <span class="badge">Grounded in src/cpp/lib/</span>
      </div>
      <div class="grid">
        <article class="card">
          <p class="card-kicker">Chapter 01 &middot; fast_mesh_shadow_outline.cpp</p>
          <h3>Fast Mesh Shadow Outline</h3>
          <p>
            Gram-Schmidt view projection, discrete Green&rsquo;s-theorem edge cancellation across CAD faces
            (<code>patch_paths</code>), an <em>O(N log N)</em> sweep-line + dual Fenwick tree complexity guard, and
            Vatti / <code>Clipper2</code> NonZero union for crisp outer and through-hole silhouettes.
          </p>
          <p class="card-links">
            <a href="mesh-shadow-outline.html">Read Chapter 1 &rarr;</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Chapter 02 &middot; fast_hlr*.cpp</p>
          <h3>Fast Vector HLR</h3>
          <p>
            27-cell spatial vertex welding, Compressed Sparse Row incidence, boundary/crease/silhouette edge
            classification, Cyrus-Beck parametric clipping with exact 1D linear depth-crossing roots, 3-probe coplanar
            seam suppression, and Union-Find collinear reconstruction.
          </p>
          <p class="card-links">
            <a href="fast-hlr.html">Read Chapter 2 &rarr;</a>
            <a href="${demos.hlrHref}">${demos.withWasmDemos ? "Live HLR WASM &#8599;" : "HLR Demo"}</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Chapter 03 &middot; mesh_illustration_*.cpp</p>
          <h3>Toon Shading, Clipping B0 &amp; Fusion</h3>
          <p>
            Sutherland-Hodgman 3D half-space clipping, conservative 512-cell occlusion pre-culling, Kosaraju SCC +
            Kahn painter ordering, linear-light sRGB toon quantization with Fresnel rim lighting, and
            mobility-constrained coplanar surface fusion with Neumaier summation.
          </p>
          <p class="card-links">
            <a href="toon-illustration.html">Read Chapter 3 &rarr;</a>
            <a href="${demos.illustrationHref}">${demos.withWasmDemos ? "Live Toon WASM &#8599;" : "Illustration Demo"}</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Chapter 04 &middot; illustration_curves.cpp</p>
          <h3>Arc Recovery &amp; Cubic B&eacute;zier Fitting</h3>
          <p>
            Degree-2 polyline chaining, exact-span collinear merging (fixing quadratic arc drift), the Pythagorean
            bulge trap, 1-DOF chord-local Gauss-Newton arc fitting, exact closed-form Hausdorff chord bulge,
            <code>FragmentProvenance</code> face-pair separation, and Philip Schneider&rsquo;s <em>G</em><sup>1</sup>
            cubic B&eacute;zier solver.
          </p>
          <p class="card-links">
            <a href="curve-fitting.html">Read Chapter 4 &rarr;</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Chapter 05 &middot; planar_*.cpp</p>
          <h3>Planar Arrangements, Offsetting &amp; Triangulation</h3>
          <p>
            Exact integer half-edge arrangements, Minkowski stroke offsetting with miter/round/bevel joins, Vatti /
            <code>Clipper2</code> batch Boolean solving and PolyTree region nesting, constrained Delaunay triangulation
            with Lawson edge flips, and 2.5D STEP solid synthesis.
          </p>
          <p class="card-links">
            <a href="planar-geometry.html">Read Chapter 5 &rarr;</a>
            <a href="${demos.planarHref}">${demos.withWasmDemos ? "Live Planar WASM &#8599;" : "Planar Demo"}</a>
          </p>
        </article>

        <article class="card">
          <p class="card-kicker">Browser WebAssembly &middot; Upload Your Own STEP</p>
          <h3>Try the Full OCCT &amp; Clipper2 Web Apps</h3>
          <p>
            Drop local <code>.step</code> files straight into Geometer&rsquo;s compiled Emscripten WASM apps running
            client-side in a Web Worker &mdash; no server upload required.
          </p>
          <p class="card-links">
            <a href="${demos.hlrHref}">HLR Lab</a>
            <a href="${demos.illustrationHref}">Illustration Lab</a>
            <a href="${demos.planarHref}">Planar Solver</a>
            <a href="../build.html#wasm-demos">Build details</a>
          </p>
        </article>
      </div>
    </section>`,
  });
}
