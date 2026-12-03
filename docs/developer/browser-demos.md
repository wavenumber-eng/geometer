# Browser Demo Packaging And UI

This document defines the maintained source, build, review, and static-hosting
shape for Geometer browser demos. ADR 014 covers the distribution decision;
REQ-009 defines the supported release surface.

## Directory Model

| Purpose | Location |
| --- | --- |
| Maintained HTML, JavaScript/TypeScript, Worker, and demo CSS | `examples/wasm/` |
| Generic dependency-free demo UI/interaction modules | `examples/wasm/demo-tooling/` |
| Full browser Geometer runtime | `dist/wasm/browser/` |
| Compiled TypeScript examples/tooling | `dist/wasm/demos/` |
| Self-contained HTML artifacts | `dist/wasm/demos/<demo>_demo.html` |
| Deploy-unchanged hosted directories | `dist/wasm/demos/<demo>/` |
| Static closure validation | `tests/typescript/` |
| Real-browser workflow validation | `tests/wasm/` |
| Generic packager unit tests | `tests/python/` |

Demo code is a consumer of Geometer. Product-specific UI behavior must not move
into `src/cpp/lib/`, the C ABI, or generated contracts merely to support a page.

Both demos invoke promoted C0/A0/B0 operations through the generic C ABI
(`examples/wasm/geometer_operation_worker.js`) using the same Fast HLR resource
defaults as stable API consumers. The remaining STEP-to-GLB call is a preview
compatibility conversion for Three.js, not illustration or HLR policy.

## Build Layers

A single-HTML hosted demo has two explicit build layers:

1. A demo-specific builder creates a standalone HTML file embedding the
   application bundle, Workers, WASM, models, images, fonts, third-party
   licenses, and styles.
2. `scripts/package_single_html_site.py` verifies that file and stages the
   hosted directory atomically.

The generic packager rejects external `src`/`href`/`poster`/`data` references
and ESM/import-map runtime dependencies, emits CSP script hashes and
`worker-src blob:` headers, writes a `wn.geometer.single_html_site.a0` manifest
(`runtime_files: ["index.html"]`), and replaces the destination directory
atomically.

## HLR Lab

Build the HLR Lab artifact and hosted directory after the browser WASM runtime
is available:

```powershell
python scripts\build_hlr_site.py
```

Outputs:

```text
dist/wasm/demos/hlr_demo.html
dist/wasm/demos/hlr/index.html
dist/wasm/demos/hlr/_headers
dist/wasm/demos/hlr/asset-manifest.json
```

Review locally:

```powershell
python -m http.server 8123 --bind 127.0.0.1 --directory dist\wasm\demos\hlr
```

Architecture (`examples/wasm/embedded_model_viewer.{html,js}`,
`examples/wasm/hlr_projection_worker.js`):

- **Worker-side mesh cache:** tessellates each STEP model once per
  `(model, linearDeflection, angularDeflection, rootPlacement)` via
  `geometry.model_tessellation.a0` (`root_placement: "preserve"`) and caches the
  `mesh_collection` bytes in the Worker.
- **C0 curve projection:** orbit, view, Fast HLR, and curve-fitting changes call
  `geometry.mesh_hlr_projection.c0` against the cached mesh (`lines`, `arcs`, or
  `curves` mode + `arc_tolerance_mm`), falling back to
  `geometry.model_hlr_projection.c0` only for the legacy `mesh-shadow` outline
  option.
- **Compound SVG rendering & coalescing:** each visible layer (`detail`,
  `outline`, `bbox`) renders into one compound `<path>` emitting native SVG
  `M`/`L`/`A`/`C` commands. Appearance tweaks update `<style>` directly without
  rebuilding DOM; orbit and control changes use a 1-slot in-flight coalescing
  queue.
- **Local files:** `.step` and `.stp` files opened via the file picker stay in
  the browser.

## Reusable Panel System

