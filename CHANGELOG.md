# Changelog

All notable changes to geometer are documented here.

## [Unreleased]

## [2026.12.9] - 2026-12-09

### Added

- `geometer step-assembly` (`geometer.step_assembly.a0`) writes a named AP214 or AP242 assembly from STEP files and analytic cylinders/spheres with positive uniform or anisotropic scaling. Repeated placements with the same definition and appearance share their geometry, and aligned models can graft their Part-21 representation directly (`preserve_representation`) without OCCT XCAF re-serialization.
- `geometer glb-assembly` (`geometer.glb_assembly.a0`) writes a Y-up binary glTF 2.0 scene from STEP models, analytic cylinders/spheres/extrusions, and multi-section textured slabs with an in-process C++ 2D scanline PNG rasterizer (`lodepng`), `earcut.hpp` triangulation, per-primitive vendored Google Draco 1.5.7 mesh compression (`KHR_draco_mesh_compression`), and verbatim glTF `extras` pass-through.
- Added MIT-licensed zero-dependency Rust crate `geometer-micro-step` and stdlib-only Python module `geometer.micro_step` for analytic 2.5D AP242/AP214 Micro-STEP emission with `SURFACE_STYLE_TRANSPARENT` and canonical instancing.
- Exposed `geometer.step_assembly`, `geometer.glb_assembly`, and `geometer.micro_step` in `wn-geometer`, plus `run_step_assembly` and `run_glb_assembly` in `geometer-client`.

### Changed

- Expanded release artifact third-party license closure from six to nine notices to include vendored Draco (`DRACO_LICENSE.txt`), earcut.hpp (`EARCUT_LICENSE.txt`), and LodePNG (`LODEPNG_LICENSE.txt`).

## [2026.12.4] - 2026-12-04

### Added

- Completed public Python (`geometer.__all__`), Rust (`geometer-client`), and
  TypeScript (`@wavenumber/geometer`) client exports for the `C0` curve-fitted
  HLR and technical illustration operations (`model_illustration_c0`,
  `model_illustration_geometry_c0`, `mesh_illustration_c0`,
  `mesh_illustration_geometry_c0`, `model_hlr_projection_c0`,
  `mesh_hlr_projection_c0`), public `geometer.codecs`, and collision-free
  unversioned aliases.
- Rebuilt all three standalone browser WebAssembly demos (**HLR Lab**,
  **STEP Illustration Lab**, and **Planar Ring Solver**) on a unified
  Wavenumber workbench with 10x-120x faster interactive rotation and parameter
  tweaks.
- Added a dedicated public `Releases` index and per-release detail pages on
  the Geometer GitHub Pages site with `Latest`, `Breaking`, `Deprecations`, and
  `Yanked` badges, plus backfilled historical release notes back to `v0.1.0`.

### Deprecated

- Legacy `A0` and `B0` illustration and HLR interfaces (`model_hlr_projection`,
  `mesh_hlr_projection`, `model_illustration_b0`,
  `model_illustration_geometry_b0`, `mesh_illustration_b0`,
  `mesh_illustration_geometry_b0`, and their `.a0`/`.b0` wire operations) now
  emit `DeprecationWarning` in Python and are marked deprecated across Rust and
  TypeScript; migrate to the `C0` curve-capable interfaces.

### Fixed

- Superseded yanked `wn-geometer==2026.12.3` with complete top-level Python
  exports and public export coverage tests.
- Fixed CLI, Rust, and Web Worker documentation snippets, diagram padding, and
  responsive navigation across the public GitHub Pages site.

## [2026.12.3] - 2026-12-03

> Yanked on PyPI due to missing top-level Python `C0` client exports; superseded
> immediately by `2026.12.4`.

### Added

- Added the `C0` illustration and HLR operation family across TypeSpec, C++,
  Python, Rust, TypeScript, CLI, and SVG output:
  `geometry.mesh_illustration_geometry.c0`, `geometry.mesh_illustration.c0`,
  `geometry.model_illustration_geometry.c0`, `geometry.model_illustration.c0`,
  `geometry.mesh_hlr_projection.c0`, and `geometry.model_hlr_projection.c0`.
