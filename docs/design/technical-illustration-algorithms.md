# Technical illustration algorithms

Geometer technical illustration combines three maintained stages: Fast vector
linework, projected triangle visibility and shading, and drawing-surface
fusion. The combined model-illustration operation orchestrates them; the
independent HLR and mesh-illustration APIs remain available for consumers that
already own geometry or need separate intermediate products.

## Fast vector detail

Fast detail starts from indexed triangles. It welds vertices within the
configured tolerance, builds edge incidence, and classifies boundaries,
creases, silhouettes, and optional coplanar seams. View projection maps the 3D
segments into one orthographic 2D basis. A spatial-grid candidate pass (capped
by the candidate-pair limit) tests projected triangle coverage and depth,
splitting or rejecting hidden fragments.
The algorithm emits polylines and source-face identities; it does not invoke
OCCT HLR.

The name `fast` distinguishes this triangle-based route from the older OCCT
exact and polygonal projection engines. Finished model illustrations always use
Fast detail and reject hidden output. The independent HLR APIs retain all older
algorithm choices.

## Fast Mesh Shadow

Fast Mesh Shadow derives the visible projected boundary from the same indexed
surface mesh. Candidate edges are classified from triangle incidence and
front/back orientation, then tested against projected occluders. Coplanar seam
suppression and tolerances come from the nested Fast options. This produces the
strong outside contour used over technical illustration fills.

Fast Mesh Shadow operates on source geometry and never unions CAD solids.
Separate component bodies therefore keep their own visible contours and
material shading while normal depth visibility resolves overlaps.

## Illustration preparation and visibility

The illustration renderer validates mesh positions, indices, normals,
materials, and transforms, then projects triangles into the requested view.
Normals use inverse-transpose transformation and reflections reverse winding.
Back-facing triangles are removed unless double-sided rendering is selected.
Triangles the view proves hidden are removed next, before any pairwise work:
the view is divided into cells tied to its span (512 across it); an opaque
triangle that covers a whole cell occludes it down to its farthest depth
there, and a triangle is removed only when every cell its paint (grown by half
the seam stroke) touches is occluded nearer than its nearest vertex by more
than the depth tolerance. A partly covered cell, a near tie or a translucent
occluder keeps a triangle, so the drawing is unchanged.

Projected bounding boxes drive a spatial broad phase. Significant overlaps
produce depth-order constraints; stable strongly connected components resolve
cycles without depending on hash iteration order. This painter order governs
all emitted fills. Supplied Fast linework is already visibility-filtered and is
composed over fills, with detail before outline.

Toon, banded, Lambert, flat, and unlit styles share the same scene. Source sRGB
materials, opacity, ambient/key lighting, light direction, rim amount, and
fallback color determine fill colors. The raw geometry and SVG operations use
the same style resolution.

## Same-color surface fusion

After shading and ordering, compatible adjacent triangles with the same final
fill and opacity can be fused into polygon rings. Fusion uses projected planar
topology and preserves holes, material layers, painter-order constraints, and
visible boundaries. Each fused surface is placed by its members, and the
overlaps of different paint then decide its order against every other surface:
a surface is drawn after each surface it must cover. Surfaces that must each be
drawn before the other keep their placed order. It reduces drawing commands and
SVG size after source mesh preparation; it does not reduce model attachment
size or create a portable mesh cache.

Fusion is deterministic for identical validated input, view, and options.
Numeric SVG formatting uses locale-independent integer-grid and compact decimal
paths. Raw geometry retains millimeter coordinates and painter order so a
custom renderer can reproduce the same drawing.

## Polyline chaining, circular arcs, and cubic Béziers (C0)

In the C0 illustration and HLR operations (`model_illustration.c0`,
`model_illustration_geometry.c0`, `mesh_illustration.c0`,
`mesh_illustration_geometry.c0`, `model_hlr_projection.c0`, and
`mesh_hlr_projection.c0`), raw projected linework passes through a fourth stage
implemented in `illustration_curves.cpp` before final output emission:

1. **Pre-quantization grouping and chaining:** Fast HLR groups reconstructed
   double-precision segments by `(category_mask, first_source_face,
   second_source_face)` before `round_digits` snapping so planar walls and
   tangent fillets stay topologically separated. Fast Mesh Shadow hands its
   pre-quantized `1 nm` Clipper2 rings directly to the fitter after a `0.05 µm`
   Steiner cleanup. Each group chains into open runs and closed loops, rotating
   closed seams to the sharpest corner (`> 20°`).
2. **Exact-span collinear simplification:** Consecutive vertices merge only when
   every skipped interior vertex lies within `min(0.1 µm, 0.25 * tol)` of the
   replacement chord and projects monotonically forward along it, avoiding the
   quadratic drift of local three-point decimation.
3. **Explicit consumer line modes (`line_mode`):**
   - `"lines"`: emits chained straight polylines only (zero curve fitting).
   - `"arcs"` *(default)*: fits minor circular arcs (`<= 150°` sweep) using a
     chord-weighted 1-DOF endpoint-constrained algebraic initializer refined by
     three iterations of 1D Gauss-Newton. Every vertex must lie within
     `arc_tolerance_mm` (default `5 µm`), and exact closed-form chord bulge
     `|R - r_min|` is bounded by `max(tol, min(0.05 mm, 0.01 * R))` with
     chord half-angle `< 14.75°` and scale-invariant chord-length balance. Full
     closed circles split into three balanced `120°` arcs without straight stubs.
   - `"curves"`: tests each smooth convex span for an exact circle first, then
     fits non-circular smooth spans (projected oblique ellipses, gull-wing
     leads, molded profiles) with Philip Schneider's $G^1$ cubic Bézier fitter
     (2×2 least-squares handle solve, Newton-Raphson chord-length
     reparameterization, and recursive worst-error splitting).
4. **Post-snap re-projection, stitching, and region nesting:** Endpoints snap to
   `round_digits`, fitted arcs re-project their minor-arc center and radius so
   `2R > chord` always holds, and primitives stitch across face-pair boundaries
   into continuous open/closed `paths` (aligned with `GeomPath2D`). Filled C0
   surface layers also resolve even-odd rings into explicit CCW outer and CW
   hole `regions` via ray-casting parity and shoelace signed area, while C0 SVG
   emits native `A` circular arcs and `C` cubic Béziers.

## Limits and diagnostics

Every public input has structural count bounds. Runtime budgets additionally
cap triangles, Fast visibility candidate pairs, output attachment bytes,
analytic sampling, and analytic topology candidate pairs. Illustration
visibility and fusion comparisons and drawing commands are limited only when a
caller sets a limit (`work_limits`, `MeshIllustrationExecutionLimits`).
Budget exhaustion returns a stable resource-limit failure; it does not silently
switch algorithms or return a partial illustration. Partial STEP tessellation
is separate: Geometer cleans and retries outdated OCCT triangulations once, then
recoverable source faces may be omitted with warnings before the remaining
complete illustration is built.

Timings distinguish source preparation, Fast linework, illustration work, and
raw attachment encoding. These fields locate consumer-visible cost without
claiming a stable subdivision of private importer or renderer stages.
