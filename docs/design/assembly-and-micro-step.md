# Assembly Export, Micro-STEP, and Draco GLB

Geometer provides a CAD-tool-agnostic 3D assembly pipeline spanning three
complementary surfaces:

1. **Analytic 2.5D Micro-STEP** (`geometer-micro-step` Rust crate and
   `geometer.micro_step` Python module) — zero-dependency ISO 10303-21
   AP242/AP214 writers for watertight 2.5D extruded B-Rep solids with exact
   `PLANE`, `CYLINDRICAL_SURFACE`, `LINE`, and `CIRCLE` geometry, automatic
   shape deduplication, assembly instancing, and `SURFACE_STYLE_TRANSPARENT`.
2. **Native STEP assembly (`geometer step-assembly`)** — combines self-contained
   STEP files (including direct Part-21 entity grafting via
   `preserve_representation: true`), analytic cylinders, and analytic spheres
   under rigid or positively scaled 4×4 placements.
3. **Native GLB assembly (`geometer glb-assembly`)** — produces a single binary
   glTF 2.0 (`.glb`) scene in right-handed Y-up metres from textured slabs (PNG
   files or 2D colored face layers rasterized in C++), analytic extrusions,
   cylinders, spheres, and in-process OCCT-tessellated STEP models, with
   verbatim pass-through glTF `extras` and optional per-primitive Google Draco
   (`KHR_draco_mesh_compression`).

All three layers are strictly domain-agnostic: callers lower domain concepts
into analytic 2D rings, 3D placements, colors/opacities, STEP files, and opaque
JSON metadata.

---

## 1. Analytic 2.5D Micro-STEP

### Rust (`geometer-micro-step`)

Standalone MIT crate at `src/rust/geometer-micro-step` with zero runtime
dependencies (no OCCT, no `serde_json`).

```rust
use std::path::Path;

use geometer_micro_step::{
    MicroStepBuildOptions, StepBody, StepExtrusionProfile, StepRing, StepSchema, StepShape2D,
    write_micro_step,
};

let outer = StepRing::polygon(vec![[0.0, 0.0], [30.0, 0.0], [30.0, 20.0], [0.0, 20.0]])
    .expect("valid closed ring");
let body = StepBody::leaf(
    "slab",
    [0.12, 0.42, 0.22],
    0.0,
    1.6,
    vec![StepShape2D::Profile(StepExtrusionProfile {
        outer,
        holes: Vec::new(),
    })],
);
write_micro_step(
    Path::new("slab.step"),
    "assembly_root",
    &[body],
    MicroStepBuildOptions {
        schema: StepSchema::Ap242,
        ..MicroStepBuildOptions::default()
    },
)?;
```

### Python (`geometer.micro_step`)

Standard-library-only module exported from `wn-geometer`:

```python
from geometer import micro_step

outer = micro_step.StepRing.from_points([(0.0, 0.0), (30.0, 0.0), (30.0, 20.0), (0.0, 20.0)])
body = micro_step.StepBody(
    name="slab",
    color_rgb=(0.12, 0.42, 0.22),
    z0_mm=0.0,
    z1_mm=1.6,
    shapes=(micro_step.StepExtrusionProfile(outer=outer),),
)
micro_step.write_micro_step("slab.step", model_name="board", bodies=[body], schema="ap242")
```

### Preserved Part-21 Grafting into `step-assembly`

When combining a Micro-STEP layered extruded model with external STEP
parts, set `"preserve_representation": true` (with `"strip_root": false`) on
the Micro-STEP definition in the `geometer.step_assembly.a0` manifest. Geometer
grafts the Part-21 entity graph directly into the output `STEPControl_Writer`
model without round-tripping thousands of planar B-Rep solids through OCCT
XCAF, preserving exact analytic geometry and styles at minimal time and memory
cost.

---

## 2. STEP Assembly (`geometer step-assembly`)

Schema: `schemas/geometer-step-assembly.a0.schema.json`

### Transform Semantics