- Added selectable curve output via `line_mode` (`"lines"`, `"arcs"`, `"curves"`)
  and `arc_tolerance_mm`, emitting chained paths (`line`,
  `circular_arc_by_radius`, and cubic `bezier` segments) with signed CCW/CW
  `regions` and native SVG `A` and `C` commands.
- Added the attested release asset `geometer-helper-<version>-windows-x64.zip`:
  a static-CRT (`/MT`) Windows `geometer.exe` with its build attestation and the
  six licenses. `native-windows-x64.zip` and the Windows wheel keep the `/MD`
  executable.
- Expanded the GitHub Pages documentation site into a five-chapter algorithm
  reference covering projected occlusion, Fast HLR, fused-surface mesh
  illustration, circular-arc and cubic-Bezier curve fitting, and 2D planar
  geometry (DCEL contour extraction, Clipper2 offsetting and Boolean nesting,
  constrained Delaunay triangulation, and STEP synthesis), paired with offline
  interactive labs and links to the live browser WASM demos.

### Changed

- Unified circular-arc and cubic-Bezier curve fitting across Fast HLR,
  Fast Mesh Shadow, fused illustration surfaces, and SVG serialization, keeping
  strict `A0` and `B0` operations available for compatibility.
- Quarantined experimental `step_topology` C++ test targets behind
  `GEOMETER_BUILD_EXPERIMENTAL_TESTS=OFF` by default and trimmed redundant
  Python, Rust, and TypeScript test harness work so production validation runs
  faster without dropping coverage.

## [2026.11.22] - 2026-11-22

### Removed

- Removed OCCT `poly` and `exact` detail, the `hlr-close` outline, and the
  static `TKHLR` link dependency. Fast HLR and both mesh-shadow choices are available.

- Removed the experimental analytic planar Boolean operation, its packed
  codecs, and its polygon-pour demos. Clipper2 planar operations and model
  illustration remain available.

### Added

- Added `geometer_client::runtime`, a supervised worker runtime for long-running
  and batch Rust hosts: a bounded, lazily started pool of verified executable
  workers (write-denied executable hold, digest before and after startup,
  optional exact release/ABI pin, identity agreement across workers), per-call
  and startup deadlines, and a fatal-failure policy that either latches the
  runtime or replaces only the failed worker. A broken worker never returns to
  service, whether or not the host reports the failure. The runtime is
  blocking; inside a Tokio runtime context its workers run their blocking
  steps on helper threads instead of panicking, and async hosts call it from
  `spawn_blocking`.
- Added the transport-neutral `runtime::WorkerClient`, which carries the same
  typed operation methods as `GeometerClient` (including the mesh
  illustration geometry methods), so further worker transports can be added
  without changing callers.
- Added a job-local `runtime::ResultCache` and, behind the new `disk-cache`
  feature, an advisory `runtime::DiskResultCache`; both key successful opaque
  results by the caller's request digest and the producing artifact's
  `runtime::ResultIdentity`. A `runtime::DiskCacheLayout` derives every
  on-disk name, the marker magic and the record header from a host's format
  string and namespace, so a host that keeps them keeps its existing cache.
- Added the `test-support` feature: `runtime::Transport::Fake` runs the real
  runtime over in-process `runtime::FakeWorker`s, so hosts can test their
  supervision, batching and caching without a Geometer executable.

### Changed

- Mesh illustration no longer fails on parts whose triangles all overlap in
  view (a model of about 116,000 triangles exceeded the candidate comparison
  limit). Before the pairwise ordering and fusion stages, the native and
  TypeScript renderers remove the triangles the view proves hidden: those
  whose paint lies in cells wholly covered, nearer by more than the depth
  tolerance, by an opaque triangle. A partly covered cell, a near tie or a
  translucent occluder keeps a triangle, so the drawing is unchanged; SVG and
  geometry outputs that held hidden triangles change bytes.
- Fused surfaces are drawn in the order their overlaps of different paint
  require. A fused surface placed by its members' mean position could be
  drawn before a surface it must cover; surfaces that must each come before
  the other keep their placed order.
