# Model illustration operations

Model illustration completes import or analytic lowering, Fast vector linework,
technical shading, surface fusion, and output construction in one Geometer
operation. Consumers do not transfer an intermediate triangle-mesh JSON value.

Shared source, view, and style types live in
[`model-illustration-a0.tsp`](../../src/tsp/geometer/operations/model-illustration-a0.tsp).
B0 adds ordered half-space clipping (see [illustration clipping B0](illustration-clipping-b0.md));
C0 adds polyline chaining, circular-arc and cubic Bézier fitting, and resolved CCW/CW outer-hole
regions (see [drawing geometry](mesh-illustration-geometry.md#c0-regions-chained-paths-and-curve-fitting)).
A0 operations remain for compatibility without clipping.
Generated schemas and styled contract pages are the field-level reference.

## Operations

`geometry.model_illustration.c0` (and B0) returns inline SVG; C0 emits native `A` arcs
and `C` cubics when curve fitting is enabled. `geometry.model_illustration_geometry.c0`
(and B0) runs the same source preparation and rendering pipeline, then returns
renderer-neutral drawing geometry in one JSON attachment. Both accept optional ordered
half-spaces and report explicit empty/fragment metadata. A0 operations omit clipping
and curve-fitting fields.
Use the geometry operation when a Canvas, PDF, editor, or application renderer owns final
drawing serialization.

Both operations accept one of two source variants:

- `kind: "model"` requires exactly one attachment named `model`, with media
  type `application/step` or `model/step`. STEP is the only model format in A0.
- `kind: "analytic"` accepts no attachment. Definitions contain reusable
  extrusion, vertical cylinder, and sphere primitives; occurrences place those
  definitions with column-major affine transforms.

File paths, PCB meaning, component placement, and format fallback remain in
application adapters. The operation never reads a path or resolves an external
model reference. External STEP references fail with
`geometer.contract.external_model_reference`.

## Model preparation

The model source reuses the colored tessellation controls. Root placement is
normalized first, followed by the optional source transform. Geometer validates
that transform as finite, affine, nonsingular, and adequately conditioned. It
applies inverse-transpose normal transformation and reverses triangle winding
for reflections. A material override, when present, replaces imported surface
materials after placement.

Partial tessellation defaults to enabled. Recoverable failed faces produce
warnings and usable faces continue. When OCCT reports an outdated triangulation,
Geometer retries once after cleaning the model; any faces still marked outdated
are omitted under the same partial-result policy. A model with no usable
prepared geometry fails the operation.

### Native source reuse

Native model illustration privately retains successful STEP tessellations in a
process-local LRU, up to 64 entries and 256 MiB of accounted retained storage.
The lookup requires identical raw STEP bytes and identical generated tessellation
options: linear and angular deflection, root placement, triangle limit, and
partial-result policy. Authored option presence is retained in the key, so an
absent option and its explicit default may occupy separate entries; the original
tessellator still resolves their effective values. Lookup compares source size,
options and every raw byte. Successful preparation retains the actual raw-byte
SHA alongside those bytes; an exact hit reuses it in the current Source summary
without another cryptographic scan. Public hashes and result identity are unchanged.

Each hit returns a deep copy of the mesh collection and its complete warnings
before applying the current source transform, material override, view, or B0
clipping. No OCCT document or mutable mesh is shared between requests. Failed
preparation is never retained, and oversized entries or retention allocation
failure leave successful geometry usable. The storage limit counts source bytes,
container capacities, and conservative allocation overhead; it is not a process
RSS or transient-work limit. Concurrent misses can perform duplicate preparation.

This memo changes neither result/cache identity nor the public colored
tessellation operation. Direct `model_tessellation_from_bytes` and WASM model
illustration remain stateless. It does not cache analytic lowering or completed
view-dependent illustrations.

In local Windows benchmarks with one worker and result caching disabled across a
multi-component assembly workload, median elapsed time dropped from 85.325 s before
to 37.368 s with this memo enabled, with byte-identical SVG output. Six additional
paired controls also preserved SVG bytes.

## Analytic 2.5D source

Each reached definition is validated and lowered once per request. Every
definition must be referenced, definition and occurrence IDs must be unique,
and an occurrence must reference a known definition. The native implementation
then copies the lowered local meshes and applies occurrence transforms. This
keeps authored geometry compact and leaves a clean definition/occurrence seam
for future persistent caching.

Extrusions use one or more planar regions. A region has an outer ring and
optional holes. Ring points and segments have equal counts; segment `i` joins
point `i` to the next point, including the closing segment. Lines remain exact.
Circular arcs use an explicit center and clockwise/counterclockwise sweep, then
sample against the configured linear and angular deflection. Caps use the maintained
planar triangulator and walls are emitted directly between `z_min_mm` and
`z_max_mm`.

Cylinders are vertical with a 2D center, radius, and Z interval. Spheres use a
3D center and radius. Both are sampled in native code from the same deflection
settings. Their source contract remains analytic; sampled meshes are
private working data and never cross IPC.

Authored, generated, definition-local, occurrence-expanded, and drawing work
all have explicit limits. Limit failures return
`geometer.operation.resource_limit_exceeded` before an unbounded result is
allocated or serialized. The analytic broad phase also has an explicit topology
candidate-pair cap (`max_topology_candidate_pairs`) so complex region
validation cannot grow without a caller-visible limit.

## Illustration policy

The combined operation always uses Fast vector detail and Fast Mesh Shadow.
Hidden lines are not part of a finished illustration and `include_hidden: true`
is rejected. `show_hlr_outline` and `show_hlr_detail` select the visible Fast
layers; fill styling and same-color fusion reuse the mesh illustration A0
contract. One normalized view governs fills and linework.

Coplanar material layering measures triangle and ring areas relative to a
vertex of that geometry, then uses compensated sums for each material's area.
This avoids cancellation from products of large absolute XY coordinates that
can otherwise change the selected base material after translation. The largest
area still selects the base; exact ties retain the existing first-member
priority. There is no epsilon rank, area bucket, or change to overlap priority,
lighting, normals, clipping, or drawing formats. This is a numerical stability
correction, not a guarantee of byte-identical output for arbitrary translations.

Successful results include the prepared source bounds in millimeters. The raw
drawing geometry also carries physical line widths in projected millimeters;
SVG and custom renderers therefore receive the same lineweight intent without
recovering it from a normalized style fraction.

The source is imported or lowered once into an in-memory mesh collection. Fast
linework and illustration consume that same collection, although each engine
may derive private view-specific acceleration data. Before flattening source
faces for Fast linework, the implementation counts the complete vertex and
triangle totals and reserves each contiguous array once; cost therefore remains
linear for STEP files split into many face meshes. Phase timings therefore
report source preparation, linework, illustration, and raw-attachment encoding
without implying that OCCT import and tessellation are separately observable.
On a native source-memo hit, `source_preparation_ms` measures the current lookup,
mesh/warning copy, placement, source hashing, and fragment preparation rather than
replaying the original import duration. Later phase timings likewise measure the
current operation; source reuse adds no wire timing or cache-statistics fields.

See [technical illustration algorithms](technical-illustration-algorithms.md)
for the pipeline and determinism rules and [illustration drawing geometry](mesh-illustration-geometry.md)
for custom-renderer semantics.

## Python

```python
from pathlib import Path
import geometer

request = geometer.ModelIllustrationRequestA0(
    schema="geometry.model_illustration.request.a0",
    source=geometer.ModelAttachmentIllustrationSourceA0(
        kind="model", attachment="model"
    ),
    view=geometer.MeshIllustrationView(
        direction=(0.4, 0.7, 1.0), up=(0.0, 1.0, 0.0)
    ),
    style=geometer.MeshIllustrationStyleA0(show_hlr_detail=True),
)

with geometer.GeometerClient() as client:
    result = client.model_illustration(request, Path("package.step").read_bytes())
Path("package.svg").write_text(result.svg, encoding="utf-8")
```

`geometer.model_illustration(...)` owns a process for one call. The persistent
client should be reused for batches. `model_illustration_geometry(...)` accepts
the generated geometry request and returns a `ModelIllustrationGeometry`
composite. Its `metadata` member preserves source summary, timings, statistics,
and warnings; its `geometry` member contains the decoded
`MeshIllustrationGeometryA0`. The helper validates the attachment media type,
length, digest, schema, statistics, and warnings before returning either value.

The asynchronous Rust client exposes methods with the same two names. Generated
TypeScript DTOs/codecs and operation metadata work with the generic native,
worker, or WASM operation transport. The generic C ABI accepts the same logical
request plus optional model attachment.

## Examples

- [`model_illustration_analytic.py`](../../examples/python/model_illustration_analytic.py)
  illustrates repeated analytic bodies, a cylinder, and a sphere.
- [`illustration_geometry_canvas.py`](../../examples/python/illustration_geometry_canvas.py)
  sends STEP once and draws returned raw geometry on Canvas.
- [`mesh_illustration.rs`](../../src/rust/geometer-client/examples/mesh_illustration.rs)
- [`direct_static_illustration.rs`](../../src/rust/geometer-client/examples/direct_static_illustration.rs)
  sends STEP once and writes the returned SVG.
## STEP source media semantics

A0 compatibility and B0 illustration inputs share the [STEP media policy](../geometer/adr/geometer-adr-020-standard-step-media-types.md). Valid auxiliary input parameters have no effect on model bytes or geometry. New source summaries emit bare `model/step`; the legacy `application/step` summary remains decodable.
