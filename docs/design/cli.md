# CLI Interfaces

The current implemented CLI is documented below. The additive persistent
`serve --stdio` mode follows [Executable IPC A0](executable-ipc-a0.md); normal
file-oriented commands remain unchanged.

Native CLI:

```powershell
.\dist\native\windows-x64\geometer.exe --version
.\dist\native\windows-x64\geometer.exe model-bounds input.step output.bounds.json --format step
.\dist\native\windows-x64\geometer.exe model-to-glb input.step output.glb --format step
.\dist\native\windows-x64\geometer.exe model-project-hlr input.step output.json --format step
.\dist\native\windows-x64\geometer.exe model-project-svg input.step output.svg --format step --mode outline --view top
.\dist\native\windows-x64\geometer.exe mesh-project-hlr input.mesh output.json --options fast-options.json
.\dist\native\windows-x64\geometer.exe step-to-glb input.step output.glb
.\dist\native\windows-x64\geometer.exe step-project-hlr input.step output.json
.\dist\native\windows-x64\geometer.exe step-project-svg input.step output.svg --mode outline --view top
.\dist\native\windows-x64\geometer.exe planar-step planar-step-request.json output.step
.\dist\native\windows-x64\geometer.exe step-assembly assembly.json output.step
.\dist\native\windows-x64\geometer.exe glb-assembly assembly.json output.glb
.\dist\native\windows-x64\geometer.exe init-request request.json --step input.step --operation step_hlr_projection_json --output output.json
.\dist\native\windows-x64\geometer.exe run request.json response.json
.\dist\native\windows-x64\geometer.exe planar-batch-solve request.bin response.bin --warmup 1 --repeat 5 --metrics metrics.json
.\dist\native\windows-x64\geometer.exe serve --stdio
```

### STEP assembly manifests

`step-assembly` writes one AP214 or AP242 file from self-contained STEP models and
analytic primitives. The native file command reads paths relative to the manifest
or accepts absolute paths. Each definition has a unique `id`. Each occurrence
has a display `name` and a row-major 4 × 4 transform in millimetres using
column vectors (`R * diag(sx, sy, sz)` with proper rotation `R` and positive
scales `sx, sy, sz > 0`, including rigid `1, 1, 1`). The last row is
`[0, 0, 0, 1]`. The matrix includes the complete placement in the assembly
frame. An explicit `group` creates a named subassembly at the identity location
for all surviving occurrences in that group, including one remaining occurrence.
See [Assembly Export, Micro-STEP, and Draco GLB](assembly-and-micro-step.md) for
full schema details and Python/Rust bindings.

```json
{
  "schema": "geometer.step_assembly.a0",
  "name": "fixture",
  "protocol": "ap242",
  "definitions": [
    {"id": "block", "step": "block.step", "strip_root": true},
    {"id": "pin", "kind": "cylinder", "radius_mm": 0.6, "height_mm": -3, "color": [0.8, 0.6, 0.2], "opacity": 1}
  ],
  "occurrences": [
    {"definition": "block", "name": "housing", "transform": [1,0,0,20, 0,1,0,0, 0,0,1,0, 0,0,0,1]},
    {"definition": "pin", "name": "contact", "transform": [1,0,0,20, 0,1,0,2, 0,0,1,0, 0,0,0,1]}
  ]
}
```

`protocol` accepts `ap214` and `ap242`. A file definition preserves nested
occurrence placements, names and surface colors. Setting `strip_root` clears
placements of the imported free roots. A cylinder starts at the local origin
and extends along +Z for positive height and −Z for negative height. A sphere
uses `kind: "sphere"` and `radius_mm` and is centered at the origin.

Primitive definitions and all occurrences accept optional `color` (three
sRGB channels in [0,1]) and `opacity` (0 transparent, 1 opaque). An occurrence
override carries through nested geometry. Changing only opacity preserves
source surface colors. Occurrences with the same definition and overrides share
their STEP representation. Distinct appearances can produce distinct styled
representations. A failed write preserves any existing output.

For a detailed model already drawn in the assembly frame, set
`"preserve_representation": true` on its file definition. Geometer can carry the
original STEP faces, edges and styles straight into the assembly. This requires
a single aligned root, millimetres and the same STEP schema edition as the
output. A single required occurrence at the origin with its original appearance
uses this path. Other placements, groups and overrides use the regular importer.

File definitions default to required. With `"optional": true`, a malformed,
externally referenced, or empty STEP payload omits its occurrences. Each
rejected definition produces one JSON diagnostic on stderr containing
`code` (`step_definition_unreadable`), `definition`, and `reason`.
Rejection of a required definition exits with status 2. Manifest, filesystem,
kernel, and publication errors exit with status 1. At least one occurrence
must remain to produce an assembly.

### GLB assembly manifests

`glb-assembly` writes one binary glTF 2.0 (`.glb`) scene in Y-up metres from a
`geometer.glb_assembly.a0` manifest (`schemas/geometer-glb-assembly.a0.schema.json`).
It supports `textured_slab` definitions (from external PNGs or 2D colored face
layers rasterized in C++ with 2×2 MSAA and encoded via LodePNG), `extrusion`
2.5D prisms, `cylinder`/`sphere` primitives, and in-process OCCT-tessellated
`step` definitions. Set `"compression": "draco"` for per-primitive
`KHR_draco_mesh_compression` (lossless float32 positions, preserving glTF
instancing and PNG textures), and attach opaque JSON `"extras"` on the manifest
root or individual occurrences. Optional unreadable STEP models emit one JSON
line per rejected definition on stderr (`code`: `glb_definition_unreadable`).
See [Assembly Export, Micro-STEP, and Draco GLB](assembly-and-micro-step.md).