- Illustration work is no longer capped by default: the 100,000,000 candidate
  comparison and 2,000,000 drawing command defaults, and the 4,000,000
  visibility constraint and overlap limits, are gone. A caller may still set
  `MeshIllustrationExecutionLimits` or a model illustration's `work_limits`,
  whose fields no longer have a default or a maximum beyond their type.
- Degenerate triangles are reported once per mesh with their count, not once
  per triangle.
- Fused ring simplification runs in one pass with the same result.
- Rebuilt the macOS arm64 CLI and WASM artifacts for the updated operation
  catalog. Windows and Linux source checkouts need a matching native build
  until their bundled executables are refreshed.
- Raised the client crate's minimum Rust version from 1.85 to 1.89 for every
  consumer, whichever features are enabled. The runtime is always compiled and
  uses let-chains (Rust 1.88); the `disk-cache` feature's writer lock also
  uses `std::fs::File` locking (Rust 1.89). Cargo applies one `rust-version`
  to the whole crate.

## [2026.9.19] - 2026-09-19

### Added

- Added deterministic post-transform half-space clipping for direct model,
  analytic, composed-mesh illustration, and mesh HLR through the new B0
  operation family.
- Added explicit successful empty-fragment results, material-preserving clipped
  geometry, and matching fragment identity across illustration and HLR.
- Added clipping controls to the browser Illustration Lab and native Rust API
  Lab.

### Changed

- Made B0 the canonical illustration generation in maintained Python, Rust,
  TypeScript, browser, Worker, executable IPC, and direct-static consumers;
  strict A0 compatibility operations remain available.
- Advanced the package, generated clients, executable, WASM artifacts, and C
  ABI generation together for the expanded operation catalog.
- Qualified the static SDK and unified-transport release work together with the
  B0 clipping implementation so downstream consumers receive one immutable
  package/catalog generation.

## [2026.9.18] - 2026-09-18

### Added

- Added a supported, deterministic static C ABI SDK profile for Windows x64,
  Linux x64, Linux ARM64, and macOS ARM64 release production.
- Added the process-terminal `geometer_serve_stdio()` C bootstrap so a native
  application can self-host Geometer's existing IPC protocol in worker children.

### Changed

- Unified native generic C ABI and executable IPC dispatch behind one native
  operation catalog and one process-wide serialized execution lane.
- Release production now qualifies an exact immutable inventory containing all
  four native runtimes, all four install-tested PyPI wheels, WASM, and all four
  static SDKs before GitHub and PyPI publication.
- Advanced the C ABI generation for the static SDK, concurrency guarantee, and
  embedded stdio bootstrap.

## [2026.9.13] - 2026-09-13

### Added

- Added governed one-pass model illustration and renderer-neutral illustration
  geometry operations for embedded STEP and reusable analytic 2.5D scenes.
- Added analytic extrusion, cylinder, and sphere illustration sources with
  occurrence transforms, material overrides, depth ordering, and occlusion.

### Changed

- Model illustration now keeps STEP import, tessellation, Fast detail, Fast
  Mesh Shadow, shading, and same-color surface fusion inside Geometer.
- HLR API, IPC, CLI, and maintained-client defaults now resolve to Fast detail
  and Fast Mesh Shadow; older algorithms remain explicit opt-ins.
- Partial STEP tessellation is the default and reports ordered warnings while
  retaining usable faces, including a cleaned-model recovery pass.
- Reserved combined mesh storage once per imported model, avoiding repeated
  face-by-face reallocation on complex STEP files.

## [2026.9.12] - 2026-09-12

### Changed

- Increased executable and generic-operation request/response JSON envelopes
  from 8 MiB to 32 MiB.
- JSON geometry attachments now decode against their operation-catalog limits,
  allowing mesh collections through 256 MiB and optional HLR through 64 MiB.
- Increased the bounded native illustration comparison budget to 100 million
  so complex, valid models can retain same-color surface fusion.

## [2026.9.11] - 2026-09-11

### Added

- Added ordered, colored illustration geometry without SVG through C++, IPC,
  Python, Rust, TypeScript and full browser WASM, with a Python Canvas example.

### Changed

- Reduced repeated native illustration formatting, material/vertex key work and
  temporary allocation while preserving exact SVG output.
- Optimized deterministic Fast HLR welding, triangle search and optional hidden
  output, plus fast mesh-shadow sweep bookkeeping without changing linework.