Each occurrence `transform` is a row-major 4×4 matrix in millimetres acting on
column vectors, with last row `[0, 0, 0, 1]`. The upper-left 3×3 matrix must
decompose cleanly as `R * diag(sx, sy, sz)` where `R` is a proper rotation
(`det(R) = +1`, orthonormal columns) and `sx, sy, sz > 0`:

- **Rigid (`sx = sy = sz = 1`):** Placed directly via `TopLoc_Location`.
- **Uniform scale (`sx = sy = sz != 1`):** Prototype geometry is rescaled once
  per quantized `(definition, color, opacity, scale)` key using
  `XCAFDoc_Editor::RescaleGeometry`, keeping hierarchy, colors, and instancing
  intact.
- **Anisotropic scale:** Prototype leaf shapes are transformed once per
  quantized scale key via `BRepBuilderAPI_GTransform`, preserving per-leaf
  colors and sharing the scaled prototype across identically scaled occurrences.
- **Shear, zero scale, or reflection (`det <= 0`):** Rejected with a validation
  error; existing output files are never overwritten on failure.

### Python & Rust Wrappers

```python
import geometer

result = geometer.step_assembly(manifest_dict, "output.step")
for diag in result.diagnostics:
    print(diag.code, diag.definition, diag.reason)
```

```rust
use geometer_client::run_step_assembly;

let result = run_step_assembly(&geometer_exe, &manifest_path, &output_path)?;
```

---

## 3. GLB Assembly (`geometer glb-assembly`)

Schema: `schemas/geometer-glb-assembly.a0.schema.json`

`geometer glb-assembly <manifest.json> <output.glb>` converts a CAD-neutral
manifest in board Z-up millimetres into a single binary glTF 2.0 `.glb` in
right-handed Y-up metres (`(x, y, z)_mm -> (x, z, -y) * 0.001`).

### Definition Kinds

| Kind | Description |
| --- | --- |
| `step` | External STEP file tessellated in-process once per unique `(definition, color, opacity)` key using OCCT `BRepMesh_IncrementalMesh` + `RWMesh_FaceIterator`. Supports `strip_root` and `optional: true`. |
| `cylinder` | Analytic cylinder from `z = 0` to `height_mm` (positive or negative) along local Z. |
| `sphere` | Analytic sphere centered at the local origin. |
| `extrusion` | Triangulated 2.5D prism (`z0_mm` to `z1_mm`) built from `disk`, `annulus`, or `outer`/`holes` rings using `mapbox/earcut.hpp`. Ideal for geometry-mode surface features. |
| `textured_slab` | Multi-section slab with solid edge walls, optional semi-transparent `caps`, and UV-mapped top/bottom face textures supplied either as external PNG files (`png`) or as 2D colored face layers (`background` + `layers`) rasterized in C++ with 2×2 subpixel anti-aliasing and encoded via LodePNG. |

### Per-Primitive Google Draco Compression

Setting `"compression": "draco"` compresses every mesh primitive with vendored
Google Draco (`KHR_draco_mesh_compression`) while preserving:

- **Exact float32 vertex positions** (`quantization = 0`) so thin stacked layers
  and seated component bases never shift or z-fight.
- **glTF node/mesh instancing** — repeated occurrences share one compressed
  glTF mesh definition.
- **Uncompressed PNG face textures** — embedded PNG images remain untouched in
  their own `bufferView` entries.

Consumers that load Draco-compressed GLBs in Three.js must attach a
`DRACOLoader` to `GLTFLoader`; `"compression": "plain"` requires only
`GLTFLoader`.

### Pass-Through glTF `extras`

Both the manifest root and individual occurrences accept an opaque JSON object
`"extras"`. Geometer copies these objects verbatim onto `scenes[0].extras` and
each occurrence's glTF `node.extras`, allowing downstream viewers and tooling to
attach arbitrary domain metadata without teaching Geometer about any CAD tool.

### Python & Rust Wrappers

```python
import geometer

result = geometer.glb_assembly(manifest_dict, "output.glb")
for diag in result.diagnostics:
    print(diag.code, diag.definition, diag.reason)
```

```rust
use geometer_client::run_glb_assembly;

let result = run_glb_assembly(&geometer_exe, &manifest_path, &output_path)?;
```