`examples/wasm/demo-tooling/panels.ts` exports a dependency-free `PanelManager`
with collapsible and resizable side/bottom docks, activity rails, and
`--gdm-content-*` layout insets. Both HLR Lab and STEP Illustration Lab share
the Wavenumber `#eeeeea` / `#b45309` / `JetBrains Mono` tokens from
`examples/wasm/geometer_demo.css` and `examples/wasm/demo-tooling/panels.css`.

## STEP Illustration Lab

Build the Illustration Lab artifact and hosted directory:

```powershell
python scripts\build_illustration_site.py
```

Outputs are `dist/wasm/demos/illustration_demo.html` and
`dist/wasm/demos/illustration/` (`runtime_files: ["index.html"]`).

Architecture (`examples/wasm/illustration_demo.{html,ts}`,
`examples/wasm/illustration_step_worker.js`,
`examples/wasm/illustration_geometry_renderers.ts`):

- **Two-level Worker cache:** caches `mesh_collection` bytes from
  `geometry.model_tessellation.a0` (`root_placement: "strip"`) and raw polyline
  `hlr_projection` bytes from `geometry.mesh_hlr_projection.b0` keyed by
  `(meshKey, view, clipping, fastOptions)`.
- **C0 illustration geometry:** calls `geometry.mesh_illustration_geometry.c0`
  with the cached mesh and HLR attachments. Curve mode (`lines`/`arcs`/`curves`),
  `arc_tolerance_mm`, shading, bands, lighting, fusion, and coplanar-layering
  changes reuse both caches without rerunning OCCT or HLR.
- **Local display redraws & direct DOM:** `background`, `transparentBackground`,
  `outlineColor`, `outlineWidth`, and SVG/Canvas output switches redraw locally
  with zero Worker roundtrip. SVG builds compound `<path>` DOM directly with
  native `A`/`C` curve segments and `outer`/`holes` regions; Canvas 2D renders
  the active view with native `arc()` and `bezierCurveTo()`.
- **Fallback path:** `@wavenumber/geometer/mesh-illustration` and
  `@wavenumber/geometer/mesh-illustration-ao-experimental` run only when
  Experimental AO is enabled or for GLB-only models without STEP.

For the underlying shading, clipping, surface-fusion, coplanar-layering, and
curve-fitting contracts and algorithms, see
[mesh-illustration-geometry.md](../design/mesh-illustration-geometry.md) and
the generated Pages walkthrough (`algorithms/toon-illustration.html` and
`algorithms/curve-fitting.html`).

## Adding A Single-HTML Demo

1. Add maintained page/application source under `examples/wasm/`.
2. Put generic behavior in `demo-tooling`; keep domain-specific controls with
   the demo.
3. Add TypeScript entries to `examples/wasm/tsconfig.json` and
   `scripts/build-typescript-examples.mjs` when applicable.
4. Add `scripts/build_self_contained_<demo>.py` using `scripts/standalone_html.py`,
   embedding required third-party licenses and calling `assert_self_contained`.
5. Add `scripts/build_<demo>_site.py` wrapping the standalone builder and
   `package_single_html_site`.
6. Add static validation under `tests/typescript/`, browser tests under
   `tests/wasm/`, and Rack stratum entries.
7. Add builder and validation paths to `.github/workflows/wasm.yml`.

## Validation

```powershell
node scripts/build-typescript-examples.mjs
python scripts/build_hlr_site.py
python scripts/build_illustration_site.py
node tests/typescript/hlr_static_site_validation.mjs
node tests/typescript/illustration_static_site_validation.mjs
node tests/typescript/shared_demo_theme_validation.mjs
uv run pytest tests/python/test_package_single_html_site.py -q
uv run pytest tests/wasm/test_hlr_static_site.py -q
uv run pytest tests/wasm/test_illustration_static_site.py -q
```

## Publication Boundary

Builders and tests never upload artifacts automatically. Publishing a hosted
directory requires explicit authorization and preserves the checked asset
closure.