- Accelerated strict Python numeric-array codecs and reused validated mesh data
  when forming illustration attachments. Existing validation errors are retained.
- Advanced runtime and client versions together to match the expanded operation
  catalog. OCCT remains pinned to 8.0.1.

## [2026.9.10] - 2026-09-10

### Changed

- Colored STEP tessellation now returns usable faces with warnings by default
  when individual faces fail to mesh. Set `allow_partial=false` to require a
  complete mesh. Warnings report native status flags and omitted face counts.
- Models with no usable geometry, incomplete meshing and resource-limit
  failures still fail. Partial results preserve source colors and placement.
- Python/runtime, Rust and TypeScript packages advance together; OCCT remains
  pinned to 8.0.1 and uses the existing dependency builds.

## [2026.9.7] - 2026-09-07

### Added

- Added `GeometerClient::from_process` and explicit client options so Rust
  desktop applications can apply Windows Job Object or POSIX containment
  before transferring async stdio and lifecycle ownership to Geometer.
- Added a complete supervised-process example and packaged external-consumer
  coverage for tessellation, Fast HLR, and composed mesh illustration.

### Changed

- Process shutdown, terminal protocol failures, cancellation, and final-handle
  cleanup now share bounded, retryable process-reaping and stream-task cleanup.
- Python, native runtime, Rust, and TypeScript version surfaces advance together
  to keep executable catalogs and client packages unambiguous.

### Fixed

- Generated-document completeness tests now include manifest-listed guides and
  coverage pages while continuing to reject remotely loaded assets.

## [2026.9.6] - 2026-09-06

### Added

- Governed colored STEP tessellation and native mesh illustration operations,
  exposed through direct C++, executable IPC, the typed Rust client, persistent
  Python and Python one-shot helpers. Native rendering needs no JS or WASM.
- Deterministic SVG with optional visible-HLR composition, independent outline
  and detail controls, and surface fusion enabled by default. Existing A0
  illustration contracts are reused through TypeSpec-generated bindings.
- Optional source-only Rust/egui/wgpu API Lab demonstrating STEP, native
  illustration, Fast HLR, view controls, progress and SVG export.

### Changed

- Native C++ and Python demos expose Fast detail/shadow options; the C++ demo
  preview uses depth testing to address triangle-order artifacts.
- Rust logical IPC dispatch follows the generated operation catalog. Existing
  browser illustration APIs and file-oriented CLI behavior are retained.

### Documentation

- Classified the retained analytic planar Boolean solver as experimental and
  not production-ready. Clipper2-backed planar operations are the recommended
  path for visualization, especially whole-board or whole-layer copper unions.
- Refreshed the README, maintained interface/IPC guides and demo inventory;
  separated research history from current design documentation. Extended the
  generated HTML reference using the shared ALX presentation and documented
  remaining TypeSpec operation and packed-codec migration work.


## [2026.9.4] - 2026-09-04

### Added

- Added governed Fast vector HLR for STEP models and indexed meshes across the
  native value API, executable IPC, browser WASM, and generated clients.
- Added production indexed-mesh packets and reusable mesh-illustration modules
  for SVG and Canvas presentation, including Fast shadow outlines, exact line
  reconstruction, coplanar-seam suppression, and normalized model transforms.
- Added native/WASM corpus parity and large-model browser coverage for the new
  HLR and illustration surfaces.

### Fixed

- Added deterministic, resolution-bounded capsule endpoint coalescing for
  analytic planar Boolean requests whose authored endpoints differ by no more
  than 1 micrometer.
- Preserved successful results while reporting `resolution_coalesced`, exact
  coalescence counts, and maximum adjustment telemetry; dense multi-layer
  planar regression fixtures now complete identically through native and
  browser WASM.
- Made cross-platform build, package, IPC, and AP242 release gates portable
  across Windows x64, Linux x64, Linux ARM64, and macOS ARM64.

### Changed

- The experimental hard-contained topology worker supervisor is supported on
  Windows and Linux. Native topology APIs, rendering, HLR, illustration, IPC,
  and packages remain supported on macOS; native macOS hard containment is
  tracked separately.