`serve --stdio` is a machine protocol endpoint, not an interactive command.
stdin and stdout contain only binary `GMIPCA01` frames, while diagnostics and
logs use stderr. Use a maintained Python, Node/TypeScript or Rust client; see
the [IPC consumer guide](executable-ipc.md). Discover operations from the
welcome catalog: model bounds, model/mesh HLR, the experimental analytic
operation and an additional native-only experimental topology subset are
implemented. Structural-only catalog declarations are not callable.

Root-level `dist/geometer(.exe)` artifacts are no longer produced. Source
checkout consumers should use `dist/native/<platform>/geometer(.exe)`.

Node WASM CLI parity/test target:

```powershell
node dist\wasm\node-test\geometer-node-test.js step-to-glb input.step output.glb
```

Projection CLI options:

- `--format <step>`
- `--view <id>`
- `--mode <outline|detail|bbox>`
- `--round-digits <count>`
- `--projection-algorithm fast`
- `--outline-algorithm <mesh-shadow|fast-mesh-shadow>`
- `--deflection-mode <absolute|bbox-relative>`
- `--deflection-coefficient <value>`
- `--line-mode <lines|arcs|curves>` (default `lines` for legacy A0 commands; `arcs` for C0 operations)
- `--arc-tolerance <mm>` (default `0.005` mm = 5 µm)

Fast vector detail and Fast Mesh Shadow are the defaults when the algorithm
selectors are omitted. For outlines, `--outline-algorithm mesh-shadow` selects
the older Clipper2 triangle-union path.

The direct projection commands expose the common selectors above. The `run`
request is the file-oriented route for the full nested `fast` options block,
including boundary, crease, silhouette, hidden-line, coplanar-seam, tolerance,
and resource-limit controls. Angles such as `crease_angle_rad` are in
radians; the browser demos convert their degree controls at the UI boundary.
See [HLR Projection A0](hlr-projection-a0.md#fast-controls) for every member,
default, unit, and compatibility alias.

`mesh-project-hlr` accepts the indexed-triangle-mesh A0 packet and
writes `geometry.hlr_projection.result.a0`. With no options file, it selects
Fast detail and Fast mesh-shadow, the only applicable mesh backends. Its
optional `--options` file is a strict `geometry.hlr_projection.options.a0` JSON
object. The equivalent batch operation is `mesh_hlr_projection_json`, taking
`mesh_path`, `output_path`, and optional `options`; batch-level options apply first.

STEP-to-GLB CLI options:

- `--deflection <value>`
- `--angular <value>`

Planar STEP CLI:

- `planar-step <request.json> <output.step>` reads a
  `geometry.planar_step.request.a0` request and writes a colored STEP file.

JSON batch CLI commands:

- `run <request.json> <response.json>`: run a
  `geometer.batch.request.a0` jobs array and write a
  `geometer.batch.response.a0` response.
- `init-request <request.json> --step <path>`: write a starter JSON request.
- `--operation <step_hlr_projection_json|step_hlr_projection_svg|step_to_glb>`:
  choose the starter request operation.
- `--output <path>`: choose the starter request output path.

Batch requests accept an optional top-level `options` object. Batch jobs accept
`operation`, `step_path`, `output_path`, and an optional job-level `options`
object. `planar_step` jobs instead accept `request_path` or an inline
`planar_step_request` object. Geometer parses top-level options first, then
parses job-level options on top, so callers can put shared settings such as `curve_mode`,
`samples_per_curve`, `round_digits`, `mesh_linear_deflection`, or
`mesh_angular_deflection` at the request level and only override the fields
that differ per job. HLR JSON/SVG jobs use HLR projection options; GLB jobs use
STEP-to-GLB options. The response includes Geometer version, ABI, top-level
`ok`, and per-job `id`, `operation`, `ok`, `code`, `elapsed_ms`, and optional
`output_path` or `message`.

For source-model jobs, prefer:

- `model_bounds_json`
- `model_hlr_projection_json`
- `model_hlr_projection_svg`
- `model_to_glb`

These operations currently accept only `format: "step"` and accept either
`model_path` or compatibility `step_path`. Existing `step_hlr_projection_json`,
`step_hlr_projection_svg`, and `step_to_glb` jobs remain supported.

Planar batch solve CLI options:

- `--warmup <count>`: run unmeasured solves before benchmark repeats.
- `--repeat <count>`: measured solve repeats.
- `--metrics <path>`: write JSON metrics with request/response byte sizes and
  min/mean/max/last solve time.
- `--format <binary|json>`: choose packed binary output or fused ring JSON.
- `--return-rings <true|false>`: compatibility alias for `--format json`.

`planar-batch-solve` uses the same packed request/response byte format as
`solve_planar_batch_from_bytes` and the browser C ABI. It is intended for
native-vs-WASM diagnostics and benchmark comparisons.