- Updated the release identity to `v2026-09-04`,
  `wn-geometer==2026.9.4`, and C ABI generation `20260904`.

## [2026.8.21] - 2026-08-21

### Added

- Added exact endpoint/radius authored circular arcs for analytic planar-region
  requests across the generated C++, Python, TypeScript, and Rust contracts,
  executable IPC, native solver, and browser WASM runtime.
- Added deterministic minor/major arc lowering, exact result publication with
  source lineage, and native/browser byte-parity coverage.
- Added browser build attestations that bind generated TypeScript and WASM
  artifacts to one source revision and governed dependency profile.

### Changed

- Kept the existing analytic A0 packet layout while admitting the new
  planar-region-only authored segment kind. Constant-width swept paths retain
  their existing line and integer-center arc subset.
- Documented the bounded fail-closed limitation for coincident circles authored
  through different endpoint pairs or mixed center/radius carriers; no
  approximate geometry is substituted.

## [2026.8.18.1] - 2026-08-18

### Fixed

- Preserved endpoint/cardinal partition authority for normalized arc spans that
  are local to one atomic filtered event column, preventing valid analytic arc
  topology from being rejected during strict normalization replay.

## [2026.8.18] - 2026-08-18

### Added

- Added the release-candidate analytic planar Boolean A0 request/result API with ordered
  add, subtract, and add stages; analytic line/arc output; topology; effective
  contribution and subtraction lineage; and deterministic packed packets.
- Added executable IPC, Python DTO/client, TypeScript, Rust, native C++, C ABI,
  and browser WASM surfaces for the generated operation contracts.
- Added deterministic native build attestations and governed analytic
  qualification tooling, including redistributable real-board request evidence.

  The analytic solver remains a candidate until the tag-bound clean 9950X
  qualification gate passes; this source record does not claim promotion.

### Changed

- Updated the pinned OCCT dependency to `V8_0_1` after exact-tag native,
  WASM, browser, generated-client, and cross-tag qualification.
- Hardened OCCT binary-cache identity and retained exact reviewed cache
  transitions without rebuilding compatible cached installs.
- Updated release automation to Node 24-capable action majors and added
  native/browser cross-transport parity before publishing artifacts.
- Updated the release identity to `v2026-08-18`,
  `wn-geometer==2026.8.18`, and C ABI generation `20260818`.

### Fixed

- Closed exact filtered-arrangement, tangent identity, event-column,
  normalization replay, bounded-work accounting, and swept-path overlap issues
  exposed by multi-layer planar regression fixtures.

## [2026.6.23] - 2026-06-23

### Fixed

- Built Linux wheels on Ubuntu 22.04 so the bundled native executable remains
  compatible with GLIBC 2.35 systems such as common WSL Ubuntu 22.04 installs.
- Scoped native OCCT dependency caches by Linux glibc baseline so Ubuntu 24.04
  binary artifacts cannot be restored into Ubuntu 22.04 release jobs.

### Changed

- Updated the release identity to `v2026-06-23`,
  `wn-geometer==2026.6.23`, and C ABI generation `20260623`.

## [2026.6.10] - 2026-06-10

### Added

- Added Wavenumber R2 dependency-cache support for OCCT native and WASM
  install trees, including CI producer workflow coverage for Windows, Linux,
  Linux ARM64, macOS ARM64, and WASM targets.
- Added developer documentation for read-only R2 cache setup on new machines.
- Added Lizard complexity checking and reproducible `clang-format` tooling to
  the release signoff environment.

### Changed

- Updated the pinned OCCT dependency to `V8_0_0`.
- Updated GitHub workflows to use the OCCT dependency cache and Node
  24-capable action majors.
- Updated the release identity to `v2026-06-10`,
  `wn-geometer==2026.6.10`, and C ABI generation `20260610`.

## [2026.6.9] - 2026-06-09

### Added

- Added `geometry.projection.b0` with `outline`, `detail`, and `bbox`
  projection modes.
- Added the mesh-shadow outline algorithm for assembly projection silhouettes.
- Added planar batch solve JSON ring output through the C ABI, CLI, WASM, and
  Python package.
- Added platform-grouped native preview app output under
  `dist/native/<platform>/`.

### Changed

- Removed the public `simple` projection mode name. Use `outline`.
- Updated the release identity to `v2026-06-09`,
  `wn-geometer==2026.6.9`, and C ABI generation `20260609`.

## [2026.6.4] - 2026-06-04

### Fixed

- Default macOS native and wheel builds to deployment target 11.0 for Apple
  Silicon compatibility, and validate the Mach-O minimum OS before packaging.

### Added

- Added Wavenumber `python-native-wasm` development standards metadata,
  root hygiene files, C++ static-analysis config, root uv lockfile, and
  lightweight multi-OS L99 CI.
- Added Pyright and `uv lock --check` to the L99 release signoff gate with a
  documented legacy ratchet toward strict Python typing.

### Changed

- Updated the release identity to `v2026-06-04`,
  `wn-geometer==2026.6.4`, and C ABI generation `20260604`.

## [2026.5.25] - 2026-05-25

### Added

- Added macOS arm64 native build and Python wheel validation for
  `wn-geometer`.
- Added a `geometer` console script entry point to the Python wheel; it forwards
  arguments to the bundled native executable in the active install environment.
- Added model-bounds projection overlays to the native Dear ImGui and PyVista
  HLR preview examples.

### Changed

- Updated the release identity to `v2026-05-25`,
  `wn-geometer==2026.5.25`, and C ABI generation `20260525`.

## [2026.5.24.2] - 2026-05-24

### Added

- Added `geometry.planar_step.request.a0` and the native `planar-step`
  operation for exact planar-region-to-STEP synthesis.
- Added Python `geometer.planar_step(...)` and `geometer.write_planar_step(...)`.
- Added native, CLI, batch, and package validation coverage for planar STEP
  generation.
- Documented the planar STEP contract across direct CLI, batch CLI, Python, and
  C++ entry points. Python callers should use the `geometer` package wrapper;
  the package remains executable-backed internally.
- Added same-day release serial support for release `v2026-05-24-2`
  (`wn-geometer==2026.5.24.2`) while retaining C ABI generation `20260524`.

### Changed

- `geometer --help`, `geometer -h`, and `geometer help` now print usage and
  exit successfully.

## [2026.5.24] - 2026-05-24

### Changed

- Published the second public PyPI release as `wn-geometer==2026.5.24`.
  The release includes `py3-none-win_amd64` and
  `py3-none-manylinux_2_39_x86_64` wheels with bundled native executables.
- Promoted Linux/WSL2 native and installed-wheel validation to first-class
  release flow.
- Validated public PyPI installs on Windows and WSL2, including STEP HLR JSON,
  SVG, and GLB generation through the installed Python package.
- Validated Toolz / Altium Cruncher on WSL2 against the published PyPI package.
- Removed legacy root-level `dist` artifacts. Native and WASM artifacts now use
  grouped `dist/native/<platform>/` and `dist/wasm/<target>/` paths only.
- Moved maintained interface documentation into `docs/design/` and split it by
  interface/function area.
- Moved the developer guide to `docs/developer/README.md`.
- Replaced stale requirements with current release requirements.
- Removed persisted completed implementation plans; ADRs, requirements, design
  docs, and code are the docs of record after work ships.
- Promoted the embedded model browser viewer to `examples/wasm/`.
- Added the L99 release signoff stratum for Ruff, clang-format, code hygiene,
  and stale artifact checks.

### Removed

- Removed `CLAUDE.md`.
- Removed the retired Dear PyGui Python HLR viewer.

## [2026.5.23] - 2026-05-23

### Changed

- Switched Geometer's current release identity, CMake version, Python package
  version, runtime version string, and C ABI generation to the ADR 006
  date-based scheme: `v2026-05-23`, `2026.5.23`, and ABI `20260523`.
- Removed the old `dist/baseline/` WASM snapshot and the browser UI/script
  paths that selected it.
- Made the public Python package executable-backed only for the first PyPI
  release path. `GEOMETER_BACKEND=exe`/`cli` are accepted explicit names;
  ctypes/native/worker names are rejected by the public API.
- Started the transition from flat `dist/` artifacts to grouped
  `dist/native/<platform>/` and `dist/wasm/<target>/` paths.
- Python wheel builds now bundle the executable under
  `geometer/native/<platform>/`, matching the source-checkout lookup policy.
- Renamed the Python distribution package to `wn-geometer`; the import package
  remains `geometer`.
- Published the first public Windows x64 wheel to PyPI as
  `wn-geometer==2026.5.23`.

### Added

- `geometer run request.json response.json` batch requests now support
  request-level default `options` with per-job overrides.
- Python `geometer.run_batch(...)` and `geometer.GeometerBatchRunner` for
  chunked multi-process execution of repeated HLR/GLB jobs.
- Python PyVista and native Dear ImGui example viewers that show the Geometer
  version and C ABI generation.

### Removed

- Removed the unused Python ctypes/worker backend modules from the package.
  The C ABI remains available for native C++/WASM boundaries, but PyPI-facing
  Python uses the executable backend.

## [2026.5.16] - 2026-05-16

### Highlights

HLR projection performance push. The default algorithm switches from OCCT's
exact `HLRBRep_Algo` to the tessellation-based `HLRBRep_PolyAlgo`, yielding a
**~4x overall corpus speedup** with the largest wins on dense BGA-style models
(up to 20x). Same JSON schema, same `geometry.projection.a0` contract.

The full per-model bench was kept as a temporary implementation artifact and is
not part of the maintained docs of record.

### Changed

- **Default `projection_algorithm` is now `Poly`.** Existing callers continue
  to use the same C ABI and JSON schema. Set `projection_algorithm = "exact"`
  to opt back into the previous `HLRBRep_Algo` behavior.
- Default mesh deflection: `mesh_linear_deflection = 0.01` mm,
  `mesh_angular_deflection = 0.5` rad (matches the values used to produce the
  benchmarks). Tune these per-call if you need looser or tighter tessellation.

### Added

- `ProjectionAlgorithm` enum (`Poly` / `Exact`) on `HlrProjectionOptions`.
- Tunable mesh / HLR fields on `HlrProjectionOptions`:
  `mesh_linear_deflection`, `mesh_angular_deflection`, `mesh_relative`,
  `hlr_angle_tolerance`. All optional with safe defaults.
- Granular OCCT edge category flags on `HlrProjectionOptions`. Ten booleans
  mapped 1:1 to `HLRBRep_HLRToShape::VCompound / OutLineVCompound /
  Rg1LineVCompound / RgNLineVCompound / IsoLineVCompound` and the matching H
  variants. Defaults reproduce 1.0 behavior (visible sharp + outline). The
  poly path only supports V/H Compound + OutLine; the smooth/sewn/iso flags
  are no-ops in poly.
- `HlrProjectionTimings timings` on `HlrProjectionResult` exposing per-phase
  native timings (`step_read_ms`, `mesh_ms`, `hlr_ms`, `extract_ms`).
  Serialized as a `"timings"` JSON object on the projection result.
- WASM viewer UI for the new
  options: backend / algorithm selector, mesh tunables, edge category profile
  presets, and live "Cam" projection from the 3D camera direction.
- `scripts/bench_hlr.js` for
  reproducible perf comparisons between 1.0 and 1.1.
- Temporary 1.0 WASM snapshot for side-by-side comparison during the completed
  browser HLR performance work.

### Removed

- `include_visible` / `include_outline` are no longer struct fields on
  `HlrProjectionOptions`. They are still accepted as JSON aliases by the
  options parser (`include_visible: false` clears `edge_v_sharp` +
  `edge_v_outline`; `include_outline` maps to `edge_v_outline`). Source
  callers that wrote `opts.include_visible = false` need a one-line rename
  to the granular flags.

### Migration notes

- Existing JSON callers: nothing required. The `geometry.projection.a0`
  schema is unchanged. Optional new fields are ignored by 1.0 readers.
- C++ callers: replace direct reads/writes of `opts.include_visible` /
  `opts.include_outline` with the corresponding `opts.edge_v_*` flags.
- Existing wall-clock comparisons may shift; see the bench doc for numbers.

## Prior Release

Initial public release. HLR projection via exact `HLRBRep_Algo`, planar
geometry helpers, STEP / GLB conversion, browser and native build targets.
